// Fichas para el seguro (como en el PC): una pieza por página A4 con fotos, descripción técnica, estado,
// certificación, adquisición y valoración; y el informe con portada y totales. Se imprime o se guarda en PDF
// desde la ventana de impresión del iPad («Guardar en Archivos»).
"use strict";

const MESES_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre",
  "noviembre", "diciembre"];
const seg = { marcadas: new Set(), texto: "", ver: "tengo", desde: 100, orden: "pais", portada: true };

function titularSeguro(preguntar = true) {
  let n = localStorage.getItem("titular") || "";
  if (!n && preguntar) {
    n = (prompt("Nombre completo del titular, tal como debe salir en el documento (p. ej. para la póliza del seguro):") || "").trim();
    if (n) localStorage.setItem("titular", n);
  }
  return n;
}
function numEs(v, dec = 2) {
  if (v === null || v === undefined || v === "") return "";
  const x = Number(v);
  return isNaN(x) ? String(v) : x.toFixed(dec).replace(/\.?0+$/, "").replace(".", ",");
}
function datosFicha(m) {
  const billete = esBillete(m);
  const compras = (D.compras || []).filter((c) => c.moneda_id === m.id).sort((a, b) => String(a.fecha || "").localeCompare(String(b.fecha || "")));
  let adq = "";
  if (compras.length) {
    const c = compras[compras.length - 1];
    const f = /^\d{4}-\d{2}/.test(c.fecha || "") ? `${c.fecha.slice(5, 7)}/${c.fecha.slice(0, 4)}` : (c.fecha || "");
    adq = [f, c.persona, compras.length > 1 ? `${compras.length} compras` : ""].filter(Boolean).join(" · ");
  }
  const cert = [m.grading_empresa, m.grado].filter(Boolean).join(" · ") + ((m.grading_numero || m.pcgs)
    ? `${m.grading_empresa || m.grado ? " · " : ""}nº ${m.grading_numero || m.pcgs}` : "");
  const cond = m.condicion ? (CONDICION_ES[m.condicion] ? `${CONDICION_ES[m.condicion]} · ${m.condicion}` : m.condicion) : "";
  let filas = [["País", m.pais], ["Período", m.periodo], [billete ? "Valor facial" : "Denominación", m.denominacion || titulo(m)],
    [billete ? "Año · lugar de impresión" : "Año · ceca", [m.anio, m.ceca].filter((x) => !vacio(x)).join(" · ")],
    ["Tema / conmemoración", m.asunto], ["Catálogo", [m.catalogo1, m.catalogo2].filter((x) => !vacio(x)).join(" · ")]];
  if (billete) {
    const tam = [m.ancho, m.alto].filter((x) => !vacio(x)).map((x) => numEs(x, 1)).join(" × ");
    filas.push(["Material", m.composicion], ["Tamaño", tam ? tam + " mm" : ""], ["Emisor", m.emisor], ["Firmas", m.firmas],
      ["Nº de serie", m.numero_serie]);
  } else {
    filas.push(["Composición", [m.composicion, m.comp_detalles].filter((x) => !vacio(x)).join(" · ")],
      ["Peso · diámetro", [vacio(m.peso) ? "" : numEs(m.peso) + " g", vacio(m.diametro) ? "" : numEs(m.diametro) + " mm"].filter(Boolean).join(" · ")]);
  }
  filas.push(["Estado de conservación", cond]);
  if (cert) filas.push(["Certificación", cert]);
  if ((m.cantidad || 1) > 1) filas.push(["Ejemplares", String(m.cantidad)]);
  filas.push(["Adquisición", adq]);
  filas = filas.filter(([k, v]) => ["País", "Estado de conservación", "Adquisición", "Catálogo"].includes(k) || !vacio(v));
  const v = valorUnitario(m), uds = unidades(m);
  return { m, billete, n: m.indice || String(m.id).padStart(4, "0"), filas,
    titulo: [m.pais, m.denominacion || titulo(m), m.anio].filter((x) => !vacio(x)).join(" · "),
    sub: [m.catalogo1, m.composicion].filter((x) => !vacio(x)).join(" · "),
    valor: v !== null ? v * uds : null, uds, pagado: m.pagado ?? null,
    fuente: !vacio(m.valor_propio) ? "Valor propio" : !vacio(m.valor_ucoin) ? "uCoin" : "", obs: String(m.comentario || "").trim(),
    pais: m.pais || "(sin país)" };
}
const CSS_SEGURO = `.fs-p{width:194mm;height:279mm;padding:6mm 7mm;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;
  font-family:-apple-system,'Helvetica Neue',Arial,sans-serif;color:#1c1c1c;font-size:10.5pt;background:#fff;page-break-after:always;break-after:page}
.fs-p:last-child{page-break-after:auto;break-after:auto}
.fs-cab{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1c1c1c;padding-bottom:3mm}
.fs-cab .o{font-size:9pt;color:#555}.fs-cab .n{font-size:15pt;font-weight:bold}
.fs-p h1{font-family:Georgia,'Times New Roman',serif;font-size:19pt;margin:6mm 0 1mm;line-height:1.15;font-weight:normal}
.fs-sub{color:#555;font-size:10.5pt;margin-bottom:5mm}
.fs-fotos{display:flex;justify-content:center;gap:12mm;margin:1mm 0 5mm}.fs-fotos figure{margin:0;text-align:center}
.fs-fotos img,.fs-fotos .vac{width:58mm;height:58mm;object-fit:contain;border:0.3mm solid #ccc;border-radius:2mm;padding:2mm;background:#fff;box-sizing:border-box}
.fs-fotos.bil img,.fs-fotos.bil .vac{width:80mm;height:46mm}
.fs-fotos .vac{display:flex;align-items:center;justify-content:center;color:#aaa;font-size:9pt}
.fs-fotos figcaption{font-size:9pt;color:#555;margin-top:1.5mm}
table.fs-d{width:100%;border-collapse:collapse}table.fs-d td{padding:1.4mm 2mm;border-bottom:0.2mm solid #ddd;vertical-align:top}
table.fs-d td.k{color:#555;width:38%}
.fs-val{display:flex;gap:5mm;margin-top:5mm}.fs-val>div{flex:1;border:0.4mm solid #1c1c1c;border-radius:2mm;padding:2.5mm 4mm}
.fs-val .k{font-size:9pt;color:#555}.fs-val .v{font-size:15pt;font-weight:bold;margin-top:1mm}.fs-val .f{font-size:8pt;color:#777}
.fs-obs{margin-top:5mm;border:0.2mm solid #bbb;border-radius:2mm;padding:3mm 4mm;min-height:18mm}.fs-obs .k{font-size:9pt;color:#555}
.fs-firma{margin-top:auto;display:flex;justify-content:space-between;font-size:9pt;color:#555;padding-top:4mm}
.fs-firma span{border-top:0.3mm solid #777;padding-top:1.5mm;width:70mm;text-align:center}
.fs-pie{font-size:8pt;color:#888;text-align:center;margin-top:3mm}
table.fs-r{width:100%;border-collapse:collapse;margin-top:4mm}table.fs-r th,table.fs-r td{padding:1.8mm 2mm;border-bottom:0.2mm solid #ccc;text-align:left}
table.fs-r th{border-bottom:0.5mm solid #1c1c1c;font-size:9pt}table.fs-r .n{text-align:right}
.fs-res{display:flex;gap:5mm;margin-top:4mm}.fs-res>div{flex:1;background:#f2f2f2;border-radius:2mm;padding:4mm}
.fs-res .v{font-size:16pt;font-weight:bold}.fs-res .k{font-size:9pt;color:#555}
.fs-nota{font-size:9pt;color:#555;margin-top:5mm}
.fs-p img.band{width:5.3mm;height:4mm;vertical-align:-0.7mm;margin-right:2mm;border:0}`;

