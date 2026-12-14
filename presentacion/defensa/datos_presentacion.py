"""
datos_presentacion.py — reúne en `datos.json` todas las cifras que usa la presentación de defensa.

Ninguna cifra de las diapositivas se escribe a mano: `construir.js` lee este JSON, y este script
solo lee ficheros de `reports/` (más el parquet procesado para la composición de los silos). Así
cada número de la presentación es trazable al experimento que lo produjo.

Ejecutar desde la raíz del repositorio:
    PYTHONIOENCODING=utf-8 ./.venv/Scripts/python.exe presentacion/defensa/datos_presentacion.py
"""
import json
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
from metrics import comparar_condiciones  # noqa: E402

REPORTS = ROOT / "reports"
SALIDA = Path(__file__).resolve().parent / "datos.json"
CLAVES = ["store_nbr", "family"]


def por_serie(slug: str) -> pd.DataFrame | None:
    ruta = REPORTS / f"por_serie_{slug}_test.csv"
    return pd.read_csv(ruta) if ruta.exists() else None


def mediana(slug: str) -> float | None:
    d = por_serie(slug)
    return None if d is None else float(d["wmape"].median())


def _vol(d: pd.DataFrame, v: pd.DataFrame) -> float:
    """WMAPE ponderado por las ventas de test, sobre las series de `v` (las 1.655 comunes)."""
    d = d[CLAVES + ["wmape"]].merge(v, on=CLAVES).dropna()
    return float((d.wmape * d.ventas_test).sum() / d.ventas_test.sum())


def main() -> None:
    datos: dict = {}

    # --- Composición de los silos -------------------------------------------------------------
    f = pd.read_parquet(ROOT / "data" / "processed" / "dataset_features.parquet",
                        columns=["silo", "store_nbr", "ventas", "onpromotion"])
    g = f.groupby("silo").agg(tiendas=("store_nbr", "nunique"), ventas=("ventas", "sum"),
                              promo=("onpromotion", "mean"))
    g["venta_media_tienda"] = f.groupby(["silo", "store_nbr"]).ventas.sum().groupby("silo").mean()
    g["cuota"] = g.ventas / g.ventas.sum()
    datos["silos"] = {s: {"tiendas": int(r.tiendas), "cuota_ventas": float(r.cuota),
                          "venta_media_tienda": float(r.venta_media_tienda),
                          "promo_media": float(r.promo)} for s, r in g.iterrows()}

    # --- Medianas de WMAPE en test (cada método sobre todas las series que cubre) -------------
    base = pd.concat([pd.read_csv(REPORTS / "resultados_baselines.csv"),
                      pd.read_csv(REPORTS / "resultados_baselines_convencionales.csv")])
    base = base[base.split == "test"].set_index("baseline")["wmape_mediana"]
    medianas = {
        "LightGBM global": float(base["LightGBM (global)"]),
        "Media móvil": float(base["Media móvil (4 sem.)"]),
        "Persistencia": float(base["Persistencia (t-1)"]),
        "Estacional": float(base["Estacional (t-52)"]),
        "ETS": float(base["ETS/Holt-Winters"]),
    }
    for slug, nombre in [("condicion_A", "A"), ("condicion_B", "B"), ("condicion_C", "C"),
                         ("condicion_D", "D"), ("condicion_E", "E"),
                         ("lightgbm_silo", "LightGBM por silo"), ("condicion_CP", "C+P"),
                         ("condicion_A_ajustada", "A ajustada"),
                         ("condicion_B_ajustada", "B ajustada"),
                         ("condicion_C_ajustada", "C ajustada")]:
        m = mediana(slug)
        if m is not None:
            medianas[nombre] = m
    # D con la red ajustada, elegida por validación (FedAvg, 1 época local; Sesión 28)
    d = pd.read_csv(REPORTS / "resultados_condicion_D_federado.csv")
    d = d[d.condicion.str.contains("epocas_locales=1", regex=False) & (d.split == "test")]
    medianas["D ajustada"] = float(d["wmape_mediana"].iloc[0])
    datos["medianas_test"] = medianas

    # --- Contrastes de Wilcoxon (ya corregidos: dirección por Hodges-Lehmann) -----------------
    sig = pd.read_csv(REPORTS / "significancia_wilcoxon.csv")
    datos["contrastes"] = sig.to_dict(orient="records")

    # --- Error ponderado por volumen sobre las 1.655 series comunes -----------------------------
    v = pd.read_csv(REPORTS / "valor_negocio_por_serie.csv")[CLAVES + ["ventas_test"]]
    volumen = {}
    for slug, nombre in [("condicion_A", "A"), ("condicion_D", "D"), ("condicion_E", "E"),
                         ("media_movil", "Media móvil"), ("lightgbm_silo", "LightGBM por silo"),
                         ("lightgbm", "LightGBM global"), ("condicion_CP", "C+P"),
                         ("condicion_B", "B"), ("condicion_C", "C"),
                         ("condicion_B_ajustada", "B ajustada"),
                         ("condicion_C_ajustada", "C ajustada")]:
        d = por_serie(slug)
        if d is None:
            continue
        d = d[CLAVES + ["wmape"]].merge(v, on=CLAVES).dropna()
        volumen[nombre] = float((d.wmape * d.ventas_test).sum() / d.ventas_test.sum())
    datos["wmape_volumen"] = volumen
    datos["negocio"] = json.loads((REPORTS / "valor_negocio_resumen.json").read_text(encoding="utf-8"))

    # --- Variabilidad entre semillas ------------------------------------------------------------
    semillas = {"A": {"42": mediana("condicion_A")}, "E": {"42": mediana("condicion_E")}}
    for s in range(1, 5):
        for c in ("A", "E"):
            m = mediana(f"condicion_{c}_s{s}")
            if m is not None:
                semillas[c][str(s)] = m
    datos["semillas"] = semillas
    # Contraste pareado A frente a E dentro de cada semilla (la 42 es la titular)
    pares = {}
    for s in ["42"] + [str(i) for i in range(1, 5)]:
        sa = "condicion_A" if s == "42" else f"condicion_A_s{s}"
        se = "condicion_E" if s == "42" else f"condicion_E_s{s}"
        da, de = por_serie(sa), por_serie(se)
        if da is None or de is None:
            continue
        r = comparar_condiciones(da, de)
        pares[s] = {"n": r.n_series, "gana_A": r.n_gana_a, "gana_E": r.n_gana_b,
                    "hl": r.hodges_lehmann, "r": r.r_rank_biserial, "p": r.p_valor,
                    "mediana_A": r.mediana_a, "mediana_E": r.mediana_b,
                    "volumen_A": _vol(da, v), "volumen_E": _vol(de, v)}
    datos["semillas_pareado"] = pares

    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Guardado: {SALIDA}")
    print(json.dumps({k: datos[k] for k in ("medianas_test", "wmape_volumen", "semillas", "semillas_pareado")},
                     ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
