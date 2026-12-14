// construir.js — genera la presentación de defensa (defensa.pptx).
//
// Las cifras se leen de datos.json, que produce datos_presentacion.py a partir de reports/.
// Uso (desde presentacion/defensa/):
//   ../../.venv/Scripts/python.exe datos_presentacion.py   (desde la raíz del repo, ver el script)
//   node construir.js
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const D = JSON.parse(fs.readFileSync(path.join(__dirname, "datos.json"), "utf8"));

// ---------------------------------------------------------------------------------------------
// Tema y paleta: la misma de las figuras de la memoria (azul = federado, naranja = mejor no
// federado, aqua = negocio), sobre tinta casi negra y un azul marino para portada y cierre.
// ---------------------------------------------------------------------------------------------
const THEME = {
  name: "TFM federado",
  headFontFace: "Calibri",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B1F24", lt1: "FFFFFF", dk2: "13293D", lt2: "F2F4F6",
    accent1: "2A78D6", accent2: "EB6834", accent3: "1BAF7A", accent4: "8A8A85",
    accent5: "EDA100", accent6: "5B6770", hlink: "2A78D6", folHlink: "5B6770",
  },
};
const HEX = {
  tinta: "1B1F24", marino: "13293D", panel: "F2F4F6", azul: "2A78D6", naranja: "EB6834",
  aqua: "1BAF7A", gris: "8A8A85", pizarra: "5B6770", blanco: "FFFFFF", rejilla: "DADDE1",
  azulClaro: "D6E6F8", naranjaClaro: "FBE1D6",
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13,333 × 7,5 pulgadas
pres.author = "Alessandro Flammia";
pres.title = "Aprendizaje federado para la previsión de demanda en retail";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// Todo el texto se marca en castellano (pptxgenjs lo marca en inglés por defecto, y PowerPoint
// subrayaría como faltas todas las palabras al editar).
{
  const original = pres.addSlide.bind(pres);
  pres.addSlide = (o) => {
    const s = original(o);
    const addText = s.addText.bind(s);
    s.addText = (t, opt) => addText(t, Object.assign({ lang: "es-ES" }, opt));
    return s;
  };
}

// Depuración: SOLO=1,3 genera solo esas diapositivas (las demás van a una presentación desechable).
const SOLO = process.env.SOLO ? process.env.SOLO.split(",").map(Number) : null;
if (SOLO) {
  const real = pres.addSlide.bind(pres);
  const desechable = new pptxgen();
  let i = 0;
  pres.addSlide = (o) => (SOLO.includes(++i) ? real(o) : desechable.addSlide());
}

const W = 13.333;
const MX = 0.6; // margen lateral
const ANCHO = W - 2 * MX;

// --- Formato numérico en castellano -----------------------------------------------------------
const coma = (x, dec = 4) => x.toFixed(dec).replace(".", ",");
const pct = (x, dec = 1) => (x * 100).toFixed(dec).replace(".", ",") + " %";
const miles = (x) => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const M = D.medianas_test;
const V = D.wmape_volumen;
const N = D.negocio;
const contraste = (a, b) => D.contrastes.find((c) => c.metodo_a === a && c.metodo_b === b);

// ---------------------------------------------------------------------------------------------
// Layouts
// ---------------------------------------------------------------------------------------------
const PIE = "Aprendizaje federado para la previsión de demanda  ·  TFM MADI, Tecnun";

pres.defineSlideMaster({
  title: "CONTENIDO",
  background: { color: C.background1 },
  margin: [0.4, MX, 0.6, MX],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: MX, y: 0.42, w: ANCHO, h: 0.9,
        fontSize: 28, bold: true, color: C.text1, valign: "top", align: "left", margin: 0 },
      text: "" } },
    { text: { text: PIE, options: { x: MX, y: 7.02, w: 9, h: 0.3, fontSize: 10,
        color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: W - MX - 0.6, y: 7.02, w: 0.6, h: 0.3, fontSize: 10, color: C.accent6,
    align: "right", margin: 0 },
});

