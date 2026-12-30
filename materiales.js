// Materiales (Leuchtturm, Pardo y los tuyos): lista de la compra, compras e historial — como el apartado del PC.
// Los datos viajan con la copia del PC (precios e imágenes de las webs incluidos: la actualización desde las webs
// se hace en el PC). Si la copia no trae materiales, se parte del catálogo que va dentro de la app.
"use strict";

const MAT_MOSTRAR = [["todos", "Todos"], ["lista", "Mi lista de la compra"], ["comprados", "Comprados alguna vez"],
  ["tengo", "Los que tengo"], ["nunca", "Nunca comprados"], ["nuevos", "Novedades de las webs"],
  ["cambio", "Con cambio de precio"], ["descatalogado", "Ya no están en la web"]];
const MAT_PARA_UBICACION = {
  album: ["Álbumes", "Hojas y fundas", "Billetes"],
  capsula: ["Cápsulas", "Cartones", "Cajas y fundas sueltas"],
  contenedor: ["Maletines y armarios", "Bandejas", "Estuches", "Cajas y fundas sueltas", "Seguridad", "Álbumes"],
};
const MAT_WEB = [["Google", "https://www.google.com/search?q="], ["Amazon", "https://www.amazon.es/s?k="],
  ["eBay", "https://www.ebay.es/sch/i.html?_nkw="], ["todocoleccion", "https://www.todocoleccion.net/buscador?bu="]];
const filtroMat = { mostrar: "todos", marca: "", categoria: "", texto: "", ver: 120 };

function asegurarMateriales() {
  if (!D) return;
  if (!Array.isArray(D.materiales) || !D.materiales.length) {
    D.materiales = MAT_CATALOGO.productos.map(([marca, ref, categoria, linea, nombre, detalles, precio], i) => ({
      id: i + 1, marca, ref, categoria, linea, nombre, detalles, precio_catalogo: precio, precio: null, url: null,
      propio: 0, necesito: 0, cant_necesito: null, tengo: 0, notas: null, oculto: 0 }));
  }
  if (!Array.isArray(D.compras_mat)) D.compras_mat = [];
}
const refVisible = (m) => (String(m.ref || "").startsWith("P-") ? "" : m.ref || "");
function matCalculados(ocultos = false) {
  asegurarMateriales();
  const por = {};
  for (const c of D.compras_mat) (por[c.material_id] ||= []).push(c);
  return D.materiales.filter((m) => ocultos || !m.oculto).map((m) => {
    const cs = (por[m.id] || []).slice().sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")) || b.id - a.id);
    const u = cs[0];
    return { ...m, compras: cs, veces: cs.length, uds_compradas: cs.reduce((s, c) => s + (c.cantidad || 0), 0),
      gastado: cs.reduce((s, c) => s + (c.cantidad || 0) * (c.precio || 0), 0), ultima_compra: u ? u.fecha : null,
      ultimo_precio: u ? u.precio : null, ultima_cantidad: u ? u.cantidad : null, ultima_tienda: u ? u.tienda : null };
  });
}
function precioRef(m) {
  for (const k of ["precio", "precio_web", "precio_catalogo", "ultimo_precio"]) if (m[k] !== null && m[k] !== undefined) return m[k];
  return null;
}
function cambioPrecio(m) {
  const a = m.precio_web_ant, b = m.precio_web;
  if (a == null || b == null || Math.abs(b - a) < 0.005) return null;
  return b - a;
}
function textoWeb(m) {
  if (m.nuevo) return "★ Nuevo";
  if (m.estado_web === "no encontrado") return "¿Descatalogado?";
  if (m.disponible === 0) return "Agotado";
  const c = cambioPrecio(m);
  if (c) return `${c > 0 ? "▲" : "▼"} ${euros(Math.abs(c))}`;
  return "";
}
function textoMat(m) {
  let t = m.marca ? `${m.marca} · ${m.nombre}` : m.nombre;
  if (refVisible(m)) t += ` (ref. ${m.ref})`;
  return t;
}
function valoresUbicacion(que) {
  const cats = MAT_PARA_UBICACION[que] || [];
  const todos = matCalculados().filter((m) => cats.includes(m.categoria));
  const mios = todos.filter((m) => (m.tengo || 0) > 0 || m.veces);
  const resto = todos.filter((m) => !mios.includes(m))
    .sort((a, b) => cats.indexOf(a.categoria) - cats.indexOf(b.categoria) || String(a.marca).localeCompare(String(b.marca)) || a.id - b.id);
  return [...mios, ...resto].map(textoMat);
}
function resumenLista(ms) {
  const l = ms.filter((m) => m.necesito);
  return [l.length, l.reduce((s, m) => s + (m.cant_necesito || 1), 0), l.reduce((s, m) => s + (precioRef(m) || 0) * (m.cant_necesito || 1), 0)];
}
function filtrarMat(ms, sinCategoria = false) {
  const f = filtroMat, pal = normalizar(f.texto.trim()).split(/\s+/).filter(Boolean);
  return ms.filter((m) => {
    if (f.mostrar === "lista" && !m.necesito) return false;
    if (f.mostrar === "comprados" && !m.veces) return false;
    if (f.mostrar === "tengo" && !((m.tengo || 0) > 0)) return false;
    if (f.mostrar === "nunca" && m.veces) return false;
    if (f.mostrar === "nuevos" && !m.nuevo) return false;
    if (f.mostrar === "cambio" && !cambioPrecio(m)) return false;
    if (f.mostrar === "descatalogado" && m.estado_web !== "no encontrado") return false;
    if (f.marca === "__propios" ? !m.propio : f.marca && m.marca !== f.marca) return false;
    if (!sinCategoria && f.categoria && m.categoria !== f.categoria) return false;
    if (pal.length) {
      const p = normalizar([m.marca, m.ref, m.categoria, m.linea, m.nombre, m.detalles, m.notas, m.ultima_tienda].join(" "));
      if (!pal.every((x) => p.includes(x))) return false;
    }
    return true;
  });
}
const fotoMat = (m) => (m.imagen ? `<img class="foto cuad sin" data-img="mat/${esc(m.imagen)}" alt="">` : `<span class="foto cuad sin">${esc((m.categoria || "").slice(0, 3))}</span>`);

