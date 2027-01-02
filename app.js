/* Gestor Numismático para iPad y iPhone.
   Trabaja con la «Copia DMA» del programa de PC (un .zip con dma.json y la carpeta imagenes/):
   · «Cargar copia del PC»: el PC la crea con Archivo ▾ → Exportar para iPad/iPhone.
   · «Enviar copia al PC»: la app crea otra igual y el PC la carga con Archivo ▾ → Importar desde iPad/iPhone.
   Todo se guarda en el propio iPad/iPhone (IndexedDB); nada se sube a internet. */
"use strict";

// ============================================================================ datos fijos (como motor.py)
const CAMPOS = [
  ["indice", "Índice automático", "txt"], ["nombre", "Nombre", "txt"], ["pais", "País", "txt"],
  ["periodo", "Serie / período", "txt"], ["asunto", "Asunto / conmemoración", "txt"], ["anio", "Año de emisión", "int"],
  ["variante", "Variante / marca", "txt"], ["denominacion", "Denominación", "txt"], ["moneda", "Moneda", "txt"],
  ["tirada", "Tirada", "txt"], ["ceca", "Ceca", "txt"], ["distribucion", "Distribución", "txt"],
  ["catalogo1", "Nº World Coins (KM#)", "txt"], ["catalogo2", "Nº de catálogo", "txt"],
  ["primer_anio", "Primer año de emisión", "int"], ["primera_fecha", "Primera fecha de emisión", "fecha"],
  ["ultimo_anio", "Último año de emisión", "int"], ["ultima_fecha", "Última fecha de emisión", "fecha"],
  ["composicion", "Composición", "txt"], ["comp_detalles", "Detalles de composición", "txt"], ["peso", "Peso (g)", "num"],
  ["diametro", "Diámetro (mm)", "num"], ["grosor", "Grosor (mm)", "num"], ["borde", "Canto", "txt"],
  ["listel", "Listel", "txt"], ["forma", "Forma", "txt"], ["orientacion", "Orientación", "txt"],
  ["anverso", "Anverso", "txt"], ["reverso", "Reverso", "txt"], ["numero_ucoin", "Nº uCoin", "txt"],
  ["indice_personal", "Índice personalizado", "txt"], ["pcgs", "Código PCGS", "txt"], ["rareza", "Escala de rareza", "txt"],
  ["tengo", "Tengo", "bool"], ["deseo", "Deseo", "bool"], ["intercambio", "Intercambio", "bool"], ["vender", "Vender", "bool"],
  ["condicion", "Condición", "txt"], ["tema", "Palabras clave", "txt"], ["grading_empresa", "Empresa de gradación", "txt"],
  ["grading_numero", "Nº de certificado", "txt"], ["grado", "Grado", "txt"], ["ubicacion", "Ubicación", "txt"],
  ["ubic_tipo", "Guardada en", "txt"], ["ubic_album", "Álbum / carpeta", "txt"], ["ubic_hoja", "Nº de hoja / funda", "txt"],
  ["ubic_posicion", "Posición en la hoja", "txt"], ["ubic_capsula", "Cápsula / cartón", "txt"],
  ["ubic_capsula_en", "La cápsula está en", "txt"], ["ubic_contenedor", "Maletín / bandeja / estuche", "txt"],
  ["ubic_bandeja", "Nº de bandeja / hueco", "txt"],
  ["etiqueta", "Etiqueta", "txt"], ["color", "Color (uCoin)", "txt"], ["comentario", "Comentario", "txt"],
  ["clase", "Tipo de pieza", "txt"], ["emisor", "Banco emisor", "txt"], ["firmas", "Firmas", "txt"],
  ["numero_serie", "Nº de serie", "txt"], ["impresor", "Impresor", "txt"], ["marca_agua", "Marca de agua", "txt"],
  ["seguridad", "Elementos de seguridad", "txt"], ["ancho", "Ancho (mm)", "num"], ["alto", "Alto (mm)", "num"],
  ["ucoin_url", "Ficha en uCoin", "txt"], ["colnect", "Colnect (nº o enlace)", "txt"], ["numista", "Numista (N# o enlace)", "txt"],
  ["cantidad", "Cantidad que tengo", "int"], ["cant_deseo", "Cantidad deseada", "int"],
  ["cant_intercambio", "Cantidad para intercambio", "int"], ["cant_venta", "Cantidad para vender", "int"],
  ["reemplazar", "Necesita reemplazarse", "bool"], ["valor_ucoin", "Valor de catálogo (uCoin) €", "num"],
  ["valor_propio", "Valor estimado propio €", "num"], ["fecha_compra", "Fecha de compra", "fecha"],
  ["precio_compra", "Precio pagado €", "num"], ["vendedor", "Comprada a", "txt"], ["vendida", "Vendida", "bool"],
  ["fecha_venta", "Fecha de venta", "fecha"], ["precio_venta", "Precio de venta €", "num"], ["comprador", "Vendida a", "txt"],
  ["img_anverso", "Imagen anverso", "txt"], ["img_reverso", "Imagen reverso", "txt"],
  ["alta", "Registro agregado", "fecha"], ["modificado", "Última modificación", "fecha"],
];
const TIPO = Object.fromEntries(CAMPOS.map(([c, , t]) => [c, t]));
const ETQ = Object.fromEntries(CAMPOS.map(([c, e]) => [c, e]));
const ESTADOS = [["tengo", "Tengo", "TENGO"], ["deseo", "Deseo", "DESEO"], ["intercambio", "Intercambio", "CAMBIO"],
  ["vender", "Vender", "VENTA"]];
const CONDICIONES = ["", "P", "FR", "AG", "G", "VG", "F", "VF", "XF", "AU", "UNC", "BU", "PRF"];
const CONDICION_ES = { P: "Pobre", FR: "Regular", AG: "Casi bien", G: "Bien (BC-)", VG: "Muy bien (BC)",
  F: "Bien conservada (BC+)", VF: "Muy bien conservada (MBC)", XF: "Excelente (EBC)", AU: "Casi sin circular (EBC+)",
  UNC: "Sin circular (SC)", BU: "Brillante sin circular (SC/FDC)", PRF: "Proof (prueba)" };
const LISTAS_FIJAS = {
  condicion: CONDICIONES,
  distribucion: ["Circulación", "Conmemorativa", "Conmemorativa de circulación", "Producto numismático", "BU (cartera)",
    "Proof", "Rollo", "Set anual", "Lingote"],
  composicion: ["Bimetálica", "Cuproníquel", "Níquel-latón", "Acero recubierto de cobre", "Aluminio", "Bronce", "Latón",
    "Cobre", "Níquel", "Plata", "Oro", "Platino", "Acero", "Zinc"],
  comp_detalles: ["Anillo de cuproníquel, centro de níquel-latón", "Anillo de níquel-latón, centro de cuproníquel",
    "Plata 925", "Plata 999", "Oro 916", "Oro 999"],
  borde: ["Liso", "Estriado", "Estriado con leyenda", "Estrías interrumpidas", "Leyenda", "Ondulado", "Decorado", "Seguridad"],
  listel: ["Elevado, sin decorar", "Elevado, decorado", "Sin listel", "Perlado"],
  forma: ["Circular", "Circular con agujero", "Poligonal", "Ondulada", "Cuadrada", "Irregular"],
  orientacion: ["", "Medalla ↑↑", "Moneda ↑↓", "Variable"],
  rareza: ["", "R0 · Común", "R1 · Poco común", "R2 · Escasa", "R3 · Rara", "R4 · Muy rara", "R5 · Extremadamente rara"],
  grading_empresa: ["PCGS", "NGC", "ANACS", "ICG", "SEGS", "PMG"],
  ubic_tipo: ["", "Álbum", "Cápsula", "Cartón (holder 2×2)", "Bandeja / maletín", "Estuche", "Cartera o blíster original",
    "Slab (certificada)", "Bolsita", "Suelta"],
  ubic_capsula_en: ["", "Álbum", "Maletín", "Bandeja", "Estuche", "Caja", "Suelta"],
};
// ubicación: qué casillas tienen sentido según dónde esté guardada (las demás se apagan), como en el PC
const CAMPOS_UBIC = ["ubic_album", "ubic_hoja", "ubic_posicion", "ubic_capsula", "ubic_capsula_en", "ubic_contenedor", "ubic_bandeja"];
const UBIC_ACTIVOS = {
  "Álbum": ["ubic_album", "ubic_hoja", "ubic_posicion", "ubic_capsula"],
  "Cápsula": ["ubic_capsula", "ubic_capsula_en"], "Cartón (holder 2×2)": ["ubic_capsula", "ubic_capsula_en"],
  "Bandeja / maletín": ["ubic_contenedor", "ubic_bandeja", "ubic_capsula"], "Estuche": ["ubic_contenedor", "ubic_bandeja", "ubic_capsula"],
  "Cartera o blíster original": ["ubic_contenedor", "ubic_bandeja"], "Slab (certificada)": ["ubic_contenedor", "ubic_bandeja"],
  "Bolsita": ["ubic_contenedor", "ubic_bandeja"], "Suelta": ["ubic_contenedor", "ubic_bandeja"],
};
const UBIC_MATERIAL = { ubic_album: "album", ubic_capsula: "capsula", ubic_contenedor: "contenedor" };
const ETQ_UBIC = { ubicacion: "Lugar (habitación, armario…)", ubic_hoja: "Hoja / funda nº", ubic_posicion: "Posición en la hoja",
  ubic_bandeja: "Bandeja / hueco nº" };
// listas y etiquetas propias de los billetes
const LISTAS_BILLETE = {
  composicion: ["Papel", "Papel de algodón", "Polímero", "Híbrido (papel y polímero)"],
  distribucion: ["Circulación", "Conmemorativo", "Espécimen", "Reposición", "Error", "Prueba"],
  seguridad: ["Hilo de seguridad", "Holograma", "Banda holográfica", "Tinta que cambia de color", "Ventana transparente",
    "Microimpresión", "Fibras fluorescentes"],
  marca_agua: ["Retrato", "Escudo", "Valor", "Retrato y valor"],
  forma: ["Rectangular", "Vertical", "Irregular"],
};
const ETQ_BILLETE = { denominacion: "Valor facial", catalogo1: "Nº Pick (P#)", catalogo2: "Otro catálogo",
  composicion: "Material", ceca: "Lugar de impresión", distribucion: "Tipo de emisión", periodo: "Serie / emisión",
  primera_fecha: "Fecha de emisión", ultima_fecha: "Fecha de retirada", pcgs: "Certificado (PMG…)",
  valor_ucoin: "Valor de catálogo €" };
const esBillete = (m) => (m && m.clase) === "billete";
const SOLO_LISTA = new Set(["condicion", "orientacion", "rareza", "ubic_tipo", "ubic_capsula_en"]);   // desplegable cerrado
const LISTAS_DINAMICAS = new Set(["pais", "periodo", "moneda", "denominacion", "asunto", "ceca", "composicion",
  "comp_detalles", "borde", "listel", "forma", "tema", "ubicacion", "etiqueta", "color", "distribucion", "anverso",
  "reverso", "tirada", "grading_empresa", "emisor", "firmas", "impresor", "marca_agua", "seguridad"]);
const VER_POR = [["clase", "Moneda o billete"], ["pais", "País"], ["periodo", "Serie / período"], ["moneda", "Moneda"], ["denominacion", "Denominación"],
  ["anio", "Año de emisión"], ["decada", "Década"], ["asunto", "Asunto / conmemoración"], ["condicion", "Condición"],
  ["composicion", "Composición"], ["distribucion", "Distribución"], ["ceca", "Ceca"], ["forma", "Forma"],
  ["rareza", "Escala de rareza"], ["tema", "Palabras clave"], ["ubicacion", "Ubicación"], ["etiqueta", "Etiqueta"]];
const VALORES_ESTAD = [["registros", "Nº de registros", false], ["cantidad", "Cantidad que tengo", false],
  ["valor", "Valor estimado", true], ["pagado", "Precio de compra", true], ["cobrado", "Valor de venta", true],
  ["catalogo", "Valor de catálogo", true]];
const SIN_DEFINIR = "(sin definir)";
const CAMPOS_BUSQUEDA = ["indice", "nombre", "pais", "periodo", "moneda", "denominacion", "anio", "variante", "asunto",
  "catalogo1", "catalogo2", "comentario", "etiqueta", "ubicacion", "ceca", "tema", "composicion", "numero_ucoin",
  "indice_personal", "emisor", "numero_serie", "firmas", "impresor", "ubic_tipo", "ubic_album", "ubic_capsula", "ubic_contenedor"];
// formulario: (sección, [campos]) — como las pestañas de la ficha del PC
const SECCIONES = [
  ["General", ["nombre", "pais", "periodo", "asunto", "anio", "variante", "denominacion", "moneda", "tirada", "ceca", "distribucion"]],
  ["Estado", ["tengo", "deseo", "intercambio", "vender", "condicion", "reemplazar"]],
  ["Cantidades y valor", ["cantidad", "cant_deseo", "cant_intercambio", "cant_venta", "valor_ucoin", "valor_propio"]],
  ["Catálogo e índices", ["catalogo1", "catalogo2", "numero_ucoin", "indice", "indice_personal", "pcgs", "rareza", "ucoin_url"]],
  ["Emisión", ["primer_anio", "primera_fecha", "ultimo_anio", "ultima_fecha"]],
  ["Tamaño / forma", ["composicion", "comp_detalles", "peso", "diametro", "grosor", "borde", "listel", "forma", "orientacion"]],
  ["Motivo", ["anverso", "reverso"]],
  ["Ubicación", ["ubic_tipo", "ubicacion", "ubic_capsula", "ubic_capsula_en", "ubic_album", "ubic_hoja", "ubic_posicion",
    "ubic_contenedor", "ubic_bandeja"]],
  ["Gradación profesional", ["grading_empresa", "grading_numero", "grado"]],
  ["Personal", ["etiqueta", "color", "tema", "comentario"]],
];
const SECCIONES_BILLETE = [
  ["General", ["nombre", "pais", "periodo", "asunto", "anio", "variante", "denominacion", "moneda", "emisor", "tirada", "ceca", "distribucion"]],
  ["Estado", ["tengo", "deseo", "intercambio", "vender", "condicion", "reemplazar"]],
  ["Cantidades y valor", ["cantidad", "cant_deseo", "cant_intercambio", "cant_venta", "valor_ucoin", "valor_propio"]],
  ["Catálogo", ["catalogo1", "catalogo2", "indice", "indice_personal", "pcgs", "rareza", "colnect", "numista"]],
  ["Billete", ["numero_serie", "firmas", "composicion", "ancho", "alto", "impresor", "marca_agua", "seguridad"]],
  ["Emisión", ["primera_fecha", "ultima_fecha"]],
  ["Motivo", ["anverso", "reverso"]],
  ["Ubicación", ["ubic_tipo", "ubicacion", "ubic_capsula", "ubic_capsula_en", "ubic_album", "ubic_hoja", "ubic_posicion",
    "ubic_contenedor", "ubic_bandeja"]],
  ["Gradación profesional", ["grading_empresa", "grading_numero", "grado"]],
  ["Personal", ["etiqueta", "color", "tema", "comentario"]],
];
const AYUDAS_BILLETE = { catalogo1: "Ej.: P# 160 (Pick)", numero_serie: "Ej.: 9A1234567",
  nombre: "Vacío = se forma solo (valor facial y asunto)." };