pres.defineSlideMaster({
  title: "RESPALDO",
  background: { color: C.background1 },
  margin: [0.4, MX, 0.6, MX],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: MX, y: 0.42, w: ANCHO, h: 0.9,
        fontSize: 28, bold: true, color: C.text1, valign: "top", align: "left", margin: 0 },
      text: "" } },
    { text: { text: "Material de respaldo  ·  " + PIE, options: { x: MX, y: 7.02, w: 10, h: 0.3,
        fontSize: 10, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: W - MX - 0.6, y: 7.02, w: 0.6, h: 0.3, fontSize: 10, color: C.accent6,
    align: "right", margin: 0 },
});

pres.defineSlideMaster({
  title: "OSCURA",
  background: { color: C.text2 },
  objects: [],
});

// ---------------------------------------------------------------------------------------------
// Piezas reutilizables
// ---------------------------------------------------------------------------------------------
function titulo(s, texto) {
  s.addText(texto, { placeholder: "title" });
}

function texto(s, t, o) {
  s.addText(t, Object.assign({ isTextBox: true, fontSize: 16, color: C.text1, margin: 0,
    valign: "top", paraSpaceAfter: 6 }, o));
}

// Ficha circular con la letra de una condición: el motivo visual de toda la presentación.
function ficha(s, x, y, letra, color, d = 0.5) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color }, line: { type: "none" },
    objectName: "ficha " + letra });
  s.addText(letra, { isTextBox: true, x, y, w: d, h: d, fontSize: d >= 0.5 ? 16 : 12, bold: true,
    color: C.background1, align: "center", valign: "middle", margin: 0 });
}

function panel(s, x, y, w, h, color = C.background2) {
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color }, line: { color, width: 0 } });
}

// Cifra destacada con su rótulo debajo.
function cifra(s, x, y, w, valor, rotulo, color = C.text1) {
  s.addText(valor, { isTextBox: true, x, y, w, h: 0.75, fontSize: 40, bold: true, color,
    margin: 0, valign: "bottom" });
  s.addText(rotulo, { isTextBox: true, x, y: y + 0.8, w, h: 0.6, fontSize: 13, color: C.accent6,
    margin: 0, valign: "top" });
}

const EJES = {
  catAxisLabelColor: HEX.pizarra, valAxisLabelColor: HEX.pizarra, catAxisLabelFontSize: 13,
  valAxisLabelFontSize: 11, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
  dataLabelFontFace: "+mn-lt", dataLabelFontSize: 12, dataLabelColor: HEX.tinta,
  valGridLine: { color: HEX.rejilla, size: 0.75 }, catGridLine: { style: "none" },
  showLegend: false, catAxisLineShow: false, valAxisLineShow: false,
};

// Barras de una serie con un color por barra.
function barras(s, etiquetas, valores, colores, o) {
  s.addChart(pres.charts.BAR, [{ name: "WMAPE", labels: etiquetas, values: valores }],
    Object.assign({}, EJES, {
      barDir: "bar", chartColors: colores, showValue: true, dataLabelPosition: "outEnd",
      dataLabelFormatCode: "0.000", valAxisLabelFormatCode: "0.00", barGapWidthPct: 45,
      valAxisMinVal: 0, catAxisOrientation: "maxMin",
    }, o));
}

function notas(s, t) {
  s.addNotes(t);
}

