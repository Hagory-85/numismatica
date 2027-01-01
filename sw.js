/* Guarda la app en el iPad/iPhone para que funcione sin internet. Al subir una versión nueva, cambia VERSION. */
const VERSION = "dma-numismatica-14";
const ARCHIVOS = ["./", "index.html", "app.js", "recorte.js", "materiales_catalogo.js", "materiales.js", "etiquetas.js", "seguro.js", "catalogos.js", "paises.js", "datos.js", "escritorio.js", "iconos_pc.js", "banderas.js", "qrcode.js", "pdfjs/pdf.min.js", "pdfjs/pdf.worker.min.js", "zip.js", "manifest.webmanifest", "icono-180.png", "icono-192.png", "icono-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// primero la red (para recibir las versiones nuevas) y, si no hay conexión, lo guardado
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
