// «Vista de ordenador» para el iPad: el mismo aspecto que el programa del PC.
// Cinta de botones arriba, filtro rápido y módulos a la izquierda, tabla con columnas en el centro, panel de
// detalles a la derecha, panel inferior (serie vinculada, cantidades, compras, ventas, resumen) y barra de estado.
// En el iPhone (pantalla estrecha) la app sigue con su diseño de tarjetas.
"use strict";

const PC = {
  activo: false,
  sel: { moneda: null, billete: null },       // ficha elegida en cada módulo
  f: {
    moneda: { texto: "", estados: new Set(), sinDefinir: false, otros: new Set(), verPor: "pais", marcados: new Set(), orden: "pais", desc: false },
    billete: { texto: "", estados: new Set(), sinDefinir: false, otros: new Set(), verPor: "pais", marcados: new Set(), orden: "pais", desc: false },
  },
  pestana: null,           // pestaña de la cinta: modulo | datos | herramientas
  modulo: "inicio",
  pestInf: "serie", pestDer: "detalles",
  lista: [], mostradas: 0,
};
const PC_PREF = (() => { try { return JSON.parse(localStorage.getItem("pc_pref") || "{}"); } catch { return {}; } })();
PC_PREF.vista ||= "tabla"; PC_PREF.tam ||= "mediana";
if (PC_PREF.detalles === undefined) PC_PREF.detalles = true;
if (PC_PREF.inferior === undefined) PC_PREF.inferior = true;
PC_PREF.anchos ||= {};
const guardarPrefPC = () => { try { localStorage.setItem("pc_pref", JSON.stringify(PC_PREF)); } catch { /* */ } };

const PC_COLUMNAS = [["pais", "País", 150, "w"], ["nombre", "Nombre", 240, "w"], ["periodo", "Serie / período", 170, "w"],
  ["anio", "Año de emisión", 92, "e"], ["denominacion", "Denominación", 110, "w"], ["moneda", "Moneda", 100, "w"],
  ["condicion", "Condición", 80, "w"], ["catalogo1", "Catálogo", 90, "w"], ["cantidad", "Cant.", 56, "e"],
  ["valor", "Valor", 86, "e"], ["pagado", "Precio compra", 100, "e"], ["ubicacion", "Ubicación", 110, "w"],
  ["comentario", "Comentario", 180, "w"]];
const PC_COL_BILLETE = { denominacion: "Valor facial", catalogo1: "Nº Pick (P#)" };
const PC_TAM = { sin: ["Sin imágenes", 0], pequena: ["Pequeña", 34], mediana: ["Mediana", 52], grande: ["Grande", 76] };
const PC_OTROS = [["repetidas", "Repetidas"], ["conmem", "Conmemorativas"], ["sin_imagen", "Sin imagen"]];
const PC_MODULOS = [["inicio", "Inicio", "inicio"], ["coleccion", "Monedas", "coleccion"], ["billetes", "Billetes", "billete"],
  ["materiales", "Materiales", "materiales"], ["catalogos", "Catálogos", "catalogo"], ["estadisticas", "Estadísticas", "estadisticas"],
  ["herramientas", "Herramientas", "etiqueta"]];

function quiereVistaPC() {
  let modo = "auto";
  try { modo = localStorage.getItem("modo_vista") || "auto"; } catch { /* */ }
  if (modo === "pc") return true;
  if (modo === "tableta") return false;
  return window.matchMedia("(min-width: 900px) and (min-height: 560px)").matches;
}
const pcIcono = (n, t = 32) => `<img class="ico" src="${iconoPC(n)}" width="${t}" height="${t}" alt="">`;

// ============================================================================ armazón
function montarPC() {
  if ($("#cintaPC")) return;
  document.body.insertAdjacentHTML("afterbegin", `<div id="cintaPC"></div><aside id="izqPC"></aside>`);
  document.body.insertAdjacentHTML("beforeend", `<aside id="derPC"></aside><div id="infPC"></div><div id="estadoPC"></div>`);
}
function activarPC(si) {
  PC.activo = si;
  document.body.classList.toggle("pc", si);
  if (si) montarPC();
}
let _pcAncho = quiereVistaPC();
window.addEventListener("resize", () => {
  const q = quiereVistaPC();
  if (q !== _pcAncho) { _pcAncho = q; pintar(); }
});

/** Lo llama pintar() antes de nada. Devuelve true si la ruta la pinta esta vista. */
function pcAntes(r, arg) {
  activarPC(!!D && quiereVistaPC());
  if (!PC.activo) return false;
  $("#vista").scrollTop = 0;
  const mod = r === "billetes" ? "billetes" : ["coleccion", "moneda", "editar", "nueva"].includes(r) ? (seccion === "billete" ? "billetes" : "coleccion")
    : r === "material" ? "materiales" : r === "catalogo" ? "catalogos" : ["etiquetas", "separadores", "seguro"].includes(r) ? "herramientas" : r || "inicio";
  if (r === "moneda") {                     // en el ordenador la ficha se ve en el panel de la derecha
    const m = MON.find((x) => x.id === Number(arg));
    if (m) { seccion = esBillete(m) ? "billete" : "moneda"; PC.sel[seccion] = m.id; }
    history.replaceState(null, "", "#" + (seccion === "billete" ? "billetes" : "coleccion"));
    r = seccion === "billete" ? "billetes" : "coleccion";
  }
  const esLista = r === "coleccion" || r === "billetes";
  PC.modulo = esLista ? r : mod;
  if (PC.pestana !== "datos" && PC.pestana !== "herramientas") PC.pestana = "modulo";
  if (["etiquetas", "separadores", "seguro"].includes(r) || r === "herramientas") PC.pestana = "herramientas";
  document.body.classList.toggle("pc-lista", esLista);
  document.body.classList.toggle("pc-sin-der", !esLista || !PC_PREF.detalles);
  document.body.classList.toggle("pc-sin-inf", !esLista || !PC_PREF.inferior);
  pintarCintaPC();
  pintarIzqPC(esLista);
  pintarEstadoPC();
  if (!esLista) { $("#derPC").innerHTML = ""; $("#infPC").innerHTML = ""; return false; }
  vistaListaPC(r === "billetes" ? "billete" : "moneda");
  return true;
}