// Gráfico de barras horizontales dibujado con formas. No se usa addChart porque PowerPoint
// formatea las etiquetas de los gráficos nativos con punto decimal en este equipo, y en una
// defensa en castellano las cifras deben llevar coma; las formas siguen siendo editables.
//   filas: [{ etq, val, color, txt, negrita }]
function barrasH(s, { x, y, w, h, filas, max, anchoEtq = 2.9, fs = 14, anchoValor = 1.0 }) {
  const fila = h / filas.length;
  const alto = Math.min(fila * 0.62, 0.42);
  const x0 = x + anchoEtq + 0.15;
  const ancho = w - anchoEtq - 0.15 - anchoValor;
  filas.forEach((f, i) => {
    const yc = y + i * fila + fila / 2;
    s.addText(f.etq, { isTextBox: true, x, y: yc - fila / 2, w: anchoEtq, h: fila, fontSize: fs,
      align: "right", valign: "middle", margin: 0, color: C.text1, bold: !!f.negrita });
    const largo = Math.max(ancho * f.val / max, 0.02);
    s.addShape(pres.shapes.RECTANGLE, { x: x0, y: yc - alto / 2, w: largo, h: alto,
      fill: { color: f.color }, line: { type: "none" }, objectName: "barra " + f.etq });
    s.addText(f.txt, { isTextBox: true, x: x0 + largo + 0.08, y: yc - fila / 2, w: anchoValor,
      h: fila, fontSize: fs - 1, valign: "middle", margin: 0, color: C.text1,
      bold: !!f.negrita });
  });
}

// Columnas verticales con formas (mismo motivo que barrasH).
function columnas(s, { x, y, w, h, cols, max, fs = 14 }) {
  const ancho = w / cols.length;
  const base = y + h - 0.45;
  cols.forEach((c, i) => {
    const alto = (h - 0.95) * c.val / max;
    const xc = x + i * ancho;
    s.addShape(pres.shapes.RECTANGLE, { x: xc + ancho * 0.2, y: base - alto, w: ancho * 0.6,
      h: alto, fill: { color: c.color }, line: { type: "none" }, objectName: "columna " + c.etq });
    s.addText(c.txt, { isTextBox: true, x: xc, y: base - alto - 0.42, w: ancho, h: 0.38,
      fontSize: fs, bold: true, align: "center", valign: "bottom", margin: 0, color: C.text1 });
    s.addText(c.etq, { isTextBox: true, x: xc, y: base + 0.07, w: ancho, h: 0.38, fontSize: fs - 1,
      align: "center", valign: "top", margin: 0, color: C.accent6 });
  });
  s.addShape(pres.shapes.LINE, { x, y: base, w, h: 0.001, line: { color: C.accent4, width: 1 } });
}

// ---------------------------------------------------------------------------------------------
// 1. Portada
// ---------------------------------------------------------------------------------------------
{
  const s = pres.addSlide({ masterName: "OSCURA" });
  texto(s, "Trabajo Fin de Máster  ·  Máster en Análisis de Datos en Ingeniería  ·  Tecnun, Universidad de Navarra",
    { x: MX, y: 0.7, w: ANCHO, h: 0.4, fontSize: 14, color: "C9D3DD" });
  s.addText("Aprendizaje federado para la previsión de demanda en retail", { isTextBox: true,
    x: MX, y: 1.9, w: 10.5, h: 1.9, fontSize: 40, bold: true, color: C.background1, margin: 0,
    valign: "top" });
  texto(s, "Evaluación frente a modelos locales, centralizados y convencionales",
    { x: MX, y: 3.85, w: 10.5, h: 0.5, fontSize: 20, color: "C9D3DD" });
  // las cinco fichas, como anticipo de las cinco condiciones
  ["A", "B", "C", "D", "E"].forEach((l, i) => ficha(s, MX + i * 0.62, 4.75, l,
    i >= 3 ? C.accent1 : C.accent6, 0.46));
  texto(s, [
    { text: "Alessandro Flammia", options: { bold: true, breakLine: true } },
    { text: "Tutora: Idoia Ochoa" },
  ], { x: MX, y: 5.8, w: 6, h: 0.8, fontSize: 16, color: C.background1 });
  texto(s, "Defensa, 15 de enero de 2027", { x: W - MX - 5, y: 6.1, w: 5, h: 0.4, fontSize: 14,
    color: "C9D3DD", align: "right" });
  notas(s, "Buenos días. Voy a presentar mi Trabajo Fin de Máster, dirigido por Idoia Ochoa. " +
    "La pregunta de fondo es sencilla: si varios supermercados no pueden compartir sus datos de " +
    "ventas, ¿les sirve el aprendizaje federado para prever mejor la demanda? Lo he evaluado con " +
    "datos reales, comparándolo con lo que cada uno podría hacer por su cuenta y con los métodos " +
    "que ya se usan en el sector. (≈ 30 s)");
}

