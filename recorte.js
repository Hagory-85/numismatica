// Tratamiento de imagen para Software Numismático (iPad / iPhone).
// · Moneda: la encuentra en la foto y la recorta en círculo (fuera, transparente —PNG— o blanco —JPG—).
// · Billete: lo encuentra, lo endereza si está torcido y lo recorta en rectángulo.
// Es la misma herramienta que la del PC (Herramientas → Tratamiento imagen moneda / billete).
"use strict";
const Recorte = (() => {
  const MAX_TRABAJO = 2600;          // la foto se reduce a esto para trabajar (las del iPhone tienen 12-48 Mpx)
  const MAX_MONEDA = 1200, MAX_BILLETE = 2400;

  // ------------------------------------------------------------------ utilidades de lienzo
  function lienzo(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  function aLienzo(fuente, lado) {
    const w = fuente.naturalWidth || fuente.width, h = fuente.naturalHeight || fuente.height;
    const k = Math.min(1, lado / Math.max(w, h));
    const c = lienzo(w * k, h * k);
    c.getContext("2d").drawImage(fuente, 0, 0, c.width, c.height);
    return c;
  }
  /** Gira un lienzo «grados» (positivo = sentido de las agujas del reloj en pantalla), ampliando el lienzo. */
  function girar(c, grados, fondo) {
    if (!grados) return c;
    const a = grados * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
    const r = lienzo(c.width * cs + c.height * sn, c.width * sn + c.height * cs);
    const x = r.getContext("2d");
    x.fillStyle = fondo || "#fff"; x.fillRect(0, 0, r.width, r.height);
    x.imageSmoothingQuality = "high";
    x.translate(r.width / 2, r.height / 2); x.rotate(a); x.drawImage(c, -c.width / 2, -c.height / 2);
    return r;
  }
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

  // ------------------------------------------------------------------ detección
  function datos(c) { return c.getContext("2d").getImageData(0, 0, c.width, c.height); }

  function colorFondo(id) {
    const { width: w, height: h, data: d } = id, m = [[], [], []];
    const paso = Math.max(1, Math.floor(Math.min(w, h) / 60));
    const tomar = (x, y) => { const i = (y * w + x) * 4; m[0].push(d[i]); m[1].push(d[i + 1]); m[2].push(d[i + 2]); };
    for (let x = 0; x < w; x += paso) for (const y of [0, 1, h - 2, h - 1]) tomar(x, y);
    for (let y = 0; y < h; y += paso) for (const x of [0, 1, w - 2, w - 1]) tomar(x, y);
    return m.map((v) => v.sort((a, b) => a - b)[v.length >> 1]);
  }
  function otsu(hist) {
    let total = 0, suma = 0;
    hist.forEach((h, i) => { total += h; suma += i * h; });
    let sb = 0, wb = 0, mejor = 0, u = 0;
    for (let i = 0; i < 256; i++) {
      wb += hist[i]; if (!wb) continue;
      const wf = total - wb; if (!wf) break;
      sb += i * hist[i];
      const mb = sb / wb, mf = (suma - sb) / wf, v = wb * wf * (mb - mf) ** 2;
      if (v > mejor) { mejor = v; u = i; }
    }
    return u;
  }
  function filtro(m, w, h, rad, max) {       // máximo / mínimo en un cuadrado (separable)
    const t = new Uint8Array(m.length), o = new Uint8Array(m.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = max ? 0 : 1;
      for (let k = -rad; k <= rad; k++) {
        const xx = Math.min(w - 1, Math.max(0, x + k)), p = m[y * w + xx];
        if (max ? p : !p) { v = max ? 1 : 0; break; }
      }
      t[y * w + x] = v;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = max ? 0 : 1;
      for (let k = -rad; k <= rad; k++) {
        const yy = Math.min(h - 1, Math.max(0, y + k)), p = t[yy * w + x];
        if (max ? p : !p) { v = max ? 1 : 0; break; }
      }
      o[y * w + x] = v;
    }
    return o;
  }
  /** Máscara 0/1 de lo que no es fondo. */
  function mascara(id) {
    const { width: w, height: h, data: d } = id, f = colorFondo(id);
    const dif = new Uint8Array(w * h);
    for (let i = 0, p = 0; p < w * h; p++, i += 4)
      dif[p] = Math.min(255, Math.round(0.299 * Math.abs(d[i] - f[0]) + 0.587 * Math.abs(d[i + 1] - f[1]) + 0.114 * Math.abs(d[i + 2] - f[2])));
    const suave = new Uint8Array(w * h);         // desenfoque 3×3
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h) { s += dif[yy * w + xx]; n++; }
      }
      suave[y * w + x] = s / n;
    }
    const hist = new Array(256).fill(0);
    suave.forEach((v) => hist[v]++);
    const u = Math.max(18, otsu(hist));
    let m = new Uint8Array(w * h);
    suave.forEach((v, i) => { m[i] = v > u ? 1 : 0; });
    m = filtro(filtro(m, w, h, 2, true), w, h, 2, false);   // cierra huecos
    m = filtro(filtro(m, w, h, 1, false), w, h, 1, true);   // quita motas
    return m;
  }
  function extremos(perfil, fr) {
    const tope = Math.max(...perfil);
    if (tope <= 0) return null;
    let a = -1, b = -1;
    perfil.forEach((v, i) => { if (v > tope * fr) { if (a < 0) a = i; b = i; } });
    return a < 0 ? null : [a, b + 1];
  }
  function perfiles(m, w, h) {
    const cols = new Array(w).fill(0), filas = new Array(h).fill(0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { cols[x]++; filas[y]++; }
    return [cols, filas];
  }
  function radioPorBordes(id, cx, cy, r0) {
    const { width: w, height: h, data: d } = id;
    const borde = (x, y) => {            // diferencia de color con los vecinos (el canto, no solo el brillo)
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return 0;
      let m = 0;
      for (let c = 0; c < 3; c++) {
        const v = (xx, yy) => d[(yy * w + xx) * 4 + c];
        m = Math.max(m, Math.abs(4 * v(x, y) - v(x - 1, y) - v(x + 1, y) - v(x, y - 1) - v(x, y + 1)));
      }
      return m;
    };
    const radios = [];
    for (let i = 0; i < 32; i++) {
      const a = 2 * Math.PI * i / 32, vals = [];
      for (let r = Math.floor(r0 * 0.85); r <= r0 * 1.15; r++)
        vals.push([r, borde(Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)))]);
      const tope = Math.max(0, ...vals.map((v) => v[1]));
      if (tope > 12) radios.push(Math.max(...vals.filter((v) => v[1] >= tope * 0.4).map((v) => v[0])));
    }
    if (radios.length < 8) return r0;
    radios.sort((a, b) => a - b);
    return radios[radios.length >> 1];
  }
  /** {cx, cy, r} de la moneda en el lienzo c. */
  function detectarMoneda(c) {
    const p = aLienzo(c, 420), k = p.width / c.width, id = datos(p);
    const m = mascara(id), [cols, filas] = perfiles(m, p.width, p.height);
    const ex = extremos(cols, 0.12), ey = extremos(filas, 0.12);
    if (!ex || !ey || (ex[1] - ex[0] > 0.97 * p.width && ey[1] - ey[0] > 0.97 * p.height))
      return { cx: c.width / 2, cy: c.height / 2, r: Math.min(c.width, c.height) / 2 * 0.98 };
    const cx = (ex[0] + ex[1]) / 2, cy = (ey[0] + ey[1]) / 2;
    let r = Math.max(ex[1] - ex[0], ey[1] - ey[0]) / 2;
    r = Math.max(r, radioPorBordes(id, cx, cy, r));
    return { cx: cx / k, cy: cy / k, r: Math.min(r * 1.005, Math.max(p.width, p.height)) / k };
  }
  /** Ángulo (grados, como en girar) que endereza el billete. */
  function anguloBillete(c) {
    const p = aLienzo(c, 360), w = p.width, h = p.height, m = mascara(datos(p));
    const pts = [];
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (m[y * w + x]) pts.push(x - w / 2, y - h / 2);
    const n = pts.length / 2;
    if (n < 50) return 0;
    let mejor = null;
    for (let paso = -40; paso <= 40; paso++) {
      const a = paso / 2 * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), L = Math.ceil(Math.hypot(w, h)) + 2;
      const cols = new Float64Array(L), filas = new Float64Array(L), xr = new Int32Array(n), yr = new Int32Array(n);
      for (let i = 0, j = 0; i < pts.length; i += 2, j++) {
        const x = pts[i], y = pts[i + 1];
        xr[j] = Math.round(x * cs - y * sn + L / 2); yr[j] = Math.round(x * sn + y * cs + L / 2);
        cols[xr[j]]++; filas[yr[j]]++;
      }
      const ex = extremos(Array.from(cols), 0.5), ey = extremos(Array.from(filas), 0.5);
      if (!ex || !ey) continue;
      let dentro = 0;                  // cuánto del rectángulo ocupa el billete
      for (let j = 0; j < n; j++) if (xr[j] >= ex[0] && xr[j] < ex[1] && yr[j] >= ey[0] && yr[j] < ey[1]) dentro++;
      const nota = dentro / ((ex[1] - ex[0]) * (ey[1] - ey[0])) - Math.abs(paso / 2) * 0.0005;
      if (!mejor || nota > mejor[0]) mejor = [nota, paso / 2];
    }
    return mejor ? mejor[1] : 0;
  }
  /** {x0, y0, x1, y1} del billete en un lienzo ya enderezado. */
  function rectBillete(c) {
    const p = aLienzo(c, 360), k = p.width / c.width, m = mascara(datos(p));
    const [cols, filas] = perfiles(m, p.width, p.height);
    const ex = extremos(cols, 0.35), ey = extremos(filas, 0.35);
    if (!ex || !ey || (ex[1] - ex[0] > 0.97 * p.width && ey[1] - ey[0] > 0.97 * p.height))
      return { x0: c.width * 0.02, y0: c.height * 0.02, x1: c.width * 0.98, y1: c.height * 0.98 };
    return { x0: ex[0] / k, y0: ey[0] / k, x1: ex[1] / k, y1: ey[1] / k };
  }

  // ------------------------------------------------------------------ resultado
  function resultado(trabajo, tipo, f, blanco) {
    if (tipo === "moneda") {
      const lado = Math.max(2, Math.round(2 * f.r)), k = Math.min(1, MAX_MONEDA / lado);
      const c = lienzo(lado * k, lado * k), x = c.getContext("2d");
      if (blanco) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
      x.beginPath(); x.arc(c.width / 2, c.height / 2, c.width / 2, 0, 2 * Math.PI); x.closePath(); x.clip();
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);      // si el círculo se sale de la foto
      x.imageSmoothingQuality = "high";
      x.drawImage(trabajo, f.cx - f.r, f.cy - f.r, 2 * f.r, 2 * f.r, 0, 0, c.width, c.height);
      return c;
    }
    const x0 = Math.max(0, f.x0), y0 = Math.max(0, f.y0);
    const x1 = Math.min(trabajo.width, f.x1), y1 = Math.min(trabajo.height, f.y1);
    const w = Math.max(2, x1 - x0), h = Math.max(2, y1 - y0), k = Math.min(1, MAX_BILLETE / Math.max(w, h));
    const c = lienzo(w * k, h * k), x = c.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.drawImage(trabajo, x0, y0, w, h, 0, 0, c.width, c.height);
    return c;
  }
  const aBlob = (c, png) => new Promise((ok) => c.toBlob(ok, png ? "image/png" : "image/jpeg", 0.92));

  // ------------------------------------------------------------------ editor (pantalla completa)
  /**
   * Abre el editor con una imagen (Blob/File). Devuelve una promesa con {blob, ext} o null si se cancela.
   * opciones: {tipo: "moneda"|"billete", titulo, usar: texto del botón, extra: texto de debajo}
   */
  async function editar(archivo, opciones) {
    const tipo = opciones.tipo === "billete" ? "billete" : "moneda";
    const img = await cargarImagen(archivo);
    const original = aLienzo(img, MAX_TRABAJO);
    let fondo = rgb(colorFondo(datos(aLienzo(original, 300))));
    let giro90 = 0, fino = 0, trabajo = null, forma = null;
    let blanco = localStorage.getItem("recorte_blanco") === "1";

    const v = document.createElement("div");
    v.className = "recorte";
    v.innerHTML = `
      <div class="rc-cab"><button data-a="cancelar">Cancelar</button>
        <b>${opciones.titulo || (tipo === "moneda" ? "Recortar moneda" : "Recortar billete")}</b>
        <button data-a="usar" class="pri">${opciones.usar || "Usar"}</button></div>
      <div class="rc-zona"><canvas class="rc-lienzo"></canvas></div>
      <div class="rc-pie">
        <div class="rc-fila">
          <button data-a="izq" title="Girar a la izquierda">⟲</button><button data-a="der" title="Girar a la derecha">⟳</button>
          <label class="rc-fino">Enderezar <input type="range" min="-20" max="20" step="0.5" value="0"><span>0°</span></label>
          <button data-a="detectar">Detectar</button>
        </div>
        <div class="rc-fila rc-inf">
          ${tipo === "moneda" ? `<div class="rc-seg"><button data-fondo="0">Transparente</button><button data-fondo="1">Blanco</button></div>` : ""}
          <span class="rc-ayuda">${tipo === "moneda" ? "Arrastra el círculo para moverlo; su borde o dos dedos, para el tamaño."
            : "Arrastra el rectángulo para moverlo; sus esquinas o lados, para ajustarlo."}${opciones.extra ? "<br>" + opciones.extra : ""}</span>
          <canvas class="rc-prev"></canvas>
        </div>
      </div>`;
    document.body.appendChild(v);
    document.body.classList.add("sin-scroll");
    const cv = v.querySelector(".rc-lienzo"), zona = v.querySelector(".rc-zona"), prev = v.querySelector(".rc-prev");
    const rango = v.querySelector('input[type="range"]'), etAng = v.querySelector(".rc-fino span");
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    let vista = { s: 1, ox: 0, oy: 0 };

    function rehacer() {
      let c = original;
      if (giro90) c = girar(c, giro90 * 90, fondo);
      trabajo = girar(c, fino, fondo);
    }
    function detectar() {
      let c = original;
      if (giro90) c = girar(c, giro90 * 90, fondo);
      if (tipo === "billete") {
        fino = anguloBillete(c);
        rango.value = fino; etAng.textContent = `${fino > 0 ? "+" : ""}${fino}°`;
        rehacer();
        forma = rectBillete(trabajo);
      } else {
        rehacer();
        forma = detectarMoneda(trabajo);
      }
      pintar();
    }
    function medir() {
      const W = zona.clientWidth, H = zona.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
      const s = Math.min((W - 24) / trabajo.width, (H - 24) / trabajo.height);
      vista = { s, ox: (W - trabajo.width * s) / 2, oy: (H - trabajo.height * s) / 2 };
    }
    let pendiente = false;
    function pintar() {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; pintarYa(); });
    }
    function pintarYa() {
      if (!trabajo || !forma) return;
      medir();
      const x = cv.getContext("2d"), { s, ox, oy } = vista;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, cv.width, cv.height);
      x.drawImage(trabajo, ox, oy, trabajo.width * s, trabajo.height * s);
      // velo fuera de la forma
      x.save(); x.beginPath(); x.rect(ox, oy, trabajo.width * s, trabajo.height * s);
      if (tipo === "moneda") x.arc(ox + forma.cx * s, oy + forma.cy * s, forma.r * s, 0, 2 * Math.PI, true);
      else x.rect(ox + forma.x1 * s, oy + forma.y0 * s, (forma.x0 - forma.x1) * s, (forma.y1 - forma.y0) * s);
      x.fillStyle = "rgba(0,0,0,.6)"; x.fill("evenodd"); x.restore();
      x.strokeStyle = "#3b82f6"; x.lineWidth = 2; x.fillStyle = "#fff";
      const tirador = (hx, hy) => { x.beginPath(); x.arc(hx, hy, 7, 0, 2 * Math.PI); x.fill(); x.stroke(); };
      if (tipo === "moneda") {
        const X = ox + forma.cx * s, Y = oy + forma.cy * s, R = forma.r * s;
        x.beginPath(); x.arc(X, Y, R, 0, 2 * Math.PI); x.stroke();
        [[X + R, Y], [X - R, Y], [X, Y + R], [X, Y - R]].forEach(([a, b]) => tirador(a, b));
      } else {
        const a = ox + forma.x0 * s, b = oy + forma.y0 * s, c = ox + forma.x1 * s, d = oy + forma.y1 * s;
        x.strokeRect(a, b, c - a, d - b);
        [[a, b], [c, b], [a, d], [c, d], [(a + c) / 2, b], [(a + c) / 2, d], [a, (b + d) / 2], [c, (b + d) / 2]].forEach(([p, q]) => tirador(p, q));
      }
      // vista previa del resultado
      const r = resultado(trabajo, tipo, forma, blanco);
      const PW = 86, PH = tipo === "moneda" ? 86 : 56;
      prev.width = PW * dpr; prev.height = PH * dpr; prev.style.width = PW + "px"; prev.style.height = PH + "px";
      const px = prev.getContext("2d"), k = Math.min(PW / r.width, PH / r.height) * dpr;
      px.clearRect(0, 0, prev.width, prev.height);
      px.drawImage(r, (prev.width - r.width * k) / 2, (prev.height - r.height * k) / 2, r.width * k, r.height * k);
      v.querySelectorAll("[data-fondo]").forEach((b) => b.classList.toggle("si", (b.dataset.fondo === "1") === blanco));
    }

    // ---- dedos / ratón
    const dedos = new Map();
    let gesto = null;
    const aImagen = (e) => {
      const b = cv.getBoundingClientRect();
      return [(e.clientX - b.left - vista.ox) / vista.s, (e.clientY - b.top - vista.oy) / vista.s];
    };
    function empezar() {
      const ps = [...dedos.values()];
      if (ps.length >= 2) {
        const d0 = Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]);
        gesto = { modo: "pellizco", d0: Math.max(1, d0), f0: { ...forma } };
        return;
      }
      const [ix, iy] = ps[0], tol = 22 / vista.s;
      let modo = "mover";
      if (tipo === "moneda") {
        if (Math.abs(Math.hypot(ix - forma.cx, iy - forma.cy) - forma.r) <= tol) modo = "borde";
      } else {
        const lados = [];
        const dentroY = iy >= forma.y0 - tol && iy <= forma.y1 + tol, dentroX = ix >= forma.x0 - tol && ix <= forma.x1 + tol;
        if (dentroY && Math.abs(ix - forma.x0) <= tol) lados.push("x0"); else if (dentroY && Math.abs(ix - forma.x1) <= tol) lados.push("x1");
        if (dentroX && Math.abs(iy - forma.y0) <= tol) lados.push("y0"); else if (dentroX && Math.abs(iy - forma.y1) <= tol) lados.push("y1");
        if (lados.length) modo = lados;
      }
      gesto = { modo, ix, iy, f0: { ...forma } };
    }
    cv.addEventListener("pointerdown", (e) => {
      cv.setPointerCapture(e.pointerId);
      dedos.set(e.pointerId, aImagen(e));
      empezar();
      e.preventDefault();
    });
    cv.addEventListener("pointermove", (e) => {
      if (!dedos.has(e.pointerId) || !gesto) return;
      dedos.set(e.pointerId, aImagen(e));
      const ps = [...dedos.values()], f0 = gesto.f0;
      if (gesto.modo === "pellizco" && ps.length >= 2) {
        escalarDesde(f0, Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]) / gesto.d0);
      } else if (gesto.modo !== "pellizco") {
        const [ix, iy] = ps[0], dx = ix - gesto.ix, dy = iy - gesto.iy;
        if (tipo === "moneda") {
          if (gesto.modo === "borde") forma.r = Math.max(5, Math.hypot(ix - f0.cx, iy - f0.cy));
          else { forma.cx = f0.cx + dx; forma.cy = f0.cy + dy; }
        } else if (gesto.modo === "mover") {
          forma = { x0: f0.x0 + dx, y0: f0.y0 + dy, x1: f0.x1 + dx, y1: f0.y1 + dy };
        } else {
          const f = { ...f0 };
          for (const l of gesto.modo) f[l] = f0[l] + (l[0] === "x" ? dx : dy);
          if (f.x1 - f.x0 > 5 && f.y1 - f.y0 > 5) forma = f;
        }
      }
      pintar();
    });
    const soltar = (e) => { dedos.delete(e.pointerId); if (dedos.size) empezar(); else gesto = null; };
    cv.addEventListener("pointerup", soltar);
    cv.addEventListener("pointercancel", soltar);
    cv.addEventListener("wheel", (e) => { e.preventDefault(); escalarDesde({ ...forma }, e.deltaY < 0 ? 1.03 : 1 / 1.03); pintar(); }, { passive: false });
    function escalarDesde(f0, k) {
      if (tipo === "moneda") forma = { ...f0, r: Math.max(5, f0.r * k) };
      else {
        const cx = (f0.x0 + f0.x1) / 2, cy = (f0.y0 + f0.y1) / 2, w = (f0.x1 - f0.x0) * k / 2, h = (f0.y1 - f0.y0) * k / 2;
        forma = { x0: cx - w, y0: cy - h, x1: cx + w, y1: cy + h };
      }
    }
    function aplicarFino(nuevo) {
      const cx0 = trabajo.width / 2, cy0 = trabajo.height / 2;
      fino = nuevo; rehacer();
      const dx = trabajo.width / 2 - cx0, dy = trabajo.height / 2 - cy0;
      if (tipo === "moneda") { forma.cx += dx; forma.cy += dy; }
      else forma = { x0: forma.x0 + dx, y0: forma.y0 + dy, x1: forma.x1 + dx, y1: forma.y1 + dy };
      pintar();
    }
    rango.addEventListener("input", () => { etAng.textContent = `${rango.value > 0 ? "+" : ""}${rango.value}°`; });
    rango.addEventListener("change", () => aplicarFino(Number(rango.value)));
    const alCambiarTam = () => pintar();
    window.addEventListener("resize", alCambiarTam);

    return new Promise((ok) => {
      const cerrar = (res) => {
        window.removeEventListener("resize", alCambiarTam);
        document.body.classList.remove("sin-scroll");
        v.remove(); ok(res);
      };
      v.addEventListener("click", async (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const a = b.dataset.a;
        if (b.dataset.fondo !== undefined) {
          blanco = b.dataset.fondo === "1";
          localStorage.setItem("recorte_blanco", blanco ? "1" : "0");
          pintar();
        } else if (a === "cancelar") cerrar(null);
        else if (a === "izq" || a === "der") { giro90 = (giro90 + (a === "der" ? 1 : 3)) % 4; detectar(); }
        else if (a === "detectar") detectar();
        else if (a === "usar") {
          const png = tipo === "moneda" && !blanco;
          const blob = await aBlob(resultado(trabajo, tipo, forma, blanco), png);
          cerrar(blob ? { blob, ext: png ? "png" : "jpg" } : null);
        }
      });
      requestAnimationFrame(detectar);
    });
  }

  return { editar, detectarMoneda, anguloBillete, rectBillete, girar, aLienzo, resultado };
})();