// ============================================================================ cinta
function pcBoton(id, texto, icono, { activo = false, ancho = 0 } = {}) {
  return `<button class="cb${activo ? " si" : ""}" data-cb="${id}"${ancho ? ` style="min-width:${ancho}px"` : ""}>${pcIcono(icono)}<span>${texto}</span></button>`;
}
const pcGrupo = (titulo, botones) => `<div class="cg"><div class="cgb">${botones}</div><div class="cgt">${titulo}</div></div>`;
function pintarCintaPC() {
  const mod = PC.modulo, oscuro = document.documentElement.classList.contains("oscuro");
  const nombreMod = (PC_MODULOS.find(([k]) => k === mod) || [, "Inicio"])[1];
  const lista = mod === "coleccion" || mod === "billetes", bil = mod === "billetes";
  const pieza = bil ? "billete" : "moneda", pre = bil ? "b_" : "";
  const apariencia = pcGrupo("Apariencia", oscuro ? pcBoton("tema", "Modo claro", "sol") : pcBoton("tema", "Modo oscuro", "luna"));
  let grupos = "";
  if (PC.pestana === "datos") {
    grupos = pcGrupo("Copia de seguridad", pcBoton("copia_seg", "Guardar copia de seguridad", "copia", { ancho: 74 }) + pcBoton("cargar", "Restaurar / cargar copia", "basedatos", { ancho: 70 }))
      + pcGrupo("Importar", pcBoton("ucoin", "Importar desde uCoin (Excel)", "importar", { ancho: 76 }))
      + pcGrupo("Exportar", pcBoton("csv", "Exportar a Excel", "excel", { ancho: 60 }))
      + pcGrupo("PC", pcBoton("enviar", "Enviar copia al PC", "intercambiar", { ancho: 62 }))
      + pcGrupo("Este dispositivo", pcBoton("borrar_bd", "Borrar la colección", "cancelar", { ancho: 70 }))
      + pcGrupo("Vista", pcBoton("modo_tableta", "Vista de tableta", "movil", { ancho: 60 }));
  } else if (PC.pestana === "herramientas") {
    grupos = pcGrupo("Tratamiento de imagen", pcBoton("trat_moneda", "Tratamiento imagen moneda", "recorte_moneda", { ancho: 78 })
        + pcBoton("trat_billete", "Tratamiento imagen billete", "recorte_billete", { ancho: 78 }))
      + pcGrupo("Etiquetas y separadores", pcBoton("etiquetas", "Etiquetas de monedas", "etiqueta", { ancho: 70 }) + pcBoton("etiquetas_b", "Etiquetas de billetes", "billete", { ancho: 70 })
        + pcBoton("separadores", "Separadores", "separador", { ancho: 74 }))
      + pcGrupo("Seguro", pcBoton("seguro", "Fichas para el seguro (PDF)", "ficha_pdf", { ancho: 76 }))
      + pcGrupo("Catálogos", pcBoton("catalogos", "Mis catálogos (PDF)", "catalogo", { ancho: 66 }));
  } else {
    grupos = pcGrupo("Módulos", pcBoton("modulos", `${nombreMod} ▾`, (PC_MODULOS.find(([k]) => k === mod) || [, , "inicio"])[2], { ancho: 66 }));
    if (lista) {
      const sel = PC.sel[bil ? "billete" : "moneda"];
      grupos += pcGrupo("Editar", pcBoton("anadir", `Añadir ${pieza}`, pre + "anadir", { ancho: 60 })
          + pcBoton("editar", `Editar ${pieza}`, bil ? "b_editar" : "editar", { ancho: 60 }) + pcBoton("eliminar", `Eliminar ${pieza}`, bil ? "b_eliminar" : "eliminar", { ancho: 60 })
          + pcBoton("duplicar", "Duplicar", "clon", { ancho: 54 }))
        + pcGrupo("Estadísticas", pcBoton("estadisticas", "Estadísticas", "estadisticas"))
        + pcGrupo("Catálogos", pcBoton("en_catalogos", "Buscar en mis catálogos", "ver_catalogo", { ancho: 74 }))
        + pcGrupo("Imprimir", pcBoton("imp_lista", "Vista previa", "imprimir", { ancho: 54 }) + pcBoton("ficha_pdf", "Ficha en PDF", "ficha_pdf", { ancho: 54 }) + pcBoton("etiqueta1", "Etiqueta", "etiqueta", { ancho: 54 }))
        + pcGrupo("Filtro y orden", pcBoton("quitar_filtro", "Quitar filtro", "quitar_filtro", { ancho: 56 }) + pcBoton("orden", "Ordenar ▾", "orden", { ancho: 56 }))
        + pcGrupo("Vista", pcBoton("v_tabla", "Vista de tabla", "tabla", { activo: PC_PREF.vista === "tabla", ancho: 54 })
          + pcBoton("v_imagenes", "Vista de imágenes", bil ? "b_imagenes" : "imagenes", { activo: PC_PREF.vista === "imagenes", ancho: 62 })
          + pcBoton("v_fichas", "Vista de fichas", "fichas_vista", { activo: PC_PREF.vista === "fichas", ancho: 54 })
          + pcBoton("tam", "Tamaño de imagen ▾", "tam_imagen", { ancho: 64 }))
        + pcGrupo("Exportar", pcBoton("csv", "Exportar para Excel", "excel", { ancho: 60 }))
        + pcGrupo("Personalización", pcBoton("p_detalles", "Panel de detalles", "detalles", { activo: PC_PREF.detalles, ancho: 60 })
          + pcBoton("p_inferior", "Panel inferior", "inferior", { activo: PC_PREF.inferior, ancho: 56 }));
      if (!sel) grupos = grupos.replace(/data-cb="(editar|eliminar|duplicar|en_catalogos|ficha_pdf|etiqueta1)"/g, 'data-cb="$1" disabled');
    } else if (mod === "materiales") {
      grupos += pcGrupo("Materiales", pcBoton("mat_nuevo", "Añadir material", "mat_anadir", { ancho: 60 }) + pcBoton("mat_lista", "Ver mi lista", "carrito", { ancho: 54 }))
        + pcGrupo("Imprimir", pcBoton("mat_imprimir", "Imprimir lista de la compra", "imprimir", { ancho: 74 }));
    } else if (mod === "catalogos") {
      grupos += pcGrupo("Catálogos", pcBoton("cat_anadir", "Añadir catálogos (PDF)", "cat_anadir", { ancho: 70 }) + pcBoton("cat_biblio", "Biblioteca", "catalogo", { ancho: 60 }));
      if (location.hash.startsWith("#catalogo/")) grupos += pcGrupo("Páginas", pcBoton("cat_ant", "Anterior", "pag_ant", { ancho: 54 }) + pcBoton("cat_sig", "Siguiente", "pag_sig", { ancho: 58 }))
        + pcGrupo("Zoom", pcBoton("cat_mas", "Acercar", "zoom_mas", { ancho: 52 }) + pcBoton("cat_menos", "Alejar", "zoom_menos", { ancho: 52 }) + pcBoton("cat_ancho", "Ajustar al ancho", "ajustar_ancho", { ancho: 58 }))
        + pcGrupo("Herramientas", pcBoton("cat_marca", "Añadir marcador", "marcador", { ancho: 60 }) + pcBoton("cat_panel", "Buscar · Índice", "buscar", { ancho: 60 }));
    } else if (mod === "estadisticas") {
      grupos += pcGrupo("Colección", pcBoton("ir_monedas", "Monedas", "coleccion", { ancho: 54 }) + pcBoton("ir_billetes", "Billetes", "billete", { ancho: 54 }));
    } else {
      grupos += pcGrupo("Colección", pcBoton("ir_monedas", "Monedas", "coleccion", { ancho: 54 }) + pcBoton("ir_billetes", "Billetes", "billete", { ancho: 54 })
        + pcBoton("anadir", "Añadir moneda", "anadir", { ancho: 58 }));
    }
    grupos += apariencia;
  }
  const tengo = MON.filter((m) => m.tengo);
  const valor = MON.reduce((s, m) => s + (valorUnitario(m) || 0) * unidades(m), 0);
  const pagado = MON.reduce((s, m) => s + (m.pagado || 0), 0);
  const paises = new Set(tengo.filter((m) => m.pais).map((m) => m.pais)).size;
  $("#cintaPC").innerHTML = `<div class="ctabs"><button class="carchivo" data-cb="archivo">Archivo ▾</button>
      <button class="ctab${PC.pestana === "modulo" ? " si" : ""}" data-tab="modulo">${["coleccion", "billetes"].includes(mod) ? nombreMod : nombreMod}</button>
      <button class="ctab${PC.pestana === "datos" ? " si" : ""}" data-tab="datos">Datos</button>
      <button class="ctab${PC.pestana === "herramientas" ? " si" : ""}" data-tab="herramientas">Herramientas</button>
      <span class="cmarca">Software Numismático</span></div>
    <div class="ccuerpo"><div class="cgrupos">${grupos}</div>
      <div class="cvalor"><small>VALOR DE LA COLECCIÓN</small><b>${euros(valor)}</b>
      <span>${entero(tengo.length)} ${tengo.length === 1 ? "pieza" : "piezas"} · ${entero(paises)} ${paises === 1 ? "país" : "países"} · pagado ${euros(pagado)}</span></div></div>`;
  $("#cintaPC").querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { PC.pestana = b.dataset.tab; pintarCintaPC(); }));
  $("#cintaPC").querySelectorAll("[data-cb]").forEach((b) => b.addEventListener("click", () => accionPC(b.dataset.cb, b)));
}
async function accionPC(a, boton) {
  const clase = PC.modulo === "billetes" ? "billete" : "moneda";
  const m = MON.find((x) => x.id === PC.sel[clase]);
  const ir2 = (r) => { PC.pestana = "modulo"; ir(r); };
  switch (a) {
    case "archivo": return menu();
    case "tema": {
      const o = !document.documentElement.classList.contains("oscuro");
      document.documentElement.classList.toggle("oscuro", o);
      try { localStorage.setItem("tema", o ? "oscuro" : "claro"); } catch { /* */ }
      return pintarCintaPC();
    }
    case "modulos": {
      const i = await menuPC(boton, PC_MODULOS.map(([, n, ic]) => [n, ic]));
      if (i >= 0) ir2(PC_MODULOS[i][0]);
      return;
    }
    case "ir_monedas": return ir2("coleccion");
    case "ir_billetes": return ir2("billetes");
    case "estadisticas": return ir2("estadisticas");
    case "anadir": seccion = PC.modulo === "billetes" ? "billete" : "moneda"; return ir("nueva");
    case "editar": return m && ir("editar/" + m.id);
    case "duplicar": return m && ir("nueva/" + m.id);
    case "eliminar": {
      if (!m) return;
      if (!(await confirmar(clase === "billete" ? "Eliminar billete" : "Eliminar moneda", `¿Eliminar «${esc(titulo(m))}»? No se puede deshacer.`, "Eliminar", true))) return;
      D.monedas = D.monedas.filter((x) => x.id !== m.id);
      D.compras = D.compras.filter((f) => f.moneda_id !== m.id);
      D.ventas = D.ventas.filter((f) => f.moneda_id !== m.id);
      await guardarEstado();
      PC.sel[clase] = null;
      aviso(clase === "billete" ? "Billete eliminado" : "Moneda eliminada");
      return pintar();
    }
    case "en_catalogos": return m && buscarEnCatalogos(m);
    case "ficha_pdf": return m && fichaPdfUna(m);
    case "etiqueta1": if (m) { etq.marcadas = new Set([m.id]); PC.pestana = "herramientas"; ir(esBillete(m) ? "etiquetas/billetes" : "etiquetas"); } return;
    case "quitar_filtro": {
      const f = PC.f[clase];
      Object.assign(f, { texto: "", sinDefinir: false }); f.estados.clear(); f.otros.clear(); f.marcados.clear();
      return pintar();
    }
    case "orden": {
      const ops = [["pais", "País"], ["nombre", "Nombre"], ["anio", "Año de emisión"], ["valor", "Valor"], ["alta", "Últimas añadidas"], ["indice", "Índice"]];
      const i = await menuPC(boton, ops.map(([k, n]) => [`${n}${PC.f[clase].orden === k ? (PC.f[clase].desc ? "  ▼" : "  ▲") : ""}`]));
      if (i < 0) return;
      const f = PC.f[clase];
      if (f.orden === ops[i][0]) f.desc = !f.desc; else { f.orden = ops[i][0]; f.desc = false; }
      return pintarListaPC(true);
    }
    case "v_tabla": case "v_imagenes": case "v_fichas":
      PC_PREF.vista = a.slice(2); guardarPrefPC(); pintarCintaPC(); return pintarListaPC(true);
    case "tam": {
      const ks = Object.keys(PC_TAM);
      const i = await menuPC(boton, ks.map((k) => [`${PC_TAM[k][0]}${PC_PREF.tam === k ? "  ✓" : ""}`]));
      if (i >= 0) { PC_PREF.tam = ks[i]; guardarPrefPC(); pintarListaPC(true); }
      return;
    }
    case "p_detalles": PC_PREF.detalles = !PC_PREF.detalles; guardarPrefPC(); return pintar();
    case "p_inferior": PC_PREF.inferior = !PC_PREF.inferior; guardarPrefPC(); return pintar();
    case "csv": return exportarExcel(["coleccion", "billetes"].includes(PC.modulo) ? PC.lista : MON, PC.modulo === "billetes" ? "Billetes" : "Coleccion");
    case "imp_lista": return imprimirLista(PC.lista, PC.modulo === "billetes" ? "Colección de billetes" : "Colección de monedas");
    case "copia_seg": return copiaSeguridad();
    case "ucoin": return elegirExcelUcoin();
    case "cargar": return $("#elegirCopia").click();
    case "enviar": return enviarCopia();
    case "borrar_bd": return menu();
    case "modo_tableta":
      try { localStorage.setItem("modo_vista", "tableta"); } catch { /* */ }
      aviso("Vista de tableta. Para volver: menú ⋯ → Vista de ordenador"); return pintar();
    case "trat_moneda": return tratarImagenes("moneda");
    case "trat_billete": return tratarImagenes("billete");
    case "etiquetas": return ir("etiquetas");
    case "etiquetas_b": return ir("etiquetas/billetes");
    case "separadores": return ir("separadores");
    case "seguro": return ir("seguro");
    case "catalogos": case "cat_biblio": return ir2("catalogos");
    case "cat_anadir": if (!location.hash.startsWith("#catalogos")) { ir2("catalogos"); await new Promise((r) => setTimeout(r, 300)); } $("#catAnadir")?.click(); return;
    case "cat_ant": return $("#cvAnt")?.click();
    case "cat_sig": return $("#cvSig")?.click();
    case "cat_mas": return $("#cvMas")?.click();
    case "cat_menos": return $("#cvMenos")?.click();
    case "cat_ancho": return $("#cvAncho")?.click();
    case "cat_marca": return $("#cvMarca")?.click();
    case "cat_panel": return $("#cvPanel")?.click();
    case "mat_nuevo": return $("#matNuevo")?.click();
    case "mat_lista": { const s = $("#matMostrar"); if (s) { s.value = "lista"; s.dispatchEvent(new Event("change")); } return; }
    case "mat_imprimir": return $("#matImprimir")?.click();
  }
}
/** Menú desplegable bajo un botón de la cinta. */
function menuPC(boton, ops) {
  return new Promise((ok) => {
    document.querySelectorAll(".menupc").forEach((x) => x.remove());
    const r = boton.getBoundingClientRect();
    const d = document.createElement("div");
    d.className = "menupc";
    d.innerHTML = ops.map(([t, ic], i) => `<button data-i="${i}">${ic ? pcIcono(ic, 20) : ""}<span>${esc(t)}</span></button>`).join("");
    d.style.left = Math.min(r.left, innerWidth - 240) + "px"; d.style.top = r.bottom + 2 + "px";
    document.body.appendChild(d);
    const fuera = (e) => { if (!d.contains(e.target)) { cerrar(-1); } };
    const cerrar = (i) => { d.remove(); document.removeEventListener("pointerdown", fuera, true); ok(i); };
    d.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) cerrar(Number(b.dataset.i)); });
    setTimeout(() => document.addEventListener("pointerdown", fuera, true), 0);
  });
}