// ---------------------------------------------------------------------------------------------
// 2. El problema
// ---------------------------------------------------------------------------------------------
{
  const s = pres.addSlide({ masterName: "CONTENIDO" });
  titulo(s, "Los datos que mejorarían la previsión están repartidos entre competidores");
  texto(s, [
    { text: "Más datos, mejor modelo", options: { bold: true, breakLine: true } },
    { text: "Con más tiendas e historial se aprenden mejor la estacionalidad, el efecto de las promociones y los festivos.", options: { breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "Pero esos datos no se comparten", options: { bold: true, breakLine: true } },
    { text: "Las ventas por tienda y producto revelan surtido, precios y respuesta a promociones. Entre competidores no se ceden, y el marco europeo exige minimizar datos.", options: { breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "Cada operador entrena solo", options: { bold: true, breakLine: true } },
    { text: "Con una fracción de la información que existe sobre el mismo problema." },
  ], { x: MX, y: 1.6, w: 5.6, h: 4.9, fontSize: 16 });

  // Diagrama: tres operadores, un repositorio común inalcanzable
  const xs = [7.0, 9.05, 11.1];
  ["Operador 1", "Operador 2", "Operador 3"].forEach((n, i) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: xs[i], y: 1.9, w: 1.65, h: 0.95,
      rectRadius: 0.08, fill: { color: C.background2 }, line: { color: C.accent4, width: 1 } });
    s.addText([{ text: n, options: { bold: true, breakLine: true } },
      { text: "sus ventas", options: { fontSize: 12, color: C.accent6 } }],
    { isTextBox: true, x: xs[i], y: 1.9, w: 1.65, h: 0.95, fontSize: 14, align: "center",
      valign: "middle", margin: 0, color: C.text1 });
    // Flecha del operador al repositorio. Una línea no admite anchura negativa (corrompe el
    // fichero): se dibuja desde la x menor y se voltea cuando apunta hacia la izquierda.
    const x0 = xs[i] + 0.82, x1 = 9.87;
    s.addShape(pres.shapes.LINE, { x: Math.min(x0, x1), y: 2.85, w: Math.max(Math.abs(x1 - x0), 0.01),
      h: 1.85, line: { color: C.accent4, width: 1.25, dashType: "dash", endArrowType: "triangle" },
      flipH: x0 > x1 });
    s.addText("✕", { isTextBox: true, x: (xs[i] + 0.82 + 9.87) / 2 - 0.2, y: 3.5, w: 0.4,
      h: 0.4, fontSize: 22, bold: true, color: C.accent2, align: "center", valign: "middle",
      margin: 0 });
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.4, y: 4.7, w: 2.95, h: 0.95, rectRadius: 0.08,
    fill: { color: C.background1 }, line: { color: C.accent4, width: 1, dashType: "dash" } });
  s.addText([{ text: "Modelo conjunto", options: { bold: true, breakLine: true } },
    { text: "con los datos de todos", options: { fontSize: 12, color: C.accent6 } }],
  { isTextBox: true, x: 8.4, y: 4.7, w: 2.95, h: 0.95, fontSize: 14, align: "center",
    valign: "middle", margin: 0, color: C.text1 });
  texto(s, "¿Se puede entrenar un modelo conjunto sin que nadie ceda sus datos?",
    { x: 6.9, y: 5.95, w: 5.85, h: 0.6, fontSize: 16, bold: true, color: C.accent1 });
  notas(s, "La previsión de demanda mejora con más datos: un modelo que ve muchas tiendas aprende " +
    "patrones que en una sola tienda quedan tapados por el ruido. El problema es que esos datos " +
    "están repartidos entre empresas que compiten, y ninguna va a ceder sus ventas por tienda y " +
    "producto. Así que cada una entrena con lo suyo. La pregunta del trabajo es si se puede " +
    "construir un modelo conjunto sin que nadie entregue sus datos. (≈ 1 min)");
}

