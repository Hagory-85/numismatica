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

## Usarla sin el PC

La app funciona sola, sin el programa del PC:

- **Empezar:** en la portada, *Importar desde uCoin (Excel)* (en uCoin: Mi colección → Exportar a Excel), *Empezar
  una colección vacía* o *Cargar copia* (una copia de seguridad de la app o la que exporta el PC).
- **Copia de seguridad** (⋯ o Herramientas → Datos): un `.zip` con todo (fichas, compras, ventas, fotos, catálogo de
  uCoin y materiales). Guárdalo en *Archivos* / iCloud Drive. Si cambias de iPad o se borra la app: *Restaurar copia*.
  Inicio te avisa si tienes cambios y hace más de 7 días de la última copia. Los PDF de «Catálogos» no entran en la
  copia (son muy grandes): guárdalos tú en iCloud Drive.
- **Importar desde uCoin (Excel):** añade las monedas o reemplaza la colección. Lee los mismos datos que el PC.
- **Exportar a Excel (.xlsx):** toda la colección (⋯ / Herramientas) o solo lo que ves en la lista
  (*⤓ Exportar / Imprimir*). En Estadísticas, *⤓ Excel* exporta la tabla con estados, cantidades y valores.
- **Imprimir la lista** (la «Vista previa» del PC): desde *⤓ Exportar / Imprimir* o, en el iPad, en la cinta.
- **Filtro «Otros»:** repetidas, conmemorativas y sin imagen. **Serie vinculada** en cada ficha.

Lo único que sigue necesitando el PC (las webs no dejan que una app web las lea): descargar monedas nuevas del
catálogo de uCoin y actualizar precios y novedades de Leuchtturm y Pardo. Lo que ya trajo la última copia del PC se
sigue usando.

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

## Herramientas: recortar fotos de monedas y billetes

Pestaña **Herramientas** (abajo del todo):

- **Tratamiento imagen moneda**: eliges una o varias fotos (fototeca o cámara), la app encuentra la moneda y la recorta
  en **círculo** (fuera, transparente o blanco).
- **Tratamiento imagen billete**: encuentra el billete, lo **endereza** y lo recorta en **rectángulo**.

Si no acierta: arrastra el círculo/rectángulo con el dedo para moverlo, arrastra el borde o las esquinas (o pellizca
con dos dedos) para ajustar el tamaño. ⟲ ⟳ giran 90° y «Enderezar» gira a mano. Abajo a la derecha se ve el resultado.
Después eliges **Anverso / Reverso de una pieza…** (con buscador) o **Guardar en Fotos / Archivos**.

Dentro de una ficha (editar), debajo de las fotos hay **✂ Recortar anverso** y **✂ Recortar reverso**: recortan la foto
que ya tiene (o la del catálogo, o una nueva) y la ponen en ese lado al pulsar **Usar** (se guarda con «Guardar»).

Las imágenes recortadas viajan al PC con «Enviar copia al PC» como cualquier otra foto.
Al subir esta versión a GitHub Pages incluye el archivo nuevo **recorte.js**.

## Materiales (Leuchtturm, Pardo y los tuyos)

Pestaña **Materiales** (abajo). Es lo mismo que el apartado Materiales del PC:
- Busca («grips 25,75», «optima», «maletín»…) y filtra por **Mostrar** (todos, mi lista de la compra, comprados
  alguna vez, los que tengo, nunca comprados, novedades, con cambio de precio, ya no están en la web), **marca** y
  **categoría**.
- **🛒** en cada material lo pone o lo quita de la **lista de la compra**. Arriba ves cuántos hay y el importe
  aproximado, con **Compartir** (WhatsApp, Notas, correo… para llevarla a la tienda) e **Imprimir**.
- Al tocar un material: foto, precios (web, catálogo, el tuyo y el de la última compra), **Marcar comprado**
  (fecha, cantidad, precio, tienda), **Volver a comprar**, **Ver en la web** e historial de compras.
- **+ Material** para añadir cualquier otro; **Editar** para tu precio, cuántos tienes, enlace y notas.

Los materiales, la lista de la compra, las compras y las fotos viajan con la copia en los dos sentidos.
**Actualizar desde las webs** (precios, novedades, fotos) se hace en el PC: el iPad lo recibe con la copia.

## Ubicación de cada moneda

En **Editar**, sección **Ubicación**: guardada en (álbum, cápsula, cartón, bandeja / maletín, estuche…), lugar,
cápsula / cartón y dónde está la cápsula, álbum, hoja y posición, maletín / bandeja / estuche y hueco. Las
sugerencias muestran primero los materiales que tienes. Solo se activan las casillas que tienen sentido.

## Etiquetas y separadores

En **Herramientas**:
- **Etiquetas de monedas** (42 × 15 mm, como las del PC): marca las monedas (con buscador), elige color de fondo o
  sin fondo, borde, KM# con 4 cifras, **bandera después del país**, de dónde sale el MOTIVO, copias y
  **Empezar en el hueco nº**. «KM#:» va siempre junto a su número.
  - **Tamaño**: normal (ancho × alto), **para cartón 50 × 50** (eliges la ventana: 17,5 a 39,5 mm; la etiqueta ocupa
    la franja de arriba, 44 mm de ancho) o **según el diámetro de cada moneda** (cada una en el cartón más pequeño
    en el que cabe). Cuanto más baja, menos datos: sin MOTIVO por debajo de 9 mm y en una línea por debajo de 5,5 mm.
  - Si la ficha tiene un segundo catálogo, sale también (CAT.: …).
