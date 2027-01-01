// Catálogos en PDF (Krause, Áureo & Calicó…), como en el PC: se guardan dentro de la app (sin conexión) y se leen
// en su propio visor, con búsqueda en el texto, índice del PDF, marcadores y la última página que leíste.
// Los PDF no se cargan enteros en memoria: el visor pide al archivo solo los trozos que necesita.
"use strict";

const CAT_META = "catalogos";              // en kv: [{id, titulo, paginas, tam, clase, anio_desde, anio_hasta, notas, ultima_pagina, zoom, marcadores, alta, ultimo_uso, indexadas}]
let CATS = null;
const catEstado = { texto: "", donde: "todos", palabra: false, resultados: null, buscando: false };
let visor = null;                           // visor abierto

function pdfjs() {
  if (!window.pdfjsLib) return null;
  pdfjsLib.GlobalWorkerOptions.workerSrc = "pdfjs/pdf.worker.min.js";
  return pdfjsLib;
}
async function cargarCats() {
  if (!CATS) CATS = (await BD.leer("kv", CAT_META)) || [];
  return CATS;
}
async function guardarCats() { await BD.poner("kv", CAT_META, CATS); }
const catPorId = (id) => (CATS || []).find((c) => c.id === id);
function normCat(s) { return String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " "); }
function tituloDeArchivo(n) {
  return String(n).replace(/\.pdf$/i, "").replace(/[_]+/g, " ").replace(/\s*-\s*/g, " - ").replace(/\s+/g, " ").trim();
}
function aniosDeTitulo(t) {
  const a = [...String(t).matchAll(/(?<!\d)(1[0-9]\d\d|20\d\d)(?!\d)/g)].map((x) => Number(x[1]));
  if (!a.length) return [null, null];
  return [Math.min(...a), a.length > 1 ? Math.max(...a) : null];
}
const claseDeTitulo = (t) => (/billete|banknote|paper money|pick|papel moneda/i.test(t) ? "billetes" : "monedas");
const tamTxt = (b) => (b > 1e9 ? numTxt(Math.round(b / 1e8) / 10) + " GB" : b > 1e6 ? Math.round(b / 1e6) + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB");

/** Abre un PDF guardado sin leerlo entero (por trozos, bajo demanda). */
async function abrirPdf(id) {
  const lib = pdfjs();
  if (!lib) throw new Error("Falta el visor de PDF");
  const blob = await BD.leer("pdf", "pdf:" + id);
  if (!blob) throw new Error("No encuentro el PDF de este catálogo en el iPad");
  const t = new lib.PDFDataRangeTransport(blob.size, null);
  t.requestDataRange = (a, b) => { blob.slice(a, b).arrayBuffer().then((buf) => t.onDataRange(a, new Uint8Array(buf))); };
  return lib.getDocument({ range: t, length: blob.size, rangeChunkSize: 262144, disableAutoFetch: true, disableStream: true,
    isEvalSupported: false }).promise;
}

// ============================================================================ añadir / editar / quitar
async function anadirCatalogos(archivos) {
  await cargarCats();
  const lib = pdfjs();
  let n = 0;
  for (const f of archivos) {
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) { aviso(`«${f.name}» no es un PDF`); continue; }
    if (CATS.some((c) => c.archivo === f.name && c.tam === f.size)) { aviso(`«${f.name}» ya está en tus catálogos`); continue; }
    aviso(`Guardando «${f.name}» (${tamTxt(f.size)})…`, 60000);
    const id = CATS.reduce((m, c) => Math.max(m, c.id), 0) + 1;
    try {
      await BD.poner("pdf", "pdf:" + id, f);
    } catch (e) { aviso("No cabe en el iPad: libera espacio y vuelve a probar"); continue; }
    const titulo = tituloDeArchivo(f.name), [d, h] = aniosDeTitulo(titulo);
    const c = { id, titulo, archivo: f.name, tam: f.size, paginas: 0, clase: claseDeTitulo(titulo), anio_desde: d, anio_hasta: h,
      notas: "", ultima_pagina: 1, zoom: 1, marcadores: [], alta: hoy(), ultimo_uso: null, indexadas: 0 };
    CATS.push(c);
    try {
      const doc = await abrirPdf(id);
      c.paginas = doc.numPages;
      await crearPortada(c, doc);
      doc.destroy();
    } catch (e) { c.error = "No se puede abrir (¿PDF dañado o con contraseña?)"; }
    await guardarCats();
    n++;
  }
  if (n) aviso(n === 1 ? "Catálogo añadido" : `${n} catálogos añadidos`);
  return n;
}
async function crearPortada(c, doc) {
  const p = await doc.getPage(1), v0 = p.getViewport({ scale: 1 });
  const v = p.getViewport({ scale: 360 / v0.height });
  const cv = document.createElement("canvas");
  cv.width = Math.round(v.width); cv.height = Math.round(v.height);
  await p.render({ canvasContext: cv.getContext("2d"), viewport: v }).promise;
  const blob = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.8));
  if (blob) await BD.poner("pdf", "por:" + c.id, blob);
  p.cleanup();
}
const urlsPortada = new Map();
async function urlPortada(id) {
  if (urlsPortada.has(id)) return urlsPortada.get(id);
  const b = await BD.leer("pdf", "por:" + id);
  const u = b ? URL.createObjectURL(b) : null;
  urlsPortada.set(id, u);
  return u;
}
async function editarCatalogo(id) {
  const c = catPorId(id);
  const r = await formulario("Catálogo", [
    { k: "titulo", t: "Título", v: c.titulo },
    { k: "clase", t: "Es de", v: c.clase === "billetes" ? "Billetes" : "Monedas", tipo: "select", ops: ["Monedas", "Billetes"] },
    { k: "anio_desde", t: "Años desde", v: c.anio_desde ?? "", tipo: "number" },
    { k: "anio_hasta", t: "Años hasta", v: c.anio_hasta ?? "", tipo: "number", ayuda: "Sirve para que «Buscar en mis catálogos» mire primero en los de esos años." },
    { k: "notas", t: "Notas", v: c.notas || "", tipo: "textarea" }]);
  if (!r) return false;
  Object.assign(c, { titulo: r.titulo.trim() || c.titulo, clase: r.clase === "Billetes" ? "billetes" : "monedas",
    anio_desde: aEntero(r.anio_desde) || null, anio_hasta: aEntero(r.anio_hasta) || null, notas: r.notas });
  await guardarCats();
  return true;
}
async function quitarCatalogo(id) {
  const c = catPorId(id);
  if (!confirm(`¿Quitar «${c.titulo}» de tus catálogos? Se borra la copia del iPad (tus marcadores también).`)) return false;
  for (const k of ["pdf:", "por:", "txt:"]) await BD.quitar("pdf", k + id).catch(() => {});
  CATS = CATS.filter((x) => x.id !== id);
  urlsPortada.delete(id);
  await guardarCats();
  return true;
}