const AYUDAS = { nombre: "Vacío = se forma solo (denominación y asunto).", valor_propio: "Si lo rellenas, manda sobre el de catálogo.",
  catalogo1: "Ej.: KM# 336 (Krause)", indice: "Vacío = el siguiente número." };
const BUSQUEDA_WEB = [["uCoin", "https://www.google.com/search?q=site%3Aucoin.net+"],
  ["Numista", "https://es.numista.com/catalogue/index.php?r="], ["eBay", "https://www.ebay.es/sch/i.html?_nkw="],
  ["todocoleccion", "https://www.todocoleccion.net/buscador?bu="]];
const FORMATO = "DMA-Numismatica";
const POR_PAGINA = 120;

// ============================================================================ utilidades
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const vacio = (x) => x === null || x === undefined || (typeof x === "string" && x.trim() === "");
const normalizar = (s) => String(s ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function aNumero(x) {
  if (vacio(x) || typeof x === "boolean") return null;
  if (typeof x === "number") return x;
  let s = String(x).trim().replace(/[€$\s]/g, "");
  if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
const aEntero = (x) => { const n = aNumero(x); return n === null ? null : Math.round(n); };
function aFecha(x) {
  if (vacio(x)) return null;
  const s = String(x).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) { const a = m[3].length === 2 ? "20" + m[3] : m[3]; return `${a}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  return null;
}
const fechaTxt = (iso) => { const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || ""); };
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const fmtEur = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const euros = (x) => (x === null || x === undefined ? "—" : fmtEur.format(x) + " €");
const numTxt = (x) => (x === null || x === undefined ? "" : Number.isInteger(x) ? String(x) : String(x).replace(".", ","));
const entero = (n) => new Intl.NumberFormat("es-ES").format(n);
function convertir(c, v) {
  const t = TIPO[c] || "txt";
  if (t === "int") return aEntero(v);
  if (t === "num") return aNumero(v);
  if (t === "fecha") return aFecha(v);
  if (t === "bool") return v ? 1 : 0;
  return vacio(v) ? null : String(v).trim();
}
const valorUnitario = (m) => (m.valor_propio !== null && m.valor_propio !== undefined ? m.valor_propio : m.valor_ucoin ?? null);
const unidades = (m) => (!m.tengo ? 0 : m.cantidad === null || m.cantidad === undefined ? 1 : m.cantidad);
function nombreAuto(m) {
  let base = [m.denominacion, m.variante].filter((x) => !vacio(x)).join(" ");
  if (m.asunto) base = base ? `${base} (${m.asunto})` : m.asunto;
  return base || m.pais || "(sin nombre)";
}
const titulo = (m) => m.nombre || nombreAuto(m);
const claveTipo = (m) => ["pais", "denominacion", "anio", "variante", "catalogo1", "asunto"].map((k) => normalizar(m[k])).join("|");
function valorVerPor(m, clave) {
  if (clave === "clase") return esBillete(m) ? "Billete" : "Moneda";
  if (clave === "decada") return m.anio ? `${Math.floor(m.anio / 10) * 10}s` : SIN_DEFINIR;
  return vacio(m[clave]) ? SIN_DEFINIR : String(m[clave]);
}
function condicionTxt(c) { return c ? (CONDICION_ES[c] ? `${c} · ${CONDICION_ES[c]}` : c) : ""; }

// ============================================================================ almacenamiento (IndexedDB)
const BD = (() => {
  let abierta;
  function abrir() {
    if (abierta) return abierta;
    abierta = new Promise((ok, mal) => {
      const r = indexedDB.open("dma-numismatica", 2);
      r.onupgradeneeded = () => {   // v2: almacén «pdf» para los catálogos (PDF, portadas y texto para buscar)
        const db = r.result;
        for (const al of ["kv", "img", "mini", "pdf"]) if (!db.objectStoreNames.contains(al)) db.createObjectStore(al);
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
    return abierta;
  }
  async function op(almacen, modo, fn) {
    const db = await abrir();
    return new Promise((ok, mal) => {
      const tx = db.transaction(almacen, modo);
      const res = fn(tx.objectStore(almacen));
      tx.oncomplete = () => ok(res && "result" in res ? res.result : undefined);
      tx.onerror = () => mal(tx.error);
      tx.onabort = () => mal(tx.error || new Error("Sin espacio en el dispositivo"));
    });
  }
  return {
    leer: (al, k) => op(al, "readonly", (s) => s.get(k)),
    poner: (al, k, v) => op(al, "readwrite", (s) => s.put(v, k)),
    quitar: (al, k) => op(al, "readwrite", (s) => s.delete(k)),
    vaciar: (al) => op(al, "readwrite", (s) => s.clear()),
    claves: (al) => op(al, "readonly", (s) => s.getAllKeys()),
    async ponerVarios(al, pares) {
      const db = await abrir();
      return new Promise((ok, mal) => {
        const tx = db.transaction(al, "readwrite");
        const s = tx.objectStore(al);
        for (const [k, v] of pares) s.put(v, k);
        tx.oncomplete = ok; tx.onerror = () => mal(tx.error); tx.onabort = () => mal(tx.error || new Error("Sin espacio en el dispositivo"));
      });
    },
  };
})();

// ============================================================================ estado
let D = null;                 // {formato, version, origen, creado, monedas, compras, ventas, catalogo, cargada, enviada, cambios}
let MON = [];                 // monedas con totales de compras/ventas
const urls = new Map();       // nombre de imagen → objectURL (miniatura o grande)
// filtros de la lista: unos para las monedas y otros para los billetes
const filtros = {
  moneda: { texto: "", estado: "todas", verPor: "", valor: "", orden: "nombre", mostrar: POR_PAGINA, otro: "" },
  billete: { texto: "", estado: "todas", verPor: "", valor: "", orden: "nombre", mostrar: POR_PAGINA, otro: "" },
};
let filtro = filtros.moneda;
let seccion = "moneda";        // última lista vista: «Nueva» crea una moneda o un billete
const estad = { verPor: "pais", valor: "registros", orden: "nombre", sinDefinir: true };
let editando = null;          // {id, datos, compras, ventas, fotos: {img_anverso: nombre|null}}

function calcular() {
  const tot = {};
  for (const [t, k] of [["compras", "pagado"], ["ventas", "cobrado"]]) {
    for (const f of D[t]) {
      const d = (tot[f.moneda_id] ||= {});
      d[k] = (d[k] || 0) + (f.cantidad ?? 1) * (f.valor ?? 0);
      d["f_" + t] = (d["f_" + t] || 0) + 1;
    }
  }
  MON = D.monedas.map((m) => {
    const d = tot[m.id] || {};
    return { ...m, pagado: d.f_compras ? d.pagado : null, cobrado: d.f_ventas ? d.cobrado : null };
  });
}
async function guardarEstado(cambio = true) {
  if (cambio) D.cambios = true;
  await BD.poner("kv", "datos", D);
  calcular();
}
function siguienteIndice() {
  let max = 0;
  for (const m of D.monedas) if (/^\d+$/.test(m.indice || "")) max = Math.max(max, parseInt(m.indice, 10));
  return String(max + 1).padStart(7, "0");
}

// ============================================================================ imágenes
async function urlImagen(nombre, grande = false) {
  if (!nombre) return null;
  const clave = (grande ? "G:" : "M:") + nombre;
  if (urls.has(clave)) return urls.get(clave);
  let blob = grande ? null : await BD.leer("mini", nombre);
  if (!blob) {
    const orig = await BD.leer("img", nombre);
    if (!orig) return null;
    if (grande) blob = orig;
    else {
      blob = (await reducir(orig, 240, 0.8)) || orig;
      BD.poner("mini", nombre, blob).catch(() => {});
    }
  }
  const u = URL.createObjectURL(blob);
  urls.set(clave, u);
  return u;
}
function cargarImagen(blob) {
  return new Promise((ok, mal) => {
    const u = URL.createObjectURL(blob);
    const im = new Image();
    im.onload = () => { URL.revokeObjectURL(u); ok(im); };
    im.onerror = () => { URL.revokeObjectURL(u); mal(new Error("No se puede leer la imagen")); };
    im.src = u;
  });
}
async function reducir(blob, lado, calidad = 0.85) {
  try {
    const im = await cargarImagen(blob);
    const k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.naturalWidth * k));
    c.height = Math.max(1, Math.round(im.naturalHeight * k));
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    const png = blob.type === "image/png";            // monedas recortadas con fondo transparente
    return await new Promise((ok) => c.toBlob(ok, png ? "image/png" : "image/jpeg", calidad));
  } catch { return null; }
}
const observador = "IntersectionObserver" in window ? new IntersectionObserver((ents) => {
  for (const e of ents) if (e.isIntersecting) { observador.unobserve(e.target); pintarFoto(e.target); }
}, { rootMargin: "300px" }) : null;
async function pintarFoto(el) {
  const u = await urlImagen(el.dataset.img, el.dataset.grande === "1");
  if (u) { el.src = u; el.classList.remove("sin"); }
}
function activarFotos(raiz) {
  raiz.querySelectorAll("img[data-img]").forEach((el) => (observador ? observador.observe(el) : pintarFoto(el)));
}
const fotoHtml = (nombre, cls = "foto", grande = false) =>
  nombre ? `<img class="${cls}" data-img="${esc(nombre)}" data-grande="${grande ? 1 : 0}" alt="">`
    : `<div class="${cls} sin hueco">sin foto</div>`;

// ============================================================================ interfaz común
function aviso(txt, ms = 2600) {
  document.querySelectorAll(".aviso").forEach((x) => x.remove());   // un aviso nuevo sustituye al anterior
  const a = document.createElement("div");
  a.className = "aviso"; a.textContent = txt;
  document.body.appendChild(a);
  setTimeout(() => a.remove(), ms);
}
function hoja(titulo, opciones, texto) {
  return new Promise((ok) => {
    const v = document.createElement("div");
    v.className = "velo";
    v.innerHTML = `<div class="hoja">${titulo ? `<h3>${esc(titulo)}</h3>` : ""}${texto ? `<p>${texto}</p>` : ""}${opciones.map((o, i) =>
      `<button class="op ${o.malo ? "malo" : ""}" data-i="${i}">${esc(o.txt)}${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</button>`).join("")}
      <button class="op" data-i="-1" style="text-align:center;color:var(--texto2)">Cancelar</button></div>`;
    v.addEventListener("click", (e) => {
      const b = e.target.closest("button.op");
      if (!b && e.target !== v) return;
      v.remove();
      ok(b ? Number(b.dataset.i) : -1);
    });
    document.body.appendChild(v);
  });
}
async function confirmar(titulo, texto, si = "Sí", malo = false) {
  return (await hoja(titulo, [{ txt: si, malo }], texto)) === 0;
}
function progreso(txt) {
  let p = $(".progreso");
  if (txt === null) { p?.remove(); return; }
  if (!p) { p = document.createElement("div"); p.className = "progreso"; p.innerHTML = "<div></div>"; document.body.appendChild(p); }
  p.firstChild.textContent = txt;
}
const TITULO_APP = `<img class="logo" src="icono-180.png" alt="">Gestor Numismático`;
function cabecera({ titulo: t, atras = false, botones = "", herramientas = "" }) {
  $("#titulo").innerHTML = t;
  $("#atras").classList.toggle("oculto", !atras);
  $("#botonesCab").innerHTML = botones;
  $("#herramientas").innerHTML = herramientas;
}
const MESES_LARGO = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const tarjetaCifra = (color, titulo, valor, sub) =>
  `<div class="cifra c-${color}"><span>${esc(titulo)}</span><b>${valor}</b><small>${esc(sub)}</small></div>`;
function marcarPie(r) {
  document.querySelectorAll("nav.pie button").forEach((b) => b.classList.toggle("si", b.dataset.ir === r));
}

// ============================================================================ rutas
function ir(ruta) { if (location.hash !== "#" + ruta) location.hash = ruta; else pintar(); }
window.addEventListener("hashchange", () => pintar());
$("#atras").addEventListener("click", () => history.length > 1 ? history.back() : ir("coleccion"));
document.querySelectorAll("nav.pie button").forEach((b) => b.addEventListener("click", () => ir(b.dataset.ir)));
$("#menu").addEventListener("click", menu);

async function pintar() {
  window.scrollTo(0, 0);
  const [r, arg] = location.hash.replace(/^#/, "").split("/");
  $("#pie").classList.toggle("oculto", !D);
  $("#vista").scrollTop = 0;
  if (typeof pcAntes === "function" && pcAntes(r, arg)) return;   // iPad: aspecto del programa del PC
  if (!D) return portada();
  if (r !== "editar" && r !== "nueva") editando = null;
  marcarPie(r === "material" ? "materiales" : ["etiquetas", "separadores", "seguro", "catalogos", "catalogo"].includes(r)
    ? "herramientas" : r || "inicio");
  if (r !== "catalogo" && typeof cerrarVisorCatalogo === "function") cerrarVisorCatalogo();
  if (r === "coleccion") return vistaColeccion("moneda");
  if (r === "billetes") return vistaColeccion("billete");
  if (r === "moneda") return vistaMoneda(Number(arg));
  if (r === "editar") return vistaEditar(Number(arg));
  if (r === "nueva") return vistaEditar(null, arg ? Number(arg) : null);
  if (r === "estadisticas") return vistaEstadisticas();
  if (r === "herramientas") return vistaHerramientas();
  if (r === "materiales") return vistaMateriales();
  if (r === "material") return vistaMaterial(Number(arg));
  if (r === "etiquetas") return vistaEtiquetas(arg);
  if (r === "separadores") return vistaSeparadores();
  if (r === "seguro") return vistaSeguro();
  if (r === "catalogos") return vistaCatalogos();
  if (r === "catalogo") return vistaCatalogo(Number(arg), location.hash.split("/")[2]);
  return vistaInicio();
}

// ============================================================================ portada
function portada() {
  cabecera({ titulo: TITULO_APP });
  $("#vista").innerHTML = `<div class="portada">
    <img src="icono-192.png" alt="">
    <h2>Tu colección en el iPad y el iPhone</h2>
    <p>En el programa del PC: <b>Archivo ▾ → Exportar para iPad/iPhone</b>. Pasa el archivo <b>.zip</b> al iPad
    (AirDrop, iCloud Drive, correo…) y cárgalo aquí.</p>
    <button class="boton pri" id="cargar">Cargar copia (del PC o de seguridad)…</button>
    <button class="boton" id="desdeUcoin">Importar desde uCoin (Excel)…</button>
    <button class="boton" id="vaciaNueva">Empezar una colección vacía</button>
    <p style="font-size:13px">Los datos se quedan en este dispositivo: no se suben a ningún sitio.</p></div>`;
  $("#cargar").onclick = () => $("#elegirCopia").click();
  $("#desdeUcoin").onclick = () => elegirExcelUcoin();
  $("#vaciaNueva").onclick = async () => {
    D = { formato: FORMATO, version: 1, origen: "iPad", creado: new Date().toISOString().slice(0, 19), monedas: [],
      compras: [], ventas: [], catalogo: null, cargada: hoy(), cambios: false };
    await guardarEstado(false);
    ir("inicio");
  };
}

// ============================================================================ inicio
function vistaInicio() {
  cabecera({ titulo: TITULO_APP });
  const tengo = MON.filter((m) => m.tengo);
  const uds = MON.reduce((s, m) => s + unidades(m), 0);
  const valor = MON.reduce((s, m) => s + (valorUnitario(m) || 0) * unidades(m), 0);
  const pagado = MON.reduce((s, m) => s + (m.pagado || 0), 0);
  const cobrado = MON.reduce((s, m) => s + (m.cobrado || 0), 0);
  const paises = new Set(tengo.filter((m) => m.pais).map((m) => m.pais));
  const distintas = new Set(tengo.map(claveTipo)).size;
  const anios = tengo.map((m) => m.anio).filter(Boolean);
  const nMon = MON.filter((m) => !esBillete(m)).length;
  const uMon = MON.filter((m) => !esBillete(m)).reduce((x, m) => x + unidades(m), 0);
  const uBil = MON.filter(esBillete).reduce((x, m) => x + unidades(m), 0);
  const porPais = {};
  for (const m of tengo) {
    const p = (porPais[m.pais || "(sin país)"] ||= { f: 0, u: 0, v: 0 });
    p.f++; p.u += unidades(m); p.v += (valorUnitario(m) || 0) * unidades(m);
  }
  const top = Object.entries(porPais).sort((a, b) => b[1].f - a[1].f).slice(0, 12);
  const maxF = top.length ? top[0][1].f : 1;
  const cond = {};
  for (const m of tengo) { const c = m.condicion || "Sin indicar"; cond[c] = (cond[c] || 0) + unidades(m); }
  const orden = (c) => { const i = CONDICIONES.indexOf(c); return i < 0 ? 99 : i; };
  const condOrd = Object.entries(cond).sort((a, b) => orden(b[0]) - orden(a[0]));
  const ultimas = [...MON].sort((a, b) => String(b.alta || "").localeCompare(String(a.alta || "")) || b.id - a.id).slice(0, 8);
  const est = ESTADOS.map(([k, n]) => [k, n, MON.filter((m) => m[k]).length]);
  const dias = diasDesde(D.copia);
  const aviso_ = D.cambios && (dias === null || dias >= 7) ? `<div class="panel"><div style="padding:12px 14px">${dias === null
    ? "Aún no has guardado ninguna copia de seguridad de esta colección." : `Tu última copia de seguridad es de hace ${dias} días y tienes cambios nuevos.`}
    Guárdala en Archivos / iCloud Drive: si el dispositivo se estropea o se borra la app, la recuperas con «Restaurar».
    <button class="boton pri" id="enviarYa" style="margin-left:8px">Guardar copia de seguridad</button></div></div>` : "";
  $("#vista").innerHTML = `${aviso_}
  <h2 class="saludo">Hola · ${MESES_LARGO[new Date().getMonth()]} ${new Date().getFullYear()}</h2>
  <div class="cifras">
    ${tarjetaCifra("naranja", "Fichas", entero(MON.length), `${entero(nMon)} monedas · ${entero(MON.length - nMon)} billetes`)}
    ${tarjetaCifra("verde", "Valor estimado", euros(valor), valor && pagado ? `${valor >= pagado ? "+" : ""}${euros(valor - pagado)} de ganancia` : "según las fichas")}
    ${tarjetaCifra("azul", "Monedas que tengo", entero(uMon), "unidades")}
    ${tarjetaCifra("azul", "Billetes que tengo", entero(uBil), "unidades")}
    ${tarjetaCifra("morado", "Distintas", entero(distintas), "tipos diferentes")}
    ${tarjetaCifra("turquesa", "Países", entero(paises.size), anios.length ? `de ${Math.min(...anios)} a ${Math.max(...anios)}` : "sin años")}
    ${tarjetaCifra("rojo", "Pagado", euros(pagado), "lo que te ha costado")}
    ${tarjetaCifra("gris", "Vendido", euros(cobrado), "cobrado por ventas")}
  </div>
  <div class="panel"><h2>Estado</h2><div class="enlaces">${est.map(([k, n, c]) =>
    `<a href="#coleccion" data-estado="${k}">${n}: <b>${entero(c)}</b></a>`).join("")}</div></div>
  <div class="dos">
    <div class="panel"><h2>Por país</h2><table>${top.map(([p, d]) => `<tr><td><a href="#coleccion" data-pais="${esc(p)}"
      style="color:inherit;text-decoration:none">${banderaHtml(p)}${esc(p)}</a><div class="bar" style="width:${(d.f / maxF) * 100}%"></div></td>
      <td class="n">${entero(d.f)} fichas<br><small style="color:var(--texto2)">${euros(d.v)}</small></td></tr>`).join("") ||
      `<tr><td class="vacio">Sin monedas</td></tr>`}</table></div>
    <div class="panel"><h2>Condición (unidades)</h2><table>${condOrd.map(([c, n]) =>
      `<tr><td>${esc(condicionTxt(c === "Sin indicar" ? "" : c) || c)}</td><td class="n">${entero(n)}</td></tr>`).join("") ||
      `<tr><td class="vacio">Sin monedas</td></tr>`}</table></div>
  </div>
  <div class="panel" style="margin-top:12px"><h2>Últimas añadidas</h2><div style="padding:8px" class="rejilla">
    ${ultimas.map(tarjeta).join("") || `<div class="vacio">Todavía no hay monedas. Pulsa «Nueva».</div>`}</div></div>`;
  activarFotos($("#vista"));
  $("#enviarYa")?.addEventListener("click", copiaSeguridad);
  $("#vista").querySelectorAll("[data-estado]").forEach((a) => a.addEventListener("click", () => {
    seccion = "moneda"; filtro = filtros.moneda;
    Object.assign(filtro, { estado: a.dataset.estado, verPor: "", valor: "", texto: "", mostrar: POR_PAGINA });
  }));
  $("#vista").querySelectorAll("[data-pais]").forEach((a) => a.addEventListener("click", () => {
    seccion = "moneda"; filtro = filtros.moneda;
    Object.assign(filtro, { estado: "todas", verPor: "pais", valor: a.dataset.pais === "(sin país)" ? SIN_DEFINIR : a.dataset.pais, texto: "", mostrar: POR_PAGINA });
  }));
  enlazarTarjetas();
}

// ============================================================================ colección
function tarjeta(m) {
  const sub = banderaHtml(m.pais) + esc([m.pais, m.anio, m.ceca].filter((x) => !vacio(x)).join(" · "));
  const chips = ESTADOS.filter(([k]) => m[k]).map(([k, , c]) => `<span class="chip ${k}">${c}</span>`).join("");
  const cond = m.condicion ? `<span class="chip gris">${esc(m.condicion)}</span>` : "";
  const cant = m.tengo && (m.cantidad ?? 1) > 1 ? `<span class="chip gris">×${m.cantidad}</span>` : "";
  const v = valorUnitario(m);
  return `<button class="mon${esBillete(m) ? " bil" : ""}" data-id="${m.id}"><span class="fotos">${fotoHtml(m.img_anverso)}${fotoHtml(m.img_reverso)}</span>
    <span class="datos"><span class="tit">${esc(titulo(m))}</span><span class="sub">${sub}</span>
    <span class="chips">${chips}${cond}${cant}${v !== null ? `<span class="precio">${euros(v)}</span>` : ""}</span></span></button>`;
}
// «Vista de fichas» (como en el PC): fotos grandes y los datos principales en pastillas
const vistaFichas = () => { try { return localStorage.getItem("vista_fichas") === "1"; } catch { return false; } };
function tarjetaFicha(m) {
  const b = esBillete(m), v = valorUnitario(m);
  const pastillas = (b ? [["Valor facial", m.denominacion], ["Año", m.anio], ["Pick", m.catalogo1], ["Nº serie", m.numero_serie], ["Estado", m.condicion]]
    : [["Año", m.anio], ["Ceca", m.ceca], ["KM#", kmEtq(m, false) || m.catalogo1], ["Metal", m.composicion], ["Estado", m.condicion]])
    .filter(([, x]) => !vacio(x)).map(([k, x]) => `<span class="pas"><i>${k}</i>${esc(x)}</span>`).join("");
  const chips = ESTADOS.filter(([k]) => m[k]).map(([k, , c]) => `<span class="chip ${k}">${c}</span>`).join("");
  return `<button class="mon ficha${b ? " bil" : ""}" data-id="${m.id}"><span class="fotos">${fotoHtml(m.img_anverso)}${fotoHtml(m.img_reverso)}</span>
    <span class="datos"><span class="tit">${esc(titulo(m))}</span><span class="sub">${banderaHtml(m.pais)}${esc([m.pais, m.periodo].filter((x) => !vacio(x)).join(" · "))}</span>
    ${m.asunto ? `<span class="asu">${esc(m.asunto)}</span>` : ""}<span class="pastillas">${pastillas}</span>
    <span class="chips">${chips}${(m.cantidad ?? 1) > 1 && m.tengo ? `<span class="chip gris">×${m.cantidad}</span>` : ""}${v !== null ? `<span class="precio">${euros(v)}</span>` : ""}</span></span></button>`;
}
function enlazarTarjetas() {
  $("#vista").querySelectorAll(".mon").forEach((b) => b.addEventListener("click", () => ir("moneda/" + b.dataset.id)));
}
function filtradas() {
  const terminos = normalizar(filtro.texto).split(/\s+/).filter(Boolean);
  let rep = null;
  if (filtro.otro === "repetidas") {            // misma moneda en varias fichas o cantidad > 1 (como el PC)
    const g = {};
    for (const m of MON) if (m.tengo) (g[claveTipo(m)] ||= []).push(m);
    rep = new Set();
    for (const x of Object.values(g)) if (x.length > 1 || x.reduce((s, m) => s + unidades(m), 0) > 1) x.forEach((m) => rep.add(m.id));
  }
  let l = MON.filter((m) => {
    if (esBillete(m) !== (seccion === "billete")) return false;
    if (rep && !rep.has(m.id)) return false;
    if (filtro.otro === "conmem" && !(m.asunto || normalizar(m.distribucion).includes("conmem"))) return false;
    if (filtro.otro === "sin_imagen" && (m.img_anverso || m.img_reverso)) return false;
    if (filtro.estado === "ninguno" ? ESTADOS.some(([k]) => m[k]) : filtro.estado !== "todas" && !m[filtro.estado]) return false;
    if (filtro.verPor && filtro.valor !== "" && valorVerPor(m, filtro.verPor) !== filtro.valor) return false;
    if (terminos.length) {
      const t = normalizar(CAMPOS_BUSQUEDA.map((k) => m[k] ?? "").join(" ") + " " + titulo(m));
      return terminos.every((x) => t.includes(x));
    }
    return true;
  });
  const cmpTxt = (a, b) => normalizar(a).localeCompare(normalizar(b), "es");
  const ord = {
    nombre: (a, b) => cmpTxt(a.pais, b.pais) || cmpTxt(a.moneda, b.moneda) || (b.anio || 0) - (a.anio || 0) || a.id - b.id,
    titulo: (a, b) => cmpTxt(titulo(a), titulo(b)),
    anio: (a, b) => (a.anio || 9999) - (b.anio || 9999) || cmpTxt(a.pais, b.pais),
    anio_desc: (a, b) => (b.anio || 0) - (a.anio || 0) || cmpTxt(a.pais, b.pais),
    valor: (a, b) => (valorUnitario(b) || 0) - (valorUnitario(a) || 0),
    alta: (a, b) => String(b.alta || "").localeCompare(String(a.alta || "")) || b.id - a.id,
    indice: (a, b) => String(a.indice || "").localeCompare(String(b.indice || "")),
  }[filtro.orden];
  return l.sort(ord);
}
function vistaColeccion(clase = seccion) {
  seccion = clase;
  filtro = filtros[clase];
  const billetes = clase === "billete";
  const grupos = filtro.verPor ? contarGrupos(filtro.verPor) : [];
  cabecera({
    titulo: billetes ? "Billetes" : "Monedas",
    botones: `<button class="bcab" id="nuevaLista">+ ${billetes ? "Billete" : "Moneda"}</button>`,
    herramientas: `<div class="barra"><input type="search" id="buscar" placeholder="${billetes ? "Buscar (país, año, Pick, nº de serie…)" : "Buscar (país, año, asunto, KM#…)"}" value="${esc(filtro.texto)}">
      <select id="orden" aria-label="Orden">${[["nombre", "País y moneda"], ["titulo", "Nombre"], ["anio", "Año ↑"], ["anio_desc", "Año ↓"],
        ["valor", "Valor"], ["alta", "Últimas añadidas"], ["indice", "Índice"]].map(([k, n]) =>
        `<option value="${k}" ${k === filtro.orden ? "selected" : ""}>${n}</option>`).join("")}</select>
      <button class="bvista" id="modoVista" title="Cambiar entre tarjetas y fichas">${vistaFichas() ? "▦ Tarjetas" : "▤ Fichas"}</button></div>
      <div class="barra"><select id="verPor" aria-label="Ver por"><option value="">Ver por…</option>${VER_POR.map(([k, n]) =>
        `<option value="${k}" ${k === filtro.verPor ? "selected" : ""}>${n}</option>`).join("")}</select>
      <select id="valor" aria-label="Valor" ${filtro.verPor ? "" : "disabled"} style="flex:1 1 auto;max-width:none">
        <option value="">${filtro.verPor ? "Todos" : "—"}</option>${grupos.map(([g, n]) =>
        `<option value="${esc(g)}" ${g === filtro.valor ? "selected" : ""}>${esc(g)} (${n})</option>`).join("")}</select></div>
      <div class="seg" id="seg">${[["todas", "Todas"], ...ESTADOS.map(([k, n]) => [k, n])].map(([k, n]) =>
        `<button data-e="${k}" class="${k === filtro.estado ? "si" : ""}">${n}</button>`).join("")}</div>
      <div class="barra"><select id="otro" aria-label="Otros"><option value="">Otros: ninguno</option>${[["repetidas", "Repetidas"], ["conmem", "Conmemorativas"], ["sin_imagen", "Sin imagen"]].map(([k, n]) =>
        `<option value="${k}" ${k === filtro.otro ? "selected" : ""}>${n}</option>`).join("")}</select>
        <button class="bvista" id="listaAcciones">⤓ Exportar / Imprimir</button></div>`,
  });
  const pintarLista = () => {
    const l = filtradas();
    const vis = l.slice(0, filtro.mostrar);
    const total = MON.filter((m) => esBillete(m) === billetes).length;
    $("#vista").innerHTML = `<div class="info"><span>${entero(l.length)} de ${entero(total)} ${billetes ? "billetes" : "fichas"}</span>
      <span>${euros(l.reduce((s, m) => s + (valorUnitario(m) || 0) * unidades(m), 0))}</span></div>
      ${l.length ? `<div class="rejilla${vistaFichas() ? " fichas" : ""}">${vis.map(vistaFichas() ? tarjetaFicha : tarjeta).join("")}</div>` : `<div class="vacio">${total ? `No hay ${billetes ? "billetes" : "monedas"} con este filtro.` : billetes ? "Todavía no hay billetes. Pulsa «+ Billete»." : "Todavía no hay monedas."}</div>`}
      ${l.length > vis.length ? `<button class="mas" id="mas">Mostrar más (${entero(l.length - vis.length)} más)</button>` : ""}`;
    activarFotos($("#vista"));
    enlazarTarjetas();
    $("#mas")?.addEventListener("click", () => { filtro.mostrar += POR_PAGINA * 2; pintarLista(); });
  };
  let espera;
  $("#buscar").addEventListener("input", (e) => {
    clearTimeout(espera);
    espera = setTimeout(() => { filtro.texto = e.target.value; filtro.mostrar = POR_PAGINA; pintarLista(); }, 180);
  });
  $("#orden").onchange = (e) => { filtro.orden = e.target.value; pintarLista(); };
  $("#otro").onchange = (e) => { filtro.otro = e.target.value; filtro.mostrar = POR_PAGINA; pintarLista(); };
  $("#listaAcciones").onclick = async () => {
    const l = filtradas(), nom = billetes ? "Billetes" : "Monedas";
    const i = await hoja(`${entero(l.length)} ${billetes ? "billetes" : "fichas"} en la lista`, [
      { txt: "Exportar a Excel (.xlsx)", sub: "Las de la lista, con todos sus datos" },
      { txt: "Imprimir la lista (o guardar en PDF)", sub: "Índice, país, nombre, año, catálogo, estado y valor" },
      { txt: "Fichas para el seguro de estas piezas", sub: "Una por página A4, con portada" }]);
    if (i === 0) exportarExcel(l, nom);
    else if (i === 1) imprimirLista(l, `Colección de ${nom.toLowerCase()}`);
    else if (i === 2) { seg.marcadas = new Set(l.map((m) => m.id)); seg.ver = "marcadas"; ir("seguro"); }
  };
  $("#modoVista").onclick = (e) => {
    try { localStorage.setItem("vista_fichas", vistaFichas() ? "" : "1"); } catch { /* */ }
    e.target.textContent = vistaFichas() ? "▦ Tarjetas" : "▤ Fichas";
    pintarLista();
  };
  $("#verPor").onchange = (e) => { filtro.verPor = e.target.value; filtro.valor = ""; filtro.mostrar = POR_PAGINA; vistaColeccion(clase); };
  $("#nuevaLista").onclick = () => ir("nueva");
  $("#valor").onchange = (e) => { filtro.valor = e.target.value; filtro.mostrar = POR_PAGINA; pintarLista(); };
  $("#seg").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    filtro.estado = b.dataset.e; filtro.mostrar = POR_PAGINA;
    $("#seg").querySelectorAll("button").forEach((x) => x.classList.toggle("si", x === b));
    pintarLista();
  }));
  pintarLista();
}
function contarGrupos(clave) {
  const n = {};
  for (const m of MON) { if (esBillete(m) !== (seccion === "billete")) continue; const g = valorVerPor(m, clave); n[g] = (n[g] || 0) + 1; }
  return Object.entries(n).sort((a, b) => ordenGrupo(a[0], clave, b[0]));
}
function ordenGrupo(a, clave, b) {
  if (a === SIN_DEFINIR) return 1;
  if (b === SIN_DEFINIR) return -1;
  if (clave === "anio" || clave === "decada") return parseInt(a, 10) - parseInt(b, 10);
  return normalizar(a).localeCompare(normalizar(b), "es");
}

// ============================================================================ ficha
const DETALLES = [
  ["General", ["pais", "periodo", "asunto", "anio_var", "denominacion", "moneda", "tirada", "ceca", "distribucion"]],
  ["Estado", ["estado_txt", "condicion_txt", "grado_txt", "reemplazar_txt", "cantidades_txt"]],
  ["Valores", ["valor_t", "valor_ucoin_t", "pagado_t", "cobrado_t"]],
  ["Catálogo", ["catalogo1", "catalogo2", "numero_ucoin"]],
  ["Tamaño / forma", ["composicion", "comp_detalles", "peso_t", "diametro_t", "grosor_t", "borde", "listel", "forma", "orientacion"]],
  ["Motivo", ["anverso", "reverso"]],
  ["Emisión", ["primer_anio", "primera_fecha_t", "ultimo_anio", "ultima_fecha_t"]],
  ["Ubicación", ["ubicacion", "ubic_tipo", "ubic_capsula", "ubic_capsula_en", "ubic_album", "ubic_hoja_t", "ubic_contenedor", "ubic_bandeja"]],
  ["Personal", ["etiqueta", "color", "tema", "comentario"]],
  ["Otros", ["indice", "indice_personal", "pcgs", "rareza", "alta_t", "modificado_t"]],
];
const DETALLES_BILLETE = [
  ["General", ["pais", "periodo", "asunto", "anio_var", "denominacion", "moneda", "emisor", "tirada", "distribucion"]],
  ["Estado", ["estado_txt", "condicion_txt", "grado_txt", "reemplazar_txt", "cantidades_txt"]],
  ["Valores", ["valor_t", "valor_ucoin_t", "pagado_t", "cobrado_t"]],
  ["Catálogo", ["catalogo1", "catalogo2", "colnect", "numista"]],
  ["Billete", ["numero_serie", "firmas", "composicion", "medidas_t", "impresor", "ceca", "marca_agua", "seguridad"]],
  ["Motivo", ["anverso", "reverso"]],
  ["Emisión", ["primera_fecha_t", "ultima_fecha_t"]],
  ["Ubicación", ["ubicacion", "ubic_tipo", "ubic_capsula", "ubic_capsula_en", "ubic_album", "ubic_hoja_t", "ubic_contenedor", "ubic_bandeja"]],
  ["Personal", ["etiqueta", "color", "tema", "comentario"]],
  ["Otros", ["indice", "indice_personal", "pcgs", "rareza", "alta_t", "modificado_t"]],
];
const ETQ_DET = { medidas_t: "Medidas", anio_var: "Año de emisión", estado_txt: "Estado", condicion_txt: "Condición", grado_txt: "Gradación",
  reemplazar_txt: "Reemplazar", cantidades_txt: "Cantidades", valor_t: "Valor estimado", valor_ucoin_t: "Valor de catálogo",
  pagado_t: "Precio de compra", cobrado_t: "Valor de venta", peso_t: "Peso", diametro_t: "Diámetro", grosor_t: "Grosor",
  primera_fecha_t: "Primera fecha", ultima_fecha_t: "Última fecha", alta_t: "Registro agregado", modificado_t: "Última modificación",
  indice: "Índice", catalogo1: "Nº World Coins", ubicacion: "Lugar", ubic_hoja_t: "Hoja / posición" };
function datosDetalle(m) {
  const d = { ...m };
  d.anio_var = [m.anio, m.variante].filter((x) => !vacio(x)).join(" ");
  d.estado_txt = ESTADOS.filter(([k]) => m[k]).map(([, n]) => n).join(", ");
  d.condicion_txt = condicionTxt(m.condicion);
  d.grado_txt = [m.grading_empresa, m.grado, m.grading_numero ? `nº ${m.grading_numero}` : ""].filter(Boolean).join(" · ");
  d.reemplazar_txt = m.reemplazar ? "Sí" : "";
  const c = [];
  if (m.tengo) c.push(`tengo ${m.cantidad ?? 1}`);
  if (m.cant_deseo) c.push(`deseo ${m.cant_deseo}`);
  if (m.cant_intercambio) c.push(`intercambio ${m.cant_intercambio}`);
  if (m.cant_venta) c.push(`vender ${m.cant_venta}`);
  d.cantidades_txt = c.join(" · ");
  const v = valorUnitario(m);
  d.valor_t = v !== null ? `${euros(v)}${unidades(m) > 1 ? ` (×${unidades(m)} = ${euros(v * unidades(m))})` : ""}` : "";
  d.valor_ucoin_t = m.valor_ucoin !== null && m.valor_ucoin !== undefined ? euros(m.valor_ucoin) : "";
  d.pagado_t = m.pagado !== null ? euros(m.pagado) : "";
  d.cobrado_t = m.cobrado !== null ? euros(m.cobrado) : "";
  d.peso_t = m.peso !== null && m.peso !== undefined ? numTxt(m.peso) + " g" : "";
  d.diametro_t = m.diametro !== null && m.diametro !== undefined ? numTxt(m.diametro) + " mm" : "";
  d.grosor_t = m.grosor !== null && m.grosor !== undefined ? numTxt(m.grosor) + " mm" : "";
  for (const k of ["primera_fecha", "ultima_fecha", "alta", "modificado"]) d[k + "_t"] = fechaTxt(m[k]);
  d.medidas_t = m.ancho != null && m.alto != null ? `${numTxt(m.ancho)} × ${numTxt(m.alto)} mm` : "";
  d.ubic_hoja_t = [m.ubic_hoja ? `hoja ${m.ubic_hoja}` : "", m.ubic_posicion ? `posición ${m.ubic_posicion}` : ""].filter(Boolean).join(" · ");
  return d;
}
function vistaMoneda(id) {
  const m = MON.find((x) => x.id === id);
  if (!m) return ir("coleccion");
  const d = datosDetalle(m);
  const billete = esBillete(m);
  const etq = (k) => (billete && ETQ_BILLETE[k]) || ETQ_DET[k] || ETQ[k] || k;
  const secciones = (billete ? DETALLES_BILLETE : DETALLES).map(([g, ks]) => {
    const filas = ks.filter((k) => !vacio(d[k])).map((k) => `<dt>${esc(k === "catalogo1" && !billete ? "Nº World Coins" : etq(k))}</dt><dd>${k === "pais" ? banderaHtml(d[k]) : ""}${esc(d[k])}</dd>`).join("");
    return filas ? `<div class="panel"><h2>${g}</h2><dl>${filas}</dl></div>` : "";
  });
  const movs = (t, n) => {
    const l = D[t].filter((f) => f.moneda_id === id);
    return l.length ? `<div class="panel"><h2>${n}</h2><table><tr><th>Fecha</th><th class="n">Cant.</th><th class="n">Precio</th><th>${t === "compras" ? "Comprada a" : "Vendida a"}</th></tr>
      ${l.map((f) => `<tr><td>${esc(fechaTxt(f.fecha))}</td><td class="n">${f.cantidad ?? ""}</td><td class="n">${f.valor !== null && f.valor !== undefined ? euros(f.valor) : ""}</td><td>${esc(f.persona || "")}</td></tr>`).join("")}</table></div>` : "";
  };
  const q = encodeURIComponent([m.pais, m.denominacion, m.anio, m.asunto].filter((x) => !vacio(x)).join(" "));
  cabecera({ titulo: esc(titulo(m)), atras: true, botones: `<button class="bcab pri" id="editar">Editar</button>` });
  $("#vista").innerHTML = `
    ${m.img_anverso || m.img_reverso ? `<div class="grandes${esBillete(m) ? " bil" : ""}"><figure>${fotoHtml(m.img_anverso, "", true)}<figcaption>ANVERSO</figcaption></figure>
      <figure>${fotoHtml(m.img_reverso, "", true)}<figcaption>REVERSO</figcaption></figure></div>` : ""}
    <div class="titulo"><h2>${esc(titulo(m))}</h2><p>${banderaHtml(m.pais)}${esc([m.pais, m.anio].filter((x) => !vacio(x)).join(" · "))}</p>
      <div class="chips" style="margin-top:8px">${ESTADOS.filter(([k]) => m[k]).map(([k, , c]) => `<span class="chip ${k}">${c}</span>`).join("")}</div></div>
    <div class="dos"><div>${secciones.slice(0, 3).join("")}${movs("compras", "Compras")}${movs("ventas", "Ventas")}</div>
      <div>${secciones.slice(3).join("")}</div></div>
    ${serieVinculada(m)}
    <div class="panel"><h2>Buscar en internet</h2><div class="enlaces">${enlacesWeb(m, q)}</div></div>
    <div class="acciones"><button id="fichaPdf">📄 Ficha en PDF</button><button id="etqUna">Etiqueta</button>
      <button id="enCatalogos">Buscar en mis catálogos</button><button id="clonar">Duplicar</button>
      <button id="borrar" class="malo">Eliminar</button></div>`;
  activarFotos($("#vista"));
  $("#vista").querySelectorAll(".grandes img").forEach((im) => im.addEventListener("click", () => verGrande(im.dataset.img)));
  $("#editar").onclick = () => ir("editar/" + id);
  $("#clonar").onclick = () => ir("nueva/" + id);
  $("#fichaPdf").onclick = () => fichaPdfUna(m);
  $("#etqUna").onclick = () => { etq.marcadas = new Set([m.id]); ir(esBillete(m) ? "etiquetas/billetes" : "etiquetas"); };
  $("#enCatalogos").onclick = () => buscarEnCatalogos(m);
  $("#borrar").onclick = async () => {
    if (!(await confirmar(billete ? "Eliminar billete" : "Eliminar moneda", `¿Eliminar «${esc(titulo(m))}»? No se puede deshacer.`, "Eliminar", true))) return;
    D.monedas = D.monedas.filter((x) => x.id !== id);
    D.compras = D.compras.filter((f) => f.moneda_id !== id);
    D.ventas = D.ventas.filter((f) => f.moneda_id !== id);
    await guardarEstado();
    aviso(billete ? "Billete eliminado" : "Moneda eliminada");
    ir(billete ? "billetes" : "coleccion");
  };
}
function enlacesWeb(m, q) {
  const billete = esBillete(m);
  const l = [];
  if (!billete) l.push(["uCoin", m.ucoin_url || `https://www.google.com/search?q=site%3Aucoin.net+${q}`]);
  const n = String(m.numista || "").trim(), c = String(m.colnect || "").trim();
  l.push(["Numista", n.startsWith("http") ? n : /^N?#?\s*\d+$/.test(n) ? `https://es.numista.com/${n.replace(/\D/g, "")}`
    : `https://es.numista.com/catalogue/index.php?r=${q}&ct=${billete ? "banknote" : "coin"}`]);
  l.push(["Colnect", c.startsWith("http") ? c : /^\d+$/.test(c) ? `https://colnect.com/es/${billete ? "banknotes/banknote" : "coins/coin"}/${c}`
    : `https://www.google.com/search?q=site%3Acolnect.com+${billete ? "banknotes" : "coins"}+${q}`]);
  l.push(["eBay", `https://www.ebay.es/sch/i.html?_nkw=${q}`], ["todocoleccion", `https://www.todocoleccion.net/buscador?bu=${q}`]);
  return l.map(([nombre, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${nombre}</a>`).join("");
}
async function verGrande(nombre) {
  const u = await urlImagen(nombre, true);
  if (!u) return;
  const v = document.createElement("div");
  v.className = "visor";
  v.innerHTML = `<img src="${u}" alt="">`;
  v.onclick = () => v.remove();
  document.body.appendChild(v);
}

// ============================================================================ editar / nueva
function sugerencias(clave, pais, form) {
  const out = [];
  const add = (v) => { if (!vacio(v) && !out.includes(String(v))) out.push(String(v)); };
  const billete = editando && editando.clase === "billete";
  // denominación, moneda y asunto: primero los del catálogo para el país y periodo escritos
  if (!billete && form && ["denominacion", "moneda", "asunto"].includes(clave)) {
    let tipos = tiposDe(pais, form.elements.periodo?.value.trim());
    const den = normalizar(form.elements.denominacion?.value);
    if (clave === "asunto" && den && tipos.some((t) => normalizar(t.denominacion) === den))
      tipos = tipos.filter((t) => normalizar(t.denominacion) === den);
    tipos.forEach((t) => add(t[clave]));
  }
  if (UBIC_MATERIAL[clave]) {                         // los materiales que tengo primero, luego el catálogo
    D.monedas.forEach((m) => add(m[clave]));
    valoresUbicacion(UBIC_MATERIAL[clave]).forEach(add);
    return out;
  }
  ((billete && LISTAS_BILLETE[clave]) || LISTAS_FIJAS[clave] || []).forEach(add);
  const cat = D.catalogo;
  if (cat && clave === "pais") (cat.paises || []).map((p) => p.nombre).sort((a, b) => normalizar(a).localeCompare(normalizar(b))).forEach(add);
  if (clave === "pais") {                              // los de tu colección y, si no está el catálogo, todos los países
    const usados = [...new Set(D.monedas.map((m) => m.pais).filter(Boolean))];
    if (!cat || !(cat.paises || []).length) {
      const todos = [...new Set([...usados, ...(typeof PAISES_BASE !== "undefined" ? PAISES_BASE : [])])];
      todos.sort((a, b) => normalizar(a).localeCompare(normalizar(b), "es")).forEach(add);
    } else usados.forEach(add);
  }
  if (cat && pais && (clave === "periodo" || clave === "ceca")) {
    const cods = new Set((cat.paises || []).filter((p) => normalizar(p.nombre) === normalizar(pais)).map((p) => p.codigo));
    const lista = clave === "periodo" ? (cat.periodos || []).filter((p) => cods.has(p.pais)).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
      : (cat.cecas || []).filter((c) => cods.has(c.pais)).sort((a, b) => (b.veces ?? 0) - (a.veces ?? 0));
    lista.forEach((p) => add(p.nombre));
  }
  if (LISTAS_DINAMICAS.has(clave)) {
    const usados = new Set();
    for (const m of D.monedas) if (!vacio(m[clave]) && esBillete(m) === billete && (!pais || (clave !== "periodo" && clave !== "ceca") || m.pais === pais)) usados.add(String(m[clave]));
    [...usados].sort((a, b) => normalizar(a).localeCompare(normalizar(b))).forEach(add);
    // periodo o ceca sin nada para ese país: los que tengas de cualquier país
    if (!out.length && pais && (clave === "periodo" || clave === "ceca")) {
      const todos = new Set(D.monedas.filter((m) => esBillete(m) === billete && !vacio(m[clave])).map((m) => String(m[clave])));
      [...todos].sort((a, b) => normalizar(a).localeCompare(normalizar(b))).forEach(add);
    }
    if (clave === "ceca" && !billete && !(cat?.cecas || []).length && typeof CECAS_BASE !== "undefined") CECAS_BASE.forEach(add);
  }
  return out;
}
// ---------------------------------------------------------------------------- desplegables con lista (como los del PC)
let combo = null;
function activarDesplegables(form) {
  form.querySelectorAll("input[list]").forEach((inp) => {
    inp.removeAttribute("list");
    inp.nextElementSibling?.tagName === "DATALIST" && inp.nextElementSibling.remove();
    const caja = document.createElement("div");
    caja.className = "combo";
    inp.parentNode.insertBefore(caja, inp);
    caja.appendChild(inp);
    const b = document.createElement("button");
    b.type = "button"; b.className = "combo-b"; b.textContent = "▾"; b.setAttribute("aria-label", "Ver la lista");
    caja.appendChild(b);
    inp.addEventListener("focus", () => abrirCombo(inp, form, false));
    inp.addEventListener("input", () => abrirCombo(inp, form, true));
    inp.addEventListener("blur", () => setTimeout(() => { if (combo?.inp === inp && !combo.tocando) cerrarCombo(); }, 180));
    inp.addEventListener("keydown", (e) => {
      if (!combo || combo.inp !== inp) return;
      const bs = [...combo.lista.querySelectorAll("button")];
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        combo.sel = Math.max(0, Math.min(bs.length - 1, combo.sel + (e.key === "ArrowDown" ? 1 : -1)));
        bs.forEach((x, i) => x.classList.toggle("si", i === combo.sel)); bs[combo.sel]?.scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter" && combo.sel >= 0) { e.preventDefault(); elegirCombo(combo.valores[combo.sel]); }
      else if (e.key === "Escape") cerrarCombo();
    });
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (combo?.inp === inp) { cerrarCombo(); return; }
      inp.focus({ preventScroll: true });
      abrirCombo(inp, form, false);
    });
  });
}
function abrirCombo(inp, form, filtrar) {
  if (inp._fuente === undefined && !form.elements) return;
  const todas = inp._fuente ? inp._fuente() : sugerencias(inp.name, form.elements?.pais?.value, form);
  const q = normalizar(inp.value).trim();
  let vals = todas;
  if (filtrar && q) {
    vals = todas.filter((v) => normalizar(v).includes(q));
    vals.sort((a, b) => (normalizar(a).startsWith(q) ? 0 : 1) - (normalizar(b).startsWith(q) ? 0 : 1));
  }
  if (filtrar && (!vals.length || (vals.length === 1 && normalizar(vals[0]) === q))) { if (combo?.inp === inp) cerrarCombo(); return; }
  if (!vals.length && !todas.length && !filtrar && combo?.inp !== inp && document.activeElement !== inp) return;
  if (combo && combo.inp !== inp) cerrarCombo();
  if (!combo) {
    const lista = document.createElement("div");
    lista.className = "combo-l";
    inp.parentNode.appendChild(lista);
    inp.parentNode.classList.add("abierto");
    combo = { inp, form, lista, sel: -1, valores: [], tocando: false };
    lista.addEventListener("pointerdown", () => { combo.tocando = true; });
    lista.addEventListener("click", (e) => {
      const x = e.target.closest("button[data-i]");
      if (x) elegirCombo(combo.valores[Number(x.dataset.i)]);
      else if (combo) { combo.tocando = false; combo.inp.focus({ preventScroll: true }); }
    });
  }
  combo.valores = vals.slice(0, 300); combo.sel = -1;
  const conBandera = inp.name === "pais";
  combo.lista.innerHTML = combo.valores.map((v, i) => `<button type="button" data-i="${i}">${conBandera ? banderaHtml(v) : ""}${esc(v)}</button>`).join("")
    + (!vals.length ? `<small>Aún no hay valores para elegir: escribe uno nuevo${inp.name === "periodo" || inp.name === "ceca" ? " (la lista completa llega con el catálogo de uCoin al cargar la copia del PC)" : ""}.</small>` : "")
    + (vals.length > combo.valores.length ? `<small>…y ${entero(vals.length - combo.valores.length)} más: escribe para filtrar</small>` : "");
  // si no cabe hacia abajo, se abre hacia arriba
  const r = inp.getBoundingClientRect(), abajo = (window.visualViewport?.height || innerHeight) - r.bottom;
  combo.lista.classList.toggle("arriba", abajo < 220 && r.top > abajo);
}
function elegirCombo(v) {
  if (!combo) return;
  const inp = combo.inp;
  inp.value = v;
  cerrarCombo();
  inp.dispatchEvent(new Event("input", { bubbles: true }));
  inp.dispatchEvent(new Event("change", { bubbles: true }));
  cerrarCombo();
}
function cerrarCombo() {
  if (!combo) return;
  combo.lista.remove();
  combo.inp.parentNode?.classList.remove("abierto");
  combo = null;
}
function etiquetaCampo(k) {
  return (editando && editando.clase === "billete" && ETQ_BILLETE[k]) || ETQ_UBIC[k] || ETQ[k];
}
function campoHtml(k, v) {
  const t = TIPO[k];
  const ayudas = editando && editando.clase === "billete" ? AYUDAS_BILLETE : AYUDAS;
  const ayuda = ayudas[k] ? `<small>${esc(ayudas[k])}</small>` : "";
  if (t === "bool") return "";
  let input;
  if (SOLO_LISTA.has(k)) {
    const ops = LISTAS_FIJAS[k];
    const lista = ops.includes(v ?? "") || vacio(v) ? ops : [...ops, v];
    input = `<select name="${k}">${lista.map((o) => `<option value="${esc(o)}" ${String(v ?? "") === o ? "selected" : ""}>${esc(k === "condicion" ? condicionTxt(o) : o)}</option>`).join("")}</select>`;
  } else if (k === "comentario" || k === "anverso" || k === "reverso") {
    input = `<textarea name="${k}" ${k !== "comentario" ? 'style="min-height:96px"' : ""}>${esc(v ?? "")}</textarea>`;
  } else if (t === "fecha") {
    input = `<input type="date" name="${k}" value="${esc(v ?? "")}">`;
  } else if (t === "int" || t === "num") {
    input = `<input type="text" inputmode="decimal" name="${k}" value="${esc(t === "num" ? numTxt(v) : v ?? "")}">`;
  } else {
    const lista = LISTAS_FIJAS[k] || LISTAS_BILLETE[k] || LISTAS_DINAMICAS.has(k) || UBIC_MATERIAL[k] || k === "periodo" || k === "ceca" ? ` list="l_${k}"` : "";
    input = `<input type="text" name="${k}" value="${esc(v ?? "")}"${lista} autocomplete="off" ${k === "nombre" ? `placeholder="${esc(nombreAuto(editando.datos))}"` : ""}><datalist id="l_${k}"></datalist>`;
  }
  const band = k === "pais" ? `<span id="banderaPais">${banderaHtml(v)}</span>` : "";
  return `<div class="campo"><label>${esc(etiquetaCampo(k))}${band}</label>${input}${ayuda}</div>`;
}
function vistaEditar(id, clonDe = null) {
  const nueva = id === null || Number.isNaN(id);
  if (!editando || editando.id !== (nueva ? null : id) || editando.clonDe !== clonDe) {
    const base = nueva ? (clonDe ? D.monedas.find((m) => m.id === clonDe) : null) : D.monedas.find((m) => m.id === id);
    if (!nueva && !base) return ir("coleccion");
    const datos = base ? { ...base } : { tengo: 1, cantidad: 1, clase: seccion === "billete" ? "billete" : "moneda" };
    const fotos = { img_anverso: datos.img_anverso || null, img_reverso: datos.img_reverso || null };
    if (nueva && clonDe) { delete datos.id; datos.indice = null; datos.alta = null; fotos.img_anverso = fotos.img_reverso = null; }
    const movs = (t) => (nueva ? [] : D[t].filter((f) => f.moneda_id === id).map((f) => ({ ...f })));
    editando = { id: nueva ? null : id, clonDe, datos, fotos, compras: movs("compras"), ventas: movs("ventas"),
      clase: esBillete(datos) ? "billete" : "moneda" };
    datos.clase = editando.clase;
  }
  const E = editando, m = E.datos;
  const billete = E.clase === "billete";
  cabecera({ titulo: billete ? (nueva ? "Nuevo billete" : "Editar billete") : (nueva ? "Nueva moneda" : "Editar moneda"),
    atras: true, botones: `<button class="bcab pri" id="guardar">Guardar</button>` });
  const secciones = (billete ? SECCIONES_BILLETE : SECCIONES).map(([g, ks], i) => {
    const bools = ks.filter((k) => TIPO[k] === "bool");
    const otros = ks.filter((k) => TIPO[k] !== "bool");
    return `<div class="panel"><h2>${g}</h2>${bools.length ? `<div class="toggles">${bools.map((k) =>
      `<label class="toggle"><input type="checkbox" name="${k}" ${m[k] ? "checked" : ""}>${esc(ETQ[k])}</label>`).join("")}</div>` : ""}
      ${otros.map((k) => campoHtml(k, m[k])).join("")}</div>${i === 0 && !billete ? `<div class="panel" id="catPanel"></div>` : ""}`;
  }).join("");
  const movHtml = (t) => `<div class="panel"><h2>${t === "compras" ? "Compras" : "Ventas"}</h2><div class="movs" data-t="${t}">
    <div class="mov cab"><span>Fecha</span><span>Cant.</span><span>Precio €</span><span>${t === "compras" ? "Comprada a" : "Vendida a"}</span><span></span></div>
    ${E[t].map((f, i) => `<div class="mov" data-i="${i}"><input type="date" data-k="fecha" value="${esc(f.fecha || "")}">
      <input inputmode="numeric" data-k="cantidad" value="${f.cantidad ?? ""}"><input inputmode="decimal" data-k="valor" value="${esc(numTxt(f.valor))}">
      <input data-k="persona" value="${esc(f.persona || "")}"><button data-quitar="${i}" aria-label="Quitar">×</button></div>`).join("")}
    <button class="anadir" data-anadir="${t}">+ Añadir ${t === "compras" ? "compra" : "venta"}</button></div></div>`;
  $("#vista").innerHTML = `<form class="form" id="form" onsubmit="return false">
    <div class="panel"><h2>Fotos</h2><div class="fotoform${E.clase === "billete" ? " bil" : ""}">${["img_anverso", "img_reverso"].map((k) => `<figure>
      ${E.fotos[k] ? `<img data-img="${esc(E.fotos[k])}" data-grande="0" alt="">` : `<div class="hueco">sin foto</div>`}
      <figcaption style="font-size:12px;color:var(--texto2);margin-top:6px">${k === "img_anverso" ? "ANVERSO" : "REVERSO"}</figcaption>
      <div class="bots"><button type="button" data-foto="${k}">${E.fotos[k] ? "Cambiar" : "Foto"}</button>
      ${E.fotos[k] ? `<button type="button" data-sinfoto="${k}">Quitar</button>` : ""}</div>
      <div class="bots"><button type="button" data-recortar="${k}">✂ Recortar ${k === "img_anverso" ? "anverso" : "reverso"}</button></div></figure>`).join("")}</div></div>
    ${secciones}${movHtml("compras")}${movHtml("ventas")}
    <div class="acciones"><button type="button" class="boton pri" id="guardar2">Guardar</button>
      <button type="button" id="cancelar">Cancelar</button></div></form>`;
  activarFotos($("#vista"));
  const form = $("#form");
  form.elements.pais?.addEventListener("input", (e) => { const b = $("#banderaPais"); if (b) b.innerHTML = banderaHtml(e.target.value); });
  if (!billete) {
    pintarCatalogo(form);
    let espera;
    for (const k of ["pais", "periodo", "denominacion", "asunto"]) form.elements[k]?.addEventListener("input", () => {
      clearTimeout(espera); espera = setTimeout(() => pintarCatalogo(form), 250);
    });
    // si con la denominación y el asunto solo queda una moneda del catálogo, se elige sola
    for (const k of ["denominacion", "asunto"]) form.elements[k]?.addEventListener("change", () => {
      const l = tiposFiltrados(form);
      if (l.length === 1 && (editando.tipoUrl || m.ucoin_url) !== l[0].url) {
        recoger(); elegirTipoCatalogo(l[0].url); vistaEditar(id, clonDe);
      }
    });
  }
  // lo escrito se recuerda mientras se edita (por si se cambia de foto o se añade una fila)
  const recoger = () => {
    for (const el of form.elements) {
      if (!el.name) continue;
      m[el.name] = el.type === "checkbox" ? (el.checked ? 1 : 0) : el.value;
    }
    form.querySelectorAll(".movs").forEach((cont) => {
      cont.querySelectorAll(".mov[data-i]").forEach((fila) => {
        const f = E[cont.dataset.t][Number(fila.dataset.i)];
        fila.querySelectorAll("input").forEach((inp) => (f[inp.dataset.k] = inp.value));
      });
    });
  };
  // desplegables (país, periodo, ceca, moneda, composición…): lista propia, que en el iPhone sí se ve como lista
  activarDesplegables(form);
  form.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.foto) { recoger(); elegirFoto(b.dataset.foto); }
    else if (b.dataset.recortar) { recoger(); recortarFoto(b.dataset.recortar); }
    else if (b.dataset.sinfoto) { recoger(); E.fotos[b.dataset.sinfoto] = null; vistaEditar(id, clonDe); }
    else if (b.dataset.anadir) { recoger(); E[b.dataset.anadir].push({ fecha: hoy(), cantidad: 1, valor: null, persona: "" }); vistaEditar(id, clonDe); }
    else if (b.dataset.quitar !== undefined) { recoger(); const t = b.closest(".movs").dataset.t; E[t].splice(Number(b.dataset.quitar), 1); vistaEditar(id, clonDe); }
    else if (b.dataset.usarcat !== undefined) { recoger(); await usarImagenesCatalogo(); vistaEditar(id, clonDe); }
  });
  form.addEventListener("change", (e) => {
    if (e.target.id === "catTipo") { recoger(); elegirTipoCatalogo(e.target.value); vistaEditar(id, clonDe); }
    else if (e.target.id === "catAnio") { recoger(); elegirAnioCatalogo(Number(e.target.value)); vistaEditar(id, clonDe); }
  });
  const ubicEstado = () => {
    const tipo = form.elements.ubic_tipo?.value || "";
    const activos = new Set(UBIC_ACTIVOS[tipo] || CAMPOS_UBIC);
    if (tipo === "Cápsula" || tipo === "Cartón (holder 2×2)") {
      const en = form.elements.ubic_capsula_en?.value || "";
      if (en === "Álbum") ["ubic_album", "ubic_hoja", "ubic_posicion"].forEach((k) => activos.add(k));
      else if (en && en !== "Suelta") ["ubic_contenedor", "ubic_bandeja"].forEach((k) => activos.add(k));
    }
    for (const k of CAMPOS_UBIC) {
      const el = form.elements[k];
      if (!el) continue;
      el.disabled = !activos.has(k);
      el.closest(".campo")?.classList.toggle("apagado", !activos.has(k));
    }
  };
  form.elements.ubic_tipo?.addEventListener("change", ubicEstado);
  form.elements.ubic_capsula_en?.addEventListener("change", ubicEstado);
  ubicEstado();
  const guardar = async () => { recoger(); await guardarMoneda(); };
  $("#guardar").onclick = guardar;
  $("#guardar2").onclick = guardar;
  $("#cancelar").onclick = () => { editando = null; history.back(); };
}
// ---------------------------------------------------------------------------- catálogo de uCoin en la ficha
let INDICE_CAT = null;
function indiceCatalogo() {
  if (INDICE_CAT) return INDICE_CAT;
  const cat = (D && D.catalogo) || {};
  const porPeriodo = new Map(), anios = new Map(), porUrl = new Map();
  for (const t of cat.tipos || []) {
    const k = t.pais + "|" + (t.periodo ?? "");
    if (!porPeriodo.has(k)) porPeriodo.set(k, []);
    porPeriodo.get(k).push(t);
    porUrl.set(t.url, t);
  }
  porPeriodo.forEach((l) => l.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)));
  for (const a of cat.anios || []) {
    if (!anios.has(a.url)) anios.set(a.url, []);
    anios.get(a.url).push(a);
  }
  anios.forEach((l) => l.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)));
  return (INDICE_CAT = { porPeriodo, anios, porUrl });
}
function tiposDe(pais, periodo) {
  const cat = (D && D.catalogo) || {};
  if (!pais || !periodo || !(cat.tipos || []).length) return [];
  const cods = new Set((cat.paises || []).filter((p) => normalizar(p.nombre) === normalizar(pais)).map((p) => p.codigo));
  const pers = (cat.periodos || []).filter((p) => cods.has(p.pais) && normalizar(p.nombre) === normalizar(periodo));
  const idx = indiceCatalogo();
  return pers.flatMap((p) => idx.porPeriodo.get(p.pais + "|" + p.codigo) || []);
}
function aniosDe(t) {
  if (!t) return [];
  const l = indiceCatalogo().anios.get(t.url) || [];
  if (l.length || !t.desde) return l;
  const hasta = t.hasta || t.desde;
  return hasta - t.desde <= 80 ? Array.from({ length: hasta - t.desde + 1 }, (_, i) => ({ anio: t.desde + i })) : [];
}
function textoTipo(t) {
  const den = t.denominacion || String(t.titulo || "").split(",")[0];
  let x = den + (t.asunto && !den.includes(t.asunto) ? ` · ${t.asunto}` : "");
  if (t.desde) x += !t.hasta || t.hasta === t.desde ? ` (${t.desde})` : ` (${t.desde}–${t.hasta})`;
  if (t.km || t.uc) x += `  ${t.km || t.uc}`;
  return x;
}
function imgCat(t, lado) {
  if (!t) return null;
  const f = lado === "img_anverso" ? t.img_a_f || t.img_m_f : t.img_r_f;
  return f ? "cat/" + f : null;
}
function tiposFiltrados(form) {
  let tipos = tiposDe(form.elements.pais?.value.trim(), form.elements.periodo?.value.trim());
  const den = normalizar(form.elements.denominacion?.value), asu = normalizar(form.elements.asunto?.value);
  if (den && tipos.some((t) => normalizar(t.denominacion) === den)) {
    tipos = tipos.filter((t) => normalizar(t.denominacion) === den);
    if (asu && tipos.some((t) => normalizar(t.asunto) === asu)) tipos = tipos.filter((t) => normalizar(t.asunto) === asu);
  }
  return tipos;
}
function pintarCatalogo(form) {
  const panel = $("#catPanel");
  if (!panel) return;
  const E = editando, m = E.datos;
  const pais = form.elements.pais?.value.trim(), per = form.elements.periodo?.value.trim();
  const todos = tiposDe(pais, per);
  const tipos = tiposFiltrados(form);
  const t = todos.find((x) => x.url === (E.tipoUrl || m.ucoin_url)) || null;
  let cuerpo;
  if (!((D.catalogo || {}).tipos || []).length) {
    cuerpo = `<p class="ayudacat">La copia no trae monedas del catálogo. En el PC: Archivo ▾ → «Catálogo uCoin…» → «Monedas de cada periodo», y vuelve a exportar para el iPad.</p>`;
  } else if (!pais || !per) {
    cuerpo = `<p class="ayudacat">Escribe el país y el periodo (arriba) para elegir aquí la moneda del catálogo.</p>`;
  } else if (!todos.length) {
    cuerpo = `<p class="ayudacat">El catálogo no tiene monedas de «${esc(per)}». En el PC: en la ficha, «Descargar de uCoin», y vuelve a exportar.</p>`;
  } else {
    const anios = aniosDe(t);
    const anio = aEntero(m.anio);
    cuerpo = `<div class="campo"><label>Moneda</label><select id="catTipo"><option value="">— Elige (${tipos.length}${tipos.length < todos.length ? " de " + todos.length : ""}) —</option>
      ${tipos.map((x) => `<option value="${esc(x.url)}" ${t && x.url === t.url ? "selected" : ""}>${esc(textoTipo(x))}</option>`).join("")}</select></div>
      ${t ? `<div class="campo"><label>Año</label><select id="catAnio"><option value="">—</option>${anios.map((a) =>
        `<option value="${a.anio}" ${a.anio === anio ? "selected" : ""}>${a.anio}${a.marca ? " · " + esc(a.marca) : ""}${a.tirada ? " · tirada " + esc(a.tirada) : ""}</option>`).join("")}</select></div>
      <div class="fotoform">${["img_anverso", "img_reverso"].map((k) => `<figure>${imgCat(t, k) ? `<img data-img="${esc(imgCat(t, k))}" data-grande="0" alt="">`
        : `<div class="hueco">sin imagen</div>`}<figcaption style="font-size:12px;color:var(--texto2);margin-top:6px">${k === "img_anverso" ? "ANVERSO" : "REVERSO"} · catálogo</figcaption></figure>`).join("")}</div>
      ${imgCat(t, "img_anverso") || imgCat(t, "img_reverso") ? `<div class="enlaces"><button type="button" class="boton" data-usarcat>Usar estas imágenes como fotos</button></div>` : ""}` : ""}`;
  }
  panel.innerHTML = `<h2>Del catálogo de uCoin</h2>${cuerpo}`;
  activarFotos(panel);
}
function elegirTipoCatalogo(url) {
  const E = editando, m = E.datos;
  const t = indiceCatalogo().porUrl.get(url);
  E.tipoUrl = url || null;
  if (!t) return;
  const v = { denominacion: t.denominacion, moneda: t.moneda, asunto: t.asunto, distribucion: t.distribucion,
    composicion: t.composicion, peso: t.peso, diametro: t.diametro, grosor: t.grosor, forma: t.forma,
    orientacion: t.orientacion, borde: t.canto, catalogo1: t.km, primer_anio: t.desde, ultimo_anio: t.hasta, ucoin_url: t.url };
  if (v.composicion && v.composicion.includes(":")) {
    const [a, ...b] = v.composicion.split(":");
    v.composicion = a.trim(); v.comp_detalles = b.join(":").trim();
  }
  const tid = (t.url.match(/[?&]tid=(\d+)/) || [])[1];
  const uc = String(t.uc || "").replace("UC#", "").trim();
  if ((uc || tid) && vacio(m.numero_ucoin)) v.numero_ucoin = uc || tid;
  for (const [k, x] of Object.entries(v)) if (!vacio(x)) m[k] = typeof x === "number" ? numTxt(x) : x;
  const anios = aniosDe(t);
  if (anios.length === 1) elegirAnioCatalogo(anios[0].anio);
}
function elegirAnioCatalogo(anio) {
  const E = editando, m = E.datos;
  const t = indiceCatalogo().porUrl.get(E.tipoUrl || m.ucoin_url);
  const a = aniosDe(t).find((x) => x.anio === anio);
  if (!a) return;
  m.anio = String(a.anio);
  if (a.tirada) m.tirada = a.tirada;
  if (a.marca) m.variante = a.marca;
}
async function usarImagenesCatalogo() {
  const E = editando;
  const t = indiceCatalogo().porUrl.get(E.tipoUrl || E.datos.ucoin_url);
  let n = 0;
  for (const lado of ["img_anverso", "img_reverso"]) {
    const clave = imgCat(t, lado);
    const blob = clave ? await BD.leer("img", clave) : null;
    if (!blob) continue;
    const nombre = `${E.datos.indice || "nueva"}_${lado === "img_anverso" ? "a" : "r"}_cat${Date.now().toString(36)}.jpg`;
    await BD.poner("img", nombre, blob);
    E.fotos[lado] = nombre;
    n++;
  }
  aviso(n ? "Imágenes del catálogo puestas como fotos" : "No hay imágenes del catálogo en el iPad");
}
function elegirFoto(lado) {
  const inp = $("#elegirFoto");
  inp.value = "";
  inp.onchange = async () => {
    const f = inp.files[0];
    if (!f) return;
    progreso("Preparando la foto…");
    try {
      const blob = (await reducir(f, 1600, 0.88)) || f;
      const ind = editando.datos.indice || "nueva";
      const nombre = `${ind}_${lado === "img_anverso" ? "a" : "r"}_ipad${Date.now().toString(36)}.jpg`;
      await BD.poner("img", nombre, blob);
      editando.fotos[lado] = nombre;
      editando.fotoNueva = true;
    } catch (ex) {
      aviso("No se pudo usar la foto: " + ex.message, 4000);
    } finally { progreso(null); }
    pintar();
  };
  inp.click();
}
// ============================================================================ tratamiento de imagen
function elegirArchivos(varios = false) {
  return new Promise((ok) => {
    const inp = $("#elegirFoto");
    inp.value = ""; inp.multiple = varios;
    inp.onchange = () => ok([...inp.files]);
    inp.click();
  });
}
const nombreTratada = (indice, lado, ext) =>
  `${indice || "nueva"}_${lado === "img_anverso" ? "a" : "r"}_trat${Date.now().toString(36)}.${ext}`;
/** Botón «Recortar» de la ficha: recorta la foto que ya tiene (o una nueva) y la pone en ese lado. */
async function recortarFoto(lado) {
  const E = editando;
  let fuente = E.fotos[lado] ? await BD.leer("img", E.fotos[lado]) : null;
  if (!fuente) {
    const t = E.clase !== "billete" ? indiceCatalogo().porUrl.get(E.tipoUrl || E.datos.ucoin_url) : null;
    const cat = t && imgCat(t, lado);
    if (cat) fuente = await BD.leer("img", cat);
  }
  if (!fuente) fuente = (await elegirArchivos())[0];
  if (!fuente) return;
  let res;
  try {
    res = await Recorte.editar(fuente, { tipo: E.clase === "billete" ? "billete" : "moneda",
      usar: "Usar", titulo: lado === "img_anverso" ? "Recortar anverso" : "Recortar reverso" });
  } catch (ex) { return aviso("No se pudo abrir la imagen: " + ex.message, 4000); }
  if (!res) return;
  const nombre = nombreTratada(E.datos.indice, lado, res.ext);
  await BD.poner("img", nombre, res.blob);
  E.fotos[lado] = nombre;
  E.fotoNueva = true;
  aviso("Imagen recortada puesta en el " + (lado === "img_anverso" ? "anverso" : "reverso") + " (se guarda al guardar la ficha)");
  pintar();
}
function serieVinculada(m) {
  // las del mismo país, serie y denominación (como la pestaña «Serie vinculada» del PC)
  const k = (x) => [x.pais, x.periodo, x.denominacion].map(normalizar).join("|");
  const serie = MON.filter((x) => esBillete(x) === esBillete(m) && k(x) === k(m)).sort((a, b) => (a.anio || 0) - (b.anio || 0) || a.id - b.id);
  if (serie.length < 2) return "";
  return `<div class="panel"><h2>Serie vinculada (${serie.length})</h2><div class="serie${esBillete(m) ? " bil" : ""}">${serie.map((x) => `<a class="si${x.id === m.id ? " yo" : ""}${x.tengo ? "" : " notengo"}" href="#moneda/${x.id}">
    <span>${fotoHtml(x.img_anverso)}</span><b>${esc(x.anio ?? "—")}</b><small>${esc(x.condicion || (x.tengo ? "" : ESTADOS.filter(([e]) => x[e]).map(([, n]) => n).join(", ") || "no la tengo"))}</small></a>`).join("")}</div></div>`;
}
function vistaHerramientas() {
  cabecera({ titulo: "Herramientas" });
  $("#vista").innerHTML = `<div class="panel"><h2>Datos (sin el PC)</h2>
    <div class="herram">
      <button class="htool" data-dat="copia"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M10 6h22l6 6v30H10z"/><path d="M16 6v10h14V6M16 42V28h16v14"/></svg>
        <b>Guardar copia de seguridad</b><small>${D.copia ? `Última: ${fechaTxt(D.copia)}` : "Todo en un .zip para Archivos / iCloud"}</small></button>
      <button class="htool" data-dat="cargar"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M24 30V8M15 17l9-9 9 9"/><path d="M8 30v10h32V30"/></svg>
        <b>Restaurar copia</b><small>Una copia de seguridad o la del PC</small></button>
      <button class="htool" data-dat="ucoin"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="8" y="6" width="32" height="36" rx="3"/><path d="M16 16l8 10 8-10M16 30h16"/></svg>
        <b>Importar desde uCoin (Excel)</b><small>Añade o reemplaza tu colección</small></button>
      <button class="htool" data-dat="excel"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="8" y="6" width="32" height="36" rx="3"/><path d="M8 16h32M8 26h32M8 36h32M20 6v36"/></svg>
        <b>Exportar a Excel</b><small>Toda la colección en un .xlsx</small></button>
    </div></div>
    <div class="panel"><h2>Tratamiento de imagen</h2>
    <div class="herram">
      <button class="htool" data-trat="moneda"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4">
        <circle cx="24" cy="24" r="15"/><path d="M4 12V4h8M44 12V4h-8M4 36v8h8M44 36v8h-8" stroke-dasharray="0"/></svg>
        <b>Tratamiento imagen moneda</b><small>Recorta la moneda en círculo</small></button>
      <button class="htool" data-trat="billete"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4">
        <rect x="7" y="14" width="34" height="20" rx="1.5"/><circle cx="24" cy="24" r="4"/><path d="M4 12V4h8M44 12V4h-8M4 36v8h8M44 36v8h-8"/></svg>
        <b>Tratamiento imagen billete</b><small>Lo endereza y lo recorta en rectángulo</small></button>
    </div>
    <p class="nota">Elige una o varias fotos (de la fototeca o haz una con la cámara). Si la detección no acierta,
    mueve y ajusta el círculo o el rectángulo con el dedo. Después la pones como anverso o reverso de una pieza
    de la colección, o la guardas en Fotos. Sale mejor con la pieza sobre un fondo liso que contraste.</p></div>
    <div class="panel"><h2>Etiquetas y separadores</h2>
    <div class="herram">
      <button class="htool" data-ir="etiquetas"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4">
        <rect x="5" y="15" width="38" height="18" rx="1.5"/><path d="M10 21h7M19 21h12M10 27h5M17 27h18"/></svg>
        <b>Etiquetas de monedas</b><small>Normal o profesional · 42 × 15 o para cartones 50 × 50</small></button>
      <button class="htool" data-ir="etiquetas/billetes"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4">
        <rect x="3" y="12" width="42" height="24" rx="2"/><circle cx="24" cy="24" r="5"/><path d="M8 17h6M34 31h6"/></svg>
        <b>Etiquetas de billetes</b><small>Largo del billete − 5 mm por lado × 15 mm · P#, valor y serie</small></button>
      <button class="htool" data-ir="separadores"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4">
        <path d="M9 6h17l3 5h10v32H9z"/><path d="M13 12h9"/></svg>
        <b>Separadores</b><small>Países, años o lo que escribas · 50 × 55 mm</small></button>
    </div>
    <p class="nota">Con vista previa de la hoja y «Empezar en el hueco nº» para aprovechar hojas empezadas.
    Al imprimir, elige tamaño real (100 %).</p></div>
    <div class="panel"><h2>Seguro y catálogos</h2>
    <div class="herram">
      <button class="htool" data-ir="seguro"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4">
        <path d="M11 4h19l8 8v32H11z"/><path d="M30 4v8h8"/><circle cx="20" cy="17" r="5"/><path d="M16 27h16M16 32h16M16 37h10"/></svg>
        <b>Fichas para el seguro (PDF)</b><small>Una pieza por página A4, con portada y totales</small></button>
      <button class="htool" data-ir="catalogos"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4">
        <path d="M10 6h24v36H10z"/><path d="M14 6v36M34 10h4v34H14"/><circle cx="24" cy="21" r="5"/></svg>
        <b>Catálogos (PDF)</b><small>Krause, Áureo & Calicó… dentro de la app, con búsqueda</small></button>
    </div></div>`;
  $("#vista").querySelectorAll("[data-trat]").forEach((b) => b.addEventListener("click", () => tratarImagenes(b.dataset.trat)));
  $("#vista").querySelectorAll(".htool[data-ir]").forEach((b) => b.addEventListener("click", () => ir(b.dataset.ir)));
  $("#vista").querySelectorAll(".htool[data-dat]").forEach((b) => b.addEventListener("click", () => ({
    copia: copiaSeguridad, cargar: () => $("#elegirCopia").click(), ucoin: elegirExcelUcoin, excel: () => exportarExcel(MON, "Coleccion") })[b.dataset.dat]()));
}
async function tratarImagenes(tipo) {
  const fotos = await elegirArchivos(true);
  for (let i = 0; i < fotos.length; i++) {
    let res;
    try {
      res = await Recorte.editar(fotos[i], { tipo, usar: "Siguiente ›",
        titulo: (tipo === "moneda" ? "Moneda" : "Billete") + (fotos.length > 1 ? ` ${i + 1} de ${fotos.length}` : "") });
    } catch (ex) { aviso(`No se pudo abrir ${fotos[i].name}: ${ex.message}`, 4000); continue; }
    if (!res) { if (i + 1 < fotos.length && !(await confirmar("¿Seguir con la siguiente foto?", "", "Seguir"))) break; continue; }
    const op = await hoja("¿Qué hago con la imagen recortada?", [
      { txt: "Anverso de una pieza…", sub: "Elige la moneda o billete de tu colección" },
      { txt: "Reverso de una pieza…", sub: "Elige la moneda o billete de tu colección" },
      { txt: "Guardar en Fotos / Archivos" }]);
    if (op === 0 || op === 1) await asignarTratada(res, tipo, op === 0 ? "img_anverso" : "img_reverso");
    else if (op === 2) await compartirImagen(res, fotos[i].name, tipo);
  }
}
async function compartirImagen(res, nombreOrigen, tipo) {
  const base = String(nombreOrigen || "imagen").replace(/\.[^.]*$/, "");
  const archivo = new File([res.blob], `${base}_${tipo}.${res.ext}`, { type: res.blob.type });
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo] }); return; } catch (ex) { if (ex.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(archivo); a.download = archivo.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/** Lista para elegir una pieza (con buscador). Devuelve el id o null. */
function elegirPieza(tipo, lado) {
  return new Promise((ok) => {
    const piezas = MON.filter((m) => (tipo === "billete") === esBillete(m))
      .sort((a, b) => titulo(a).localeCompare(titulo(b), "es"));
    const v = document.createElement("div");
    v.className = "velo";
    v.innerHTML = `<div class="hoja elegir"><h3>${lado === "img_anverso" ? "Anverso" : "Reverso"} de… (${tipo === "billete" ? "billetes" : "monedas"})</h3>
      <input type="search" placeholder="Buscar por país, valor, año…" autocomplete="off">
      <div class="lista"></div><button class="op" data-i="-1" style="text-align:center;color:var(--texto2)">Cancelar</button></div>`;
    const lista = v.querySelector(".lista"), q = v.querySelector("input");
    const pintarLista = () => {
      const t = normalizar(q.value.trim());
      const vis = piezas.filter((m) => !t || normalizar([titulo(m), m.pais, m.periodo, m.anio, m.indice].filter(Boolean).join(" ")).includes(t)).slice(0, 150);
      lista.innerHTML = vis.length ? vis.map((m) => `<button class="op" data-id="${m.id}">${esc(titulo(m))}
        <small>${esc([m.pais, m.anio, m[lado] ? "ya tiene imagen: se cambiará" : ""].filter(Boolean).join(" · "))}</small></button>`).join("")
        : `<p>No hay ${tipo === "billete" ? "billetes" : "monedas"} que coincidan.</p>`;
    };
    q.addEventListener("input", pintarLista);
    v.addEventListener("click", (e) => {
      const b = e.target.closest("button.op");
      if (!b && e.target !== v) return;
      v.remove();
      ok(b && b.dataset.id ? Number(b.dataset.id) : null);
    });
    document.body.appendChild(v);
    pintarLista();
  });
}
async function asignarTratada(res, tipo, lado) {
  const id = await elegirPieza(tipo, lado);
  if (id === null) return;
  const m = D.monedas.find((x) => x.id === id);
  const nombre = nombreTratada(m.indice, lado, res.ext);
  await BD.poner("img", nombre, res.blob);
  m[lado] = nombre;
  m.modificado = hoy();
  await guardarEstado();
  aviso(`Puesta como ${lado === "img_anverso" ? "anverso" : "reverso"} de «${titulo(m)}»`);
}

async function guardarMoneda() {
  const E = editando;
  const d = {};
  for (const [c] of CAMPOS) {
    if (["img_anverso", "img_reverso", "alta", "modificado", "fecha_compra", "precio_compra", "vendedor", "vendida",
      "fecha_venta", "precio_venta", "comprador"].includes(c)) continue;
    if (c in E.datos) d[c] = convertir(c, E.datos[c]);
  }
  // números mal escritos: avisar en lugar de perderlos
  const malos = Object.keys(d).filter((c) => (TIPO[c] === "int" || TIPO[c] === "num") && d[c] === null && !vacio(E.datos[c]));
  if (malos.length) return aviso(`No se entiende: ${malos.map((c) => etiquetaCampo(c)).join(", ")}`, 4000);
  d.clase = E.clase === "billete" ? "billete" : null;
  d.img_anverso = E.fotos.img_anverso;
  d.img_reverso = E.fotos.img_reverso;
  d.modificado = hoy();
  if (d.cantidad === null || d.cantidad === undefined) d.cantidad = 1;
  let id = E.id;
  if (id === null) {
    id = D.monedas.reduce((s, m) => Math.max(s, m.id), 0) + 1;
    if (!d.indice) d.indice = siguienteIndice();
    const nueva = { id };
    for (const [c] of CAMPOS) nueva[c] = null;
    Object.assign(nueva, d, { alta: hoy() });
    D.monedas.push(nueva);
  } else {
    const m = D.monedas.find((x) => x.id === id);
    if (!d.indice) d.indice = m.indice || siguienteIndice();
    Object.assign(m, d);
  }
  for (const t of ["compras", "ventas"]) {
    D[t] = D[t].filter((f) => f.moneda_id !== id);
    for (const f of E[t]) {
      if (["fecha", "cantidad", "valor", "persona"].every((k) => vacio(f[k]))) continue;
      D[t].push({ moneda_id: id, fecha: aFecha(f.fecha), cantidad: aEntero(f.cantidad), valor: aNumero(f.valor),
        persona: vacio(f.persona) ? null : String(f.persona).trim() });
    }
  }
  try { await guardarEstado(); } catch (ex) { return aviso("No se pudo guardar: " + ex.message, 5000); }
  editando = null;
  aviso(E.clase === "billete" ? "Guardado" : "Guardada");
  history.replaceState(null, "", "#moneda/" + id);
  pintar();
}

// ============================================================================ estadísticas
function vistaEstadisticas() {
  const dinero = VALORES_ESTAD.find(([k]) => k === estad.valor)[2];
  cabecera({
    titulo: "Estadísticas", botones: `<button class="bcab" id="eExp">⤓ Excel</button>`,
    herramientas: `<div class="barra"><select id="eVer" style="flex:1;max-width:none">${VER_POR.map(([k, n]) =>
      `<option value="${k}" ${k === estad.verPor ? "selected" : ""}>Por ${n.toLowerCase()}</option>`).join("")}</select>
      <select id="eVal" style="flex:1;max-width:none">${VALORES_ESTAD.map(([k, n]) =>
      `<option value="${k}" ${k === estad.valor ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="seg" id="eOrd">${[["nombre", "Por nombre"], ["valor_desc", "Mayor primero"], ["valor_asc", "Menor primero"]].map(([k, n]) =>
      `<button data-o="${k}" class="${k === estad.orden ? "si" : ""}">${n}</button>`).join("")}</div>`,
  });
  const grupos = {};
  for (const m of MON) {
    const g = valorVerPor(m, estad.verPor);
    const f = (grupos[g] ||= { g, n: 0, q: 0, valor: 0, pagado: 0, cobrado: 0, catalogo: 0, e: {} });
    f.n++; f.q += unidades(m);
    f.valor += (valorUnitario(m) || 0) * unidades(m);
    f.catalogo += (m.valor_ucoin || 0) * unidades(m);
    f.pagado += m.pagado || 0; f.cobrado += m.cobrado || 0;
    for (const [k] of ESTADOS) f.e[k] = (f.e[k] || 0) + (m[k] ? 1 : 0);
  }
  const campo = { registros: "n", cantidad: "q" }[estad.valor] || estad.valor;
  let filas = Object.values(grupos);
  if (estad.orden === "valor_desc") filas.sort((a, b) => b[campo] - a[campo] || ordenGrupo(a.g, estad.verPor, b.g));
  else if (estad.orden === "valor_asc") filas.sort((a, b) => a[campo] - b[campo] || ordenGrupo(a.g, estad.verPor, b.g));
  else filas.sort((a, b) => ordenGrupo(a.g, estad.verPor, b.g));
  const total = filas.reduce((s, f) => s + f[campo], 0);
  const max = Math.max(1e-9, ...filas.map((f) => f[campo]));
  const fmt = (x) => (dinero ? euros(x) : entero(x));
  $("#vista").innerHTML = filas.length ? `<div class="panel"><table>
    <tr><th>${esc(VER_POR.find(([k]) => k === estad.verPor)[1])}</th><th class="n">${esc(VALORES_ESTAD.find(([k]) => k === estad.valor)[1])}</th><th class="n">%</th></tr>
    ${filas.map((f) => `<tr><td><a href="#coleccion" data-g="${esc(f.g)}" style="color:inherit;text-decoration:none">${esc(estad.verPor === "condicion" && f.g !== SIN_DEFINIR ? condicionTxt(f.g) : f.g)}</a>
      <div class="bar" style="width:${Math.max(0, (f[campo] / max) * 100)}%"></div></td><td class="n">${fmt(f[campo])}</td>
      <td class="n">${total ? ((f[campo] / total) * 100).toFixed(1).replace(".", ",") : "0"} %</td></tr>`).join("")}
    <tr class="tot"><td>TOTAL (${entero(filas.length)} grupos)</td><td class="n">${fmt(total)}</td><td class="n">100 %</td></tr></table></div>`
    : `<div class="vacio">Todavía no hay monedas.</div>`;
  $("#eExp").onclick = async () => {
    // como el PC: nº, estado (fichas), cantidades y valores de cada grupo
    const ver = VER_POR.find(([k]) => k === estad.verPor)[1];
    const q = {};
    for (const m of MON) { const g = valorVerPor(m, estad.verPor); const c = (q[g] ||= {}); for (const [k] of ESTADOS) c[k] = (c[k] || 0) + (m[k] ? (k === "tengo" ? unidades(m) : 1) : 0); }
    const cab = [ver, "Nº", ...ESTADOS.map(([, n]) => `${n} (fichas)`), ...ESTADOS.map(([, n]) => `${n} (cantidad)`), "Valor de venta €", "Precio de compra €", "Valor estimado €", "Valor de catálogo €"];
    const r2 = (x) => Math.round(x * 100) / 100;
    const datos = filas.map((f) => [f.g, f.n, ...ESTADOS.map(([k]) => f.e[k] || 0), ...ESTADOS.map(([k]) => (q[f.g] || {})[k] || 0), r2(f.cobrado), r2(f.pagado), r2(f.valor), r2(f.catalogo)]);
    const tot = cab.slice(1).map((_, i) => r2(datos.reduce((s, d) => s + (Number(d[i + 1]) || 0), 0)));
    datos.push(["TOTAL", ...tot]);
    try { await compartirArchivo(await crearXlsx("Estadísticas", cab, datos, [26]), `Estadisticas por ${normalizar(ver).replace(/[^a-z0-9]+/g, " ").trim()} ${fechaArchivo()}.xlsx`); }
    catch (ex) { hoja("No se pudo crear la Excel", [], esc(ex.message)); }
  };
  $("#eVer").onchange = (e) => { estad.verPor = e.target.value; vistaEstadisticas(); };
  $("#eVal").onchange = (e) => { estad.valor = e.target.value; vistaEstadisticas(); };
  $("#eOrd").querySelectorAll("button").forEach((b) => (b.onclick = () => { estad.orden = b.dataset.o; vistaEstadisticas(); }));
  $("#vista").querySelectorAll("[data-g]").forEach((a) => a.addEventListener("click", (e) => {
    if (estad.verPor === "clase") { seccion = a.dataset.g === "Billete" ? "billete" : "moneda"; filtro = filtros[seccion];
      Object.assign(filtro, { verPor: "", valor: "", estado: "todas", texto: "", mostrar: POR_PAGINA });
      e.preventDefault(); ir(seccion === "billete" ? "billetes" : "coleccion"); return; }
    seccion = "moneda"; filtro = filtros.moneda;
    Object.assign(filtro, { verPor: estad.verPor, valor: a.dataset.g, estado: "todas", texto: "", mostrar: POR_PAGINA });
  }));
}

// ============================================================================ menú, cargar y enviar
async function menu() {
  const oscuro = document.documentElement.classList.contains("oscuro");
  const dias = D ? diasDesde(D.copia) : null;
  const ops = D ? [
    ["copia", "Guardar copia de seguridad…", dias === null ? "Todo: fichas, fotos, catálogo y materiales · aún no has hecho ninguna" : `Última: ${fechaTxt(D.copia)} (hace ${dias} día${dias !== 1 ? "s" : ""})`],
    ["cargar", "Restaurar / cargar copia…", "Una copia de seguridad o la del PC · reemplaza lo que hay aquí"],
    ["ucoin", "Importar desde uCoin (Excel)…", "En uCoin: Mi colección → Exportar a Excel"],
    ["excel", "Exportar toda la colección a Excel…", "Un .xlsx con todas las fichas"],
    ["enviar", "Enviar copia al PC…", D.enviada ? `Última vez: ${fechaTxt(D.enviada)}` : "En el PC: Archivo ▾ → Importar desde iPad/iPhone"],
    ["tema", oscuro ? "Modo claro" : "Modo oscuro"],
    ...(Math.max(screen.width, screen.height) >= 900 ? [["vista", PC.activo ? "Vista de tableta (tarjetas)" : "Vista de ordenador (como el PC)", "En el iPad se elige sola según el ancho de la pantalla"]] : []),
    ["borrar", "Borrar la colección de este dispositivo", "", true],
  ] : [["cargar", "Cargar copia (del PC o de seguridad)…"], ["ucoin", "Importar desde uCoin (Excel)…"], ["tema", oscuro ? "Modo claro" : "Modo oscuro"]];
  const info = D ? `${entero(D.monedas.length)} fichas · copia del ${esc(D.origen || "PC")} del ${esc(fechaTxt(String(D.creado || "").slice(0, 10)))}
    ${D.cambios ? "<br><b>Hay cambios sin guardar en una copia.</b>" : ""}` : "";
  const i = await hoja("Gestor Numismático", ops.map(([, txt, sub, malo]) => ({ txt, sub, malo })), info);
  const a = ops[i]?.[0];
  if (a === "cargar") $("#elegirCopia").click();
  else if (a === "copia") copiaSeguridad();
  else if (a === "ucoin") elegirExcelUcoin();
  else if (a === "excel") exportarExcel(MON, "Coleccion");
  else if (a === "enviar") enviarCopia();
  else if (a === "tema") {
    document.documentElement.classList.toggle("oscuro", !oscuro);
    localStorage.setItem("tema", !oscuro ? "oscuro" : "claro");
    if (PC.activo) pintar();
  } else if (a === "borrar") {
    if (!(await confirmar("Borrar la colección", `Se borran las ${entero(D.monedas.length)} fichas y sus fotos de este dispositivo.
      ${D.cambios ? "<br><b>Tienes cambios sin guardar en una copia: se perderán.</b>" : ""}`, "Borrar", true))) return;
    await Promise.all([BD.vaciar("kv"), BD.vaciar("img"), BD.vaciar("mini")]);
    D = null; MON = []; urls.clear();
    ir("inicio");
  } else if (a === "vista") {
    try { localStorage.setItem("modo_vista", PC.activo ? "tableta" : "pc"); } catch { /* */ }
    pintar();
  }
}
$("#elegirCopia").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  if (D && D.cambios && !(await confirmar("Cargar copia del PC", "Tienes cambios en este dispositivo que no has enviado al PC. Si cargas la copia, se perderán.", "Cargar igualmente", true))) return;
  try {
    progreso("Abriendo la copia…");
    const ents = await Zip.indice(f);
    const json = ents.find((x) => x.nombre === "dma.json");
    if (!json) throw new Error("No es una copia de Gestor Numismático (falta «dma.json»). Elige una copia de seguridad de la app o la que exporta el PC (Archivo ▾ → Exportar para iPad/iPhone).");
    const datos = JSON.parse(await (await Zip.leer(f, json)).text());
    if (datos.formato !== FORMATO) throw new Error("El archivo no es de Gestor Numismático.");
    const imgs = ents.filter((x) => (x.nombre.startsWith("imagenes/") || x.nombre.startsWith("catalogo_img/")
      || x.nombre.startsWith("materiales_img/")) && !x.nombre.endsWith("/"));
    await Promise.all([BD.vaciar("img"), BD.vaciar("mini")]);
    urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear();
    for (let i = 0; i < imgs.length; i += 25) {
      progreso(`Guardando fotos… ${Math.min(i + 25, imgs.length)} de ${imgs.length}`);
      const lote = [];
      for (const x of imgs.slice(i, i + 25)) lote.push([x.nombre.startsWith("catalogo_img/") ? "cat/" + x.nombre.slice(13)
        : x.nombre.startsWith("materiales_img/") ? "mat/" + x.nombre.slice(15) : x.nombre.slice(9), await Zip.leer(f, x)]);
      // el Blob se guarda copiado (el archivo elegido puede dejar de estar disponible)
      await BD.ponerVarios("img", await Promise.all(lote.map(async ([n, b]) => [n, new Blob([await b.arrayBuffer()], { type: b.type })])));
    }
    const monedas = (datos.monedas || []).map((m) => {
      const o = { id: m.id };
      for (const [c] of CAMPOS) o[c] = m[c] === undefined ? null : m[c];
      for (const k of ["img_anverso", "img_reverso"]) if (o[k]) o[k] = String(o[k]).split(/[\\/]/).pop();
      return o;
    });
    INDICE_CAT = null;
    D = { formato: FORMATO, version: datos.version || 1, origen: datos.origen || "PC", creado: datos.creado || "",
      monedas, compras: datos.compras || [], ventas: datos.ventas || [], catalogo: datos.catalogo || null,
      materiales: datos.materiales || null, compras_mat: datos.compras_material || [],
      materiales_actualizado: datos.materiales_actualizado || null, cargada: hoy(), cambios: false, enviada: null,
      copia: datos.origen === "iPad" ? String(datos.creado || "").slice(0, 10) || null : null };
    await guardarEstado(false);
    progreso(null);
    const nCat = imgs.filter((x) => x.nombre.startsWith("catalogo_img/") || x.nombre.startsWith("materiales_img/")).length;
    aviso(`Cargadas ${entero(monedas.length)} fichas y ${entero(imgs.length - nCat)} fotos` +
      ((datos.catalogo || {}).tipos?.length ? ` · catálogo: ${entero(datos.catalogo.tipos.length)} monedas` : ""), 3500);
    ir("inicio");
  } catch (ex) {
    progreso(null);
    hoja("No se pudo cargar la copia", [], esc(ex.message));
  }
});
async function enviarCopia() {
  try {
    progreso("Preparando la copia…");
    const usadas = [...new Set(D.monedas.flatMap((m) => [m.img_anverso, m.img_reverso]).filter(Boolean))];
    const datos = { formato: FORMATO, version: D.version || 1, origen: "iPad", creado: new Date().toISOString().slice(0, 19),
      monedas: D.monedas, compras: D.compras, ventas: D.ventas };
    if (D.catalogo) datos.catalogo = D.catalogo;
    if (Array.isArray(D.materiales) && D.materiales.length) {   // lista de la compra, compras y materiales propios
      datos.materiales = D.materiales;
      datos.compras_material = D.compras_mat || [];
    }
    const archivos = [{ nombre: "dma.json", datos: JSON.stringify(datos) }];
    for (const n of usadas) {
      const b = await BD.leer("img", n);
      if (b) archivos.push({ nombre: "imagenes/" + n, datos: b });
    }
    const zip = await Zip.crear(archivos, (i, t) => progreso(`Preparando la copia… ${i} de ${t}`));
    const d = new Date();
    const nombre = `DMA_desde_iPad_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.zip`;
    const archivo = new File([zip], nombre, { type: "application/zip" });
    progreso(null);
    let enviado = false;
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], title: nombre }); enviado = true; }
      catch (ex) { if (ex.name === "AbortError") return; }
    }
    if (!enviado) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(archivo);
      a.download = nombre;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
    D.cambios = false; D.enviada = hoy();
    await guardarEstado(false);
    aviso("Copia lista. En el PC: Archivo ▾ → Importar desde iPad/iPhone", 4500);
    pintar();
  } catch (ex) {
    progreso(null);
    hoja("No se pudo preparar la copia", [], esc(ex.message));
  }
}

// ============================================================================ arranque
(async () => {
  const tema = localStorage.getItem("tema");
  if (tema === "oscuro" || (!tema && matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.classList.add("oscuro");
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  try { D = (await BD.leer("kv", "datos")) || null; } catch { D = null; }
  if (D) calcular();
  pintar();
})();
