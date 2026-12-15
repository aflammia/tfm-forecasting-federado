# Aprendizaje federado para la previsión de demanda en retail

Proyecto Fin de Máster · Máster Universitario en Análisis de Datos en Ingeniería (MADI) · Tecnun – Universidad de Navarra

¿Pueden varios operadores de distribución **entrenar juntos un modelo de previsión de demanda sin compartir sus datos de venta**? Este proyecto lo evalúa empíricamente con aprendizaje federado (Flower + PyTorch) sobre el histórico real de Corporación Favorita. Compara cinco formas de entrenar el mismo modelo entre sí y frente a cinco métodos convencionales, con contraste estadístico pareado de todas las diferencias, y despliega el sistema federado sobre tres máquinas reales en Azure.

📄 Memoria: [`memoria/main.pdf`](memoria/main.pdf) · 🎤 Presentación: [`presentacion/defensa/defensa.pdf`](presentacion/defensa/defensa.pdf)

## Diseño experimental

- **Datos:** 54 tiendas × 33 familias de producto, agregadas por semana (1.782 series, 2013–2017). Partición temporal *walk-forward*: 220 semanas de entrenamiento, 8 de validación y 8 de prueba.
- **Silos:** tres participantes definidos por formato de tienda (Grande 9 · Mediano 26 · Pequeño 19 tiendas). La heterogeneidad está en la escala de venta (factores de 2,1 y 3,3) y en la intensidad promocional, no en la mezcla de categorías.
- **Modelo:** perceptrón multicapa con *embeddings* de tienda y familia (4.985 parámetros en la versión original), pérdida de Huber, Adam, parada temprana.
- **Condiciones:** A Local (un modelo por tienda) · B Centralizado por silo · C Centralizado global · D Federado (FedAvg / FedProx) · E Federado + personalización por tienda.
- **Referencias:** persistencia, estacional, media móvil de 4 semanas, ETS/Holt-Winters y LightGBM (global y por silo).
- **Evaluación:** WMAPE, MASE y RMSSE por serie, agregados por la mediana. Wilcoxon pareado con corrección de Holm, Hodges-Lehmann con IC 95 % y correlación rank-biserial. Repetición con cinco semillas.

## Resultados principales (WMAPE mediano en prueba; menor es mejor)

| Método | WMAPE |
|---|---|
| LightGBM por silo (sin colaborar) | 0,1317 |
| LightGBM global | 0,1320 |
| C — Centralizado global (red ajustada) | 0,1373 |
| Media móvil (4 semanas) | 0,1379 |
| **E — Federado + personalización** | **0,1379** |
| D — Federado (red ajustada) | 0,1429 |
| B — Centralizado por silo (red ajustada) | 0,1461 |
| A — Local | 0,1476 |

Lectura honesta de los resultados:

- **Dentro de las redes neuronales**, con la arquitectura elegida en validación para cada condición, se cumple `Local < Federado ≈ Centralizado`. La ordenación depende de la capacidad de la red: con la red original, centralizar empeoraba el modelo. Además, aparece en el periodo de prueba pero no en validación.
- **El federado solo compite cuando se personaliza** por tienda. Ese mismo ajuste apenas mejora al modelo centralizado.
- **Frente a los métodos no federados, el federado no gana.** La media móvil es ligeramente mejor, y un LightGBM entrenado por cada silo solo con sus datos es claramente mejor. En este conjunto de datos, el valor de colaborar es reducido.
- **Valor económico:** frente a una red local por tienda, la federación con personalización reduce un 16,5 % el error ponderado por volumen, unos 0,5–3,9 M€/año según los supuestos. El ahorro desaparece frente a la mejor alternativa sin colaboración.

## Ingeniería y MLOps

| Componente | Uso |
|---|---|
| **Flower** (`flwr` 1.32.1) | Simulación federada y *Deployment Engine* sobre gRPC |
| **Azure** | 3 VMs (una por silo, con aislamiento de datos), Azure ML para métricas y registro del modelo |
| **PyTorch** | MLP con *embeddings*; arquitectura configurable |
| **DVC** | Pipeline de datos reproducible (configurado para el equipo del autor) |
| **Hydra** | Configuración de experimentos |
| **Weights & Biases** | Seguimiento de experimentos (modo offline) |
| **GitHub Actions** | `ruff`, `mypy` (informativo) y `pytest` (74 pruebas; las que necesitan datos se omiten en CI) |
| **Docker / Streamlit** | Entorno reproducible y cuadro de mando de resultados |

## Estructura

```
src/            guiones numerados (datos → baselines → condiciones A–E → significancia → negocio)
flower_app/     aplicación Flower para el despliegue distribuido
infra/          aprovisionamiento y operación en Azure (az CLI, idempotente)
conf/ configs/  configuración Hydra e hiperparámetros seleccionados
tests/          pruebas automatizadas (pytest)
dashboard/      cuadro de mando Streamlit
reports/        resultados tabulares y figuras
memoria/        fuentes LaTeX de la memoria
presentacion/   presentación de defensa (pptxgenjs)
docs/           cuaderno de laboratorio, diccionario de datos, plan y bibliografía
```

## Reproducir

```bash
python -m venv .venv && source .venv/bin/activate   # Python 3.11
pip install -r requirements.txt
python src/00_download_data.py      # requiere token de Kaggle (KAGGLE_API_TOKEN)
# Ejecutar los guiones de src/ en orden numérico, o `dvc repro` en el equipo del autor
pytest tests/
```

El detalle de cada paso (método, comandos exactos y cifras) está en [`docs/RESEARCH_LOG.md`](docs/RESEARCH_LOG.md). El diccionario de datos está en [`docs/DATA.md`](docs/DATA.md).

## Autor

Alessandro Flammia · Tutora: Idoia Ochoa