// ============================================================================ panel izquierdo
function pintarIzqPC(esLista) {
  const mods = `<div class="pcmods">${PC_MODULOS.filter(([k]) => k !== "herramientas" || true).map(([k, n, ic]) =>
    `<button class="${PC.modulo === k || (k === "herramientas" && PC.pestana === "herramientas" && !["coleccion", "billetes"].includes(PC.modulo)) ? "si" : ""}" data-mod="${k}">${pcIcono(ic, 26)}<span>${n}</span></button>`).join("")}</div>`;
  if (!esLista) {
    $("#izqPC").innerHTML = `<div class="pcpanel pcfill"><div class="pccab">Software Numismático</div>
      <div class="pcnota">${D ? `Copia del ${esc(D.origen || "PC")} del ${esc(fechaTxt(String(D.creado || "").slice(0, 10)))}<br>${entero(D.monedas.length)} fichas` : ""}
      ${D?.cambios ? "<br><b>Hay cambios sin enviar al PC</b>" : ""}</div></div>${mods}`;
  } else {
    const clase = PC.modulo === "billetes" ? "billete" : "moneda", f = PC.f[clase];
    const base = MON.filter((m) => esBillete(m) === (clase === "billete"));
    const cuenta = (k) => base.filter((m) => m[k]).length;
    const sinDef = base.filter((m) => !ESTADOS.some(([k]) => m[k])).length;
    const grupos = {};
    for (const m of base) { const g = valorVerPor(m, f.verPor); grupos[g] = (grupos[g] || 0) + 1; }
    const lg = Object.entries(grupos).sort((a, b) => ordenGrupo(a[0], f.verPor, b[0]));
    const chk = (attr, on, txt) => `<label class="pcchk"><input type="checkbox" ${attr} ${on ? "checked" : ""}><span>${txt}</span></label>`;
    $("#izqPC").innerHTML = `<div class="pcpanel pcfill"><div class="pccab">Filtro rápido</div><div class="pcsec">Estado</div>
      <div class="pcsub">Sistema</div><div class="pccaja">${chk('data-e="todas"', !f.estados.size && !f.sinDefinir, "todas")}${chk('data-e="ninguno"', f.sinDefinir, `sin definir (${sinDef})`)}</div>
      <div class="pcsub">Estado</div><div class="pccaja">${ESTADOS.map(([k, n]) => chk(`data-e="${k}"`, f.estados.has(k), `${n} (${cuenta(k)})`)).join("")}</div>
      <div class="pcsec">Otros</div><div class="pccaja sinborde">${PC_OTROS.map(([k, n]) => chk(`data-o="${k}"`, f.otros.has(k), n)).join("")}</div>
      <div class="pcsec">Ver por</div><select id="pcVerPor">${VER_POR.map(([k, n]) => `<option value="${k}" ${k === f.verPor ? "selected" : ""}>${n}</option>`).join("")}</select>
      <div class="pcvp">${chk('data-g="__todas"', !f.marcados.size, "<b>(todas)</b>")}
        ${lg.map(([g, n]) => `<label class="pcchk${f.marcados.has(g) ? " marcado" : ""}"><input type="checkbox" data-g="${esc(g)}" ${f.marcados.has(g) ? "checked" : ""}>${f.verPor === "pais" ? banderaHtml(g) : ""}<span>${esc(g)} (${n})</span></label>`).join("")}</div></div>${mods}`;
    const izq = $("#izqPC");
    izq.querySelectorAll("[data-e]").forEach((c) => c.addEventListener("change", () => {
      const k = c.dataset.e;
      if (k === "todas") { f.estados.clear(); f.sinDefinir = false; }
      else if (k === "ninguno") f.sinDefinir = c.checked;
      else c.checked ? f.estados.add(k) : f.estados.delete(k);
      pintarIzqPC(true); pintarListaPC(true);
    }));
    izq.querySelectorAll("[data-o]").forEach((c) => c.addEventListener("change", () => {
      c.checked ? f.otros.add(c.dataset.o) : f.otros.delete(c.dataset.o); pintarListaPC(true);
    }));
    izq.querySelectorAll("[data-g]").forEach((c) => c.addEventListener("change", () => {
      const g = c.dataset.g;
      if (g === "__todas") f.marcados.clear(); else c.checked ? f.marcados.add(g) : f.marcados.delete(g);
      const st = izq.querySelector(".pcvp").scrollTop;
      pintarIzqPC(true); izq.querySelector(".pcvp").scrollTop = st; pintarListaPC(true);
    }));
    $("#pcVerPor").onchange = (e) => { f.verPor = e.target.value; f.marcados.clear(); pintarIzqPC(true); pintarListaPC(true); };
  }
  $("#izqPC").querySelectorAll("[data-mod]").forEach((b) => b.addEventListener("click", () => {
    PC.pestana = b.dataset.mod === "herramientas" ? "herramientas" : "modulo";
    ir(b.dataset.mod);
  }));
}