- **Etiquetas de billetes** (Herramientas → Etiquetas de billetes): tan largas como el billete menos 5 mm por cada
  lado (su «Ancho» en la ficha) y 15 mm de alto, como las de las cápsulas Quadrum. PAIS y VALOR · AÑO, P#, CAT. y
  SERIE · MOTIVO (o EMISOR). Normales o profesionales, en color o blanco y negro.
  - **Tipo de etiqueta: Normal o Profesional** (tipo cápsula, con JDM / Software Numismático, KM#, año y moneda, y un
    **QR que abre la moneda en uCoin** si tiene «Ficha en uCoin»). La profesional se imprime **en color o en blanco y
    negro**; la bandera sale siempre en color.
- **Separadores** (50 × 55 mm): escribe un texto por línea o usa «Añadir país», «Añadir año», «Años del… al…»,
  «Países / Años de mi colección». Color, solo contorno, letra, tamaño, distancia desde arriba, copias y hueco inicial.
- **👁 Vista previa** enseña la hoja A4 tal como saldrá; **🖨 Imprimir** abre la impresión del iPad (AirPrint).
  Elige **tamaño real / 100 %** para que salgan a su medida.

## Fichas para el seguro (PDF)

- En cada moneda o billete, **📄 Ficha en PDF** crea su ficha (una página A4 con fotos, datos, estado, certificación,
  adquisición y valoración). La primera vez pide tu nombre completo, que sale como titular.
- En **Herramientas → Fichas para el seguro**: marca las piezas (todas las que tengo, por buscador o las de valor desde
  X €), elige el orden y si quieres **portada con los totales**, y toca **📄 Crear PDF / imprimir**.
- En la ventana de imprimir del iPad, para guardarlo en PDF: pellizca hacia fuera la vista previa (o «Compartir») y
  elige **Guardar en Archivos**.

## Catálogos (PDF)

- **Herramientas → Catálogos → + Añadir PDF**: elige tus catálogos (Krause, Áureo & Calicó…) desde Archivos o
  iCloud Drive. Se guardan **dentro de la app** y se leen en su propio visor, también sin conexión.
- Visor: páginas seguidas, ⏮ ◀ nº de página ▶ ⏭, zoom − / + / ↔ (o pellizcando), 🔖 marcadores, y el panel
  **☰ Buscar · Índice** con la búsqueda en el texto, el índice del PDF y tus marcadores. Recuerda la página y el zoom.
- La búsqueda en el texto se prepara sola la primera vez (en los catálogos grandes tarda unos minutos; puedes seguir
  leyendo). Busca en todos desde la biblioteca o solo en el abierto.
- En cada moneda, **Buscar en mis catálogos** busca su KM# en todos tus catálogos.
- Los PDF ocupan espacio en el iPad: un Krause completo puede pasar de 1 GB. Los PDF escaneados sin texto se ven,
  pero no se pueden buscar.

## Vista de ordenador (iPad)

En el iPad la app se ve **como el programa del PC**: cinta de botones arriba (Archivo ▾, Monedas/Billetes, Datos,
Herramientas, con los mismos iconos), **Filtro rápido** y módulos a la izquierda (Estado, Otros, Ver por con casillas y
banderas), **tabla con columnas** en el centro (toca un título para ordenar, arrastra su borde para cambiar el ancho),
**panel de detalles** a la derecha (Detalles, Palabras clave / Estado, Imágenes y Búsqueda en línea rápida),
**panel inferior** (Serie vinculada, Cantidades, Compras, Ventas, Resumen acumulado) y barra de estado.

- Un toque elige la ficha; **dos toques la abren para editar**, como el doble clic del PC.
- Vista de tabla, de imágenes o de fichas, y tamaño de imagen, en el grupo «Vista» de la cinta.
- Modo claro / oscuro en «Apariencia».
- Se pone sola cuando la pantalla es ancha (iPad en horizontal, y en vertical los iPad grandes). En el iPhone sigue
  el diseño de tarjetas. Para cambiar a mano: menú **Archivo ▾ → Vista de tableta / Vista de ordenador**.

## Desplegables al crear o editar monedas y billetes
País, serie/período, ceca, moneda, valor, composición, canto, tema, ubicación… tienen un desplegable propio (toca el campo o la flecha ▾) que funciona bien en el iPhone y el iPad. Al escribir se filtra la lista (sin importar acentos); el país sale con su bandera.
- Países: los del catálogo de uCoin si vino en la copia del PC; si no, una lista completa de países en español (incluidos los históricos: URSS, Yugoslavia, Imperio otomano…).
- Series/períodos y cecas: las del catálogo para el país elegido y las que ya tienes en tu colección. Sin catálogo, se ofrecen las de tu colección y una lista de cecas habituales.
- Siempre puedes escribir un valor nuevo.

Los billetes se ven con fotos rectangulares en todas partes (ficha, edición, tabla, serie vinculada).

## Otras novedades

- **Banderas** junto al país en las listas, la ficha, la edición, Inicio y las fichas del seguro.
- **▤ Fichas / ▦ Tarjetas** en Monedas y Billetes: vista con fotos grandes y los datos principales.
- **Materiales**: arriba, **Comprado hasta hoy** (lo gastado en material) y **Mi lista de la compra**.

Al subir esta versión a GitHub Pages incluye **todos** los archivos, también los nuevos: **banderas.js**,
**qrcode.js**, **seguro.js**, **catalogos.js**, **escritorio.js**, **iconos_pc.js** y la carpeta **pdfjs** (visor de PDF de Mozilla, licencia Apache 2.0).