// ---------------------------------------------------------------------------------------------
// 3. Aprendizaje federado
// ---------------------------------------------------------------------------------------------
{
  const s = pres.addSlide({ masterName: "CONTENIDO" });
  titulo(s, "El aprendizaje federado mueve el modelo, no los datos");
  // Coordinador y silos
  const silo = (x, n, t) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.55, w: 2.1, h: 1.0, rectRadius: 0.08,
      fill: { color: C.background2 }, line: { color: C.accent4, width: 1 } });
    s.addText([{ text: n, options: { bold: true, breakLine: true } },
      { text: t, options: { fontSize: 12, color: C.accent6 } }], { isTextBox: true, x, y: 4.55,
      w: 2.1, h: 1.0, fontSize: 15, align: "center", valign: "middle", margin: 0,
      color: C.text1 });
  };
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 2.75, y: 1.75, w: 2.6, h: 1.0, rectRadius: 0.08,
    fill: { color: C.accent1 }, line: { color: C.accent1, width: 1 } });
  s.addText([{ text: "Coordinador", options: { bold: true, breakLine: true } },
    { text: "promedia los pesos", options: { fontSize: 12 } }], { isTextBox: true, x: 2.75,
    y: 1.75, w: 2.6, h: 1.0, fontSize: 15, align: "center", valign: "middle", margin: 0,
    color: C.background1 });
  silo(MX, "Silo Grande", "9 tiendas");
  silo(2.95, "Silo Mediano", "26 tiendas");
  silo(5.3, "Silo Pequeño", "19 tiendas");
  [MX + 1.05, 4.0, 6.35].forEach((xc) => {
    s.addShape(pres.shapes.LINE, { x: Math.min(xc, 4.05), y: 2.75, w: Math.abs(4.05 - xc) || 0.001,
      h: 1.8, line: { color: C.accent1, width: 1.5, beginArrowType: "triangle",
        endArrowType: "triangle" }, flipH: xc < 4.05 });
  });
  texto(s, "los datos de entrenamiento no salen de cada silo", { x: MX, y: 5.7, w: 6.8, h: 0.4,
    fontSize: 13, color: C.accent6, align: "center", italic: true });

  // Pasos de una ronda
  const pasos = [
    ["1", "El coordinador envía el modelo global a los tres silos."],
    ["2", "Cada silo entrena unas pocas épocas con sus propios datos."],
    ["3", "Cada silo devuelve solo los pesos resultantes."],
    ["4", "El coordinador los promedia, ponderando por el número de filas de cada silo, y repite."],
  ];
  pasos.forEach(([n, t], i) => {
    const y = 1.75 + i * 0.95;
    ficha(s, 8.0, y, n, C.accent1, 0.45);
    texto(s, t, { x: 8.65, y: y + 0.02, w: 4.1, h: 0.85, fontSize: 15 });
  });
  texto(s, "FedAvg (McMahan et al., 2017), en el escenario entre organizaciones (cross-silo)",
    { x: 8.0, y: 5.7, w: 4.75, h: 0.6, fontSize: 12, color: C.accent6 });
  notas(s, "El aprendizaje federado invierte el flujo. En vez de llevar los datos al modelo, se " +
    "lleva el modelo a los datos. En cada ronda el coordinador envía el modelo, cada participante " +
    "lo entrena un poco con sus datos y devuelve solo los pesos, y el coordinador los promedia. " +
    "Aquí los participantes son tres silos, que hacen el papel de tres operadores. Es el " +
    "escenario cross-silo: pocos participantes, cada uno con muchos datos. (≈ 1 min)");
}