// ============================================================================ lista central
function filtradasPC(clase) {
  const f = PC.f[clase];
  const terminos = normalizar(f.texto).split(/\s+/).filter(Boolean);
  let rep = null;
  if (f.otros.has("repetidas")) {
    const g = {};
    for (const m of MON) if (m.tengo) (g[claveTipo(m)] ||= []).push(m);
    rep = new Set();
    for (const l of Object.values(g)) if (l.length > 1 || l.reduce((s, x) => s + unidades(x), 0) > 1) l.forEach((x) => rep.add(x.id));
  }
  const l = MON.filter((m) => {
    if (esBillete(m) !== (clase === "billete")) return false;
    if (f.estados.size || f.sinDefinir) {
      const vacioE = !ESTADOS.some(([k]) => m[k]);
      if (!((f.sinDefinir && vacioE) || [...f.estados].some((k) => m[k]))) return false;
    }
    if (f.marcados.size && !f.marcados.has(valorVerPor(m, f.verPor))) return false;
    if (rep && !rep.has(m.id)) return false;
    if (f.otros.has("conmem") && !(m.asunto || normalizar(m.distribucion).includes("conmem"))) return false;
    if (f.otros.has("sin_imagen") && (m.img_anverso || m.img_reverso)) return false;
    if (terminos.length) {
      const t = normalizar(CAMPOS_BUSQUEDA.map((k) => m[k] ?? "").join(" ") + " " + titulo(m));
      return terminos.every((x) => t.includes(x));
    }
    return true;
  });
  const c = (a, b) => normalizar(a).localeCompare(normalizar(b), "es");
  const valorDe = (m) => (valorUnitario(m) || 0) * Math.max(1, unidades(m));
  const ord = {
    pais: (a, b) => c(a.pais, b.pais) || c(a.moneda, b.moneda) || (b.anio || 0) - (a.anio || 0) || a.id - b.id,
    nombre: (a, b) => c(titulo(a), titulo(b)), periodo: (a, b) => c(a.periodo, b.periodo) || c(a.pais, b.pais),
    anio: (a, b) => (a.anio || 9999) - (b.anio || 9999) || c(a.pais, b.pais),
    denominacion: (a, b) => c(a.denominacion, b.denominacion), moneda: (a, b) => c(a.moneda, b.moneda),
    condicion: (a, b) => CONDICIONES.indexOf(a.condicion || "") - CONDICIONES.indexOf(b.condicion || ""),
    catalogo1: (a, b) => String(a.catalogo1 || "").localeCompare(String(b.catalogo1 || ""), "es", { numeric: true }),
    cantidad: (a, b) => unidades(a) - unidades(b), valor: (a, b) => valorDe(a) - valorDe(b),
    pagado: (a, b) => (a.pagado || 0) - (b.pagado || 0), ubicacion: (a, b) => c(a.ubicacion, b.ubicacion),
    comentario: (a, b) => c(a.comentario, b.comentario),
    alta: (a, b) => String(a.alta || "").localeCompare(String(b.alta || "")) || a.id - b.id,
    indice: (a, b) => String(a.indice || "").localeCompare(String(b.indice || "")),
  }[f.orden] || (() => 0);
  l.sort(ord);
  if (f.desc) l.reverse();
  return l;
}
function anchoCol(k, def) { return PC_PREF.anchos[k] || def; }
function vistaListaPC(clase) {
  seccion = clase;
  filtro = filtros[clase];
  const f = PC.f[clase], bil = clase === "billete";
  cabecera({ titulo: bil ? "Colección de billetes" : "Colección de monedas",
    botones: `<span class="pcreg">Registros: <b id="pcReg">0</b></span><input type="search" id="pcBuscar" placeholder="Buscar…" value="${esc(f.texto)}">` });
  let espera;
  $("#pcBuscar").addEventListener("input", (e) => { clearTimeout(espera); espera = setTimeout(() => { f.texto = e.target.value; pintarListaPC(true); }, 200); });
  pintarListaPC(true);
}
const PC_TANDA = 150;
function celdaPC(m, k) {
  switch (k) {
    case "pais": return `${banderaHtml(m.pais)}${esc(m.pais || "")}`;
    case "nombre": return esc(titulo(m));
    case "anio": return esc(m.anio ?? "");
    case "cantidad": return m.tengo ? esc(String(unidades(m))) : "";
    case "valor": { const v = valorUnitario(m); return v === null ? "" : euros(v * Math.max(1, unidades(m))); }
    case "pagado": return m.pagado == null ? "" : euros(m.pagado);
    case "catalogo1": return esc(m.catalogo1 || "");
    default: return esc(m[k] ?? "");
  }
}
const pcChips = (m) => `<span class="pcest">${ESTADOS.map(([k, , c]) => `<i class="${m[k] ? "on " + k : ""}">${c}</i>`).join("")}</span>`;
function filaPC(m, cols, tam) {
  const sel = PC.sel[seccion] === m.id;
  const fotos = tam ? `<td class="pcimg"><span>${fotoHtml(m.img_anverso, "pcf")}${fotoHtml(m.img_reverso, "pcf")}</span>${pcChips(m)}</td>` : `<td class="pcimg sinimg">${pcChips(m)}</td>`;
  return `<tr data-id="${m.id}" class="${sel ? "sel" : ""}${m.tengo ? "" : " notengo"}${esBillete(m) ? " bil" : ""}">${fotos}${cols.map(([k, , , a]) => `<td class="${a === "e" ? "n" : ""}"><div>${celdaPC(m, k)}</div></td>`).join("")}</tr>`;
}
function pintarListaPC(reiniciar) {
  const clase = seccion, f = PC.f[clase], bil = clase === "billete";
  if (reiniciar) { PC.lista = filtradasPC(clase); PC.mostradas = 0; }
  const l = PC.lista;
  $("#pcReg") && ($("#pcReg").textContent = entero(l.length));
  const v = $("#vista");
  if (reiniciar) {
    const tam = PC_TAM[PC_PREF.tam][1];
    document.body.style.setProperty("--pctam", tam + "px");
    if (!l.length) {
      const total = MON.filter((m) => esBillete(m) === bil).length;
      v.innerHTML = `<div class="vacio">${total ? `No hay ${bil ? "billetes" : "monedas"} con este filtro.` : bil ? "Todavía no hay billetes: pulsa «Añadir billete»." : "Todavía no hay monedas."}</div>`;
    } else if (PC_PREF.vista === "tabla") {
      const cols = PC_COLUMNAS.map(([k, n, w, a]) => [k, (bil && PC_COL_BILLETE[k]) || n, anchoCol(k, w), a]);
      const fl = (k) => (f.orden === k ? (f.desc ? " ▼" : " ▲") : "");
      v.innerHTML = `<table class="pctabla"><colgroup><col style="width:${tam ? tam * 2 + 70 : 70}px">${cols.map(([k, , w]) => `<col data-k="${k}" style="width:${w}px">`).join("")}</colgroup>
        <thead><tr><th>${tam ? "Anverso · Reverso · Estado" : "Estado"}</th>${cols.map(([k, n, , a]) => `<th data-k="${k}" class="${a === "e" ? "n" : ""}">${n}${fl(k)}<span class="pcres" data-k="${k}"></span></th>`).join("")}</tr></thead>
        <tbody></tbody></table><div class="pcmas"></div>`;
      v.querySelectorAll("th[data-k]").forEach((th) => th.addEventListener("click", (e) => {
        if (e.target.classList.contains("pcres")) return;
        const k = th.dataset.k;
        if (f.orden === k) f.desc = !f.desc; else { f.orden = k; f.desc = false; }
        pintarListaPC(true);
      }));
      redimensionarColumnas(v);
    } else {
      v.innerHTML = `<div class="${PC_PREF.vista === "fichas" ? "rejilla fichas" : "pcgaleria"}"></div><div class="pcmas"></div>`;
    }
  }
  if (!l.length) { pintarDerPC(); pintarInfPC(); pintarEstadoPC(); return; }
  const tam = PC_TAM[PC_PREF.tam][1];
  const tanda = l.slice(PC.mostradas, PC.mostradas + PC_TANDA);
  PC.mostradas += tanda.length;
  let html;
  if (PC_PREF.vista === "tabla") {
    const cols = PC_COLUMNAS.map(([k, n, w, a]) => [k, n, w, a]);
    html = tanda.map((m) => filaPC(m, cols, tam)).join("");
    v.querySelector("tbody").insertAdjacentHTML("beforeend", html);
  } else if (PC_PREF.vista === "fichas") {
    v.querySelector(".rejilla").insertAdjacentHTML("beforeend", tanda.map((m) => tarjetaFicha(m).replace('class="mon ficha', `class="mon ficha${PC.sel[clase] === m.id ? " sel" : ""}`)).join(""));
  } else {
    const t = Math.max(70, tam * 1.6);
    v.querySelector(".pcgaleria").insertAdjacentHTML("beforeend", tanda.map((m) => `<button class="pcgi${PC.sel[clase] === m.id ? " sel" : ""}${esBillete(m) ? " bil" : ""}" data-id="${m.id}" style="--g:${t}px">
      <span class="pcgf">${fotoHtml(m.img_anverso, "pcf")}${fotoHtml(m.img_reverso, "pcf")}</span><b>${banderaHtml(m.pais)}${esc(m.pais || "")}</b><small>${esc([m.denominacion, m.anio].filter((x) => !vacio(x)).join(" · "))}</small></button>`).join(""));
  }
  activarFotos(v);
  enlazarFilasPC(v);
  const mas = v.querySelector(".pcmas");
  if (mas) {
    mas.textContent = PC.mostradas < l.length ? "Cargando…" : "";
    if (PC.mostradas < l.length) {
      const ob = new IntersectionObserver((e) => { if (e[0].isIntersecting) { ob.disconnect(); pintarListaPC(false); } }, { root: v, rootMargin: "600px" });
      ob.observe(mas);
    }
  }
  if (reiniciar) {
    if (!l.some((m) => m.id === PC.sel[clase])) PC.sel[clase] = l[0]?.id ?? null;
    marcarSelPC();
    pintarDerPC(); pintarInfPC(); pintarEstadoPC(); pintarCintaPC();
    const s = v.querySelector(`[data-id="${PC.sel[clase]}"]`);
    if (s) {   // que se vea la ficha elegida, moviendo solo la lista (no la página)
      const vr = v.getBoundingClientRect(), sr = s.getBoundingClientRect(), cab = v.querySelector("thead")?.offsetHeight || 0;
      if (sr.top < vr.top + cab || sr.bottom > vr.bottom) v.scrollTop += sr.top - vr.top - cab - 8;
    }
    document.body.scrollLeft = 0; document.documentElement.scrollLeft = 0;
  }
}
function enlazarFilasPC(v) {
  v.querySelectorAll("[data-id]:not([data-enl])").forEach((el) => {
    el.dataset.enl = "1";
    let ultimo = 0;
    el.addEventListener("click", () => {
      const id = Number(el.dataset.id), ahora = Date.now();
      if (PC.sel[seccion] === id && ahora - ultimo < 450) { ir("editar/" + id); return; }   // doble toque: editar, como en el PC
      ultimo = ahora;
      if (PC.sel[seccion] === id) return;
      PC.sel[seccion] = id;
      marcarSelPC(); pintarDerPC(); pintarInfPC(); pintarCintaPC();
    });
  });
}
function marcarSelPC() {
  $("#vista").querySelectorAll(".sel").forEach((x) => x.classList.remove("sel"));
  $("#vista").querySelector(`[data-id="${PC.sel[seccion]}"]`)?.classList.add("sel");
}
function redimensionarColumnas(v) {
  v.querySelectorAll(".pcres").forEach((h) => {
    h.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation();
      const k = h.dataset.k, col = v.querySelector(`col[data-k="${k}"]`), x0 = e.clientX, w0 = col.getBoundingClientRect().width || parseFloat(col.style.width);
      h.setPointerCapture(e.pointerId);
      const mover = (ev) => { col.style.width = Math.max(40, w0 + ev.clientX - x0) + "px"; };
      const soltar = () => {
        h.removeEventListener("pointermove", mover); h.removeEventListener("pointerup", soltar);
        PC_PREF.anchos[k] = Math.round(parseFloat(col.style.width)); guardarPrefPC();
      };
      h.addEventListener("pointermove", mover); h.addEventListener("pointerup", soltar);
    });
  });
}