// ============================================================================ texto para buscar (se prepara poco a poco)
const indexando = new Map();               // id → promesa
async function textoCatalogo(id) { return (await BD.leer("pdf", "txt:" + id)) || []; }
function indexar(id, alAvanzar) {
  if (indexando.has(id)) return indexando.get(id);
  const pr = (async () => {
    const c = catPorId(id);
    const txt = await textoCatalogo(id);
    if (c.paginas && txt.length >= c.paginas) return txt;
    const doc = await abrirPdf(id);
    try {
      for (let i = txt.length; i < doc.numPages; i++) {
        const p = await doc.getPage(i + 1);
        const tc = await p.getTextContent();
        txt.push(normCat(tc.items.map((it) => it.str).join(" ")));
        p.cleanup();
        if ((i + 1) % 20 === 0 || i + 1 === doc.numPages) {
          await BD.poner("pdf", "txt:" + id, txt);
          c.indexadas = txt.length; await guardarCats();
          alAvanzar && alAvanzar(c);
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    } finally { doc.destroy(); indexando.delete(id); }
    return txt;
  })();
  indexando.set(id, pr);
  return pr;
}
function coincide(texto, q, palabra) {
  const qn = normCat(q).trim();
  if (!qn) return -1;
  const busca = (frase) => {
    if (!palabra) return texto.indexOf(frase);
    const re = new RegExp(`(^|[^a-z0-9])${frase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`);
    const m = re.exec(texto);
    return m ? m.index + m[1].length : -1;
  };
  let i = busca(qn);
  if (i >= 0) return i;
  const pal = qn.split(" ").filter(Boolean);       // si no está la frase entera, todas las palabras en la página
  if (pal.length < 2) return -1;
  const pos = pal.map(busca);
  return pos.every((x) => x >= 0) ? Math.min(...pos) : -1;
}
async function buscarEnTextos(ids, q, palabra, max = 400) {
  const r = [];
  for (const id of ids) {
    const txt = await textoCatalogo(id);
    for (let p = 0; p < txt.length && r.length < max; p++) {
      const i = coincide(txt[p], q, palabra);
      if (i >= 0) r.push({ id, pagina: p + 1, trozo: txt[p].slice(Math.max(0, i - 50), i + 90) });
    }
  }
  return r;
}

// ============================================================================ biblioteca
async function vistaCatalogos() {
  cabecera({ titulo: "Catálogos", atras: true, botones: `<button class="bcab pri" id="catAnadir">+ Añadir PDF</button>`,
    herramientas: `<div class="barra"><input type="search" id="catBuscar" placeholder="Buscar en el texto de tus catálogos (KM# 123, ducado, Felipe V…)" value="${esc(catEstado.texto)}">
      <label class="chk"><input type="checkbox" id="catPalabra" ${catEstado.palabra ? "checked" : ""}> Palabra completa</label></div>` });
  if (!pdfjs()) { $("#vista").innerHTML = `<div class="vacio">El visor de PDF no se ha cargado. Cierra y vuelve a abrir la app.</div>`; return; }
  await cargarCats();
  const pintar = async () => {
    const libres = CATS.length ? "" : `<div class="vacio">Todavía no tienes catálogos.<br><br>Toca <b>+ Añadir PDF</b> y elige tus PDF
      (desde Archivos, iCloud Drive…). Se guardan dentro de la app y se leen aquí mismo, también sin conexión.</div>`;
    const res = catEstado.resultados;
    $("#vista").innerHTML = `${res ? `<div class="panel catres"><h2>${res.length ? `${res.length}${res.length >= 400 ? "+" : ""} resultado${res.length !== 1 ? "s" : ""}` : "Sin resultados"} para «${esc(catEstado.texto)}»
        <button class="mini" id="catCerrarRes">✕</button></h2>${res.slice(0, 200).map((x) => `<button class="catfila" data-id="${x.id}" data-p="${x.pagina}">
        <b>${esc(catPorId(x.id)?.titulo || "")}</b> · pág. ${x.pagina}<small>…${esc(x.trozo)}…</small></button>`).join("")}
        ${res.faltan ? `<p class="nota">${res.faltan}</p>` : ""}</div>` : ""}
      ${libres}<div class="catrejilla">${CATS.map((c) => `<div class="catcard" data-id="${c.id}" role="button">
        <div class="catpor"><img data-por="${c.id}" alt=""></div>
        <div class="cattxt"><b>${esc(c.titulo)}</b><small>${[c.paginas ? `${entero(c.paginas)} págs.` : "", tamTxt(c.tam),
          c.anio_desde ? `${c.anio_desde}${c.anio_hasta ? "–" + c.anio_hasta : ""}` : "", c.clase === "billetes" ? "Billetes" : ""].filter(Boolean).join(" · ")}</small>
          <small>${c.error ? `⚠ ${esc(c.error)}` : c.paginas && c.indexadas < c.paginas ? `Preparando la búsqueda: ${Math.floor(100 * c.indexadas / c.paginas)} %` : ""}
          ${c.ultima_pagina > 1 ? `Ibas por la pág. ${c.ultima_pagina}` : ""}</small></div>
        <button class="catmas" data-ed="${c.id}" title="Editar">⋯</button></div>`).join("")}</div>`;
    for (const im of $("#vista").querySelectorAll("img[data-por]")) urlPortada(Number(im.dataset.por)).then((u) => { if (u) im.src = u; });
    $("#vista").querySelectorAll(".catcard").forEach((d) => d.addEventListener("click", async (e) => {
      const id = Number(d.dataset.id);
      if (e.target.closest(".catmas")) {
        e.stopPropagation();
        const a = await menuOpciones(["Editar datos", "Quitar el catálogo"]);
        if (a === 0 && await editarCatalogo(id)) pintar();
        if (a === 1 && await quitarCatalogo(id)) pintar();
        return;
      }
      ir("catalogo/" + id);
    }));
    $("#vista").querySelectorAll(".catfila").forEach((b) => b.addEventListener("click", () => ir(`catalogo/${b.dataset.id}/${b.dataset.p}`)));
    $("#catCerrarRes")?.addEventListener("click", () => { catEstado.resultados = null; pintar(); });
  };
  const buscar = async () => {
    const q = catEstado.texto.trim();
    if (!q) { catEstado.resultados = null; return pintar(); }
    const ids = CATS.filter((c) => !c.error).map((c) => c.id);
    const res = await buscarEnTextos(ids, q, catEstado.palabra);
    const sin = CATS.filter((c) => !c.error && c.paginas && c.indexadas < c.paginas);
    if (sin.length) res.faltan = `Aún se está preparando la búsqueda en ${sin.length} catálogo${sin.length > 1 ? "s" : ""}: puede haber más resultados en un rato.`;
    catEstado.resultados = res;
    pintar();
  };
  let espera;
  $("#catBuscar").addEventListener("input", (e) => { clearTimeout(espera); espera = setTimeout(() => { catEstado.texto = e.target.value; buscar(); }, 350); });
  $("#catPalabra").onchange = (e) => { catEstado.palabra = e.target.checked; buscar(); };
  $("#catAnadir").onclick = () => {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "application/pdf,.pdf"; inp.multiple = true;
    inp.onchange = async () => { if (await anadirCatalogos([...inp.files])) { pintar(); prepararBusquedas(pintar); } };
    inp.click();
  };
  await (catEstado.resultados ? buscar() : pintar());
  prepararBusquedas(() => { if (location.hash.startsWith("#catalogos")) pintar(); });
}
/** Prepara el texto de los catálogos que falten, de uno en uno y sin estorbar. */
async function prepararBusquedas(alAvanzar) {
  await cargarCats();
  for (const c of CATS) {
    if (c.error || !c.paginas || c.indexadas >= c.paginas || indexando.size) continue;
    let ultimo = 0;
    try { await indexar(c.id, () => { if (Date.now() - ultimo > 4000) { ultimo = Date.now(); alAvanzar && alAvanzar(); } }); } catch { /* se reintenta otro día */ }
    alAvanzar && alAvanzar();
  }
}
function menuOpciones(ops) {
  return new Promise((ok) => {
    const v = document.createElement("div");
    v.className = "velo";
    v.innerHTML = `<div class="hoja">${ops.map((o, i) => `<button class="boton ${/Quitar|Eliminar/.test(o) ? "malo" : ""}" data-i="${i}" style="width:100%;margin:4px 0">${esc(o)}</button>`).join("")}
      <button class="boton" data-i="-1" style="width:100%;margin-top:10px">Cancelar</button></div>`;
    document.body.appendChild(v);
    v.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b && e.target !== v) return; v.remove(); ok(b ? Number(b.dataset.i) : -1); });
  });
}
/** Desde una moneda: abre la búsqueda con su KM# (o país y denominación) en los catálogos de esos años. */
async function buscarEnCatalogos(m) {
  await cargarCats();
  if (!CATS.length) { aviso("Aún no tienes catálogos: añádelos en Herramientas → Catálogos"); ir("catalogos"); return; }
  const km = kmEtq(m, false);
  catEstado.texto = km ? `KM# ${km}` : [m.denominacion, m.anio].filter((x) => !vacio(x)).join(" ");
  catEstado.palabra = !!km;
  catEstado.resultados = [];            // para que se busque al entrar
  ir("catalogos");
}