// ---------------------------------------------------------------------------------------------
// 4. Preguntas de investigación
// ---------------------------------------------------------------------------------------------
{
  const s = pres.addSlide({ masterName: "CONTENIDO" });
  titulo(s, "Cinco preguntas, sin presuponer que el federado sea mejor");
  const rq = [
    ["RQ1", "Técnica", "¿Predice el federado mejor que el modelo local de cada tienda, y se acerca al centralizado?", C.accent1],
    ["RQ2", "Técnica", "¿Supera a los métodos convencionales: ingenuos, suavizado exponencial y LightGBM?", C.accent1],
    ["RQ3", "Negocio", "¿Cuánto vale la mejora, en unidades de error evitadas y en euros?", C.accent3],
    ["RQ4", "Negocio", "¿Por qué federado y no un data clean room?", C.accent3],
    ["RQ5", "Ampliación", "¿Cuánta precisión costaría añadir privacidad diferencial? No se aborda: queda como línea futura.", C.accent4],
  ];
  rq.forEach(([id, tipo, q, color], i) => {
    const y = 1.6 + i * 1.02;
    panel(s, MX, y, ANCHO, 0.86);
    s.addText(id, { isTextBox: true, x: MX + 0.25, y, w: 0.9, h: 0.86, fontSize: 20, bold: true,
      color, valign: "middle", margin: 0 });
    s.addText(tipo, { isTextBox: true, x: MX + 1.2, y, w: 1.5, h: 0.86, fontSize: 13,
      color: C.accent6, valign: "middle", margin: 0 });
    s.addText(q, { isTextBox: true, x: MX + 2.75, y, w: ANCHO - 3.0, h: 0.86, fontSize: 16,
      color: C.text1, valign: "middle", margin: 0 });
  });
  notas(s, "El trabajo se organiza en cinco preguntas. Dos técnicas: si el federado mejora al " +
    "modelo local y se acerca al centralizado, y si supera a los métodos que ya se usan. Dos de " +
    "negocio: cuánto vale la mejora y por qué federado en lugar de un clean room. La quinta, sobre " +
    "privacidad diferencial, queda fuera del alcance experimental. Las formulé sin dar por hecho " +
    "que el federado fuera a ganar, y como se verá en varios casos no gana. (≈ 1 min)");
}

// ---------------------------------------------------------------------------------------------
// 5. Datos y silos
// ---------------------------------------------------------------------------------------------
{
  const s = pres.addSlide({ masterName: "CONTENIDO" });
  titulo(s, "Datos reales de 54 tiendas, en tres silos que difieren sobre todo en escala");
  cifra(s, MX, 1.5, 2.2, "54", "tiendas de Corporación Favorita (Ecuador)");
  cifra(s, MX + 2.4, 1.5, 2.2, "33", "familias de producto");
  cifra(s, MX, 3.15, 2.2, "1.782", "series tienda × familia, semanales");
  cifra(s, MX + 2.4, 3.15, 2.2, "2013–17", "histórico de ventas usado");
  texto(s, [
    { text: "Partición temporal estricta", options: { bold: true, breakLine: true } },
    { text: "220 semanas de entrenamiento, 8 de validación y 8 de prueba, en orden cronológico." },
  ], { x: MX, y: 4.9, w: 4.6, h: 1.2, fontSize: 15 });

  const silos = ["Grande", "Mediano", "Pequeno"];
  const nombre = { Grande: "Grande (9)", Mediano: "Mediano (26)", Pequeno: "Pequeño (19)" };
  texto(s, "Venta media por tienda en el periodo, en millones de unidades",
    { x: 5.7, y: 1.55, w: 7.0, h: 0.4, fontSize: 14, bold: true });
  columnas(s, { x: 5.7, y: 2.0, w: 7.0, h: 3.15, max: D.silos.Grande.venta_media_tienda / 1e6,
    cols: silos.map((x) => ({ etq: nombre[x], val: D.silos[x].venta_media_tienda / 1e6,
      txt: coma(D.silos[x].venta_media_tienda / 1e6, 1), color: C.accent6 })) });
  texto(s, "Una tienda del silo Grande vende de media 3,3 veces más que una del Pequeño. La mezcla de familias, en cambio, es casi igual en los tres: la heterogeneidad está en la escala y en la intensidad promocional.",
    { x: 5.7, y: 5.3, w: 7.0, h: 1.2, fontSize: 14, color: C.accent6 });
  notas(s, "Uso el histórico público de Corporación Favorita, una cadena ecuatoriana: 54 tiendas, " +
    "33 familias de producto, agregado a semanas. Son 1.782 series. Los silos los defino por " +
    "formato de tienda: grande, mediano y pequeño, como si fueran un hipermercado, un " +
    "supermercado y una tienda de proximidad. Lo que distingue a los silos no es qué venden, " +
    "porque la mezcla de familias es casi la misma, sino cuánto venden y cuánto peso tienen las " +
    "promociones. La partición es temporal: entreno con 220 semanas, valido con 8 y evalúo con " +
    "las 8 últimas. (≈ 1 min 15 s)");
}