// ============================================================================ lista
function vistaMateriales() {
  asegurarMateriales();
  const f = filtroMat;
  const todos = matCalculados();
  const base = filtrarMat(todos, true);
  const cuenta = {};
  base.forEach((m) => (cuenta[m.categoria] = (cuenta[m.categoria] || 0) + 1));
  const cats = [...MAT_CATALOGO.categorias.filter((c) => cuenta[c]), ...Object.keys(cuenta).filter((c) => !MAT_CATALOGO.categorias.includes(c))];
  const [n, uds, total] = resumenLista(todos);
  cabecera({ titulo: "Materiales", botones: `<button class="bcab" id="matNuevo">+ Material</button>`,
    herramientas: `<div class="barra"><input type="search" id="matBuscar" placeholder="Buscar (grips 25,75, optima, maletín…)" value="${esc(f.texto)}"></div>
      <div class="barra"><select id="matMostrar">${MAT_MOSTRAR.map(([k, t]) => `<option value="${k}" ${k === f.mostrar ? "selected" : ""}>${k === "lista" ? `${t} (${n})` : t}</option>`).join("")}</select>
      <select id="matMarca">${[["", "Todas las marcas"], ["Leuchtturm", "Leuchtturm"], ["Pardo", "Pardo"], ["__propios", "Añadidos por mí"]].map(([k, t]) =>
        `<option value="${k}" ${k === f.marca ? "selected" : ""}>${t}</option>`).join("")}</select>
      <select id="matCat" style="flex:1 1 auto;max-width:none"><option value="">Todas las categorías (${base.length})</option>${cats.map((c) =>
        `<option value="${esc(c)}" ${c === f.categoria ? "selected" : ""}>${esc(c)} (${cuenta[c] || 0})</option>`).join("")}</select></div>` });
  const pintarLista = () => {
    const l = filtrarMat(matCalculados());
    const vis = l.slice(0, f.ver);
    const [n2, uds2, total2] = resumenLista(matCalculados());
    const h = hoy(), cm = D.compras_mat.filter((c) => !c.fecha || String(c.fecha) <= h);
    const gastado = cm.reduce((s, c) => s + (c.cantidad || 0) * (c.precio || 0), 0);
    $("#vista").innerHTML = `<div class="matcajas">
        <div class="matcaja"><span>COMPRADO HASTA HOY</span><b>${euros(gastado)}</b><small>${entero(cm.length)} compra${cm.length !== 1 ? "s" : ""} de material · ${entero(cm.reduce((s, c) => s + (c.cantidad || 0), 0))} uds.</small></div>
        <div class="matcaja lista"><span>MI LISTA DE LA COMPRA</span><b>${euros(total2)}</b><small>${entero(n2)} material${n2 !== 1 ? "es" : ""} · ${entero(uds2)} uds. (aprox.)</small></div></div>
      <div class="matlista ${n2 ? "" : "vacia"}">🛒 ${n2 ? `Lista de la compra: <b>${n2}</b> materiales · ${uds2} uds. · aprox. <b>${euros(total2)}</b>
        <span class="matbots"><button id="matVerLista">Ver</button><button id="matCompartir">Compartir</button><button id="matImprimir">Imprimir</button></span>`
        : "La lista de la compra está vacía: toca 🛒 en los materiales que necesites."}</div>
      ${D.materiales_actualizado ? `<div class="info"><span>Precios e imágenes de las webs: ${fechaTxt(D.materiales_actualizado)} (se actualizan en el PC)</span></div>` : ""}
      <div class="info"><span>${entero(l.length)} de ${entero(todos.length)} materiales</span></div>
      ${l.length ? `<div class="rejilla">${vis.map(tarjetaMat).join("")}</div>` : `<div class="vacio">No hay materiales con este filtro.</div>`}
      ${l.length > vis.length ? `<button class="mas" id="mas">Mostrar más (${entero(l.length - vis.length)} más)</button>` : ""}`;
    activarFotos($("#vista"));
    $("#vista").querySelectorAll(".mat").forEach((b) => b.addEventListener("click", async (e) => {
      const id = Number(b.dataset.id);
      if (e.target.closest(".carro")) { e.stopPropagation(); await alternarLista(id); pintarLista(); }
      else ir("material/" + id);
    }));
    $("#mas")?.addEventListener("click", () => { f.ver += 240; pintarLista(); });
    $("#matVerLista")?.addEventListener("click", () => { f.mostrar = "lista"; f.categoria = ""; vistaMateriales(); });
    $("#matCompartir")?.addEventListener("click", compartirListaMat);
    $("#matImprimir")?.addEventListener("click", imprimirListaMat);
  };
  let espera;
  $("#matBuscar").addEventListener("input", (e) => { clearTimeout(espera); espera = setTimeout(() => { f.texto = e.target.value; f.ver = 120; pintarLista(); }, 180); });
  $("#matMostrar").onchange = (e) => { f.mostrar = e.target.value; f.ver = 120; vistaMateriales(); };
  $("#matMarca").onchange = (e) => { f.marca = e.target.value; f.ver = 120; vistaMateriales(); };
  $("#matCat").onchange = (e) => { f.categoria = e.target.value; f.ver = 120; pintarLista(); };
  $("#matNuevo").onclick = () => editarMat(null);
  pintarLista();
}
function tarjetaMat(m) {
  const p = precioRef(m), w = textoWeb(m);
  const chips = [m.necesito ? `<span class="chip">🛒 ${m.cant_necesito || 1}</span>` : "",
    (m.tengo || 0) > 0 ? `<span class="chip gris">tengo ${m.tengo}</span>` : "",
    m.veces ? `<span class="chip gris">${m.veces} compra${m.veces > 1 ? "s" : ""}</span>` : "",
    w ? `<span class="chip ${m.nuevo ? "nuevo" : "gris"}">${esc(w)}</span>` : ""].join("");
  return `<div class="mon mat ${m.estado_web === "no encontrado" ? "apagado" : ""}" data-id="${m.id}" role="button">${fotoMat(m)}
    <span class="datos"><span class="tit">${esc(m.nombre)}</span>
    <span class="sub">${esc([m.marca, refVisible(m) && "ref. " + m.ref, m.detalles].filter(Boolean).join(" · "))}</span>
    <span class="chips">${chips}${p !== null ? `<span class="precio">${euros(p)}</span>` : ""}</span></span>
    <button class="carro ${m.necesito ? "si" : ""}" aria-label="Lista de la compra">🛒</button></div>`;
}
async function alternarLista(id, cantidad) {
  const m = D.materiales.find((x) => x.id === id);
  if (!m) return;
  if (m.necesito && cantidad === undefined) { m.necesito = 0; m.cant_necesito = null; }
  else {
    const calc = matCalculados(true).find((x) => x.id === id);
    m.necesito = 1; m.cant_necesito = cantidad || m.cant_necesito || (calc && calc.ultima_cantidad) || 1;
  }
  await guardarEstado();
}

