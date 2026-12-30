// Etiquetas de monedas y separadores (como en Herramientas del PC): mismas medidas, vista previa e impresión.
"use strict";

const A4 = [210, 297], MARGEN = 8, HUECO = 2;
const COLORES_SEP = [["Naranja", "#F07D2E"], ["Amarillo", "#F6D33C"], ["Verde", "#7CC36A"], ["Azul", "#5AA6E0"],
  ["Rosa", "#F08FB4"], ["Lila", "#A98BD6"], ["Gris", "#B8BEC6"], ["Blanco", "#FFFFFF"]];
const COLORES_ETQ = [["Gris claro", "#E6E6E6"], ["Blanco", "#FFFFFF"], ["Crema", "#F7EFD8"], ["Amarillo", "#FFF2A8"],
  ["Naranja", "#F9C79A"], ["Rosa", "#F8CFE0"], ["Verde", "#CDEBC3"], ["Azul", "#CBE3F7"], ["Lila", "#DCD0F0"],
  ["Dorado", "#E3C76B"], ["Plata", "#C9CDD2"], ["Negro", "#222222"]];
const LETRAS_SEP = [["Manuscrita", "'Segoe Print','Bradley Hand','Noteworthy','Chalkboard SE','Comic Sans MS',cursive"],
  ["Normal", "Arial,Helvetica,sans-serif"], ["Negrita", "'Arial Black',Arial,Helvetica,sans-serif"],
  ["Clásica", "Georgia,'Times New Roman',serif"]];
const MOTIVOS_ETQ = [["auto", "Asunto (o el motivo del reverso si no tiene)"], ["asunto", "Asunto / conmemoración"],
  ["reverso", "Motivo del reverso"], ["anverso", "Motivo del anverso"], ["nada", "Sin motivo"]];

function leerOp(clave, def) { try { return { ...def, ...JSON.parse(localStorage.getItem(clave) || "{}") }; } catch { return { ...def }; } }
function guardarOp(clave, op) { try { localStorage.setItem(clave, JSON.stringify(op)); } catch { /* sin espacio */ } }
const opEtq = leerOp("op_etiquetas", { ancho: 42, alto: 15, letra: 6.5, fondo: "#E6E6E6", sinFondo: false, borde: true,
  motivo: "auto", km4: true, copias: 1, empezar: 1, bandera: false, estilo: "normal", proColor: true });
const opSep = leerOp("op_separadores", { textos: "-2008-", color: "#F07D2E", contorno: false, doblez: false,
  letra: "Manuscrita", tam: 13, arriba: 1, copias: 1, empezar: 1, guiones: true });
const etq = { marcadas: new Set(), texto: "", soloMonedas: false };