async function htmlFicha(f, nombre, pag, total) {
  const foto = async (img, pie) => {
    const u = img ? await urlImagen(img, true) : null;
    return `<figure>${u ? `<img src="${u}">` : `<div class="vac">Sin foto</div>`}<figcaption>${pie}</figcaption></figure>`;
  };
  const filas = f.filas.map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td>${k === "País" ? banderaHtml(v) : ""}${vacio(v) ? "—" : esc(v)}</td></tr>`).join("");
  return `<div class="fs-p"><div class="fs-cab"><div class="o">Inventario de colección numismática · ${esc(nombre)}</div>
    <div class="n">Ficha nº ${esc(f.n)}</div></div><h1>${esc(f.titulo)}</h1><div class="fs-sub">${esc(f.sub) || "&nbsp;"}</div>
    <div class="fs-fotos${f.billete ? " bil" : ""}">${await foto(f.m.img_anverso, "Anverso")}${await foto(f.m.img_reverso, "Reverso")}</div>
    <table class="fs-d">${filas}</table>
    <div class="fs-val"><div><div class="k">Precio de compra</div><div class="v">${f.pagado !== null ? euros(f.pagado) : "—"}</div></div>
    <div><div class="k">Valor estimado${f.uds > 1 ? ` (${f.uds} ejemplares)` : ""}</div><div class="v">${f.valor !== null ? euros(f.valor) : "—"}</div>
    ${f.fuente ? `<div class="f">Fuente: ${esc(f.fuente)}</div>` : ""}</div></div>
    <div class="fs-obs"><div class="k">Observaciones</div>${esc(f.obs)}</div>
    <div class="fs-firma"><span>Fecha de revisión</span><span>Firma del titular<br>${esc(nombre)}</span></div>
    <div class="fs-pie">Página ${pag} de ${total}</div></div>`;
}
function htmlPortada(fichas, nombre, total) {
  const h = new Date(), paises = {};
  for (const f of fichas) { const p = (paises[f.pais] ||= [0, 0]); p[0]++; p[1] += f.valor || 0; }
  const valor = fichas.reduce((s, f) => s + (f.valor || 0), 0), pagado = fichas.reduce((s, f) => s + (f.pagado || 0), 0);
  const filas = Object.entries(paises).sort((a, b) => normalizar(a[0]).localeCompare(normalizar(b[0]), "es"))
    .map(([p, [n, v]]) => `<tr><td>${banderaHtml(p)}${esc(p)}</td><td class="n">${n}</td><td class="n">${euros(v)}</td></tr>`).join("");
  return `<div class="fs-p"><div class="fs-cab"><div class="o">Inventario de colección numismática</div><div class="o">${h.toLocaleDateString("es-ES")}</div></div>
    <h1>Colección numismática de ${esc(nombre)}</h1>
    <div class="fs-sub">Inventario para la póliza de seguro · relación de piezas con fotografía y valoración · a ${h.getDate()} de ${MESES_ES[h.getMonth()]} de ${h.getFullYear()}</div>
    <div class="fs-res"><div><div class="k">Piezas inventariadas</div><div class="v">${fichas.length}</div></div>
    <div><div class="k">Valor estimado total</div><div class="v">${euros(valor)}</div></div>
    <div><div class="k">Precio de compra total</div><div class="v">${euros(pagado)}</div></div></div>
    <table class="fs-r"><tr><th>País</th><th class="n">Piezas</th><th class="n">Valor estimado</th></tr>${filas}
    <tr><td><b>Total</b></td><td class="n"><b>${fichas.length}</b></td><td class="n"><b>${euros(valor)}</b></td></tr></table>
    <div class="fs-nota">Cada ficha lleva un número de inventario que coincide con el de la pieza. El valor estimado indica su fuente:
    el valor propio (tasación del titular) o el de catálogo (uCoin).</div>
    <div class="fs-firma"><span>Firma del titular<br>${esc(nombre)}</span><span>Firma y sello del perito / aseguradora</span></div>
    <div class="fs-pie">Página 1 de ${total}</div></div>`;
}
async function imprimirFichas(monedas, nombre, portada) {
  aviso(`Preparando ${monedas.length} ficha${monedas.length !== 1 ? "s" : ""}…`, 2500);
  const fichas = monedas.map(datosFicha);
  const total = fichas.length + (portada ? 1 : 0), partes = portada ? [htmlPortada(fichas, nombre, total)] : [];
  for (let i = 0; i < fichas.length; i++) partes.push(await htmlFicha(fichas[i], nombre, i + (portada ? 2 : 1), total));
  let z = $("#impresion");
  if (!z) { z = document.createElement("div"); z.id = "impresion"; document.body.appendChild(z); }
  z.innerHTML = `<style>${CSS_SEGURO}</style>${partes.join("")}`;
  await Promise.all([...z.querySelectorAll("img")].map((im) => im.decode ? im.decode().catch(() => {}) : null));
  document.documentElement.classList.add("imprimiendo");
  const fin = () => { document.documentElement.classList.remove("imprimiendo"); window.removeEventListener("afterprint", fin); };
  window.addEventListener("afterprint", fin);
  const t0 = document.title;
  document.title = monedas.length === 1 ? `Ficha ${fichas[0].n}` : `Inventario colección ${hoy()}`;
  setTimeout(() => { window.print(); document.title = t0; setTimeout(fin, 1500); }, 80);
}
function fichaPdfUna(m) {
  const nombre = titularSeguro();
  if (!nombre) return;
  imprimirFichas([m], nombre, false);
}

// ============================================================================ vista: elegir piezas y crear el informe
function vistaSeguro() {
  cabecera({ titulo: "Fichas para el seguro", atras: true });
  $("#vista").innerHTML = `<div class="dos etq">
    <div><div class="panel"><h2>Piezas</h2>
      <div class="barra" style="padding:10px 14px 4px"><input type="search" id="sgBuscar" placeholder="Buscar (país, año, índice…)" value="${esc(seg.texto)}"></div>
      <div class="seg" id="sgVer" style="margin:4px 14px">${[["tengo", "Las que tengo"], ["todas", "Todas"], ["marcadas", "Solo marcadas"]].map(([k, n]) =>
        `<button data-v="${k}" class="${seg.ver === k ? "si" : ""}">${n}</button>`).join("")}</div>
      <div class="etbots"><button id="sgMarcarVis">Marcar las de la lista</button><button id="sgDesmVis">Desmarcar las de la lista</button>
        <button id="sgDesmTodas">Desmarcar todas</button></div>
      <div class="etcuenta" id="sgCuenta"></div><div class="etlista" id="sgLista"></div></div></div>
    <div><div class="panel"><h2>Informe</h2>
      <div class="campo"><label>Titular (sale en todas las páginas)</label><input id="sgTitular" value="${esc(titularSeguro(false))}"></div>
      <div class="etbots"><button id="sgTengo">Marcar todas las que tengo</button></div>
      <div class="campo"><label>Marcar las de valor desde (€)</label><span class="par"><input id="sgDesde" inputmode="decimal" value="${esc(String(seg.desde))}"><button class="boton" id="sgValor" style="margin:0">Marcar</button></span></div>
      <div class="campo"><label>Orden de las fichas</label><select id="sgOrden">${[["pais", "País, año y denominación"], ["indice", "Número de inventario (índice)"],
        ["valor", "Valor estimado (de mayor a menor)"]].map(([k, n]) => `<option value="${k}" ${seg.orden === k ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="toggles"><label class="toggle"><input type="checkbox" id="sgPortada" ${seg.portada ? "checked" : ""}>Portada con el resumen y los totales</label></div>
      <div class="etcuenta" id="sgResumen" style="padding:8px 14px"></div>
      <p class="nota" style="margin:6px 14px">Una ficha por página A4. En la ventana de imprimir, para guardarlo en PDF:
      pellizca la vista previa hacia fuera o usa «Compartir» → «Guardar en Archivos».</p></div>
      <div class="acciones"><button class="boton pri" id="sgCrear">📄 Crear PDF / imprimir</button></div></div></div>`;
  const pintar = () => {
    const q = normalizar(seg.texto).split(/\s+/).filter(Boolean);
    const vis = D.monedas.filter((m) => (seg.ver !== "tengo" || m.tengo) && (seg.ver !== "marcadas" || seg.marcadas.has(m.id)) &&
      (!q.length || q.every((p) => normalizar([m.indice, m.pais, m.anio, m.denominacion, m.asunto, m.catalogo1, m.nombre].join(" ")).includes(p))));
    seg.visibles = vis.map((m) => m.id);
    const mostrar = vis.slice(0, 400);
    $("#sgLista").innerHTML = mostrar.map((m) => { const v = valorUnitario(m); return `<label class="etfila ${seg.marcadas.has(m.id) ? "si" : ""}"><input type="checkbox" data-id="${m.id}" ${seg.marcadas.has(m.id) ? "checked" : ""}>
      <span>${banderaHtml(m.pais)}<b>${esc(m.indice || "")}</b> · ${esc([m.pais, m.anio, m.denominacion].filter((x) => !vacio(x)).join(" · "))}
      <small>${esc([esBillete(m) ? "Billete" : "Moneda", m.catalogo1, m.condicion, v !== null ? euros(v) : ""].filter((x) => !vacio(x)).join(" · "))}</small></span></label>`; }).join("")
      + (vis.length > mostrar.length ? `<p class="nota">Y ${vis.length - mostrar.length} más: afina la búsqueda.</p>` : "") || `<p class="nota">No hay piezas con esta búsqueda.</p>`;
    const ms = D.monedas.filter((m) => seg.marcadas.has(m.id));
    const valor = ms.reduce((s, m) => s + (valorUnitario(m) || 0) * unidades(m), 0);
    $("#sgCuenta").innerHTML = `<b>${ms.length}</b> marcada${ms.length !== 1 ? "s" : ""}`;
    $("#sgResumen").innerHTML = ms.length ? `<b>${ms.length}</b> ficha${ms.length !== 1 ? "s" : ""}${seg.portada ? " (+ portada)" : ""} · valor estimado <b>${euros(valor)}</b>` : "Marca las piezas que quieres en el informe.";
  };
  let espera;
  $("#sgBuscar").addEventListener("input", (e) => { clearTimeout(espera); espera = setTimeout(() => { seg.texto = e.target.value; pintar(); }, 180); });
  $("#sgVer").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; seg.ver = b.dataset.v;
    $("#sgVer").querySelectorAll("button").forEach((x) => x.classList.toggle("si", x === b)); pintar(); });
  $("#sgLista").addEventListener("change", (e) => { const id = Number(e.target.dataset.id); if (!id) return;
    e.target.checked ? seg.marcadas.add(id) : seg.marcadas.delete(id); pintar(); });
  $("#sgMarcarVis").onclick = () => { seg.visibles.forEach((i) => seg.marcadas.add(i)); pintar(); };
  $("#sgDesmVis").onclick = () => { seg.visibles.forEach((i) => seg.marcadas.delete(i)); pintar(); };
  $("#sgDesmTodas").onclick = () => { seg.marcadas.clear(); pintar(); };
  $("#sgTengo").onclick = () => { D.monedas.forEach((m) => m.tengo && seg.marcadas.add(m.id)); pintar(); };
  $("#sgValor").onclick = () => { seg.desde = aNumero($("#sgDesde").value) || 0;
    D.monedas.forEach((m) => m.tengo && (valorUnitario(m) || 0) >= seg.desde && seg.marcadas.add(m.id)); pintar(); };
  $("#sgOrden").onchange = (e) => { seg.orden = e.target.value; };
  $("#sgPortada").onchange = (e) => { seg.portada = e.target.checked; pintar(); };
  $("#sgTitular").addEventListener("change", (e) => localStorage.setItem("titular", e.target.value.trim()));
  $("#sgCrear").onclick = () => {
    const nombre = $("#sgTitular").value.trim();
    if (!nombre) { aviso("Escribe el nombre completo del titular"); return; }
    localStorage.setItem("titular", nombre);
    const ms = MON.filter((m) => seg.marcadas.has(m.id));
    if (!ms.length) { aviso("Marca antes las piezas"); return; }
    const c = (a, b) => normalizar(a).localeCompare(normalizar(b), "es");
    ms.sort(seg.orden === "indice" ? (a, b) => String(a.indice || "~").localeCompare(String(b.indice || "~")) || a.id - b.id
      : seg.orden === "valor" ? (a, b) => (valorUnitario(b) || 0) * unidades(b) - (valorUnitario(a) || 0) * unidades(a)
        : (a, b) => c(a.pais, b.pais) || (a.anio || 0) - (b.anio || 0) || c(a.denominacion, b.denominacion) || a.id - b.id);
    imprimirFichas(ms, nombre, seg.portada);
  };
  pintar();
}
