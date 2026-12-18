/* Lectura y escritura de .zip sin bibliotecas externas (para la «Copia DMA»).
   Leer: entradas guardadas (stored) o comprimidas (deflate, con DecompressionStream: iOS 16.4 o posterior).
   Escribir: entradas sin comprimir (las fotos ya van comprimidas) con su CRC-32, como las lee Python. */
"use strict";

const Zip = (() => {
  const TABLA = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    TABLA[n] = c >>> 0;
  }
  function crc32(bytes, crc = 0) {
    crc = ~crc >>> 0;
    for (let i = 0; i < bytes.length; i++) crc = TABLA[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return ~crc >>> 0;
  }

  const TIPOS = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp",
    bmp: "image/bmp", json: "application/json" };
  const tipo = (n) => TIPOS[(n.split(".").pop() || "").toLowerCase()] || "application/octet-stream";

  /** Lee el índice del .zip → [{nombre, metodo, tamComp, tam, desde}] */
  async function indice(archivo) {
    const tam = archivo.size;
    const cola = new DataView(await archivo.slice(Math.max(0, tam - 65557), tam).arrayBuffer());
    let fin = -1;
    for (let i = cola.byteLength - 22; i >= 0; i--) {
      if (cola.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    }
    if (fin < 0) throw new Error("El archivo no es un .zip válido.");
    const nEntradas = cola.getUint16(fin + 10, true);
    const tamDir = cola.getUint32(fin + 12, true);
    const iniDir = cola.getUint32(fin + 16, true);
    const dir = new DataView(await archivo.slice(iniDir, iniDir + tamDir).arrayBuffer());
    const utf8 = new TextDecoder("utf-8"), cp437 = new TextDecoder("latin1");
    const out = [];
    let p = 0;
    for (let i = 0; i < nEntradas; i++) {
      if (dir.getUint32(p, true) !== 0x02014b50) throw new Error("El índice del .zip está dañado.");
      const flags = dir.getUint16(p + 8, true);
      const metodo = dir.getUint16(p + 10, true);
      const tamComp = dir.getUint32(p + 20, true);
      const tamReal = dir.getUint32(p + 24, true);
      const lNom = dir.getUint16(p + 28, true), lExtra = dir.getUint16(p + 30, true), lCom = dir.getUint16(p + 32, true);
      const local = dir.getUint32(p + 42, true);
      const bytesNom = new Uint8Array(dir.buffer, dir.byteOffset + p + 46, lNom);
      const nombre = (flags & 0x800 ? utf8 : cp437).decode(bytesNom);
      out.push({ nombre, metodo, tamComp, tam: tamReal, local });
      p += 46 + lNom + lExtra + lCom;
    }
    // posición real de los datos (tras la cabecera local)
    for (const e of out) {
      const cab = new DataView(await archivo.slice(e.local, e.local + 30).arrayBuffer());
      if (cab.getUint32(0, true) !== 0x04034b50) throw new Error("El .zip está dañado.");
      e.desde = e.local + 30 + cab.getUint16(26, true) + cab.getUint16(28, true);
    }
    return out;
  }

  /** Contenido de una entrada como Blob (sin copiar si va sin comprimir). */
  async function leer(archivo, e) {
    const trozo = archivo.slice(e.desde, e.desde + e.tamComp, tipo(e.nombre));
    if (e.metodo === 0) return trozo;
    if (e.metodo !== 8) throw new Error(`«${e.nombre}» usa una compresión que no se puede leer.`);
    if (typeof DecompressionStream === "undefined")
      throw new Error("Este iPad/iPhone necesita iOS 16.4 o posterior para abrir la copia.");
    const flujo = trozo.stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Blob([await new Response(flujo).arrayBuffer()], { type: tipo(e.nombre) });
  }

  function fechaDos(d) {
    const t = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const f = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    return [t, f];
  }

  /** archivos: [{nombre, datos: Blob|Uint8Array|string}] → Blob del .zip (sin comprimir) */
  async function crear(archivos, alAvanzar) {
    const enc = new TextEncoder();
    const [hora, dia] = fechaDos(new Date());
    const partes = [], central = [];
    let pos = 0;
    for (let i = 0; i < archivos.length; i++) {
      const a = archivos[i];
      let bytes;
      if (typeof a.datos === "string") bytes = enc.encode(a.datos);
      else if (a.datos instanceof Uint8Array) bytes = a.datos;
      else bytes = new Uint8Array(await a.datos.arrayBuffer());
      const nom = enc.encode(a.nombre);
      const crc = crc32(bytes);
      const loc = new DataView(new ArrayBuffer(30));
      loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x800, true);
      loc.setUint16(8, 0, true); loc.setUint16(10, hora, true); loc.setUint16(12, dia, true);
      loc.setUint32(14, crc, true); loc.setUint32(18, bytes.length, true); loc.setUint32(22, bytes.length, true);
      loc.setUint16(26, nom.length, true); loc.setUint16(28, 0, true);
      const cen = new DataView(new ArrayBuffer(46));
      cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true);
      cen.setUint16(8, 0x800, true); cen.setUint16(10, 0, true); cen.setUint16(12, hora, true);
      cen.setUint16(14, dia, true); cen.setUint32(16, crc, true); cen.setUint32(20, bytes.length, true);
      cen.setUint32(24, bytes.length, true); cen.setUint16(28, nom.length, true); cen.setUint32(42, pos, true);
      partes.push(loc.buffer, nom, bytes);
      central.push(cen.buffer, nom);
      pos += 30 + nom.length + bytes.length;
      if (alAvanzar) alAvanzar(i + 1, archivos.length);
    }
    const tamDir = central.reduce((s, b) => s + b.byteLength, 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true);
    fin.setUint16(10, archivos.length, true); fin.setUint32(12, tamDir, true); fin.setUint32(16, pos, true);
    return new Blob([...partes, ...central, fin.buffer], { type: "application/zip" });
  }

  return { indice, leer, crear, crc32 };
})();