// ============================================================================ panel de detalles (derecha)
function pintarDerPC() {
  const der = $("#derPC");
  if (!PC_PREF.detalles) { der.innerHTML = ""; return; }
  const m = MON.find((x) => x.id === PC.sel[seccion]);
  if (!m) { der.innerHTML = `<div class="pcpanel pcfill"><div class="vacio">Elige una ${seccion === "billete" ? "pieza" : "moneda"} de la lista.</div></div>`; return; }
  const bil = esBillete(m), d = datosDetalle(m);
  const etq = (k) => (bil && ETQ_BILLETE[k]) || ETQ_DET[k] || ETQ[k] || k;
  let cuerpo = "";
  if (PC.pestDer === "detalles") {
    cuerpo = (bil ? DETALLES_BILLETE : DETALLES).map(([g, ks]) => `<div class="pcgrp">▾ ${g}</div>${ks.map((k) =>
      `<div class="pcprop"><span>${esc(k === "catalogo1" && !bil ? "Nº World Coins" : etq(k))}</span><b>${k === "pais" ? banderaHtml(d[k]) : ""}${esc(d[k] ?? "")}</b></div>`).join("")}`).join("");
  } else if (PC.pestDer === "clave") {
    cuerpo = `<div class="pcgrp">▾ Estado</div><div style="padding:6px 8px">${pcChips(m)}</div>
      ${[["condicion_txt", "Condición"], ["grado_txt", "Gradación"], ["cantidades_txt", "Cantidades"], ["reemplazar_txt", "Reemplazar"]].map(([k, n]) => `<div class="pcprop"><span>${n}</span><b>${esc(d[k] || "")}</b></div>`).join("")}
      <div class="pcgrp">▾ Palabras clave</div><div class="pctexto">${esc(m.tema || "—")}</div>
      <div class="pcgrp">▾ Etiqueta</div><div class="pctexto">${esc(m.etiqueta || "—")}</div>
      <div class="pcgrp">▾ Comentario</div><div class="pctexto">${esc(m.comentario || "—")}</div>`;
  } else {
    cuerpo = `<div class="pcimgs">${[["img_anverso", "Anverso"], ["img_reverso", "Reverso"]].map(([k, n]) => `<figure>${fotoHtml(m[k], "pcgr", true)}<figcaption>${n}</figcaption></figure>`).join("")}</div>`;
  }
  const q = encodeURIComponent([m.pais, m.denominacion, m.anio, m.asunto].filter((x) => !vacio(x)).join(" "));
  der.innerHTML = `<div class="pcpanel pcfill">
    <div class="pccab pctit">${banderaHtml(m.pais)}<span>${esc(titulo(m))}${m.anio ? ` (${esc(m.anio)})` : ""}</span></div>
    <div class="pcfotos${bil ? " bil" : ""}">${["img_anverso", "img_reverso"].map((k, i) => m[k] ? fotoHtml(m[k], "pcd", true) : `<div class="pcd vac">${i ? "Reverso" : "Anverso"}<small>toca para añadir</small></div>`).join("")}</div>
    <div class="pctabs">${[["detalles", "Detalles"], ["clave", "Palabras clave / Estado"], ["imagenes", "Imágenes"]].map(([k, n]) =>
      `<button data-pd="${k}" class="${PC.pestDer === k ? "si" : ""}">${n}</button>`).join("")}</div>
    <div class="pcprops">${cuerpo}</div>
    <div class="pcweb"><div class="pcsec">Búsqueda en línea rápida</div><div class="enlaces">${enlacesWeb(m, q)}</div></div></div>`;
  activarFotos(der);
  der.querySelectorAll("[data-pd]").forEach((b) => b.addEventListener("click", () => { PC.pestDer = b.dataset.pd; pintarDerPC(); }));
  der.querySelectorAll("img.pcd, img.pcgr").forEach((im) => im.addEventListener("click", () => verGrande(im.dataset.img)));
  der.querySelectorAll(".pcd.vac").forEach((x) => x.addEventListener("click", () => ir("editar/" + m.id)));
}