// ============================================================================ detalle
function vistaMaterial(id) {
  const m = matCalculados(true).find((x) => x.id === id);
  if (!m) return ir("materiales");
  const p = [];
  if (m.precio_web != null) { const c = cambioPrecio(m); p.push(`web ${euros(m.precio_web)}${c ? ` (${c > 0 ? "sube" : "baja"} ${euros(Math.abs(c))})` : ""}`); }
  if (m.precio_catalogo != null) p.push(`catálogo ${euros(m.precio_catalogo)}`);
  if (m.precio != null) p.push(`mi precio ${euros(m.precio)}`);
  if (m.ultimo_precio != null) p.push(`última compra ${euros(m.ultimo_precio)}`);
  const filas = [["Marca", m.marca], ["Referencia", refVisible(m)], ["Categoría", m.categoria], ["Línea", m.linea],
    ["Detalles", m.detalles], ["Precio", p.join(" · ")], ["Tengo", String(m.tengo || 0)],
    ["Comprado", m.veces ? `${m.veces} ${m.veces === 1 ? "vez" : "veces"} · ${m.uds_compradas} uds. · ${euros(m.gastado)}` : "nunca"],
    ["Web", [textoWeb(m), m.estado_web === "no encontrado" ? `no aparece en la web desde el ${fechaTxt(m.fecha_web)}` : "",
      m.nombre_web && m.nombre_web !== m.nombre ? `en la web: ${m.nombre_web}` : ""].filter(Boolean).join(" · ")],
    ["Notas", m.notas]].filter(([, v]) => !vacio(v));
  cabecera({ titulo: "Material", atras: true, botones: `<button class="bcab" id="matEditar">Editar</button>` });
  $("#vista").innerHTML = `<div class="titulo matcab">${m.imagen ? `<img class="matgrande sin" data-img="mat/${esc(m.imagen)}" data-grande="1" alt="">` : ""}
      <div><h2>${esc(m.nombre)}</h2><p>${esc([m.marca, refVisible(m) && "ref. " + m.ref].filter(Boolean).join(" · "))}</p>
      ${m.necesito ? `<p class="enlista">🛒 En la lista de la compra: ${m.cant_necesito || 1} uds.</p>` : ""}</div></div>
    <div class="acciones">
      <button class="boton ${m.necesito ? "" : "pri"}" id="matLista">${m.necesito ? "Quitar de la lista" : "🛒 Añadir a la lista…"}</button>
      <button class="boton" id="matComprar">✔ Marcar comprado…</button>
      ${m.veces ? `<button class="boton" id="matOtra">↻ Volver a comprar</button>` : ""}
      <button class="boton" id="matWeb">🌐 ${m.url_web || m.url ? "Ver en la web" : "Buscar en internet"}</button></div>
    <div class="panel"><h2>Datos</h2><dl>${filas.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>
    <div class="panel"><h2>Historial de compras</h2>${m.compras.length ? `<table><tr><th>Fecha</th><th class="n">Uds.</th><th class="n">Precio</th><th>Tienda</th><th></th></tr>
      ${m.compras.map((c) => `<tr><td>${fechaTxt(c.fecha)}</td><td class="n">${c.cantidad ?? ""}</td><td class="n">${c.precio != null ? euros(c.precio) : ""}</td>
        <td>${esc(c.tienda || "")}${c.notas ? `<br><small>${esc(c.notas)}</small>` : ""}</td><td class="n"><button class="borrarc" data-c="${c.id}" aria-label="Borrar">×</button></td></tr>`).join("")}</table>`
      : `<div class="vacio" style="padding:18px">Todavía no lo has comprado.</div>`}</div>
    <div class="acciones"><button class="boton malo" id="matQuitar">${m.propio ? "Eliminar material" : "Ocultar del catálogo"}</button></div>`;
  activarFotos($("#vista"));
  $("#matEditar").onclick = () => editarMat(id);
  $("#matLista").onclick = async () => {
    if (m.necesito) { await alternarLista(id); return vistaMaterial(id); }
    const n = await pedirNumero("¿Cuántos necesitas?", m.cant_necesito || m.ultima_cantidad || 1);
    if (n) { await alternarLista(id, n); vistaMaterial(id); }
  };
  $("#matComprar").onclick = () => comprarMat(id);
  $("#matOtra")?.addEventListener("click", async () => { await alternarLista(id, m.ultima_cantidad || 1); aviso("De nuevo en la lista de la compra"); vistaMaterial(id); });
  $("#matWeb").onclick = async () => {
    if (m.url_web || m.url) return window.open(m.url_web || m.url, "_blank");
    const i = await hoja("Buscar en internet", MAT_WEB.map(([n]) => ({ txt: n })));
    if (i >= 0) window.open(MAT_WEB[i][1] + encodeURIComponent([m.marca, m.nombre, refVisible(m)].filter(Boolean).join(" ")), "_blank");
  };
  $("#vista").querySelectorAll(".borrarc").forEach((b) => b.addEventListener("click", async () => {
    if (!(await confirmar("Borrar compra", "¿Borrar esta compra del historial? (Lo que tienes no cambia.)", "Borrar", true))) return;
    D.compras_mat = D.compras_mat.filter((c) => c.id !== Number(b.dataset.c));
    await guardarEstado(); vistaMaterial(id);
  }));
  $("#matQuitar").onclick = async () => {
    if (!(await confirmar(m.propio ? "Eliminar material" : "Ocultar material", m.propio ? "Se borra con su historial de compras."
      : "Los materiales del catálogo solo se ocultan (en el PC, «Mostrar ocultos» los recupera).", m.propio ? "Eliminar" : "Ocultar", true))) return;
    if (m.propio) { D.materiales = D.materiales.filter((x) => x.id !== id); D.compras_mat = D.compras_mat.filter((c) => c.material_id !== id); }
    else Object.assign(D.materiales.find((x) => x.id === id), { oculto: 1, necesito: 0 });
    await guardarEstado(); history.back();
  };
}