// ---------------------------------------------------------------------------------------------
// 6. Diseño experimental
// ---------------------------------------------------------------------------------------------
{
  const s = pres.addSlide({ masterName: "CONTENIDO" });
  titulo(s, "Cinco formas de entrenar el mismo modelo, con un único protocolo");
  const cond = [
    ["A", "Local", "un modelo por tienda, solo con sus datos", C.accent6],
    ["B", "Centralizado por silo", "un modelo por operador, con todas sus tiendas", C.accent6],
    ["C", "Centralizado global", "un modelo con los datos de los tres silos juntos", C.accent6],
    ["D", "Federado", "FedAvg entre los tres silos (y FedProx como variante)", C.accent1],
    ["E", "Federado + personalización", "el modelo D, afinado después en cada tienda", C.accent1],
  ];
  cond.forEach(([l, n, d, col], i) => {
    const y = 1.6 + i * 0.86;
    ficha(s, MX, y, l, col, 0.5);
    s.addText([{ text: n + "  ", options: { bold: true } },
      { text: d, options: { color: C.accent6 } }], { isTextBox: true, x: MX + 0.7, y, w: 6.4,
      h: 0.5, fontSize: 15, valign: "middle", margin: 0, color: C.text1 });
  });
  panel(s, 8.0, 1.55, 4.73, 2.15);
  texto(s, [
    { text: "Cinco métodos de referencia", options: { bold: true, breakLine: true } },
    { text: "Persistencia, estacional de 52 semanas, media móvil de 4 semanas, ETS y LightGBM global." },
  ], { x: 8.25, y: 1.75, w: 4.3, h: 1.85, fontSize: 15 });
  panel(s, 8.0, 3.9, 4.73, 2.6);
  texto(s, [
    { text: "Evaluación", options: { bold: true, breakLine: true } },
    { text: "WMAPE por serie en las 8 semanas de prueba, agregado por la mediana.", options: { breakLine: true } },
    { text: "Wilcoxon pareado por serie, con corrección de Holm, y tamaño del efecto de Hodges-Lehmann." },
  ], { x: 8.25, y: 4.1, w: 4.3, h: 2.3, fontSize: 15 });
  notas(s, "El núcleo del diseño son cinco condiciones que usan exactamente la misma red y los " +
    "mismos datos, y solo cambian en quién entrena con qué. A es cada tienda sola. B centraliza " +
    "dentro de cada operador. C junta todo, que sería lo ideal si se pudieran compartir los datos. " +
    "D es el federado y E el federado con un ajuste final por tienda. Además comparo con cinco " +
    "métodos convencionales, desde la persistencia hasta LightGBM. Todo se mide igual: WMAPE por " +
    "serie, mediana, y test de Wilcoxon pareado con corrección por comparaciones múltiples. " +
    "(≈ 1 min 15 s)");
}