// ============================================================================ panel inferior
function pintarInfPC() {
  const inf = $("#infPC");
  if (!PC_PREF.inferior) { inf.innerHTML = ""; return; }
  const m = MON.find((x) => x.id === PC.sel[seccion]);
  const bil = seccion === "billete";
  const tabs = [["serie", "Serie vinculada"], ["cantidades", "Cantidades"], ["compras", "Compras"], ["ventas", "Ventas"], ["resumen", "Resumen acumulado - Sumas"]];
  let c = "";
  if (PC.pestInf === "resumen") {
    const l = PC.lista, tengo = l.filter((x) => x.tengo);
    const conds = {};
    for (const x of tengo) if (x.condicion) conds[x.condicion] = (conds[x.condicion] || 0) + 1;
    const est = ESTADOS.map(([k, n]) => `${n} ${l.filter((x) => x[k]).length}`).join(" · ");
    c = rejillaPC([["Registros", entero(l.length)], [bil ? "Billetes que tengo" : "Monedas que tengo", entero(l.reduce((s, x) => s + unidades(x), 0))],
      ["Tipos distintos", entero(new Set(tengo.map(claveTipo)).size)], ["Países", entero(new Set(tengo.filter((x) => x.pais).map((x) => x.pais)).size)],
      ["Años", entero(new Set(tengo.filter((x) => x.anio).map((x) => x.anio)).size)], ["Valor estimado", euros(l.reduce((s, x) => s + (valorUnitario(x) || 0) * unidades(x), 0))],
      ["Precio de compra", euros(l.reduce((s, x) => s + (x.pagado || 0), 0))], ["Valor de venta", euros(l.reduce((s, x) => s + (x.cobrado || 0), 0))],
      ["Estado", est], ["Condición", Object.entries(conds).sort((a, b) => CONDICIONES.indexOf(a[0]) - CONDICIONES.indexOf(b[0])).map(([k, n]) => `${k} ${n}`).join(" · ") || "—"]], 2);
  } else if (!m) {
    c = `<div class="pcnota">Elige una ${bil ? "pieza" : "moneda"} de la lista.</div>`;
  } else if (PC.pestInf === "serie") {
    const ks = (x) => [x.pais, x.periodo, x.denominacion].map(normalizar).join("|");
    const k = ks(m);
    const serie = MON.filter((x) => esBillete(x) === bil && ks(x) === k).sort((a, b) => (a.anio || 0) - (b.anio || 0) || a.id - b.id);
    const filas = bil ? [["nombre", "Nombre:"], ["denominacion", "Valor facial:"], ["moneda", "Moneda:"], ["catalogo1", "Nº Pick (P#):"], ["catalogo2", "Otro catálogo:"]]
      : [["nombre", "Nombre:"], ["denominacion", "Denominación:"], ["moneda", "Moneda:"], ["catalogo1", "Nº World Coins:"], ["catalogo2", "Nº de catálogo:"]];
    c = `<div class="pcserie${bil ? " bil" : ""}"><div class="pcserl">${serie.map((x) => `<button class="pcsi${x.id === m.id ? " si" : ""}${x.tengo ? "" : " notengo"}" data-sid="${x.id}">
        <span>${fotoHtml(x.img_anverso, "pcf")}${fotoHtml(x.img_reverso, "pcf")}</span><b>${esc(x.anio ?? "—")}</b><small>${esc(x.condicion || (x.tengo ? "" : "no la tengo"))}</small></button>`).join("")}</div>
      <div class="pcserd"><button class="pcbot" id="pcIrSerie">⇧ Ir ${bil ? "al billete" : "a la moneda"}</button>
        ${filas.map(([k, n]) => `<div class="pcprop"><span>${n}</span><b>${esc(k === "nombre" ? titulo(m) : m[k] ?? "")}</b></div>`).join("")}</div></div>`;
  } else if (PC.pestInf === "cantidades") {
    const v = valorUnitario(m);
    c = rejillaPC([["Tengo", m.tengo ? entero(unidades(m)) : "—"], ["Deseo", m.cant_deseo ?? (m.deseo ? "sí" : "—")], ["Intercambio", m.cant_intercambio ?? (m.intercambio ? "sí" : "—")],
      ["Vender", m.cant_venta ?? (m.vender ? "sí" : "—")], ["Necesita reemplazarse", m.reemplazar ? "Sí" : "No"], ["Valor unitario", v === null ? "—" : euros(v)],
      ["Valor total", v === null ? "—" : euros(v * unidades(m))], ["Condición", condicionTxt(m.condicion) || "—"]], 4);
  } else {
    const t = PC.pestInf, l = D[t].filter((x) => x.moneda_id === m.id);
    c = l.length ? `<table class="pcmov"><tr><th>Fecha</th><th class="n">Cantidad</th><th class="n">Valor</th><th class="n">Suma</th><th>${t === "compras" ? "Comprado a" : "Vendido a"}</th></tr>
      ${l.map((x) => `<tr><td>${esc(fechaTxt(x.fecha))}</td><td class="n">${x.cantidad ?? ""}</td><td class="n">${x.valor == null ? "" : euros(x.valor)}</td>
        <td class="n">${x.valor == null ? "" : euros((x.cantidad ?? 1) * x.valor)}</td><td>${esc(x.persona || "")}</td></tr>`).join("")}</table>`
      : `<div class="pcnota">Sin ${t}. Se añaden en «Editar» → Compras / Ventas.</div>`;
  }
  inf.innerHTML = `<div class="pcpanel pcfill"><div class="pctabs inf">${tabs.map(([k, n]) => `<button data-pi="${k}" class="${PC.pestInf === k ? "si" : ""}">${n}</button>`).join("")}</div><div class="pcinfc">${c}</div></div>`;
  activarFotos(inf);
  inf.querySelectorAll("[data-pi]").forEach((b) => b.addEventListener("click", () => { PC.pestInf = b.dataset.pi; pintarInfPC(); }));
  inf.querySelectorAll("[data-sid]").forEach((b) => b.addEventListener("click", () => {
    inf.querySelectorAll(".pcsi").forEach((x) => x.classList.toggle("si", x === b)); PC._serieSel = Number(b.dataset.sid);
  }));
  inf.querySelectorAll("[data-sid]").forEach((b) => b.addEventListener("dblclick", () => irAFichaPC(Number(b.dataset.sid))));
  $("#pcIrSerie")?.addEventListener("click", () => PC._serieSel && irAFichaPC(PC._serieSel));
  PC._serieSel = null;
}
function irAFichaPC(id) {
  const f = PC.f[seccion];
  PC.sel[seccion] = id;
  if (!PC.lista.some((x) => x.id === id)) { f.texto = ""; f.estados.clear(); f.sinDefinir = false; f.otros.clear(); f.marcados.clear(); }
  pintar();
}
const rejillaPC = (filas, cols) => `<div class="pcrej" style="grid-template-columns:repeat(${cols},auto 1fr)">${filas.map(([n, v]) => `<span>${n}</span><b>${typeof v === "string" ? esc(v) : esc(String(v))}</b>`).join("")}</div>`;