// ============================================================================ formularios
function formulario(titulo, campos, botonOk = "Guardar") {
  // campos: [{k, t (etiqueta), v, tipo: text|number|date|select|textarea, ops, ayuda, lista}]
  return new Promise((ok) => {
    const v = document.createElement("div");
    v.className = "velo";
    v.innerHTML = `<div class="hoja formhoja"><h3>${esc(titulo)}</h3><form onsubmit="return false">${campos.map((c) => `<div class="campo">
      <label>${esc(c.t)}</label>${c.tipo === "select" ? `<select name="${c.k}">${c.ops.map((o) => `<option ${o === c.v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`
      : c.tipo === "check" ? `<input type="checkbox" name="${c.k}" ${c.v ? "checked" : ""} style="width:auto;justify-self:start">`
      : `<input name="${c.k}" type="${c.tipo === "date" ? "date" : "text"}" ${c.tipo === "number" ? 'inputmode="decimal"' : ""} value="${esc(c.v ?? "")}" ${c.lista ? `list="fl_${c.k}"` : ""} autocomplete="off" ${c.solo ? "readonly" : ""}>
        ${c.lista ? `<datalist id="fl_${c.k}">${c.lista.map((o) => `<option value="${esc(o)}">`).join("")}</datalist>` : ""}`}
      ${c.ayuda ? `<small>${esc(c.ayuda)}</small>` : ""}</div>`).join("")}</form>
      <div class="fila"><button class="op" data-i="-1">Cancelar</button><button class="op pri" data-i="0">${esc(botonOk)}</button></div></div>`;
    v.addEventListener("click", (e) => {
      const b = e.target.closest("button.op");
      if (!b && e.target !== v) return;
      const f = v.querySelector("form");
      const res = b && b.dataset.i === "0" ? Object.fromEntries(campos.map((c) => [c.k, c.tipo === "check" ? f.elements[c.k].checked : f.elements[c.k].value.trim()])) : null;
      v.remove();
      ok(res);
    });
    document.body.appendChild(v);
    v.querySelector("input:not([readonly]),select")?.focus();
  });
}
async function pedirNumero(titulo, inicial = 1) {
  const r = await formulario(titulo, [{ k: "n", t: "Cantidad", v: String(inicial), tipo: "number" }], "Aceptar");
  return r ? Math.max(1, aEntero(r.n) || 1) : null;
}
async function comprarMat(id) {
  const m = matCalculados(true).find((x) => x.id === id);
  const tiendas = [...new Set(D.compras_mat.map((c) => c.tienda).filter(Boolean))].sort();
  const r = await formulario("Marcar como comprado", [
    { k: "fecha", t: "Fecha", v: hoy(), tipo: "date" },
    { k: "cantidad", t: "Cantidad", v: String(m.cant_necesito || m.ultima_cantidad || 1), tipo: "number" },
    { k: "precio", t: "Precio por unidad (€)", v: precioRef(m) != null ? numTxt(precioRef(m)) : "", tipo: "number", ayuda: "Lo que te ha costado cada uno." },
    { k: "tienda", t: "Tienda", v: m.ultima_tienda || "", lista: tiendas },
    { k: "notas", t: "Notas", v: "" },
    { k: "sumar", t: "Sumar a los que tengo", v: true, tipo: "check" }], "Apuntar compra");
  if (!r) return;
  const cant = Math.max(1, aEntero(r.cantidad) || 1);
  const nid = D.compras_mat.reduce((x, c) => Math.max(x, c.id || 0), 0) + 1;
  D.compras_mat.push({ id: nid, material_id: id, fecha: r.fecha || hoy(), cantidad: cant, precio: aNumero(r.precio), tienda: r.tienda || null, notas: r.notas || null });
  const o = D.materiales.find((x) => x.id === id);
  o.necesito = 0; o.cant_necesito = null;
  if (r.sumar) o.tengo = (o.tengo || 0) + cant;
  await guardarEstado();
  aviso("Compra apuntada");
  vistaMaterial(id);
}
async function editarMat(id) {
  asegurarMateriales();
  const m = id ? D.materiales.find((x) => x.id === id) : { propio: 1, categoria: filtroMat.categoria || "Otros" };
  const cat = id && !m.propio;
  const r = await formulario(id ? "Editar material" : "Añadir material", [
    { k: "marca", t: "Marca", v: m.marca || "", solo: cat, lista: ["Leuchtturm", "Pardo", "Lindner", "Safe", "Filober"] },
    { k: "ref", t: "Referencia", v: refVisible(m), solo: cat },
    { k: "categoria", t: "Categoría", v: m.categoria || "Otros", tipo: cat ? undefined : "select", ops: MAT_CATALOGO.categorias, solo: cat },
    { k: "nombre", t: "Nombre", v: m.nombre || "", solo: cat },
    { k: "detalles", t: "Detalles", v: m.detalles || "", solo: cat },
    { k: "precio", t: "Mi precio (€)", v: m.precio != null ? numTxt(m.precio) : "", tipo: "number", ayuda: "Si lo pones, es el que se usa en la lista de la compra." },
    { k: "tengo", t: "Tengo (unidades)", v: String(m.tengo || 0), tipo: "number" },
    { k: "url", t: "Enlace (tienda)", v: m.url || "" },
    { k: "notas", t: "Notas", v: m.notas || "" }]);
  if (!r) return;
  if (!cat && !r.nombre) return aviso("Escribe el nombre del material");
  Object.assign(m, { precio: aNumero(r.precio), tengo: aEntero(r.tengo) || 0, url: r.url || null, notas: r.notas || null });
  if (!cat) Object.assign(m, { marca: r.marca || null, ref: r.ref || (id ? m.ref : null), categoria: r.categoria || "Otros", nombre: r.nombre, detalles: r.detalles || null });
  if (!id) {
    m.id = D.materiales.reduce((x, o) => Math.max(x, o.id || 0), 0) + 1;
    Object.assign(m, { necesito: 0, oculto: 0, linea: null, precio_catalogo: null });
    D.materiales.push(m);
  }
  await guardarEstado();
  id ? vistaMaterial(id) : ir("material/" + m.id);
}

// ============================================================================ compartir / imprimir la lista
function lineasLista() {
  const l = matCalculados().filter((m) => m.necesito).sort((a, b) => String(a.marca).localeCompare(String(b.marca)) || a.categoria.localeCompare(b.categoria));
  return l;
}
async function compartirListaMat() {
  const l = lineasLista();
  if (!l.length) return;
  let marca = null, total = 0;
  const txt = ["Lista de la compra de materiales — " + fechaTxt(hoy())];
  for (const m of l) {
    if (m.marca !== marca) { marca = m.marca; txt.push("", (marca || "Otros").toUpperCase()); }
    const p = precioRef(m), n = m.cant_necesito || 1;
    total += (p || 0) * n;
    txt.push(`☐ ${n} × ${m.nombre}${refVisible(m) ? ` (ref. ${m.ref})` : ""}${p != null ? ` — ${euros(p)}` : ""}`);
  }
  txt.push("", `Importe aproximado: ${euros(total)}`);
  const texto = txt.join("\n");
  if (navigator.share) { try { await navigator.share({ text: texto, title: "Lista de la compra" }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(texto); aviso("Lista copiada: pégala donde quieras"); } catch { hoja("Lista de la compra", [], esc(texto).replace(/\n/g, "<br>")); }
}
function imprimirListaMat() {
  const l = lineasLista();
  if (!l.length) return;
  let total = 0, marca = null, filas = "";
  for (const m of l) {
    if (m.marca !== marca) { marca = m.marca; filas += `<tr class="g"><td colspan="6">${esc(marca || "Otros")}</td></tr>`; }
    const p = precioRef(m), n = m.cant_necesito || 1;
    total += (p || 0) * n;
    filas += `<tr><td>☐</td><td class="n">${n}</td><td>${esc(refVisible(m))}</td><td>${esc(m.nombre)}<br><small>${esc(m.detalles || "")}</small></td>
      <td class="n">${p != null ? euros(p) : ""}</td><td class="n">${p != null ? euros(p * n) : ""}</td></tr>`;
  }
  imprimirHtml(`<style>.lc{font:11pt Arial,sans-serif;color:#111}.lc h1{font-size:15pt;color:#1d4f91}.lc table{width:100%;border-collapse:collapse}
    .lc td,.lc th{border-bottom:1px solid #ccd;padding:4px 6px;text-align:left;vertical-align:top}.lc th{background:#e9f0f9}
    .lc tr.g td{background:#f3f6fb;font-weight:bold;color:#1d4f91}.lc .n{text-align:right;white-space:nowrap}.lc small{color:#666}</style>
    <div class="lc"><h1>Lista de la compra de materiales — ${fechaTxt(hoy())}</h1><table><tr><th></th><th class="n">Uds.</th><th>Ref.</th><th>Material</th>
    <th class="n">Precio</th><th class="n">Importe</th></tr>${filas}</table><p><b>Importe aproximado: ${euros(total)}</b></p></div>`, "Lista de la compra");
}
