# Software Numismático para iPad y iPhone

App web que se instala en la pantalla de inicio desde Safari y funciona sin conexión. Trabaja con la
**Copia DMA** del programa del PC. Tus datos se quedan en el iPad/iPhone; en internet solo está el programa.

## Ponerla en internet con GitHub Pages (una sola vez, desde el PC)

1. **Prepara los archivos.** Clic derecho sobre «Numismatica app iPad.zip» → *Extraer todo…* → *Extraer*. Tendrás
   una carpeta con `index.html`, `app.js`, `zip.js`, `sw.js`, `manifest.webmanifest`, `LEEME.md` y los tres
   `icono-….png` (9 archivos).
2. **Cuenta de GitHub.** Si ya tienes la del Gestor Hogar, usa la misma.
3. **Crea el repositorio.** Arriba a la derecha, **+** → *New repository* → nombre `numismatica-app` → marca
   **Public** → *Create repository*.
4. **Sube los archivos.** Pulsa *uploading an existing file* (o *Add file → Upload files*), selecciona los 9
   archivos con `Ctrl+A` y arrástralos (los archivos, no la carpeta: `index.html` tiene que quedar suelto).
   Abajo, *Commit changes*.
5. **Activa GitHub Pages.** *Settings* → *Pages* → *Source*: **Deploy from a branch** → *Branch*: **main** y
   **/ (root)** → *Save*. Espera 1 o 2 minutos y recarga: verás *Your site is live at*
   `https://TU-USUARIO.github.io/numismatica-app/`.

## En el iPad o el iPhone

Abre esa dirección en **Safari** → **Compartir (□↑)** → **Añadir a pantalla de inicio**. La primera vez ábrela con
internet; después funciona también sin conexión. Hace falta iOS 16.4 o posterior.

## Pasar la colección del PC al iPad/iPhone

1. En el programa del PC: **Archivo ▾ → Exportar para iPad/iPhone…** Se crea `DMA_para_iPad_aaaammdd.zip` con
   las fichas, compras, ventas, fotos y el catálogo de uCoin.
2. Pásalo al iPad (AirDrop, iCloud Drive, correo…).
3. En la app: **⋯ → Cargar copia del PC…** y elige ese archivo (en *Archivos*).

## Devolver los cambios al PC

1. En la app: **⋯ → Enviar copia al PC…** → guárdala en *Archivos*/iCloud Drive o mándala por AirDrop.
2. En el PC: **Archivo ▾ → Importar desde iPad/iPhone…** → elige el archivo.
   *Sí* reemplaza tu colección por la del iPad; *No* añade sus monedas. Antes se guarda una copia de seguridad.

Consejo: trabaja en un sitio cada vez. Si cambias cosas en el PC y en el iPad a la vez, al importar con
*Sí* se quedan las del iPad.

## Qué se puede hacer en la app

- **Inicio:** fichas, unidades, distintas, países, valor estimado, pagado y vendido, estado, por país y condición.
- **Colección:** buscador, filtro por estado (Tengo, Deseo, Intercambio, Vender), «Ver por» (país, serie, año,
  década, condición…) y orden. Toca una moneda para ver la ficha completa con fotos grandes.
- **Editar y Nueva:** todos los campos de la ficha del PC, fotos del anverso y reverso con la cámara o desde
  Fotos, y compras y ventas. *Duplicar* crea una ficha nueva con los mismos datos.
- **Del catálogo de uCoin** (al editar una moneda): con el país y el periodo escritos, elige la moneda del catálogo
  y se rellenan sus datos y salen sus imágenes; luego elige el año (con su marca y tirada). «Usar estas imágenes
  como fotos» las pone como fotos de tu moneda. El catálogo viene en la copia del PC (en el PC: Archivo ▾ →
  Catálogo uCoin… → «Monedas de cada periodo» antes de exportar).
- **Billetes:** pestaña propia con su lista, filtros y ficha (banco emisor, firmas, nº de serie, Pick, medidas,
  material, marca de agua…), y enlaces a Colnect y Numista. «+ Billete» o «Nueva» desde esa pestaña crea un billete.
- **Estadísticas:** por país, serie, año, condición… con nº de registros, cantidad o valores.
- **⋯:** cargar y enviar copias, modo claro/oscuro y borrar la colección del dispositivo.

## Actualizar la app

Sube los archivos nuevos al repositorio (se reemplazan) y, en `sw.js`, cambia el número de `VERSION`.
