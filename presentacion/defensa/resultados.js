// resultados.js — diapositivas 8 en adelante (resultados, negocio, conclusiones y respaldo).
// Recibe del generador principal la presentación, los datos y las piezas de dibujo comunes.
module.exports = function (ctx) {
  const { pres, D, C, MX, ANCHO, W, titulo, texto, ficha, panel, cifra, barrasH, notas, coma,
    pct, miles, contraste } = ctx;
  const M = D.medianas_test;
  const V = D.wmape_volumen;
  const N = D.negocio;
  const hay = (k) => typeof M[k] === "number";

  // Nombres legibles de los métodos, tal como se escriben en las diapositivas.
  const NOMBRE = {
    condicion_A: "A · Local", condicion_B: "B · Centr. silo", condicion_C: "C · Centr. global",
    condicion_D: "D · Federado", condicion_E: "E · Fed. + person.", media_movil: "Media móvil",
    lightgbm: "LightGBM global", lightgbm_silo: "LightGBM por silo",
    condicion_CP: "C+P · Centr. + person.", condicion_A_ajustada: "A ajustada",
    condicion_C_ajustada: "C ajustada",
  };
  // p-valor en castellano; los muy pequeños, como potencia de diez con exponente en superíndice
  // (devuelve un array de fragmentos de texto, válido para addText y para celdas de tabla).
  const pHolm = (p) => {
    if (p >= 0.001) return [{ text: coma(p, 3) }];
    const e = Math.floor(Math.log10(p));
    return [{ text: coma(p / Math.pow(10, e), 1) + " · 10" },
      { text: "−" + Math.abs(e), options: { superscript: true } }];
  };

  // -------------------------------------------------------------------------------------------
  // 8. Resultado 1: con la red original, centralizar empeora
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "Con la red original, cuantos más datos se juntan, peor predice");
    const filas = [
      { etq: "A · Local", val: M.A, txt: coma(M.A), color: C.accent6 },
      { etq: "B · Centr. por silo", val: M.B, txt: coma(M.B), color: C.accent6 },
      { etq: "C · Centr. global", val: M.C, txt: coma(M.C), color: C.accent6 },
    ];
    texto(s, "WMAPE en prueba, mediana por serie (menor es mejor)", { x: MX, y: 1.5, w: 7.2,
      h: 0.4, fontSize: 14, color: C.accent6 });
    barrasH(s, { x: MX, y: 2.1, w: 7.4, h: 2.7, filas, max: 0.2, anchoEtq: 2.6 });
    const cA = contraste("condicion_A", "condicion_C");
    panel(s, 8.4, 1.55, 4.33, 4.9);
    texto(s, [
      { text: "C ve 54 veces más datos que cada modelo de A y es el peor de los cinco.", options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: `A gana a C en ${miles(cA.n_gana_a)} de ${miles(cA.n_series)} series, con un efecto grande (r = ${coma(Math.abs(cA.r_rank_biserial), 2)}).`, options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "No es falta de entrenamiento: con más paciencia, el modelo solo sobreajusta.", options: {} },
    ], { x: 8.65, y: 1.8, w: 3.85, h: 4.5, fontSize: 15 });
    texto(s, "Red original: dos capas de 64 y 32 neuronas, 4.985 parámetros.", { x: MX, y: 5.3,
      w: 7.4, h: 0.5, fontSize: 14, color: C.accent6 });
    notas(s, "El primer resultado iba contra la intuición. Si juntar datos ayudara siempre, C " +
      "debería ser el mejor, porque ve 54 veces más datos que cada modelo local. Con la red del " +
      "diseño original, de unos 5.000 parámetros, es el peor. Comprobé que no era falta de " +
      "entrenamiento: con más paciencia solo sobreajusta. Mi explicación era la capacidad: una red " +
      "tan pequeña tiene que repartirse entre tiendas que venden hasta tres veces más unas que " +
      "otras. Y eso se puede comprobar. (≈ 1 min)");
  }

  // -------------------------------------------------------------------------------------------
  // 8 bis. Con la mejor configuración de cada condición, el orden es el esperado
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "Con una red más ancha, el centralizado pasa de peor a mejor");
    const mejor = [
      ["A · Local", M.A, "original", C.accent4],
      ["B · Centr. por silo", M["B ajustada"], "ajustada", C.accent4],
      ["D · Federado", M["D ajustada"], "ajustada", C.accent1],
      ["E · Federado + person.", M.E, "original", C.accent1],
      ["C · Centr. global", M["C ajustada"], "ajustada", C.accent4],
    ];
    texto(s, "Cada condición con la red que elige la validación: original o ajustada (128/64)",
      { x: MX, y: 1.5, w: 7.6, h: 0.4, fontSize: 14, color: C.accent6 });
    barrasH(s, { x: MX, y: 2.0, w: 7.6, h: 3.9, max: 0.2, anchoEtq: 2.75, anchoValor: 1.9,
      filas: mejor.map(([etq, val, red, color]) => ({ etq, val, color,
        txt: coma(val) + "   " + red, negrita: etq.startsWith("E ") })) });
    const ce = contraste("condicion_C_ajustada", "condicion_E");
    panel(s, 8.65, 1.55, 4.08, 4.9);
    texto(s, [
      { text: "Era un problema de capacidad.", options: { bold: true, breakLine: true } },
      { text: `C pasa de ${coma(M.C)} a ${coma(M["C ajustada"])}; A empeora con la red ancha (${coma(M["A ajustada"])}).`, options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Federado + personalización ≈ centralizado.", options: { bold: true, breakLine: true } },
      { text: `C gana a E en ${miles(ce.n_gana_a)} de ${miles(ce.n_series)} series, con un efecto pequeño (r = ${coma(Math.abs(ce.r_rank_biserial), 2)}). Ponderando por volumen, gana E.`, options: {} },
    ], { x: 8.9, y: 1.8, w: 3.6, h: 4.5, fontSize: 14 });
    texto(s, "Cautelas: la búsqueda de arquitectura se hizo sobre C, así que la favorece; y en validación A y E empatan en cabeza.",
      { x: MX, y: 5.95, w: 7.6, h: 0.7, fontSize: 12, color: C.accent6 });
    notas(s, "Para comprobarlo, en una segunda fase reentrené A, B y C con la red más ancha que había " +
      "encontrado la búsqueda de hiperparámetros, y elegí para cada condición la red que mejor " +
      "funciona en validación. El centralizado pasa de ser el peor al mejor, y el local empeora " +
      "con la red ancha porque tiene pocos datos. El orden resultante es el de la hipótesis de " +
      "partida: local peor, federado con personalización prácticamente igual que centralizado. " +
      `C gana a E en algo más de la mitad de las series (${miles(ce.n_gana_a)}), con un efecto ` +
      "pequeño, y E gana si pondero por volumen. Dos cautelas: la búsqueda de arquitectura se hizo " +
      "sobre C, así que le favorece; y este orden es el del periodo de prueba: en validación, el " +
      "local y E empatan en cabeza, por delante de C ajustada. " +
      `La lección es que comparar esquemas con una arquitectura fija ` +
      `puede invertir la conclusión. (≈ 1 min 30 s)`);
  }

  // -------------------------------------------------------------------------------------------
  // 9. Resultado 2: el federado necesita personalización
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "El federado solo compite cuando se personaliza por tienda");
    const filas = [
      { etq: "A · Local", val: M.A, txt: coma(M.A), color: C.accent6 },
      { etq: "D · Federado", val: M.D, txt: coma(M.D), color: C.accent1 },
      { etq: "E · Federado + person.", val: M.E, txt: coma(M.E), color: C.accent1, negrita: true },
    ];
    if (hay("C+P")) {
      filas.push({ etq: "C · Centr. global", val: M.C, txt: coma(M.C), color: C.accent6 });
      filas.push({ etq: "C+P · Centr. + person.", val: M["C+P"], txt: coma(M["C+P"]), color: C.accent6 });
    }
    texto(s, "WMAPE en prueba, mediana por serie", { x: MX, y: 1.5, w: 7.2, h: 0.4, fontSize: 14,
      color: C.accent6 });
    barrasH(s, { x: MX, y: 1.95, w: 7.4, h: hay("C+P") ? 3.7 : 2.6, filas, max: 0.2, anchoEtq: 2.9 });
    const de = contraste("condicion_D", "condicion_E");
    const ad = contraste("condicion_A", "condicion_D");
    const ae = contraste("condicion_A", "condicion_E");
    panel(s, 8.4, 1.55, 4.33, 4.9);
    texto(s, [
      { text: "Sin personalizar, el federado pierde frente al local: ", options: {} },
      { text: `A gana en ${miles(ad.n_gana_a)} de ${miles(ad.n_series)} series.`, options: { bold: true, breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Un ajuste fino por tienda lo pone por delante del local: ", options: {} },
      { text: `E gana a D en ${miles(de.n_gana_b)} series.`, options: { bold: true, breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: hay("C+P") ? `El mismo ajuste apenas mejora al modelo centralizado. E gana a C+P en ${miles(contraste("condicion_CP", "condicion_E").n_gana_b)} series: el punto de partida federado se personaliza mucho mejor.` : `Frente a A la ventaja es pequeña: r = ${coma(ae.r_rank_biserial, 2)}, p = ${coma(ae.p_valor_holm, 3)}.`, options: {} },
    ], { x: 8.65, y: 1.8, w: 3.85, h: 4.5, fontSize: 15 });
    notas(s, "El segundo resultado es que federar, por sí solo, no basta. El modelo federado D " +
      "queda por detrás del local, y la diferencia es muy consistente entre series. Lo que lo hace " +
      "funcionar es un ajuste fino posterior en cada tienda: con eso, E supera al local y, como " +
      "hemos visto, queda a la altura del centralizado con la red ancha. " + (hay("C+P") ? "Para comprobar que no era solo efecto de personalizar, " +
      "apliqué exactamente el mismo ajuste al modelo centralizado, y apenas lo mejora. Así que el " +
      "modelo federado es un punto de partida mejor para personalizar. Mi hipótesis es que en " +
      "FedAvg la fila de cada tienda en la tabla de embeddings apenas se entrena, porque se " +
      "promedia con copias sin actualizar, y el ajuste fino es justo lo que la completa. " : "") +
      `Eso sí, frente al local la ventaja de E es pequeña: p = ${coma(ae.p_valor_holm, 3)} y un ` +
      "tamaño de efecto despreciable; con otras semillas, serie a serie solo es significativa en dos " +
      "de cinco, aunque en volumen E gana siempre. (≈ 1 min 30 s)");
  }

  // -------------------------------------------------------------------------------------------
  // 10. Resultado 3: frente a los convencionales
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "Frente a los métodos convencionales, el federado no gana");
    const lista = [
      ["LightGBM por silo", M["LightGBM por silo"], C.accent2],
      ["LightGBM global", M["LightGBM global"], C.accent2],
      ["Media móvil (4 sem.)", M["Media móvil"], C.accent6],
      ["E · Federado + person.", M.E, C.accent1],
      ["A · Local", M.A, C.accent4],
      ["D · Federado", M.D, C.accent1],
      ["Persistencia", M.Persistencia, C.accent4],
      ["B · Centr. por silo", M.B, C.accent4],
      ["C · Centr. global", M.C, C.accent4],
      ["Estacional (52 sem.)", M.Estacional, C.accent4],
      ["ETS / Holt-Winters", M.ETS, C.accent4],
    ].filter((f) => typeof f[1] === "number").sort((a, b) => a[1] - b[1]);
    texto(s, "WMAPE en prueba, mediana por serie; condiciones A–E con la red original",
      { x: MX, y: 1.5, w: 7.6, h: 0.4, fontSize: 14, color: C.accent6 });
    barrasH(s, { x: MX, y: 1.95, w: 7.6, h: 4.85, max: 0.34, anchoEtq: 2.75, fs: 13,
      filas: lista.map(([etq, val, color]) => ({ etq, val, color, txt: coma(val),
        negrita: etq.startsWith("E ") })) });
    const mm = contraste("condicion_E", "media_movil");
    const lg = contraste("condicion_E", "lightgbm");
    panel(s, 8.65, 1.55, 4.08, 4.9);
    texto(s, [
      { text: "Media móvil frente a E", options: { bold: true, breakLine: true } },
      { text: `Misma mediana, pero sobre las ${miles(mm.n_series)} series comunes la media móvil gana en ${miles(mm.n_gana_b)} y E en ${miles(mm.n_gana_a)}. La diferencia es pequeña y favorece a la media móvil (p = ${coma(mm.p_valor_holm, 4)}).`, options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "LightGBM frente a E", options: { bold: true, breakLine: true } },
      { text: `Gana en ${miles(lg.n_gana_b)} de ${miles(lg.n_series)} series. Y entrenado solo con las tiendas de un operador rinde igual que con todas.` },
    ], { x: 8.9, y: 1.8, w: 3.6, h: 4.5, fontSize: 14 });
    notas(s, "Frente a los métodos convencionales, el federado no gana. Supera con claridad a la " +
      "persistencia, al estacional y al ETS. Pero una media móvil de cuatro semanas empata en " +
      "mediana y, si comparo serie a serie, gana en más series que E: la diferencia es pequeña, " +
      "pero significativa a favor de la media móvil. Y LightGBM es claramente mejor. Lo más " +
      "importante es la primera barra: un LightGBM que cada operador entrena solo con sus propias " +
      "tiendas rinde igual que el que usa los datos de todos. Es decir, el mejor modelo del estudio " +
      "no necesita colaborar. (≈ 1 min 15 s)");
  }

  // -------------------------------------------------------------------------------------------
  // 11. Tamaño de los efectos
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "Todas las diferencias son significativas, pero su tamaño varía mucho");
    const orden = [
      ["condicion_A", "condicion_C"], ["condicion_D", "condicion_E"], ["condicion_E", "lightgbm"],
      ["condicion_C", "condicion_D"], ["condicion_A", "condicion_B"], ["condicion_A", "condicion_D"],
      ["condicion_E", "media_movil"], ["condicion_A", "condicion_E"],
    ];
    const corto = { condicion_A: "A", condicion_B: "B", condicion_C: "C", condicion_D: "D",
      condicion_E: "E", media_movil: "Media móvil", lightgbm: "LightGBM" };
    const cab = ["Contraste", "Gana", "Series ganadas", "Efecto r", "p (Holm)"].map((t) => ({
      text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 } } }));
    const filas = [cab];
    orden.forEach(([a, b]) => {
      const c = contraste(a, b);
      const ganaB = c.mejor === b;
      const r = Math.abs(c.r_rank_biserial);
      const debil = r < 0.1;  // r = 0,095 (E frente a la media móvil) se muestra como 0,10
      filas.push([
        { text: `${NOMBRE[a]}  frente a  ${NOMBRE[b]}` },
        { text: corto[ganaB ? b : a], options: { bold: true,
          color: (ganaB ? b : a).match(/condicion_[DE]/) ? C.accent1 : C.text1 } },
        { text: `${miles(ganaB ? c.n_gana_b : c.n_gana_a)} de ${miles(c.n_series)}` },
        { text: coma(r, 2), options: { color: debil ? C.accent2 : C.text1, bold: debil } },
        { text: pHolm(c.p_valor_holm).map((f) => ({ text: f.text, options: Object.assign({ lang: "es-ES" }, f.options) })) },
      ]);
    });
    s.addTable(filas, { x: MX, y: 1.5, w: ANCHO, colW: [5.0, 1.6, 2.2, 1.4, 1.93], fontSize: 14,
      color: C.text1, border: { type: "solid", pt: 0.75, color: "DADDE1" }, rowH: 0.48,
      valign: "middle", fill: { color: C.background1 } });
    texto(s, "r es la correlación rank-biserial: la proporción de evidencia a favor menos la de en contra, entre 0 y 1. En torno a 0,1 o menos, el efecto es despreciable aunque el test sea significativo: es lo que ocurre en los dos contrastes en naranja.",
      { x: MX, y: 6.15, w: ANCHO, h: 0.7, fontSize: 13, color: C.accent6 });
    notas(s, "Todas las diferencias que he comentado pasan el test de Wilcoxon con corrección de " +
      "Holm. Pero con más de 1.600 series casi cualquier diferencia sale significativa, así que " +
      "lo importante es el tamaño del efecto. Los contrastes de centralización y de " +
      "personalización tienen efectos grandes. Los dos que más interesan para la tesis, E frente " +
      "a A y E frente a la media móvil, tienen efectos despreciables. Por eso no afirmo que el " +
      "federado mejore de forma relevante al modelo local. (≈ 1 min)");
  }

  // -------------------------------------------------------------------------------------------
  // 12. Despliegue en Azure
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "La federación funciona sobre tres máquinas reales en Azure");
    const vm = (x, y, t, sub, fill) => {
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 2.6, h: 1.05, rectRadius: 0.08,
        fill: { color: fill }, line: { color: C.accent4, width: 1 } });
      s.addText([{ text: t, options: { bold: true, breakLine: true } },
        { text: sub, options: { fontSize: 12, color: C.accent6 } }], { isTextBox: true, x, y,
        w: 2.6, h: 1.05, fontSize: 14, align: "center", valign: "middle", margin: 0,
        color: C.text1 });
    };
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: MX, y: 1.55, w: 6.9, h: 4.6, rectRadius: 0.06,
      fill: { color: C.background1 }, line: { color: C.accent4, width: 1, dashType: "dash" } });
    texto(s, "red privada virtual, región spaincentral", { x: MX + 0.2, y: 1.65, w: 5, h: 0.35,
      fontSize: 12, color: C.accent6 });
    vm(2.75, 2.15, "vm-silo-grande", "silo Grande + coordinador", C.background2);
    vm(MX + 0.35, 4.6, "vm-silo-mediano", "solo sus datos", C.background2);
    vm(4.55, 4.6, "vm-silo-pequeno", "solo sus datos", C.background2);
    [[MX + 1.65, 3.2, 1.45, 1.4, true], [4.4, 3.2, 1.45, 1.4, false]].forEach(([x, y, w, h, f]) =>
      s.addShape(pres.shapes.LINE, { x, y, w, h, flipH: f, line: { color: C.accent1, width: 1.5,
        beginArrowType: "triangle", endArrowType: "triangle" } }));
    texto(s, "gRPC", { x: 1.9, y: 3.65, w: 0.8, h: 0.3, fontSize: 12, color: C.accent1 });
    texto(s, "gRPC", { x: 5.2, y: 3.65, w: 0.8, h: 0.3, fontSize: 12, color: C.accent1 });
    cifra(s, 8.0, 1.5, 4.7, "3 máquinas", "una por silo, cada una solo con su fichero de datos", C.accent1);
    cifra(s, 8.0, 3.05, 4.7, "Ronda 3–5", "la pérdida de validación converge igual que en simulación");
    cifra(s, 8.0, 4.6, 4.7, "< 5 $", "coste de la ejecución completa con la suscripción de estudiante");
    notas(s, "Todo lo anterior se hizo con el simulador de Flower, en una sola máquina. Para " +
      "comprobar que funciona de verdad, lo desplegué en tres máquinas virtuales de Azure, una por " +
      "silo, cada una con solo su fichero de datos, comunicándose por gRPC. La federación converge " +
      "igual que en simulación, hacia la tercera a quinta ronda, y el modelo queda registrado en " +
      "Azure ML. Por cuota de la suscripción, el coordinador se alojó en la máquina del silo " +
      "grande. Por el camino hubo que resolver bastantes problemas prácticos: regiones bloqueadas, " +
      "cuotas, versiones de Python. (≈ 1 min)");
  }

  // -------------------------------------------------------------------------------------------
  // 13. Valor económico
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "Federar ahorra frente a una red local, no frente a lo mejor propio");
    const red = (k) => 1 - V[k] / V.A;
    const lista = [
      ["A · Local", "A", C.accent4],
      ["D · Federado", "D", C.accent1],
      ["E · Federado + person.", "E", C.accent1],
      ["C · Centr., red ajustada", "C ajustada", C.accent4],
      ["Media móvil", "Media móvil", C.accent6],
      ["LightGBM por silo", "LightGBM por silo", C.accent2],
      ["LightGBM global", "LightGBM global", C.accent2],
    ];
    texto(s, "Error ponderado por volumen en prueba (1.655 series) y reducción frente a A",
      { x: MX, y: 1.5, w: 7.4, h: 0.4, fontSize: 14, color: C.accent6 });
    barrasH(s, { x: MX, y: 1.95, w: 7.6, h: 4.6, max: 0.12, anchoEtq: 2.75, anchoValor: 1.9,
      filas: lista.map(([etq, k, color]) => ({ etq, val: V[k], color,
        txt: coma(V[k], 3) + (k === "A" ? "" : "   " + (red(k) >= 0 ? "−" : "+") + pct(Math.abs(red(k)))),
        negrita: k === "E" })) });
    panel(s, 8.65, 1.55, 4.08, 4.9);
    texto(s, [
      { text: "E frente a A", options: { bold: true, breakLine: true } },
      { text: `${miles(N.unidades_evitadas_test)} unidades de error menos en 8 semanas. Del orden de ${coma(N.ahorro_anual_central_eur / 1e6, 1)} M€ al año (rango ${coma(N.ahorro_anual_min_eur / 1e6, 1)}–${coma(N.ahorro_anual_max_eur / 1e6, 1)}), con supuestos de coste por unidad.`, options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Pero", options: { bold: true, breakLine: true } },
      { text: `el ${pct(N.pct_series_que_empeoran)} de las series empeora con E, y dos métodos que no requieren colaborar reducen más el error.`, options: {} },
    ], { x: 8.9, y: 1.8, w: 3.6, h: 4.5, fontSize: 14 });
    notas(s, "Para el negocio mido el error ponderado por volumen, porque el dinero sigue al " +
      "volumen. Pasar de una red por tienda a la federada personalizada reduce el error un 16,5 %: " +
      "unas 800.000 unidades en ocho semanas, que con supuestos de coste razonables son del orden " +
      "de 1,8 millones de euros al año para 53 tiendas. Pero esa cifra hay que leerla bien. Casi " +
      "la mitad de las series empeoran. Y, sobre todo, A no es lo mejor que un operador puede hacer " +
      "solo: una media móvil reduce algo más el error, y un LightGBM con sus propias tiendas lo " +
      "reduce casi un 29 %. Compartir datos con LightGBM solo añade un 2 % más. En este conjunto " +
      "de datos, el valor de colaborar es pequeño. (≈ 1 min 30 s)");
  }

  // -------------------------------------------------------------------------------------------
  // 14. Federado frente a clean rooms
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "Federado y clean room resuelven tareas distintas");
    const filas = [
      ["", "Data clean room", "Aprendizaje federado"],
      ["Para qué sirve", "Consultas sobre datos que ya existen: solapamiento de audiencias, medición de campañas", "Entrenar un modelo predictivo nuevo"],
      ["Qué se mueve", "Los datos se copian a un entorno común controlado", "Solo los parámetros; los datos se quedan en cada participante"],
      ["Tercero de confianza", "Necesario: alguien opera el entorno", "El coordinador no custodia datos y puede rotar"],
      ["Madurez", "Alta, con oferta comercial consolidada", "Menor, con marcos abiertos como Flower"],
    ].map((f, i) => f.map((t, j) => ({ text: t, options: {
      bold: i === 0 || j === 0, color: i === 0 ? C.background1 : C.text1,
      fill: { color: i === 0 ? (j === 2 ? C.accent1 : C.text2) : (j === 0 ? C.background2 : C.background1) },
    } })));
    s.addTable(filas, { x: MX, y: 1.55, w: ANCHO, colW: [2.6, 4.75, 4.78], fontSize: 15,
      border: { type: "solid", pt: 0.75, color: "DADDE1" }, valign: "middle", rowH: [0.5, 0.95, 0.8, 0.8, 0.8] });
    texto(s, "Para entrenar un modelo entre operadores que no ceden datos, el federado es la herramienta adecuada. Ninguno de los dos anonimiza por sí solo: los parámetros pueden filtrar información (AEPD y EDPS, 2025).",
      { x: MX, y: 5.65, w: ANCHO, h: 0.9, fontSize: 15 });
    notas(s, "La cuarta pregunta es por qué federado y no un clean room, que es lo que más se usa " +
      "hoy para colaborar sin intercambiar datos. La diferencia es la tarea. Un clean room está " +
      "pensado para consultar datos que ya existen, como el solapamiento de dos audiencias, y " +
      "exige depositarlos en un entorno operado por un tercero. Entrenar un modelo requiere muchas " +
      "pasadas sobre los datos de todos; el federado lo hace sin moverlos. No los presento como " +
      "rivales, y ninguno anonimiza por sí solo, como advierten la AEPD y el supervisor europeo. " +
      "(≈ 45 s)");
  }

  // -------------------------------------------------------------------------------------------
  // 15. Respuestas
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "Respuesta a las cinco preguntas");
    const rq = [
      ["RQ1", C.accent1, "Sí, si se personaliza: supera al local y, con la red adecuada a cada condición, iguala al centralizado. La ventaja sobre el local es pequeña serie a serie y clara en volumen."],
      ["RQ2", C.accent1, "No. Supera a los métodos ingenuos y al ETS, pero la media móvil y LightGBM son mejores, y LightGBM ni siquiera necesita colaborar."],
      ["RQ3", C.accent3, `Frente a una red local, ${pct(N.mejora_relativa_agregada)} menos de error, del orden de ${coma(N.ahorro_anual_central_eur / 1e6, 1)} M€ al año (0,95–2,34 según la semilla). Frente a la mejor opción sin colaborar, ningún ahorro.`],
      ["RQ4", C.accent3, "Porque la tarea es entrenar un modelo, no consultar datos existentes."],
      ["RQ5", C.accent4, "Abierta: privacidad diferencial y agregación segura son el siguiente paso."],
    ];
    rq.forEach(([id, col, t], i) => {
      const y = 1.5 + i * 1.04;
      s.addText(id, { isTextBox: true, x: MX, y, w: 0.9, h: 0.9, fontSize: 20, bold: true,
        color: col, valign: "top", margin: 0 });
      texto(s, t, { x: MX + 1.0, y: y + 0.02, w: ANCHO - 1.0, h: 0.95, fontSize: 16 });
    });
    notas(s, "En resumen. RQ1: el federado necesita personalización; con ella supera al local, " +
      "aunque por poco serie a serie, y queda a la altura del centralizado cuando cada uno usa su " +
      "mejor red. RQ2: no supera " +
      "a la media móvil ni a LightGBM. RQ3: frente a una red local ahorra del orden de 1,8 " +
      "millones al año, pero frente a lo mejor que un operador puede hacer solo, no ahorra. RQ4: " +
      "federado, porque la tarea es entrenar un modelo. RQ5 queda abierta. (≈ 1 min)");
  }

  // -------------------------------------------------------------------------------------------
  // 16. Qué me llevo, limitaciones y siguientes pasos
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "CONTENIDO" });
    titulo(s, "Limitaciones y siguientes pasos");
    panel(s, MX, 1.55, 5.95, 4.6);
    texto(s, [
      { text: "Limitaciones", options: { bold: true, breakLine: true } },
      { text: "Los silos son formatos de una misma cadena, no competidores reales: su heterogeneidad es menor.", options: { bullet: true, breakLine: true } },
      { text: "Un único corte temporal de 8 semanas, en verano, y cinco semillas.", options: { bullet: true, breakLine: true } },
      { text: "La red ajustada se buscó sobre la condición C, que sale favorecida.", options: { bullet: true, breakLine: true } },
      { text: "La simulación usa una validación y una normalización comunes a los tres silos.", options: { bullet: true, breakLine: true } },
      { text: "Sin garantías formales de privacidad.", options: { bullet: true } },
    ], { x: MX + 0.3, y: 1.8, w: 5.4, h: 4.5, fontSize: 15, paraSpaceAfter: 10 });
    panel(s, 6.78, 1.55, 5.95, 4.6);
    texto(s, [
      { text: "Siguientes pasos", options: { bold: true, breakLine: true } },
      { text: "Federar modelos de árboles, que son los más precisos aquí.", options: { bullet: true, breakLine: true } },
      { text: "Embeddings de tienda locales, fuera de la agregación.", options: { bullet: true, breakLine: true } },
      { text: "Búsqueda de arquitectura por condición.", options: { bullet: true, breakLine: true } },
      { text: "Elegir por serie, en validación, entre el modelo federado y el local.", options: { bullet: true, breakLine: true } },
      { text: "Privacidad diferencial y agregación segura (RQ5).", options: { bullet: true, breakLine: true } },
      { text: "Datos de operadores realmente distintos.", options: { bullet: true } },
    ], { x: 7.08, y: 1.8, w: 5.4, h: 4.5, fontSize: 15, paraSpaceAfter: 10 });
    notas(s, "La limitación principal es que los silos son tres formatos de una misma cadena. Es " +
      "lo habitual en el campo, porque no hay datos públicos de cadenas competidoras, pero su " +
      "heterogeneidad es menor que la que habría entre empresas distintas. Además, evalúo en un " +
      "solo corte de ocho semanas, con cinco semillas, y la red ajustada se buscó sobre el " +
      "centralizado, que por tanto sale favorecido. La simulación usa una validación común que entre competidores " +
      "habría que federar también. Como siguientes pasos, el más prometedor es federar modelos de " +
      "árboles, que aquí son los mejores; después, sacar los embeddings de tienda de la " +
      "agregación, elegir modelo serie a serie y añadir privacidad diferencial. (≈ 1 min)");
  }

  // -------------------------------------------------------------------------------------------
  // 17. Cierre
  // -------------------------------------------------------------------------------------------
  {
    const s = pres.addSlide({ masterName: "OSCURA" });
    s.addText("Gracias", { isTextBox: true, x: MX, y: 2.0, w: 10, h: 1.2, fontSize: 48,
      bold: true, color: C.background1, margin: 0 });
    texto(s, "Quedo a disposición del tribunal para sus preguntas.", { x: MX, y: 3.3, w: 10,
      h: 0.6, fontSize: 20, color: "C9D3DD" });
    texto(s, [
      { text: "Alessandro Flammia", options: { bold: true, breakLine: true } },
      { text: "Proyecto Fin de Máster  ·  MADI, Tecnun  ·  Tutora: Idoia Ochoa" },
    ], { x: MX, y: 5.6, w: 10, h: 0.8, fontSize: 15, color: C.background1 });
    notas(s, "Muchas gracias. Quedo a disposición del tribunal.");
  }

  // ===========================================================================================
  // Respaldo
  // ===========================================================================================
  {
    const s = pres.addSlide({ masterName: "RESPALDO" });
    titulo(s, "Configuración de entrenamiento");
    const filas = [
      ["Condición", "Configuración"],
      ["A, B y C", "Adam, tasa 10⁻³, lotes de 256, hasta 150 épocas con parada temprana (paciencia 15). Pérdida de Huber. Semilla 42."],
      ["D · FedAvg", "15 rondas, 2 épocas locales, los tres silos en cada ronda, promedio ponderado por filas. Mejor ronda (3.ª) por la pérdida de validación."],
      ["D · FedProx", "Igual, con término proximal μ = 0,01. Peor que FedAvg con la red original; empate en validación con la ajustada."],
      ["E", "Ajuste fino por tienda desde D: tasa 5·10⁻⁴, hasta 50 épocas, paciencia 10, todas las capas."],
      ["LightGBM", "Pérdida L1, tasa 0,05, 31 hojas, 5 observaciones mínimas por hoja, L2 = 2; 3.691 árboles por parada temprana. Búsqueda de 25 candidatos en validación."],
    ].map((f, i) => f.map((t, j) => ({ text: t, options: { bold: i === 0 || j === 0,
      color: i === 0 ? C.background1 : C.text1, fill: { color: i === 0 ? C.text2 : C.background1 } } })));
    s.addTable(filas, { x: MX, y: 1.5, w: ANCHO, colW: [2.2, 9.93], fontSize: 14, valign: "middle",
      border: { type: "solid", pt: 0.75, color: "DADDE1" }, rowH: [0.45, 0.75, 0.75, 0.6, 0.6, 0.85] });
    notas(s, "Respaldo: hiperparámetros de cada condición.");
  }

  {
    const s = pres.addSlide({ masterName: "RESPALDO" });
    titulo(s, "Variabilidad entre semillas");
    const P = D.semillas_pareado;
    const claves = Object.keys(P).sort((a, b) => Number(b === "42") - Number(a === "42") || Number(a) - Number(b));
    const filas = [["Semilla", "A · Local", "E · Fed. + person.", "E gana en", "p", "Error en volumen"]].concat(
      claves.map((k) => [k === "42" ? "42 (principal)" : k, coma(P[k].mediana_A), coma(P[k].mediana_E),
        miles(P[k].gana_E), coma(P[k].p, P[k].p < 0.1 ? 3 : 2), "−" + pct(1 - P[k].volumen_E / P[k].volumen_A)]))
      .map((f, i) => f.map((t) => ({ text: t, options: { bold: i === 0,
        color: i === 0 ? C.background1 : C.text1, fill: { color: i === 0 ? C.text2 : C.background1 } } })));
    s.addTable(filas, { x: MX, y: 1.5, w: ANCHO, colW: [2.2, 1.9, 2.4, 1.8, 1.5, 2.33], fontSize: 15,
      valign: "middle", align: "center", border: { type: "solid", pt: 0.75, color: "DADDE1" }, rowH: 0.5 });
    texto(s, [
      { text: "La mediana de E es menor en las cinco repeticiones, y en volumen E reduce el error en todas.", options: { breakLine: true } },
      { text: "Serie a serie, la ventaja solo es significativa en dos de cinco: el efecto es real en agregado, no en la serie típica.", options: { breakLine: true } },
      { text: "E parte siempre del mismo modelo D; solo cambia la semilla del ajuste fino.", options: { color: C.accent6 } },
    ], { x: MX, y: 4.75, w: ANCHO, h: 1.7, fontSize: 15, paraSpaceAfter: 6 });
    notas(s, "Respaldo: repetí A y E con cinco semillas. La mediana de E siempre es menor y el error " +
      "en volumen también, entre un 9 y un 20 % menos. Pero el contraste serie a serie solo es " +
      "significativo en dos de las cinco. Por eso digo que la ventaja frente al local es pequeña.");
  }

  {
    const s = pres.addSlide({ masterName: "RESPALDO" });
    titulo(s, "Convergencia del entrenamiento federado");
    s.addImage({ path: require("path").join(__dirname, "..", "..", "memoria", "figuras",
      "resultados_convergencia_federada.png"), x: MX, y: 1.45, w: 7.6, h: 4.1 });
    texto(s, [
      { text: "El grueso del aprendizaje ocurre en 2–3 rondas: el coste de comunicación es bajo.", options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Con más épocas locales por ronda, cada silo se aleja más del modelo común entre sincronizaciones (deriva de cliente) y el promedio empeora.", options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Configuraciones con la red ajustada (128/64, tasa 0,002).", options: { color: C.accent6 } },
    ], { x: 8.5, y: 1.6, w: 4.23, h: 4.6, fontSize: 15 });
    notas(s, "Respaldo: convergencia por ronda.");
  }

  {
    const s = pres.addSlide({ masterName: "RESPALDO" });
    titulo(s, "Ajuste de hiperparámetros y corrección del sesgo logarítmico");
    texto(s, [
      { text: "Búsqueda de arquitectura", options: { bold: true, breakLine: true } },
      { text: "13 candidatos sobre la condición C, seleccionados por WMAPE agregado en validación: 0,188 → 0,109 con una red de 128/64 neuronas, tasa 0,002 y dropout 0,1.", options: { breakLine: true } },
      { text: "En D, elegida por validación la configuración FedAvg con una época local: 0,1507 → 0,1429 en prueba.", options: { breakLine: true } },
      { text: "En E no mejoró: el ajuste fino con la red más ancha sobreajusta con los datos de una sola tienda (0,1446 frente a 0,1379). A también empeora; B y C mejoran mucho.", options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Corrección de Duan (smearing)", options: { bold: true, breakLine: true } },
      { text: "Factor por tienda entre 1,10 y 7,41 (mediana 1,87): la media de exp(residuo) la dominan los picos no previstos. El WMAPE pasó de 0,145 a 0,888 y se descartó." },
    ], { x: MX, y: 1.55, w: ANCHO, h: 5, fontSize: 16 });
    notas(s, "Respaldo: tuning y Duan.");
  }

  {
    const s = pres.addSlide({ masterName: "RESPALDO" });
    titulo(s, "Qué cambiaría entre competidores reales");
    const items = [
      ["Validación conjunta", "La mejor ronda se elige con filas de los tres silos. Entre empresas: evaluación federada, cada silo calcula su pérdida."],
      ["Normalización", "Medias y desviaciones calculadas con todas las tiendas. Entre empresas: estadísticos propios o agregados acordados."],
      ["Catálogo de tiendas", "La tabla de embeddings numera las 54 tiendas. Con embeddings locales, este supuesto desaparece."],
      ["Privacidad", "Los parámetros pueden filtrar información. Faltan privacidad diferencial y agregación segura."],
    ];
    items.forEach(([t, d], i) => {
      const y = 1.55 + i * 1.22;
      panel(s, MX, y, ANCHO, 1.05);
      texto(s, t, { x: MX + 0.3, y: y + 0.15, w: 3.0, h: 0.8, fontSize: 16, bold: true });
      texto(s, d, { x: MX + 3.4, y: y + 0.15, w: ANCHO - 3.7, h: 0.8, fontSize: 15 });
    });
    notas(s, "Respaldo: supuestos de la simulación que no se sostendrían entre competidores.");
  }

  {
    const s = pres.addSlide({ masterName: "RESPALDO" });
    titulo(s, "Modelo económico");
    texto(s, [
      { text: "Parte física, sin supuestos", options: { bold: true, breakLine: true } },
      { text: `Error en unidades de A menos el de E, sobre ${miles(N.n_series)} series: ${miles(N.unidades_evitadas_test)} unidades en 8 semanas.`, options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Parte monetaria, con supuestos", options: { bold: true, breakLine: true } },
      { text: "Coste por unidad = ½·[v(1−m) + v·m] = v/2: con el reparto neutral entre merma y rotura, el margen se cancela.", options: { breakLine: true } },
      { text: "Se recorren el valor unitario v (1–3 €) y la fracción del error que genera coste (20–50 %). Anualización ×52/8.", options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Supuestos que conviene recordar", options: { bold: true, breakLine: true } },
      { text: "Las 8 semanas son de verano; el coste se supone lineal en el error; algunas familias se venden a peso." },
    ], { x: MX, y: 1.55, w: 7.6, h: 5, fontSize: 15 });
    cifra(s, 8.7, 1.7, 4, coma(N.ahorro_anual_min_eur / 1e6, 2) + " M€", "escenario más prudente");
    cifra(s, 8.7, 3.3, 4, coma(N.ahorro_anual_central_eur / 1e6, 2) + " M€", "escenario central (v = 2 €, 35 %)", C.accent3);
    cifra(s, 8.7, 4.9, 4, coma(N.ahorro_anual_max_eur / 1e6, 2) + " M€", "escenario más favorable");
    notas(s, "Respaldo: cómo se pasa de unidades a euros, y por qué el margen no influye.");
  }

  {
    const s = pres.addSlide({ masterName: "RESPALDO" });
    titulo(s, "Un error de datos encontrado y corregido: el hueco de Navidad");
    texto(s, [
      { text: "El 25 de diciembre no hay ninguna fila en el histórico: las tiendas cierran y no se registra ni una venta cero.", options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Los retardos se calculaban desplazando filas, no fechas. El hueco desalineaba todos los retardos posteriores a cada Navidad en 1.749 de las 1.782 series.", options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "Solución: reindexar cada serie sobre un calendario semanal completo antes de calcular retardos, y una prueba automática que impide que vuelva a ocurrir." },
    ], { x: MX, y: 1.6, w: 7.4, h: 4.8, fontSize: 16 });
    cifra(s, 8.7, 2.0, 4, "1.749", "series afectadas de 1.782", C.accent2);
    cifra(s, 8.7, 3.8, 4, "74", "pruebas automáticas en integración continua");
    notas(s, "Respaldo: ejemplo de por qué validé los supuestos sobre los datos.");
  }

  {
    const s = pres.addSlide({ masterName: "RESPALDO" });
    titulo(s, "Reproducibilidad");
    const items = [
      ["DVC", "El conjunto de datos se regenera desde los ficheros crudos con un comando; se verificó que reproduce las cifras exactas."],
      ["Hydra", "Configuración de los experimentos fuera del código."],
      ["Integración continua", "Análisis estático y 74 pruebas en cada cambio de la rama principal."],
      ["Cuaderno de laboratorio", "Cada experimento con método, comandos y cifras; las correcciones se añaden como entradas nuevas."],
      ["Docker y Streamlit", "Entorno reproducible y un cuadro de mando que lee los mismos ficheros de resultados."],
    ];
    items.forEach(([t, d], i) => {
      const y = 1.55 + i * 0.98;
      ficha(s, MX, y + 0.12, String(i + 1), C.accent6, 0.45);
      texto(s, t, { x: MX + 0.7, y: y + 0.13, w: 3.0, h: 0.6, fontSize: 16, bold: true });
      texto(s, d, { x: MX + 3.8, y: y + 0.13, w: ANCHO - 3.8, h: 0.8, fontSize: 15 });
    });
    notas(s, "Respaldo: cómo se garantiza que las cifras son reproducibles.");
  }
};