// ---------------------------------------------------------------------------------------------
// 7. Modelo
// ---------------------------------------------------------------------------------------------
{
  const s = pres.addSlide({ masterName: "CONTENIDO" });
  titulo(s, "Una red pequeña, pensada para poder promediarse");
  const caja = (x, y, w, t, sub, rel = false) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.85, rectRadius: 0.06,
      fill: { color: rel ? C.accent1 : C.background2 }, line: { color: rel ? C.accent1 : C.accent4, width: 1 } });
    s.addText([{ text: t, options: { bold: true, breakLine: true } },
      { text: sub, options: { fontSize: 11 } }], { isTextBox: true, x, y, w, h: 0.85, fontSize: 14,
      align: "center", valign: "middle", margin: 0, color: rel ? C.background1 : C.text1 });
  };
  caja(MX, 1.75, 2.7, "17 variables", "retardos, medias, promoción, calendario");
  caja(MX, 2.85, 2.7, "Embedding de familia", "33 → 8");
  caja(MX, 3.95, 2.7, "Embedding de tienda", "54 → 8");
  caja(4.05, 2.85, 1.3, "Concat.", "33");
  caja(5.75, 2.85, 1.3, "Densa", "64 · ReLU");
  caja(7.45, 2.85, 1.3, "Densa", "32 · ReLU");
  caja(9.15, 2.85, 1.55, "Salida", "log(ventas)", true);
  [[3.3, 2.17, 0.75, 1.1], [3.3, 3.27, 0.75, 0.001], [3.3, 4.37, 0.75, -1.1]].forEach(([x, y, w, h]) => {
    s.addShape(pres.shapes.LINE, { x, y: h < 0 ? y + h : y, w, h: Math.abs(h),
      line: { color: C.accent4, width: 1.25, endArrowType: "triangle" }, flipV: h < 0 });
  });
  [[5.35, 0.4], [7.05, 0.4], [8.75, 0.4]].forEach(([x, w]) => s.addShape(pres.shapes.LINE,
    { x, y: 3.27, w, h: 0.001, line: { color: C.accent4, width: 1.25, endArrowType: "triangle" } }));
  cifra(s, MX, 5.0, 3.0, "4.985", "parámetros: lo que viaja en cada ronda");
  texto(s, [
    { text: "Pérdida de Huber y Adam, con parada temprana en validación.", options: { breakLine: true } },
    { text: "LightGBM no se federa: no hay forma de promediar dos conjuntos de árboles como se promedian pesos." },
  ], { x: 4.05, y: 5.05, w: 8.6, h: 1.4, fontSize: 15 });
  notas(s, "Para poder federar necesito un modelo cuyos pesos se puedan promediar, así que uso una " +
    "red neuronal pequeña: un perceptrón con embeddings de tienda y de familia, que es la forma " +
    "habitual de meter variables categóricas en una red. Tiene unos 5.000 parámetros, que es lo " +
    "que viaja en cada ronda. LightGBM entra como referencia, no como candidato a federar, porque " +
    "dos conjuntos de árboles no se pueden promediar. (≈ 45 s)");
}

// ---------------------------------------------------------------------------------------------
// 8-10. Resultados (dependen de los controles; ver construir_resultados)
// ---------------------------------------------------------------------------------------------
require("./resultados.js")({ pres, D, C, HEX, MX, ANCHO, W, titulo, texto, ficha, panel, cifra,
  barras, barrasH, columnas, notas, coma, pct, miles, contraste, EJES });

pres.writeFile({ fileName: path.join(__dirname, "defensa.pptx") }).then(async () => {
  const { applyTheme } = require("./apply_theme.js");
  await applyTheme(path.join(__dirname, "defensa.pptx"), THEME);
  console.log("defensa.pptx generado");
});