// ============================================================================ datos y dibujo
function kmEtq(m, rellenar = true) {
  let v = String(m.catalogo1 || "").trim();
  if (/^UC#/i.test(v)) return "";                     // número de uCoin guardado como KM#: no es un KM
  v = v.replace(/^\s*(?:KM|K\.M\.)\s*#?\s*/i, "").trim();
  if (rellenar && /^\d{1,3}$/.test(v)) v = v.padStart(4, "0");
  return v;
}
function motivoEtq(m, cual) {
  if (cual === "nada") return "";
  if (cual === "auto") return String(m.asunto || m.reverso || "").trim();
  return String(m[cual] || "").trim();
}
function colorTexto(f) {
  const h = String(f || "").replace("#", "");
  if (h.length !== 6) return "#111111";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? "#111111" : "#FFFFFF";
}
function htmlEtiqueta(m, op) {
  if (op.estilo === "profesional") return htmlProfesional(m, op);
  const fondo = op.sinFondo ? "" : op.fondo;
  // cada título va pegado a su dato («KM#: 1984» nunca se separa en dos líneas)
  const seg = [`<span class="par"><b>AÑO:</b> ${esc(m.anio ?? "")}</span>`];
  if (m.ceca) seg.push(`<span class="par"><b>CECA:</b> ${esc(m.ceca)}</span>`);
  const k = kmEtq(m, op.km4);
  if (k) seg.push(`<span class="par"><b>KM#:</b> ${esc(k)}</span>`);
  const band = op.bandera ? banderaHtml(m.pais, "bandEt") : "";
  const lineas = [`<b>PAIS:</b> ${esc(m.pais || "")}${band}`, seg.join("&nbsp;&nbsp; ")];
  if (op.motivo !== "nada") lineas.push(`<b>MOTIVO:</b> ${esc(motivoEtq(m, op.motivo).replace(/\s+/g, " "))}`);
  return `<div class="et ajustar" style="width:${op.ancho}mm;height:${op.alto}mm;font-size:${op.letra}pt;background:${fondo || "transparent"};
    color:${fondo ? colorTexto(fondo) : "#111"};${op.borde ? "border:0.15mm solid #9a9a9a;" : ""}">${lineas.join("<br>")}</div>`;
}
// ---------------------------------------------------------------------------- etiqueta profesional (tipo cápsula)
const MARCA = "JDM", MARCA_SUB = "Software Numismático";
// posiciones (mm, diseñadas a 42 × 15) y letra (pt), como en el PC
const PRO = { pais: [1.6, 1.0, 27, 6.4], l2: [1.6, 3.6, 27, 5.2], per: [1.6, 5.8, 27, 4.6], mot: [1.6, 7.7, 27, 4.4],
  ind: [1.6, 11.6, 27, 4.6], marca: [29.0, 0.8, 12, 6.8], sub: [28.6, 3.3, 12.8, 2.3], km: [28.6, 4.3, 12.8, 4.8] };
const QR_PRO = [31.2, 6.15, 7.6];
function svgQR(texto) {
  try {
    const q = qrcode(0, "M"); q.addData(unescape(encodeURIComponent(texto)), "Byte"); q.make();
    const n = q.getModuleCount();
    let r = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) r += `<rect x="${x}" y="${y}" width="1.03" height="1.03"/>`;
    return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" style="width:100%;height:100%;display:block"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><g fill="#111">${r}</g></svg>`;
  } catch { return ""; }
}
function textoQR(m) {
  const url = String(m.ucoin_url || "").trim();
  if (url.startsWith("http")) return url;            // el QR abre la ficha de la moneda en uCoin
  const ind = String(m.indice || "").trim(), km = kmEtq(m, true);
  return [`${MARCA} ${ind}`.trim(), [m.pais, m.anio, m.denominacion].filter((x) => !vacio(x)).join(" "), km ? `KM# ${km}` : ""].filter(Boolean).join(" | ");
}
function htmlProfesional(m, op) {
  const k = Math.min(op.ancho / 42, op.alto / 15);
  const [b1, b2, fondo, marca] = op.proColor ? ["#6F95C8", "#B7CAE6", "#F7FAFE", "#5D7AA6"] : ["#3A3A3A", "#9A9A9A", "#FFFFFF", "#3A3A3A"];
  const pos = (c, extra = "") => { const [x, y, w, pt] = PRO[c]; return `position:absolute;left:${(x * k).toFixed(2)}mm;top:${(y * k).toFixed(2)}mm;width:${(w * k).toFixed(2)}mm;font-size:${(pt * k).toFixed(2)}pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${extra}`; };
  const km = kmEtq(m, op.km4);
  const l2 = [m.anio ? `<b>${esc(m.anio)}</b>` : "", esc(m.denominacion || "")].filter(Boolean).join(" · ");
  const mot = op.motivo !== "nada" ? esc(motivoEtq(m, op.motivo).replace(/\s+/g, " ")) : "";
  const [qx, qy, ql] = QR_PRO;
  return `<div class="pro" style="position:relative;width:${op.ancho}mm;height:${op.alto}mm;box-sizing:border-box;background:#fff;border:${(0.35 * k).toFixed(2)}mm solid ${b1};border-radius:${(1.1 * k).toFixed(2)}mm;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#111;line-height:1.15">
    <div style="position:absolute;inset:${(0.45 * k).toFixed(2)}mm;border:${(0.12 * k).toFixed(2)}mm solid ${b2};border-radius:${(0.8 * k).toFixed(2)}mm;background:${fondo}"></div>
    <div style="${pos("pais", "font-weight:bold;text-transform:uppercase")}">${esc(m.pais || "")}${banderaHtml(m.pais, "bandPro")}</div>
    <div style="${pos("l2")}">${l2}</div><div style="${pos("per", "color:#333")}">${esc(m.periodo || "")}</div>
    <div style="${pos("mot", "white-space:normal;line-height:1.1;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical")}">${mot}</div>
    <div style="${pos("ind", "text-align:center;letter-spacing:0.28em")}">${esc(m.indice || "")}</div>
    <div style="${pos("marca", `text-align:center;color:${marca};letter-spacing:0.06em`)}">${MARCA}</div>
    <div style="${pos("sub", `text-align:center;font-style:italic;color:${marca}`)}">${MARCA_SUB}</div>
    <div style="${pos("km", "text-align:center;font-weight:bold")}">${km ? `KM# ${esc(km)}` : ""}</div>
    <div style="position:absolute;left:${(qx * k).toFixed(2)}mm;top:${(qy * k).toFixed(2)}mm;width:${(ql * k).toFixed(2)}mm;height:${(ql * k).toFixed(2)}mm">${svgQR(textoQR(m))}</div></div>`;
}
function textoSeparador(texto, fs, p = 27, arriba = 1) {
  const est = texto.length * fs * 0.6;
  return [p / 2 + 0.5, arriba + fs * 0.72, est > p - 2 ? p - 2 : null];
}
function svgSeparador(texto, op) {
  const p = 27, h = 5, an = 50, al = 55;
  const fuente = (LETRAS_SEP.find(([n]) => n === op.letra) || LETRAS_SEP[0])[1];
  const forma = `M0,0 L${p},0 L${(p + h * 0.55).toFixed(2)},${h} L${an},${h} L${an},${al} L0,${al} Z`;
  const trazo = op.contorno && op.color.toUpperCase() !== "#FFFFFF" ? op.color : "#888";
  let s = `<path d="${forma}" fill="${op.contorno ? "none" : op.color}" stroke="${trazo}" stroke-width="${op.contorno ? 0.35 : 0.12}"/>`;
  if (op.doblez) { const y = (h + (al - h) / 2).toFixed(2); s += `<line x1="0" y1="${y}" x2="${an}" y2="${y}" stroke="#000" stroke-opacity="0.15" stroke-width="0.2" stroke-dasharray="1.2,1.2"/>`; }
  if (texto) {
    const fs = op.tam * 0.3528, [x, base, largo] = textoSeparador(texto, fs, p, op.arriba);
    s += `<text x="${x.toFixed(2)}" y="${base.toFixed(2)}" text-anchor="middle" font-family="${esc(fuente)}" font-size="${fs.toFixed(2)}"
      ${largo ? `textLength="${largo.toFixed(2)}" lengthAdjust="spacingAndGlyphs"` : ""} fill="#1a1a1a">${esc(texto)}</text>`;
  }
  return `<svg class="sep" xmlns="http://www.w3.org/2000/svg" width="${an}mm" height="${al}mm" viewBox="0 0 ${an} ${al}">${s}</svg>`;
}
function porHoja(w, h) {
  const cols = Math.max(1, Math.floor((A4[0] - 2 * MARGEN + HUECO) / (w + HUECO)));
  const filas = Math.max(1, Math.floor((A4[1] - 2 * MARGEN + HUECO) / (h + HUECO)));
  return cols * filas;
}
/** Hojas A4 (HTML) con las piezas; «null» = hueco ya usado (en blanco; en la vista previa, en gris). */
function hojasHtml(piezas, w, h, dibujar) {
  const n = porHoja(w, h), hojas = [];
  for (let i = 0; i < piezas.length; i += n) {
    hojas.push(`<div class="a4"><div class="a4c">${piezas.slice(i, i + n).map((p) => p === null
      ? `<div class="usado" style="width:${w}mm;height:${h}mm"><span>ya usado</span></div>` : dibujar(p)).join("")}</div></div>`);
  }
  return hojas;
}
const CSS_HOJAS = `.a4{width:${A4[0]}mm;height:${A4[1]}mm;padding:${MARGEN}mm;box-sizing:border-box;background:#fff;overflow:hidden}
.a4c{display:flex;flex-wrap:wrap;align-content:flex-start;gap:${HUECO}mm;width:${A4[0] - 2 * MARGEN}mm}
.a4 .et{box-sizing:border-box;padding:0.7mm 1.2mm;overflow:hidden;line-height:1.22;font-family:Arial,Helvetica,sans-serif;word-wrap:break-word}
.a4 .et .par{white-space:nowrap}.a4 .et img.bandEt{height:0.85em;vertical-align:-0.08em;margin-left:0.2em}
.a4 .pro img.bandPro{height:0.8em;vertical-align:-0.05em;margin-left:0.2em}
.a4 .sep{display:block}.a4 .usado{box-sizing:border-box;border:0.3mm dashed #c4c8ce;background:#eef0f3;display:flex;align-items:center;justify-content:center}
.a4 .usado span{font:3mm Arial,sans-serif;color:#9aa0a8}
@media print{.a4 .usado{border:0;background:none}.a4 .usado span{display:none}}`;
function ajustarTextos(raiz) {
  raiz.querySelectorAll(".ajustar").forEach((e) => {
    let t = parseFloat(getComputedStyle(e).fontSize);
    while ((e.scrollHeight > e.clientHeight + 0.5 || e.scrollWidth > e.clientWidth + 0.5) && t > 4) { t -= 0.25; e.style.fontSize = t + "px"; }
  });
}

// ============================================================================ imprimir y vista previa
function imprimirHtml(contenido, titulo = "Imprimir") {
  let z = $("#impresion");
  if (!z) { z = document.createElement("div"); z.id = "impresion"; document.body.appendChild(z); }
  z.innerHTML = `<style>${CSS_HOJAS}</style>${contenido}`;
  ajustarTextos(z);
  document.documentElement.classList.add("imprimiendo");
  const fin = () => { document.documentElement.classList.remove("imprimiendo"); window.removeEventListener("afterprint", fin); };
  window.addEventListener("afterprint", fin);
  const t0 = document.title;
  document.title = titulo;
  setTimeout(() => { window.print(); document.title = t0; setTimeout(fin, 1500); }, 60);
}
function vistaPrevia(hojas, resumen, alImprimir) {
  const v = document.createElement("div");
  v.className = "previa";
  let pag = 0;
  v.innerHTML = `<div class="pv-cab"><button data-a="cerrar">Cerrar</button><span class="pv-pag"></span>
    <span class="pv-nav"><button data-a="ant">◀</button><button data-a="sig">▶</button></span>
    <button data-a="imprimir" class="pri">🖨 Imprimir</button></div>
    <div class="pv-info">${esc(resumen)} · Al imprimir, escala 100 % («Tamaño real»), sin «Ajustar a la página».</div>
    <div class="pv-zona"><div class="pv-escala"><style>${CSS_HOJAS}</style><div class="pv-hoja"></div></div></div>`;
  document.body.appendChild(v);
  document.body.classList.add("sin-scroll");
  const zona = v.querySelector(".pv-zona"), esc_ = v.querySelector(".pv-escala"), cont = v.querySelector(".pv-hoja");
  const pintarPag = () => {
    cont.innerHTML = hojas[pag];
    ajustarTextos(cont);
    v.querySelector(".pv-pag").textContent = `Hoja ${pag + 1} de ${hojas.length}`;
    const mm = 96 / 25.4, W = A4[0] * mm, H = A4[1] * mm;
    const k = Math.min((zona.clientWidth - 20) / W, (zona.clientHeight - 20) / H);
    esc_.style.transform = `scale(${k})`;
    esc_.style.width = W + "px"; esc_.style.height = H + "px";
    esc_.style.marginLeft = Math.max(0, (zona.clientWidth - W * k) / 2) + "px";
    esc_.style.marginBottom = (H * k - H) + "px";
  };
  const cerrar = () => { window.removeEventListener("resize", pintarPag); document.body.classList.remove("sin-scroll"); v.remove(); };
  v.addEventListener("click", (e) => {
    const a = e.target.closest("button")?.dataset.a;
    if (a === "cerrar") cerrar();
    else if (a === "ant" && pag > 0) { pag--; pintarPag(); }
    else if (a === "sig" && pag < hojas.length - 1) { pag++; pintarPag(); }
    else if (a === "imprimir") { cerrar(); alImprimir(); }
  });
  window.addEventListener("resize", pintarPag);
  requestAnimationFrame(pintarPag);
}

// ============================================================================ etiquetas de monedas
function opcionesEtq() {
  return { ...opEtq, ancho: Math.min(190, Math.max(15, aNumero(opEtq.ancho) || 42)), alto: Math.min(270, Math.max(6, aNumero(opEtq.alto) || 15)),
    letra: Math.min(20, Math.max(4, aNumero(opEtq.letra) || 6.5)) };
}
function piezasEtq() {
  const ms = D.monedas.filter((m) => etq.marcadas.has(m.id)).sort((a, b) => String(a.indice || "").localeCompare(String(b.indice || "")) || a.id - b.id);
  const op = opcionesEtq(), copias = Math.max(1, aEntero(opEtq.copias) || 1);
  const saltar = Math.max(0, Math.min(aEntero(opEtq.empezar) || 1, porHoja(op.ancho, op.alto)) - 1);
  return [op, [...Array(saltar).fill(null), ...ms.flatMap((m) => Array(copias).fill(m))], ms.length];
}
function vistaEtiquetas() {
  cabecera({ titulo: "Etiquetas de monedas", atras: true });
  const op = opEtq;
  $("#vista").innerHTML = `<div class="dos etq">
    <div><div class="panel"><h2>Monedas</h2>
      <div class="barra" style="padding:10px 14px 4px"><input type="search" id="etBuscar" placeholder="Buscar (país, año, asunto, índice…)" value="${esc(etq.texto)}"></div>
      <div class="etbots"><button id="etMarcarVis">Marcar las de la lista</button><button id="etDesmVis">Desmarcar las de la lista</button>
        <button id="etDesmTodas">Desmarcar todas</button><label><input type="checkbox" id="etSoloMon" ${etq.soloMonedas ? "checked" : ""}> Solo monedas</label></div>
      <div class="etcuenta" id="etCuenta"></div><div class="etlista" id="etLista"></div></div></div>
    <div><div class="panel"><h2>Tipo de etiqueta</h2>
      <div class="seg" id="etEstilo" style="margin:10px 14px"><button data-v="normal" class="${op.estilo !== "profesional" ? "si" : ""}">Normal</button>
        <button data-v="profesional" class="${op.estilo === "profesional" ? "si" : ""}">Profesional (tipo cápsula, con QR)</button></div>
      <div class="seg" id="etProColor" style="margin:0 14px 10px"><button data-v="1" class="${op.proColor ? "si" : ""}">En color</button>
        <button data-v="0" class="${!op.proColor ? "si" : ""}">Blanco y negro</button></div>
      <p class="nota" style="margin:0 14px 10px">La profesional lleva JDM, KM#, la bandera (siempre en color) y un QR que abre
      la moneda en uCoin (si tiene «Ficha en uCoin»).</p></div>
      <div class="panel"><h2>Etiqueta</h2>
      <div class="campo"><label>Ancho × alto (mm)</label><span class="par"><input id="etAncho" inputmode="decimal" value="${esc(numTxt(op.ancho))}"> × <input id="etAlto" inputmode="decimal" value="${esc(numTxt(op.alto))}"></span></div>
      <div class="campo"><label>Letra (pt)</label><input id="etLetra" inputmode="decimal" value="${esc(numTxt(op.letra))}"><small>se reduce sola si no cabe</small></div>
      <div class="campo"><label>Copias de cada una</label><input id="etCopias" inputmode="numeric" value="${op.copias}"></div>
      <div class="campo"><label>Empezar en el hueco nº</label><input id="etEmpezar" inputmode="numeric" value="${op.empezar}"><small>para aprovechar una hoja empezada</small></div>
      <div class="campo"><label>MOTIVO sale de</label><select id="etMotivo">${MOTIVOS_ETQ.map(([k, t]) => `<option value="${k}" ${k === op.motivo ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      <div class="campo"><label>Color de fondo</label><span class="muestras" id="etColores">${COLORES_ETQ.map(([n, c]) =>
        `<button style="background:${c}" data-c="${c}" title="${n}" class="${!op.sinFondo && c.toLowerCase() === String(op.fondo).toLowerCase() ? "si" : ""}"></button>`).join("")}
        <input type="color" id="etOtro" value="${esc(op.fondo)}" title="Otro color"></span></div>
      <div class="toggles"><label class="toggle"><input type="checkbox" id="etSinFondo" ${op.sinFondo ? "checked" : ""}>Sin fondo</label>
        <label class="toggle"><input type="checkbox" id="etBorde" ${op.borde ? "checked" : ""}>Borde para recortar</label>
        <label class="toggle"><input type="checkbox" id="etKm4" ${op.km4 ? "checked" : ""}>KM# con 4 cifras</label>
        <label class="toggle"><input type="checkbox" id="etBandera" ${op.bandera ? "checked" : ""}>Bandera después del país</label></div>
      <div class="etmuestra"><div id="etMuestra"></div></div></div>
      <div class="acciones"><button class="boton" id="etPrevia">👁 Vista previa</button><button class="boton pri" id="etImprimir">🖨 Imprimir</button></div></div></div>`;
  const pintarLista = () => {
    const q = normalizar(etq.texto).split(/\s+/).filter(Boolean);
    const vis = D.monedas.filter((m) => (!etq.soloMonedas || !esBillete(m)) && (!q.length || q.every((p) =>
      normalizar([m.indice, m.pais, m.anio, m.denominacion, m.asunto, m.ceca, m.catalogo1, m.periodo, m.nombre].join(" ")).includes(p))))
      .sort((a, b) => String(a.indice || "").localeCompare(String(b.indice || "")));
    etq.visibles = vis.map((m) => m.id);
    const mostrar = vis.slice(0, 400);
    $("#etLista").innerHTML = mostrar.map((m) => `<label class="etfila ${etq.marcadas.has(m.id) ? "si" : ""}"><input type="checkbox" data-id="${m.id}" ${etq.marcadas.has(m.id) ? "checked" : ""}>
      <span><b>${esc(m.indice || "")}</b> · ${esc([m.pais, m.anio, m.denominacion].filter((x) => !vacio(x)).join(" · "))}<small>${esc(motivoEtq(m, opEtq.motivo))}</small></span></label>`).join("")
      + (vis.length > mostrar.length ? `<p class="nota">Y ${vis.length - mostrar.length} más: afina la búsqueda.</p>` : "") || `<p class="nota">No hay monedas con esta búsqueda.</p>`;
    const n = etq.marcadas.size, ocultas = [...etq.marcadas].filter((i) => !etq.visibles.includes(i)).length;
    $("#etCuenta").innerHTML = `<b>${n}</b> marcada${n !== 1 ? "s" : ""}${ocultas ? ` <span class="aviso2">⚠ ${ocultas} no se ve${ocultas !== 1 ? "n" : ""} con esta búsqueda</span>` : ""}`;
    pintarMuestra();
  };
  const pintarMuestra = () => {
    const m = D.monedas.find((x) => etq.marcadas.has(x.id)) || D.monedas[0];
    const cont = $("#etMuestra");
    if (!m) { cont.innerHTML = ""; return; }
    const o = opcionesEtq();
    cont.innerHTML = `<div class="a4 a4mini"><style>${CSS_HOJAS}</style><div class="a4c" style="width:auto">${htmlEtiqueta(m, o)}</div></div>`;
    const k = Math.min(3, (cont.parentElement.clientWidth - 24) / (o.ancho * 96 / 25.4));
    cont.firstChild.style.transform = `scale(${k})`;
    cont.style.height = (o.alto * 96 / 25.4 * k + 8) + "px";
    ajustarTextos(cont);
  };
  const guardar = () => guardarOp("op_etiquetas", opEtq);
  let espera;
  $("#etBuscar").addEventListener("input", (e) => { clearTimeout(espera); espera = setTimeout(() => { etq.texto = e.target.value; pintarLista(); }, 180); });
  $("#etLista").addEventListener("change", (e) => {
    const id = Number(e.target.dataset.id);
    if (!id) return;
    e.target.checked ? etq.marcadas.add(id) : etq.marcadas.delete(id);
    pintarLista();
  });
  $("#etMarcarVis").onclick = () => { etq.visibles.forEach((i) => etq.marcadas.add(i)); pintarLista(); };
  $("#etDesmVis").onclick = () => { etq.visibles.forEach((i) => etq.marcadas.delete(i)); pintarLista(); };
  $("#etDesmTodas").onclick = () => { etq.marcadas.clear(); pintarLista(); };
  $("#etSoloMon").onchange = (e) => { etq.soloMonedas = e.target.checked; pintarLista(); };
  for (const [id, k] of [["etAncho", "ancho"], ["etAlto", "alto"], ["etLetra", "letra"], ["etCopias", "copias"], ["etEmpezar", "empezar"]])
    $("#" + id).addEventListener("input", (e) => { opEtq[k] = e.target.value; guardar(); pintarMuestra(); });
  $("#etMotivo").onchange = (e) => { opEtq.motivo = e.target.value; guardar(); pintarLista(); };
  for (const [id, campo, conv] of [["etEstilo", "estilo", (v) => v], ["etProColor", "proColor", (v) => v === "1"]])
    $("#" + id).addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      opEtq[campo] = conv(b.dataset.v); guardar();
      $("#" + id).querySelectorAll("button").forEach((x) => x.classList.toggle("si", x === b));
      pintarMuestra();
    });
  for (const [id, k] of [["etSinFondo", "sinFondo"], ["etBorde", "borde"], ["etKm4", "km4"], ["etBandera", "bandera"]])
    $("#" + id).onchange = (e) => { opEtq[k] = e.target.checked; guardar(); pintarMuestra(); };
  const ponerColor = (c) => {
    opEtq.fondo = c; opEtq.sinFondo = false; $("#etSinFondo").checked = false; guardar();
    $("#etColores").querySelectorAll("button").forEach((b) => b.classList.toggle("si", b.dataset.c.toLowerCase() === c.toLowerCase()));
    pintarMuestra();
  };
  $("#etColores").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) ponerColor(b.dataset.c); });
  $("#etOtro").addEventListener("input", (e) => ponerColor(e.target.value));
  const comprobar = () => {
    if (!etq.marcadas.size) { aviso("Marca antes las monedas"); return null; }
    return piezasEtq();
  };
  $("#etPrevia").onclick = () => {
    const r = comprobar(); if (!r) return;
    const [o, piezas, n] = r;
    const hojas = hojasHtml(piezas, o.ancho, o.alto, (m) => htmlEtiqueta(m, o));
    vistaPrevia(hojas, `${piezas.filter(Boolean).length} etiquetas de ${numTxt(o.ancho)} × ${numTxt(o.alto)} mm en ${hojas.length} hoja${hojas.length > 1 ? "s" : ""}`,
      () => imprimirEtiquetas());
  };
  const imprimirEtiquetas = () => {
    const r = comprobar(); if (!r) return;
    const [o, piezas] = r;
    imprimirHtml(hojasHtml(piezas, o.ancho, o.alto, (m) => htmlEtiqueta(m, o)).join(""), "Etiquetas");
  };
  $("#etImprimir").onclick = imprimirEtiquetas;
  pintarLista();
}

// ============================================================================ separadores
function textosSep() { return String(opSep.textos || "").split("\n").map((x) => x.trim()).filter(Boolean); }
function paisesParaSep() {
  const out = [], vistos = new Set();
  const add = (p) => { const k = normalizar(p); if (p && !vistos.has(k)) { vistos.add(k); out.push(p); } };
  D.monedas.map((m) => m.pais).filter(Boolean).sort((a, b) => normalizar(a).localeCompare(normalizar(b))).forEach(add);
  ((D.catalogo || {}).paises || []).map((p) => p.nombre).sort((a, b) => normalizar(a).localeCompare(normalizar(b))).forEach(add);
  return out;
}
function vistaSeparadores() {
  cabecera({ titulo: "Separadores", atras: true });
  const op = opSep, an = new Date().getFullYear();
  $("#vista").innerHTML = `<div class="dos sepv">
    <div><div class="panel"><h2>Texto de cada separador (uno por línea)</h2>
      <p class="nota" style="margin:10px 14px 0">Mezcla en la misma hoja países, años o cualquier texto. Los botones añaden sin borrar.</p>
      <textarea id="spTextos" rows="9">${esc(op.textos)}</textarea>
      <div class="sprow"><input id="spPais" list="spPaises" placeholder="País" autocomplete="off"><datalist id="spPaises">${paisesParaSep().map((p) => `<option value="${esc(p)}">`).join("")}</datalist>
        <button id="spAddPais">Añadir país</button></div>
      <div class="sprow"><input id="spAnio" inputmode="numeric" value="${an}" style="max-width:90px"><button id="spAddAnio">Añadir año</button>
        <label><input type="checkbox" id="spGuiones" ${op.guiones ? "checked" : ""}> con guiones (-2008-)</label></div>
      <div class="sprow">Años del <input id="spDesde" inputmode="numeric" value="${an - 5}" style="max-width:80px"> al <input id="spHasta" inputmode="numeric" value="${an}" style="max-width:80px">
        <button id="spRango">Añadir</button></div>
      <div class="sprow"><button id="spMisPaises">Países de mi colección</button><button id="spMisAnios">Años de mi colección</button><button id="spBorrar" class="malo">Borrar</button></div></div></div>
    <div><div class="panel"><h2>Separador</h2>
      <div class="campo"><label>Color</label><span class="muestras" id="spColores">${COLORES_SEP.map(([n, c]) =>
        `<button style="background:${c}" data-c="${c}" title="${n}" class="${c.toLowerCase() === String(op.color).toLowerCase() ? "si" : ""}"></button>`).join("")}
        <input type="color" id="spOtro" value="${esc(op.color)}" title="Otro color"></span></div>
      <div class="toggles"><label class="toggle"><input type="checkbox" id="spContorno" ${op.contorno ? "checked" : ""}>Solo el contorno (cartulina de color)</label>
        <label class="toggle"><input type="checkbox" id="spDoblez" ${op.doblez ? "checked" : ""}>Línea de doblez</label></div>
      <div class="campo"><label>Letra</label><select id="spLetra">${LETRAS_SEP.map(([n]) => `<option ${n === op.letra ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="campo"><label>Tamaño (pt)</label><input id="spTam" inputmode="decimal" value="${esc(numTxt(op.tam))}"></div>
      <div class="campo"><label>Distancia desde arriba (mm)</label><input id="spArriba" inputmode="decimal" value="${esc(numTxt(op.arriba))}"></div>
      <div class="campo"><label>Copias de cada uno</label><input id="spCopias" inputmode="numeric" value="${op.copias}"></div>
      <div class="campo"><label>Empezar en el hueco nº</label><input id="spEmpezar" inputmode="numeric" value="${op.empezar}"><small>1-12: para aprovechar una hoja empezada</small></div>
      <div class="spvista" id="spVista"></div>
      <p class="nota" style="margin:0 14px 12px">50 × 55 mm: el cartón de 50 × 50 y la pestaña de 5 mm. Caben 12 por hoja A4.</p></div>
      <div class="acciones"><button class="boton" id="spPrevia">👁 Vista previa</button><button class="boton pri" id="spImprimir">🖨 Imprimir</button></div></div></div>`;
  const guardar = () => guardarOp("op_separadores", opSep);
  const opActual = () => ({ ...opSep, tam: Math.min(30, Math.max(6, aNumero(opSep.tam) || 13)), arriba: Math.min(20, Math.max(0, aNumero(opSep.arriba) ?? 1)) });
  const dibujar = () => { $("#spVista").innerHTML = svgSeparador(textosSep()[0] || "", opActual()); };
  const ponerTextos = (lista) => {
    opSep.textos = [...textosSep(), ...lista.filter(Boolean)].join("\n");
    $("#spTextos").value = opSep.textos; guardar(); dibujar();
  };
  const anioTxt = (a) => (opSep.guiones ? `-${a}-` : String(a));
  $("#spTextos").addEventListener("input", (e) => { opSep.textos = e.target.value; guardar(); dibujar(); });
  $("#spAddPais").onclick = () => { const p = $("#spPais").value.trim(); if (p) { ponerTextos([p]); $("#spPais").value = ""; } };
  $("#spPais").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#spAddPais").click(); });
  $("#spAddAnio").onclick = () => { const a = aEntero($("#spAnio").value); if (a) ponerTextos([anioTxt(a)]); };
  $("#spGuiones").onchange = (e) => { opSep.guiones = e.target.checked; guardar(); };
  $("#spRango").onclick = () => {
    const a = aEntero($("#spDesde").value), b = aEntero($("#spHasta").value);
    if (!a || !b) return;
    const paso = b >= a ? 1 : -1, l = [];
    for (let x = a; paso > 0 ? x <= b : x >= b; x += paso) { l.push(anioTxt(x)); if (l.length >= 300) break; }
    ponerTextos(l);
  };
  $("#spMisPaises").onclick = () => ponerTextos([...new Set(D.monedas.map((m) => m.pais).filter(Boolean))].sort((a, b) => normalizar(a).localeCompare(normalizar(b))));
  $("#spMisAnios").onclick = () => ponerTextos([...new Set(D.monedas.map((m) => m.anio).filter((x) => !vacio(x)).map(String))].sort().map(anioTxt));
  $("#spBorrar").onclick = () => { opSep.textos = ""; $("#spTextos").value = ""; guardar(); dibujar(); };
  const ponerColor = (c) => {
    opSep.color = c; guardar();
    $("#spColores").querySelectorAll("button").forEach((b) => b.classList.toggle("si", b.dataset.c.toLowerCase() === c.toLowerCase()));
    dibujar();
  };
  $("#spColores").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) ponerColor(b.dataset.c); });
  $("#spOtro").addEventListener("input", (e) => ponerColor(e.target.value));
  for (const [id, k] of [["spContorno", "contorno"], ["spDoblez", "doblez"]]) $("#" + id).onchange = (e) => { opSep[k] = e.target.checked; guardar(); dibujar(); };
  $("#spLetra").onchange = (e) => { opSep.letra = e.target.value; guardar(); dibujar(); };
  for (const [id, k] of [["spTam", "tam"], ["spArriba", "arriba"], ["spCopias", "copias"], ["spEmpezar", "empezar"]])
    $("#" + id).addEventListener("input", (e) => { opSep[k] = e.target.value; guardar(); dibujar(); });
  const piezas = () => {
    const t = textosSep();
    if (!t.length) { aviso("Escribe el texto de al menos un separador"); return null; }
    const copias = Math.max(1, aEntero(opSep.copias) || 1);
    const saltar = Math.max(0, Math.min(aEntero(opSep.empezar) || 1, porHoja(50, 55)) - 1);
    return [...Array(saltar).fill(null), ...t.flatMap((x) => Array(copias).fill(x))];
  };
  const imprimirSep = () => {
    const p = piezas(); if (!p) return;
    const o = opActual();
    imprimirHtml(hojasHtml(p, 50, 55, (t) => svgSeparador(t, o)).join(""), "Separadores");
  };
  $("#spPrevia").onclick = () => {
    const p = piezas(); if (!p) return;
    const o = opActual(), hojas = hojasHtml(p, 50, 55, (t) => svgSeparador(t, o));
    vistaPrevia(hojas, `${p.filter((x) => x !== null).length} separadores en ${hojas.length} hoja${hojas.length > 1 ? "s" : ""}`, imprimirSep);
  };
  $("#spImprimir").onclick = imprimirSep;
  dibujar();
}