// ============================================================================ barra de estado
function pintarEstadoPC() {
  const lista = ["coleccion", "billetes"].includes(PC.modulo);
  $("#estadoPC").innerHTML = `<span>${lista ? `Mostrando ${entero(PC.lista.length)} registros` : "Listo"}</span>
    <span>${D ? `Base de datos actual: copia del ${esc(D.origen || "PC")} del ${esc(fechaTxt(String(D.creado || "").slice(0, 10)))}${D.cambios ? " · <b>hay cambios sin enviar al PC</b>" : ""}` : ""}</span>`;
}

// ============================================================================ exportar (CSV que abre Excel)
function exportarCSV(lista) {
  const cols = [["indice", "Índice"], ["pais", "País"], ["nombre", "Nombre"], ["periodo", "Serie / período"], ["anio", "Año"],
    ["denominacion", "Denominación"], ["moneda", "Moneda"], ["ceca", "Ceca"], ["catalogo1", "Catálogo"], ["condicion", "Condición"],
    ["estado", "Estado"], ["cantidad", "Cantidad"], ["valor", "Valor"], ["pagado", "Precio compra"], ["ubicacion", "Ubicación"], ["comentario", "Comentario"]];
  const val = (m, k) => k === "nombre" ? titulo(m) : k === "estado" ? ESTADOS.filter(([e]) => m[e]).map(([, n]) => n).join(", ")
    : k === "cantidad" ? (m.tengo ? unidades(m) : "") : k === "valor" ? (valorUnitario(m) ?? "") : m[k] ?? "";
  const cel = (x) => { const s = typeof x === "number" ? String(x).replace(".", ",") : String(x); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const txt = "\ufeff" + [cols.map(([, n]) => n).join(";"), ...lista.map((m) => cols.map(([k]) => cel(val(m, k))).join(";"))].join("\r\n");
  const blob = new Blob([txt], { type: "text/csv;charset=utf-8" });
  const nombre = `Coleccion ${hoy()}.csv`;
  const file = new File([blob], nombre, { type: "text/csv" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: nombre }).catch(() => {}); return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  aviso(`Exportadas ${entero(lista.length)} fichas`);
}
