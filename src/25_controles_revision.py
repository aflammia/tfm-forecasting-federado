"""
25_controles_revision.py — Sesión 36: controles experimentales que faltaban.

La revisión crítica de la Sesión 35 identificó cuatro controles baratos sin los
que algunas conclusiones de la memoria no quedaban aisladas. Este script los ejecuta todos con el
MISMO protocolo que las condiciones titulares (mismas features, mismo split, misma evaluación por
serie en test) y deja sus métricas por serie en `reports/` para que `22_significancia.py --desde-csv`
los incluya en el contraste de Wilcoxon:

  1. cp        — Centralizado + personalización (C+P): el modelo C titular (arquitectura de fábrica,
                 lr 1e-3, semilla 42) afinado por tienda con el procedimiento EXACTO de E
                 (lr 5e-4, hasta 50 épocas, paciencia 10). Aísla el coste de federar: E frente a C
                 comparaba un modelo personalizado con otro que no lo estaba.
  2. ajustada  — A, B y C con la arquitectura ajustada en la Sesión 28 (128/64, dropout 0,1,
                 lr 0,002). El tuning solo se aplicó a D y E; sin esto la "escalera" A < B < C
                 podía ser un efecto de la capacidad.
  3. lgbm_silo — LightGBM por silo (3 modelos, mismos hiperparámetros que el global): el mejor
                 modelo que un operador puede construir SOLO con sus tiendas.
  4. semillas  — A y E repetidas con otras semillas (E desde el mismo checkpoint de D, que no se
                 repite: la federación es la parte cara). Mide la variabilidad entre ejecuciones
                 frente al tamaño de la ventaja de E sobre A.

Cada control se evalúa UNA sola vez en test; nada de lo que sale de aquí se usa para elegir
configuraciones (la selección sigue haciéndose en validación).

Ejecutar:
    PYTHONIOENCODING=utf-8 ./.venv/Scripts/python.exe src/25_controles_revision.py [cp|ajustada|lgbm_silo|semillas|todo]
"""
import importlib
import json
import os
import sys
import time
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
import torch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from metrics import metricas_por_serie, resumen  # noqa: E402
from modelo_mlp import ArquitecturaMLP, entrenar  # noqa: E402

PROCESSED = ROOT / "data" / "processed"
REPORTS = ROOT / "reports"
CONFIGS = ROOT / "configs"

m11 = importlib.import_module("11_baselines_convencionales")
m12 = importlib.import_module("12_condicion_a_local")
m13 = importlib.import_module("13_condicion_b_silo")
m17 = importlib.import_module("17_condicion_e_personalizacion")
m22 = importlib.import_module("22_significancia")

ARQ_FABRICA = ArquitecturaMLP()
LR_FABRICA = 1e-3
CFG_AJUSTADA = json.loads((CONFIGS / "mlp_arquitectura.json").read_text(encoding="utf-8"))
ARQ_AJUSTADA = ArquitecturaMLP(dim_emb=CFG_AJUSTADA["dim_emb"], hidden1=CFG_AJUSTADA["hidden1"],
                               hidden2=CFG_AJUSTADA["hidden2"], dropout=CFG_AJUSTADA["dropout"])
LR_AJUSTADA = CFG_AJUSTADA["lr"]
# Personalización: el procedimiento EXACTO de la Condición E titular (variante "completo").
LR_PERSONALIZACION = m17.VARIANTES["completo"]["lr"]
# Semillas adicionales; se pueden repartir entre procesos en paralelo con la variable SEMILLAS
# (p. ej. SEMILLAS=1 y SEMILLAS=2 en dos terminales). TORCH_HILOS limita los hilos por proceso.
SEMILLAS_EXTRA = [int(x) for x in os.environ.get("SEMILLAS", "1,2,3,4").split(",")]
if os.environ.get("TORCH_HILOS"):
    torch.set_num_threads(int(os.environ["TORCH_HILOS"]))

RESUMEN = REPORTS / "controles_revision.csv"


