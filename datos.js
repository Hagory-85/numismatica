// Datos sin el PC: importar la Excel de uCoin, exportar a Excel, copia de seguridad completa y lista para imprimir.
"use strict";

// ============================================================================ Excel (.xlsx) sin bibliotecas
/** Lee la primera hoja de un .xlsx → filas (listas de valores: texto o número). */
async function leerXlsx(archivo) {
  const ents = await Zip.indice(archivo);
  const texto = async (n) => { const e = ents.find((x) => x.nombre === n); return e ? (await Zip.leer(archivo, e)).text() : null; };
  const xml = (s) => new DOMParser().parseFromString(s, "application/xml");
  const compartidos = [];
  const ss = await texto("xl/sharedStrings.xml");
  if (ss) for (const si of xml(ss).getElementsByTagName("si"))
    compartidos.push([...si.getElementsByTagName("t")].map((t) => t.textContent).join(""));
  // la primera hoja del libro (por su relación), o sheet1
  let ruta = "xl/worksheets/sheet1.xml";
  const wb = await texto("xl/workbook.xml"), rels = await texto("xl/_rels/workbook.xml.rels");
  if (wb && rels) {
    const h = xml(wb).getElementsByTagName("sheet")[0];
    const rid = h && (h.getAttribute("r:id") || h.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id"));
    const r = [...xml(rels).getElementsByTagName("Relationship")].find((x) => x.getAttribute("Id") === rid);
    if (r) { const t = r.getAttribute("Target").replace(/^\//, ""); ruta = t.startsWith("xl/") ? t : "xl/" + t; }
  }
  const hoja = await texto(ruta);
  if (!hoja) throw new Error("La Excel no tiene hojas que se puedan leer.");
  const col = (ref) => { let n = 0; for (const ch of ref.replace(/\d+/g, "")) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const filas = [];
  for (const row of xml(hoja).getElementsByTagName("row")) {
    const f = [];
    for (const c of row.getElementsByTagName("c")) {
      const t = c.getAttribute("t"), v = c.getElementsByTagName("v")[0]?.textContent;
      let val = null;
      if (t === "s") val = compartidos[Number(v)] ?? "";
      else if (t === "inlineStr") val = [...c.getElementsByTagName("t")].map((x) => x.textContent).join("");
      else if (t === "str") val = v ?? "";
      else if (t === "b") val = v === "1";
      else if (v !== undefined) val = Number(v);
      f[col(c.getAttribute("r") || "A")] = val;
    }
    filas.push(f);
  }
  return filas;
}
const escXml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
/** Crea un .xlsx con una hoja (cabecera en negrita y fija). «filas»: listas de valores (número o texto). */
async function crearXlsx(nombreHoja, cabecera, filas, anchos = []) {
  const letra = (i) => { let s = ""; i++; while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };
  const celda = (v, i, r, estilo = 0) => {
    const ref = letra(i) + r;
    if (v === null || v === undefined || v === "") return "";
    if (typeof v === "number" && Number.isFinite(v)) return `<c r="${ref}"${estilo ? ` s="${estilo}"` : ""}><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${estilo ? ` s="${estilo}"` : ""}><is><t xml:space="preserve">${escXml(v)}</t></is></c>`;
  };
  const filasXml = [`<row r="1">${cabecera.map((v, i) => celda(v, i, 1, 1)).join("")}</row>`,
    ...filas.map((f, j) => `<row r="${j + 2}">${f.map((v, i) => celda(v, i, j + 2)).join("")}</row>`)].join("");
  const cols = cabecera.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${anchos[i] || 14}" customWidth="1"/>`).join("");
  const hoja = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${cols}</cols><sheetData>${filasXml}</sheetData><autoFilter ref="A1:${letra(cabecera.length - 1)}${filas.length + 1}"/></worksheet>`;
  const archivos = [
    { nombre: "[Content_Types].xml", datos: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>` },
    { nombre: "_rels/.rels", datos: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { nombre: "xl/workbook.xml", datos: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${escXml(nombreHoja.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets>
<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${escXml(nombreHoja.slice(0, 31))}'!$A$1:$${letra(cabecera.length - 1)}$${filas.length + 1}</definedName></definedNames></workbook>` },
    { nombre: "xl/_rels/workbook.xml.rels", datos: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { nombre: "xl/styles.xml", datos: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2A5CA8"/></patternFill></fill></fills>
<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` },
    { nombre: "xl/worksheets/sheet1.xml", datos: hoja },
  ];
  return new Blob([await Zip.crear(archivos)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
async function compartirArchivo(blob, nombre, tipo) {
  const archivo = new File([blob], nombre, { type: tipo || blob.type });
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: nombre }); return true; }
    catch (ex) { if (ex.name === "AbortError") return false; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(archivo); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
const fechaArchivo = () => hoy().replace(/-/g, "");

// ============================================================================ exportar a Excel (como el PC)
const COLUMNAS_EXCEL = ["indice", "nombre", "pais", "periodo", "moneda", "denominacion", "anio", "variante", "asunto",
  "catalogo1", "catalogo2", "composicion", "peso", "diametro", "ceca", "tirada", "distribucion", "condicion", "grado",
  "tengo", "deseo", "intercambio", "vender", "cantidad", "valor_ucoin", "valor_propio", "ubicacion", "ubic_tipo", "ubic_album",
  "ubic_hoja", "ubic_posicion", "ubic_capsula", "ubic_capsula_en", "ubic_contenedor", "ubic_bandeja", "etiqueta", "comentario", "alta"];
const COLUMNAS_EXCEL_BILLETE = ["numero_serie", "emisor", "firmas", "ancho", "alto", "marca_agua"];
async function exportarExcel(lista, titulo = "Colección") {
  if (!lista.length) return aviso("No hay fichas para exportar");
  progreso("Preparando la Excel…");
  try {
    const hayBilletes = lista.some(esBillete);
    const campos = [...COLUMNAS_EXCEL, ...(hayBilletes ? COLUMNAS_EXCEL_BILLETE.filter((c) => TIPO[c]) : []), "pagado", "cobrado", "clase"];
    const nombres = { pagado: "Precio de compra €", cobrado: "Valor de venta €", clase: "Tipo", nombre: "Nombre", indice: "Índice" };
    const cab = campos.map((c) => nombres[c] || etiquetaCampo(c));
    const filas = lista.map((m) => campos.map((c) => {
      if (c === "nombre") return titulo_(m);
      if (c === "clase") return esBillete(m) ? "Billete" : "Moneda";
      if (TIPO[c] === "bool") return m[c] ? "Sí" : "";
      const v = m[c];
      return v === null || v === undefined ? "" : v;
    }));
    const anchos = campos.map((c) => ({ nombre: 34, asunto: 28, comentario: 36, pais: 18, periodo: 24 }[c] || 13));
    const blob = await crearXlsx(titulo, cab, filas, anchos);
    progreso(null);
    await compartirArchivo(blob, `${titulo.replace(/[^\p{L}\p{N} _-]/gu, "")} ${fechaArchivo()}.xlsx`);
  } catch (ex) { progreso(null); hoja("No se pudo crear la Excel", [], esc(ex.message)); }
}
const titulo_ = (m) => titulo(m);

// ============================================================================ importar la Excel de uCoin (como el PC)
const UCOIN = { pais: "pais", periodo: "periodo", moneda: "moneda", denominacion: "denominacion", ano: "anio", "var.": "variante",
  asunto: "asunto", "diametro, mm": "diametro", condicion: "condicion", "precio, eur [ucoin]": "valor_ucoin", numero: "catalogo1",
  color: "color", cantidad: "cantidad", "necesita remplazarse": "reemplazar", "necesita reemplazarse": "reemplazar", publicado: "alta",
  intercambio: "intercambio", adquisicion: "fecha_compra", "precio, eur [my]": "precio_compra", "grading company": "grading_empresa",
  "grading number": "grading_numero", grade: "grado", etiqueta: "etiqueta", comentario: "comentario",
  country: "pais", period: "periodo", currency: "moneda", denomination: "denominacion", year: "anio", subject: "asunto",
  "diameter, mm": "diametro", condition: "condicion", number: "catalogo1", quantity: "cantidad", comment: "comentario", tag: "etiqueta" };
function fechaExcel(v) {
  if (typeof v === "number" && v > 20000 && v < 80000) {      // nº de serie de fecha de Excel
    const d = new Date(Date.UTC(1899, 11, 30) + v * 86400000);
    return d.toISOString().slice(0, 10);
  }
  return aFecha(v);
}
async function leerUcoin(archivo) {
  const filas = await leerXlsx(archivo);
  const cab = filas[0] || [], mapa = {};
  cab.forEach((h, i) => {
    let k = normalizar(h).trim();
    if (/^(precio|price)/.test(k) && k.includes("ucoin")) k = "precio, eur [ucoin]";
    else if (/^(precio|price)/.test(k) && k.includes("[my]")) k = "precio, eur [my]";
    if (UCOIN[k]) mapa[i] = UCOIN[k];
  });
  const campos = Object.values(mapa);
  if (!campos.includes("pais") || !campos.includes("denominacion"))
    throw new Error("No parece una exportación de uCoin: faltan las columnas «País» y «Denominación». En uCoin: Mi colección → Exportar a Excel.");
  const out = [];
  for (const f of filas.slice(1)) {
    if (!f || f.every((v) => vacio(v))) continue;
    const m = {};
    for (const [i, c] of Object.entries(mapa)) {
      const v = f[i];
      if (c === "fecha_compra" || c === "alta") m[c] = fechaExcel(v);
      else if (c === "precio_compra") m[c] = aNumero(v);
      else if (c === "intercambio" || c === "reemplazar") m[c] = v && !/^(no|0|false)$/i.test(String(v).trim()) ? 1 : 0;
      else m[c] = convertir(c, v);
    }
    if (m.condicion) m.condicion = String(m.condicion).toUpperCase();
    if (m.asunto) m.distribucion = "Conmemorativa";
    m.tengo = 1;
    if (m.intercambio) m.cant_intercambio = 1;
    out.push(m);
  }
  return out;
}
async function importarUcoin(archivo) {
  let ms;
  try { progreso("Leyendo la Excel de uCoin…"); ms = await leerUcoin(archivo); }
  catch (ex) { progreso(null); return hoja("No se pudo leer la Excel", [], esc(ex.message)); }
  progreso(null);
  if (!ms.length) return aviso("La Excel no tiene monedas");
  if (!D) { D = { formato: FORMATO, version: 1, origen: "iPad", creado: new Date().toISOString().slice(0, 19), monedas: [], compras: [], ventas: [], catalogo: null, cargada: hoy(), cambios: false }; }
  let reemplazar = false;
  if (D.monedas.length) {
    const i = await hoja(`Importar ${entero(ms.length)} monedas de uCoin`, [
      { txt: "Añadirlas a mi colección", sub: `Se suman a tus ${entero(D.monedas.length)} fichas` },
      { txt: "Reemplazar mi colección", sub: "Se borran tus fichas actuales (haz antes una copia de seguridad)", malo: true }],
      "Se leen país, período, moneda, denominación, año, variante, asunto, diámetro, condición, precio uCoin, número de catálogo, color, cantidad, intercambio, fecha y precio de compra, gradación, etiqueta y comentario.");
    if (i < 0) return;
    reemplazar = i === 1;
    if (reemplazar && !(await confirmar("Reemplazar la colección", `Se borran tus ${entero(D.monedas.length)} fichas y se ponen las ${entero(ms.length)} de uCoin.`, "Reemplazar", true))) return;
  }
  if (reemplazar) { D.monedas = []; D.compras = []; D.ventas = []; }
  let id = D.monedas.reduce((s, m) => Math.max(s, m.id), 0);
  for (const m of ms) {
    const { fecha_compra: fc, precio_compra: pc, ...datos } = m;
    const nueva = { id: ++id };
    for (const [c] of CAMPOS) nueva[c] = null;
    Object.assign(nueva, datos, { alta: datos.alta || hoy(), modificado: hoy() });
    if (nueva.cantidad === null || nueva.cantidad === undefined) nueva.cantidad = 1;
    D.monedas.push(nueva);
    nueva.indice = siguienteIndice();
    if (fc || pc !== null && pc !== undefined) D.compras.push({ moneda_id: nueva.id, fecha: fc || null, cantidad: nueva.cantidad || 1, valor: pc ?? null, persona: null });
  }
  await guardarEstado();
  aviso(`Importadas ${entero(ms.length)} monedas de uCoin`, 3500);
  ir("coleccion");
}

// ============================================================================ copia de seguridad completa
/** Todo lo de la app en un .zip (fichas, compras, ventas, catálogo uCoin, materiales y todas las imágenes).
 *  Se restaura con «Restaurar copia de seguridad» (o en el PC: Archivo ▾ → Importar desde iPad/iPhone). */
async function copiaSeguridad() {
  if (!D) return;
  try {
    progreso("Preparando la copia de seguridad…");
    const datos = { formato: FORMATO, version: D.version || 1, origen: "iPad", creado: new Date().toISOString().slice(0, 19),
      monedas: D.monedas, compras: D.compras, ventas: D.ventas, materiales_actualizado: D.materiales_actualizado || null };
    if (D.catalogo) datos.catalogo = D.catalogo;
    if (Array.isArray(D.materiales) && D.materiales.length) { datos.materiales = D.materiales; datos.compras_material = D.compras_mat || []; }
    const claves = await BD.claves("img");
    const archivos = [{ nombre: "dma.json", datos: JSON.stringify(datos) }];
    let i = 0;
    for (const k of claves) {
      if (++i % 40 === 0) progreso(`Preparando la copia de seguridad… ${i} de ${claves.length} imágenes`);
      const b = await BD.leer("img", k);
      if (!b) continue;
      const n = k.startsWith("cat/") ? "catalogo_img/" + k.slice(4) : k.startsWith("mat/") ? "materiales_img/" + k.slice(4) : "imagenes/" + k;
      archivos.push({ nombre: n, datos: b });
    }
    const zip = await Zip.crear(archivos, (j, t) => progreso(`Empaquetando… ${j} de ${t}`));
    progreso(null);
    const ok = await compartirArchivo(new Blob([zip], { type: "application/zip" }), `Copia Software Numismatico ${fechaArchivo()}.zip`, "application/zip");
    if (ok) { D.copia = hoy(); D.cambios = false; await guardarEstado(false); aviso("Copia de seguridad lista: guárdala en Archivos / iCloud Drive", 4000); pintar(); }
  } catch (ex) { progreso(null); hoja("No se pudo hacer la copia", [], esc(ex.message)); }
}
function diasDesde(iso) { return iso ? Math.floor((Date.now() - new Date(iso + "T12:00:00").getTime()) / 86400000) : null; }

// ============================================================================ imprimir la lista (la «Vista previa» del PC)
function imprimirLista(lista, tituloLista) {
  if (!lista.length) return aviso("No hay fichas en la vista");
  const bil = lista.every(esBillete);
  const filas = lista.map((m) => `<tr><td>${esc(m.indice || "")}</td><td>${banderaHtml(m.pais)}${esc(m.pais || "")}</td><td>${esc(titulo(m))}</td>
    <td>${esc(m.anio ?? "")}</td><td>${esc(m.catalogo1 || "")}</td><td>${esc(m.condicion || "")}</td><td class="n">${m.tengo ? unidades(m) : ""}</td>
    <td>${ESTADOS.filter(([k]) => m[k]).map(([, n]) => n).join(", ")}</td><td class="n">${valorUnitario(m) !== null ? euros(valorUnitario(m) * Math.max(1, unidades(m))) : ""}</td></tr>`).join("");
  const valor = lista.reduce((s, m) => s + (valorUnitario(m) || 0) * unidades(m), 0);
  let z = $("#impresion");
  if (!z) { z = document.createElement("div"); z.id = "impresion"; document.body.appendChild(z); }
  z.innerHTML = `<style>.lst{font:9pt Arial,sans-serif;color:#111;width:194mm}.lst h1{font-size:14pt;margin:0 0 1mm}.lst p{margin:0 0 3mm;color:#555}
    .lst table{width:100%;border-collapse:collapse}.lst th{background:#2a5ca8;color:#fff;text-align:left;padding:1.2mm;font-size:8pt}
    .lst td{padding:1mm 1.2mm;border-bottom:0.2mm solid #ccc;vertical-align:top}.lst .n{text-align:right}.lst tr:nth-child(even) td{background:#f3f6fa}
    .lst img.band{width:4.5mm;height:3.4mm;vertical-align:-0.5mm;margin-right:1.2mm;border:0}.lst thead{display:table-header-group}</style>
    <div class="lst"><h1>${esc(tituloLista)}</h1><p>${entero(lista.length)} fichas · valor estimado ${euros(valor)} · ${fechaTxt(hoy())}</p>
    <table><thead><tr><th>Índice</th><th>País</th><th>Nombre</th><th>Año</th><th>${bil ? "Pick" : "Catálogo"}</th><th>Cond.</th><th class="n">Cant.</th><th>Estado</th><th class="n">Valor</th></tr></thead>
    <tbody>${filas}</tbody></table></div>`;
  document.documentElement.classList.add("imprimiendo");
  const fin = () => { document.documentElement.classList.remove("imprimiendo"); window.removeEventListener("afterprint", fin); };
  window.addEventListener("afterprint", fin);
  setTimeout(() => { window.print(); setTimeout(fin, 1500); }, 80);
}

// elegir la Excel de uCoin
function elegirExcelUcoin() {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  inp.onchange = () => inp.files[0] && importarUcoin(inp.files[0]);
  inp.click();
}