// ============================================================================ visor
function cerrarVisorCatalogo() {
  if (!visor) return;
  const v = visor; visor = null;
  v.obs?.disconnect();
  window.removeEventListener("resize", v.alRedimensionar);
  if (v.teclas) document.removeEventListener("keydown", v.teclas);
  document.body.classList.remove("en-visor");
  guardarCats().catch(() => {});
  v.doc?.destroy();
}
async function vistaCatalogo(id, pagina) {
  cerrarVisorCatalogo();
  await cargarCats();
  const c = catPorId(id);
  if (!c) { ir("catalogos"); return; }
  cabecera({ titulo: esc(c.titulo), atras: true, botones: `<button class="bcab" id="cvPanel">☰ Buscar · Índice</button>` });
  document.body.classList.add("en-visor");
  $("#vista").innerHTML = `<div class="cvbarra">
      <button id="cvPrim" title="Primera">⏮</button><button id="cvAnt" title="Anterior">◀</button>
      <span class="cvpag"><input id="cvPag" inputmode="numeric" value="${c.ultima_pagina || 1}"> / <span id="cvTot">${c.paginas || "…"}</span></span>
      <button id="cvSig" title="Siguiente">▶</button><button id="cvUlt" title="Última">⏭</button>
      <span class="cvsep"></span><button id="cvMenos" title="Alejar">−</button><span id="cvZoom">100 %</span><button id="cvMas" title="Acercar">+</button>
      <button id="cvAncho" title="Ajustar al ancho">↔</button><span class="cvsep"></span>
      <button id="cvMarca" title="Marcador en esta página">🔖</button></div>
    <div class="cvcuerpo"><div class="cvzona" id="cvZona"><div class="cvpags" id="cvPags"></div></div>
      <aside class="cvlado" id="cvLado" hidden>
        <div class="seg" id="cvPest"><button data-p="buscar" class="si">Buscar</button><button data-p="indice">Índice</button><button data-p="marcas">Marcadores</button></div>
        <div id="cvLadoC"></div></aside></div>`;
  const v = visor = { id, c, zoom: c.zoom || 1, pags: [], vistas: new Set(), resaltar: "", pagActual: 1 };
  try { v.doc = await abrirPdf(id); }
  catch (e) { $("#cvPags").innerHTML = `<div class="vacio">${esc(e.message || "No se puede abrir este PDF")}</div>`; return; }
  if (visor !== v) { v.doc.destroy(); return; }
  c.paginas = v.doc.numPages; c.ultimo_uso = hoy();
  $("#cvTot").textContent = c.paginas;
  const p1 = await v.doc.getPage(1), vp1 = p1.getViewport({ scale: 1 });
  v.base = [vp1.width, vp1.height];
  const zona = $("#cvZona"), cont = $("#cvPags");
  const ajustarAlto = () => {   // el visor ocupa hasta la barra de abajo
    const cuerpo = $(".cvcuerpo"); if (!cuerpo) return;
    const pie = (document.body.classList.contains("pc") ? $("#estadoPC") : $("#pie")).getBoundingClientRect();
    cuerpo.style.height = Math.max(240, (pie.height ? pie.top : innerHeight) - cuerpo.getBoundingClientRect().top - 6 - (document.body.classList.contains("pc") ? 10 : 0)) + "px";
  };
  ajustarAlto();
  const anchoUtil = () => Math.max(200, zona.clientWidth - 24);
  const escala = (w) => (anchoUtil() * v.zoom) / w;
  // marcos de todas las páginas (con el tamaño de la 1.ª hasta que se dibuja cada una)
  cont.innerHTML = Array.from({ length: c.paginas }, (_, i) => `<div class="cvp" data-i="${i + 1}"><span class="cvnum">${i + 1}</span></div>`).join("");
  v.pags = [...cont.children];
  const medir = () => {
    for (const d of v.pags) {
      const [w, h] = d._tam || v.base, k = escala(w);
      d.style.width = Math.round(w * k) + "px"; d.style.height = Math.round(h * k) + "px";
    }
    $("#cvZoom").textContent = Math.round(v.zoom * 100) + " %";
  };
  const dibujar = async (d) => {
    const i = Number(d.dataset.i), k = escala((d._tam || v.base)[0]);
    const clave = k.toFixed(4) + "|" + v.resaltar;
    if (d._clave === clave || d._dibujando) return;
    d._dibujando = true;
    try {
      const p = await v.doc.getPage(i);
      if (visor !== v) return;
      const vp0 = p.getViewport({ scale: 1 });
      if (!d._tam) { d._tam = [vp0.width, vp0.height]; if (Math.abs(vp0.height / vp0.width - v.base[1] / v.base[0]) > 0.01) medir(); }
      const ks = escala(vp0.width), dpr = Math.min(2, window.devicePixelRatio || 1);
      const vp = p.getViewport({ scale: ks * dpr });
      const cv = document.createElement("canvas");
      cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await p.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
      if (visor !== v || !v.vistas.has(d)) { cv.width = cv.height = 0; return; }
      d.querySelector("canvas")?.remove(); d.querySelectorAll(".cvres").forEach((x) => x.remove());
      d.prepend(cv);
      if (v.resaltar) await resaltarEn(d, p, p.getViewport({ scale: ks }), v.resaltar);
      d._clave = clave;
      p.cleanup();
    } catch { /* página dañada: se queda en blanco */ } finally { d._dibujando = false; }
  };
  const soltar = (d) => { const cv = d.querySelector("canvas"); if (cv) { cv.width = cv.height = 0; cv.remove(); } d.querySelectorAll(".cvres").forEach((x) => x.remove()); d._clave = null; };
  v.obs = new IntersectionObserver((ents) => {
    for (const e of ents) {
      if (e.isIntersecting) { v.vistas.add(e.target); dibujar(e.target); }
      else { v.vistas.delete(e.target); soltar(e.target); }
    }
  }, { root: zona, rootMargin: "150% 0px" });
  v.pags.forEach((d) => v.obs.observe(d));
  const paginaVisible = () => {
    const y = zona.scrollTop + zona.clientHeight * 0.35;
    let lo = 0, hi = v.pags.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (v.pags[m].offsetTop <= y) lo = m; else hi = m - 1; }
    return lo + 1;
  };
  const irA = (n, arriba = 0) => {
    n = Math.max(1, Math.min(c.paginas, n | 0));
    zona.scrollTop = v.pags[n - 1].offsetTop - 8 + arriba;
    $("#cvPag").value = n;
  };
  v.irA = irA;
  let guardarEn;
  zona.addEventListener("scroll", () => {
    const n = paginaVisible();
    if (n !== v.pagActual) {
      v.pagActual = n;
      if (document.activeElement !== $("#cvPag")) $("#cvPag").value = n;
      $("#cvMarca").classList.toggle("si", (c.marcadores || []).some((m) => m.p === n));
      clearTimeout(guardarEn); guardarEn = setTimeout(() => { c.ultima_pagina = n; guardarCats(); }, 800);
    }
  }, { passive: true });
  const ponerZoom = (z) => {
    const n = paginaVisible(), d = v.pags[n - 1], rel = (zona.scrollTop - d.offsetTop) / Math.max(1, d.offsetHeight);
    v.zoom = Math.max(0.3, Math.min(5, z)); c.zoom = v.zoom;
    medir();
    zona.scrollTop = d.offsetTop + rel * d.offsetHeight;
    v.vistas.forEach(dibujar);
    guardarCats();
  };
  v.alRedimensionar = () => { ajustarAlto(); medir(); v.vistas.forEach(dibujar); };
  window.addEventListener("resize", v.alRedimensionar);
  $("#cvMenos").onclick = () => ponerZoom(v.zoom / 1.25);
  $("#cvMas").onclick = () => ponerZoom(v.zoom * 1.25);
  $("#cvAncho").onclick = () => ponerZoom(1);
  $("#cvPrim").onclick = () => irA(1);
  $("#cvUlt").onclick = () => irA(c.paginas);
  $("#cvAnt").onclick = () => irA(paginaVisible() - 1);
  $("#cvSig").onclick = () => irA(paginaVisible() + 1);
  $("#cvPag").addEventListener("change", (e) => irA(aEntero(e.target.value) || 1));
  $("#cvPag").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.target.blur(); irA(aEntero(e.target.value) || 1); } });
  // pellizcar para acercar (iPad) y Ctrl + rueda (ordenador)
  let z0 = 1;
  zona.addEventListener("gesturestart", (e) => { e.preventDefault(); z0 = v.zoom; });
  zona.addEventListener("gesturechange", (e) => { e.preventDefault(); cont.style.transform = `scale(${e.scale})`; cont.style.transformOrigin = "50% " + (zona.scrollTop + zona.clientHeight / 2) + "px"; });
  zona.addEventListener("gestureend", (e) => { e.preventDefault(); cont.style.transform = ""; ponerZoom(z0 * e.scale); });
  zona.addEventListener("wheel", (e) => { if (e.ctrlKey) { e.preventDefault(); ponerZoom(v.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); } }, { passive: false });
  document.addEventListener("keydown", v.teclas = (e) => {
    if (visor !== v || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { irA(paginaVisible() + 1); e.preventDefault(); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { irA(paginaVisible() - 1); e.preventDefault(); }
  });
  // marcadores
  $("#cvMarca").onclick = async () => {
    const n = paginaVisible(), l = (c.marcadores ||= []), i = l.findIndex((m) => m.p === n);
    if (i >= 0) { l.splice(i, 1); aviso("Marcador quitado"); }
    else {
      const t = prompt(`Nombre del marcador de la página ${n}:`, "");
      if (t === null) return;
      l.push({ p: n, t: t.trim() || `Página ${n}` }); l.sort((a, b) => a.p - b.p); aviso("Marcador puesto");
    }
    $("#cvMarca").classList.toggle("si", l.some((m) => m.p === n));
    await guardarCats();
    if (v.pestana === "marcas") pintarLado("marcas");
  };
  // panel lateral: buscar, índice del PDF y marcadores
  const lado = $("#cvLado");
  $("#cvPanel").onclick = () => { lado.hidden = !lado.hidden; if (!lado.hidden) pintarLado(v.pestana || "buscar"); v.alRedimensionar(); };
  $("#cvPest").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pintarLado(b.dataset.p); });
  const pintarLado = async (p) => {
    v.pestana = p;
    $("#cvPest").querySelectorAll("button").forEach((b) => b.classList.toggle("si", b.dataset.p === p));
    const L = $("#cvLadoC");
    if (p === "buscar") {
      L.innerHTML = `<div class="barra" style="padding:8px 0"><input type="search" id="cvQ" placeholder="Buscar en este catálogo" value="${esc(v.q || "")}"></div>
        <label class="chk"><input type="checkbox" id="cvPal" ${catEstado.palabra ? "checked" : ""}> Palabra completa</label><div id="cvRes"></div>`;
      const hacer = async () => {
        v.q = $("#cvQ").value.trim();
        v.resaltar = v.q; v.vistas.forEach(dibujar);
        if (!v.q) { $("#cvRes").innerHTML = ""; return; }
        if (c.indexadas < c.paginas) {
          $("#cvRes").innerHTML = `<p class="nota">Preparando la búsqueda… ${Math.floor(100 * (c.indexadas || 0) / c.paginas)} %</p>`;
          indexar(id, () => { if (visor === v && v.pestana === "buscar") $("#cvRes").querySelector(".nota") && ($("#cvRes").querySelector(".nota").textContent = `Preparando la búsqueda… ${Math.floor(100 * c.indexadas / c.paginas)} %`); })
            .then(() => { if (visor === v && v.pestana === "buscar") hacer(); });
          if (!c.indexadas) return;
        }
        const r = await buscarEnTextos([id], v.q, catEstado.palabra);
        $("#cvRes").innerHTML = (c.indexadas < c.paginas ? $("#cvRes").innerHTML : "") + (r.length ? r.map((x) => `<button class="catfila" data-p="${x.pagina}"><b>Pág. ${x.pagina}</b><small>…${esc(x.trozo)}…</small></button>`).join("")
          : `<p class="nota">Sin resultados.</p>`);
        $("#cvRes").querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { irA(Number(b.dataset.p)); if (innerWidth < 760) lado.hidden = true; }));
      };
      let t; $("#cvQ").addEventListener("input", () => { clearTimeout(t); t = setTimeout(hacer, 350); });
      $("#cvPal").onchange = (e) => { catEstado.palabra = e.target.checked; hacer(); };
      if (v.q) hacer(); else setTimeout(() => $("#cvQ")?.focus(), 50);
    } else if (p === "indice") {
      L.innerHTML = `<p class="nota">Leyendo el índice…</p>`;
      const ol = await v.doc.getOutline().catch(() => null);
      if (!ol || !ol.length) { L.innerHTML = `<p class="nota">Este PDF no trae índice. Usa «Buscar» o pon marcadores 🔖.</p>`; return; }
      const filas = [];
      const recorrer = (l, nivel) => { for (const it of l) { if (filas.length > 3000) return; filas.push([it, nivel]); if (it.items?.length && nivel < 3) recorrer(it.items, nivel + 1); } };
      recorrer(ol, 0);
      L.innerHTML = filas.map(([it, n], i) => `<button class="catfila ind" data-i="${i}" style="padding-left:${10 + n * 14}px">${esc(it.title)}</button>`).join("");
      L.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", async () => {
        try {
          let dest = filas[Number(b.dataset.i)][0].dest;
          if (typeof dest === "string") dest = await v.doc.getDestination(dest);
          if (!dest) return;
          const n = typeof dest[0] === "number" ? dest[0] + 1 : (await v.doc.getPageIndex(dest[0])) + 1;
          irA(n);
          if (innerWidth < 760) lado.hidden = true;
        } catch { aviso("Esa entrada del índice no lleva a ninguna página"); }
      }));
    } else {
      const l = c.marcadores || [];
      L.innerHTML = l.length ? l.map((m, i) => `<div class="catfila marca"><button data-p="${m.p}"><b>${esc(m.t)}</b><small>Página ${m.p}</small></button>
        <button class="mini" data-q="${i}" title="Quitar">✕</button></div>`).join("") : `<p class="nota">Sin marcadores. Toca 🔖 en la página que quieras guardar.</p>`;
      L.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { irA(Number(b.dataset.p)); if (innerWidth < 760) lado.hidden = true; }));
      L.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", async () => { l.splice(Number(b.dataset.q), 1); await guardarCats(); pintarLado("marcas"); }));
    }
  };
  medir();
  irA(Number(pagina) || c.ultima_pagina || 1);
  if (catEstado.texto && pagina) { v.q = catEstado.texto; v.resaltar = v.q; }
  guardarCats();
}
/** Pinta en amarillo lo que coincide con la búsqueda en la página dibujada. */
async function resaltarEn(d, p, vp, q) {
  const pal = normCat(q).trim().split(" ").filter((x) => x.length > 1);
  if (!pal.length) return;
  const tc = await p.getTextContent();
  for (const it of tc.items) {
    const t = normCat(it.str);
    if (!t || !pal.some((w) => t.includes(w))) continue;
    const tr = pdfjsLib.Util.transform(vp.transform, it.transform);
    const h = Math.hypot(tr[2], tr[3]), w = it.width * vp.scale;
    const r = document.createElement("div");
    r.className = "cvres";
    Object.assign(r.style, { left: tr[4] + "px", top: tr[5] - h + "px", width: Math.max(4, w) + "px", height: h * 1.15 + "px" });
    d.appendChild(r);
  }
}