@contextmanager
def _bloqueo(ruta: Path, espera_max: float = 120.0) -> Iterator[None]:
    """Cerrojo entre procesos basado en un fichero creado en exclusiva (funciona en Windows y
    Linux). Evita que dos procesos lanzados en paralelo con SEMILLAS distintas lean y reescriban
    el resumen a la vez y se pierda la fila de uno de ellos."""
    cerrojo = ruta.with_suffix(ruta.suffix + ".lock")
    inicio = time.time()
    while True:
        try:
            fd = os.open(cerrojo, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            break
        except FileExistsError:
            if time.time() - inicio > espera_max:
                raise TimeoutError(f"No se pudo obtener el cerrojo {cerrojo}") from None
            time.sleep(0.2)
    try:
        yield
    finally:
        os.close(fd)
        cerrojo.unlink(missing_ok=True)


def _guardar(slug: str, por_serie_test: pd.DataFrame, val_mediana: float, segundos: float,
             nota: str) -> None:
    """Guarda las métricas por serie de test y añade (o reemplaza) una fila al resumen.
    La lectura-modificación-escritura del resumen va protegida por un cerrojo entre procesos."""
    por_serie_test.to_csv(REPORTS / f"por_serie_{slug}_test.csv", index=False)
    r = resumen(por_serie_test)
    fila = {"metodo": slug, "n_series_test": len(por_serie_test),
            "wmape_mediana_val": val_mediana, "wmape_mediana_test": r["wmape_mediana"],
            "mase_mediana_test": r["mase_mediana"], "rmsse_mediana_test": r["rmsse_mediana"],
            "segundos": round(segundos, 1), "nota": nota}
    with _bloqueo(RESUMEN):
        previo = pd.read_csv(RESUMEN) if RESUMEN.exists() else pd.DataFrame()
        if len(previo):
            previo = previo[previo.metodo != slug]
        pd.concat([previo, pd.DataFrame([fila])], ignore_index=True).to_csv(RESUMEN, index=False)
    print(f"  -> {slug}: WMAPE mediana val={val_mediana:.4f} test={r['wmape_mediana']:.4f} "
          f"(n={len(por_serie_test)}, {segundos:.0f} s)")


def _por_serie_split(pred: pd.DataFrame, features: pd.DataFrame, col: str,
                     split: str) -> pd.DataFrame:
    """Métricas por serie sobre `split`, con el train de cada serie como escala de MASE/RMSSE
    (misma lógica que `22_significancia._por_serie`, que solo evalúa test)."""
    ref = features[features.split == "train"][["store_nbr", "family", "ventas"]]
    d = pred[pred.split == split]
    if "ventas" not in d.columns:
        d = d.merge(features[["store_nbr", "family", "week_start", "ventas"]],
                    on=["store_nbr", "family", "week_start"], how="left")
    return metricas_por_serie(d.dropna(subset=[col]).rename(columns={col: "prediccion"}), ref)


def _evaluar(pred: pd.DataFrame, features: pd.DataFrame, col: str) -> tuple[pd.DataFrame, float]:
    """Métricas por serie en test y mediana de WMAPE en validación (la que sirve para decidir)."""
    test = _por_serie_split(pred, features, col, "test")
    val = _por_serie_split(pred, features, col, "val")
    return test, float(val["wmape"].median())


def _global(features: pd.DataFrame, arq: ArquitecturaMLP, lr: float, semilla: int = 42):
    modelo, hist = entrenar(features[features.split == "train"], features[features.split == "val"],
                            arq=arq, lr=lr, semilla=semilla)
    print(f"  modelo global: {hist['epocas_entrenadas']} épocas, val_loss={hist['mejor_val_loss']:.4f}")
    return modelo


def _personalizar(features, modelo_base, semilla: int = 42) -> pd.DataFrame:
    return m17.personalizar_por_tienda(features, modelo_base, LR_PERSONALIZACION,
                                       congelar_base=False, semilla=semilla)


def control_cp(features: pd.DataFrame) -> None:
    print("\n=== 1. Centralizado + personalización (C+P) ===")
    t = time.time()
    modelo_c = _global(features, ARQ_FABRICA, LR_FABRICA)
    pred_c = m22._predicciones_de_modelo(modelo_c, features, "pred_global")
    test_c, val_c = _evaluar(pred_c, features, "pred_global")
    print(f"  comprobación: C reentrenado test={test_c.wmape.median():.4f} "
          f"(titular 0,1736 con 1.686 series)")
    pred_cp = _personalizar(features, modelo_c).rename(columns={"pred_personalizado": "pred_cp"})
    test_cp, val_cp = _evaluar(pred_cp, features, "pred_cp")
    _guardar("condicion_CP", test_cp, val_cp, time.time() - t,
             "C titular afinado por tienda con el procedimiento de E")


def control_ajustada(features: pd.DataFrame) -> None:
    print("\n=== 2. A, B y C con la arquitectura ajustada (Sesión 28) ===")
    t = time.time()
    pred = m12.entrenar_locales(features, ARQ_AJUSTADA, LR_AJUSTADA)
    test, val = _evaluar(pred, features, "pred_local")
    _guardar("condicion_A_ajustada", test, val, time.time() - t, "A con 128/64, dropout 0,1, lr 0,002")

    t = time.time()
    pred = m13.entrenar_por_silo(features, ARQ_AJUSTADA, LR_AJUSTADA)
    test, val = _evaluar(pred, features, "pred_silo")
    _guardar("condicion_B_ajustada", test, val, time.time() - t, "B con 128/64, dropout 0,1, lr 0,002")

    t = time.time()
    modelo = _global(features, ARQ_AJUSTADA, LR_AJUSTADA)
    pred = m22._predicciones_de_modelo(modelo, features, "pred_global")
    test, val = _evaluar(pred, features, "pred_global")
    _guardar("condicion_C_ajustada", test, val, time.time() - t, "C con 128/64, dropout 0,1, lr 0,002")


def control_lgbm_silo(features: pd.DataFrame) -> None:
    print("\n=== 3. LightGBM por silo (mejor alternativa sin compartir datos) ===")
    t = time.time()
    config = json.loads((CONFIGS / "lightgbm_hiperparametros.json").read_text(encoding="utf-8"))
    cols = m11.FEATURES_LGBM + ["store_id"]
    filas = []
    for silo in sorted(features.silo.unique()):
        d = features[features.silo == silo]
        train, val = d[d.split == "train"], d[d.split == "val"]
        eval_ = d[d.split.isin(["val", "test"])]
        modelo = lgb.LGBMRegressor(n_estimators=5000, verbosity=-1, random_state=42, **config)
        modelo.fit(train[cols], train["log_ventas"], categorical_feature=["family_id", "store_id"],
                   eval_set=[(val[cols], val["log_ventas"])],
                   callbacks=[lgb.early_stopping(80, verbose=False), lgb.log_evaluation(0)])
        print(f"  silo {silo}: {len(train)} filas de train, {modelo.best_iteration_} árboles")
        p = eval_[["store_nbr", "family", "week_start", "split"]].copy()
        p["pred_lgbm_silo"] = np.clip(np.expm1(modelo.predict(eval_[cols])), 0, None)
        filas.append(p)
    pred = pd.concat(filas, ignore_index=True)
    test, val = _evaluar(pred, features, "pred_lgbm_silo")
    _guardar("lightgbm_silo", test, val, time.time() - t,
             "3 LightGBM, uno por silo, hiperparámetros del global")


def control_semillas(features: pd.DataFrame) -> None:
    print("\n=== 4. Variabilidad entre semillas: A y E (E desde el mismo checkpoint de D) ===")
    modelo_d, _ = m22._mejor_checkpoint_d(features)
    # Comprobación de reproducibilidad: con la semilla 42 el procedimiento debe devolver la E titular.
    if os.environ.get("COMPROBAR_42", "1") == "1":
        pred = _personalizar(features, modelo_d, semilla=42).rename(
            columns={"pred_personalizado": "pred_e"})
        test, val = _evaluar(pred, features, "pred_e")
        _guardar("condicion_E_s42", test, val, 0.0,
                 "comprobación: debe reproducir la E titular (0,1379)")
    for s in SEMILLAS_EXTRA:
        t = time.time()
        pred = m12.entrenar_locales(features, ARQ_FABRICA, LR_FABRICA, semilla=s)
        test, val = _evaluar(pred, features, "pred_local")
        _guardar(f"condicion_A_s{s}", test, val, time.time() - t, f"A titular con semilla {s}")

        t = time.time()
        pred = _personalizar(features, modelo_d, semilla=s).rename(
            columns={"pred_personalizado": "pred_e"})
        test, val = _evaluar(pred, features, "pred_e")
        _guardar(f"condicion_E_s{s}", test, val, time.time() - t,
                 f"E titular (desde D FedAvg original) con semilla {s} en el ajuste fino")


CONTROLES = {"cp": control_cp, "ajustada": control_ajustada, "lgbm_silo": control_lgbm_silo,
             "semillas": control_semillas}


def main() -> None:
    elegidos = sys.argv[1:] or ["todo"]
    if "todo" in elegidos:
        elegidos = list(CONTROLES)
    features = pd.read_parquet(PROCESSED / "dataset_features.parquet")
    for nombre in elegidos:
        CONTROLES[nombre](features)
    print(f"\nResumen: {RESUMEN}")
    print(pd.read_csv(RESUMEN).to_string(index=False))


if __name__ == "__main__":
    main()
