# Quick & Better — sitio web (HTML + CSS + JS vanilla)

Rediseño de **quickandbetterperu.com**, listo para migrar a un tema de WordPress.
Sin frameworks ni jQuery. Mobile-first, WCAG 2.2 AA, Lighthouse 98–100 en las cuatro categorías.

| Página | Archivo | Uso en WordPress |
|---|---|---|
| Home | `index.html` | `front-page.php` |
| Servicio (plantilla, con el contenido de Diagnóstico Avanzado) | `servicio.html` | `single-servicio.php` |
| Flotas / empresas | `flotas.html` | `page-flotas.php` |
| Guía de estilos | `estilos.html` | solo referencia interna (`noindex`) |

## Cómo verlo

Basta con abrir `index.html` en el navegador (funciona con `file://`).
Para probar como en un hosting, sirve la carpeta: `python3 -m http.server` y abre `http://localhost:8000`.

## Estructura

```
index.html  servicio.html  flotas.html  estilos.html  favicon.ico
partials/            ← piezas compartidas (= template-parts de WordPress)
  head.html  header.html  footer.html  form-cita.html  sedes.html  cifras.html  clientes.html
assets/
  css/  tokens.css  base.css  layout.css  components.css  animations.css   ← fuentes (editar aquí)
        qb.min.css                                                         ← generado (lo que cargan las páginas)
  js/   main.js
        modules/  nav.js  reveal.js  counters.js  form.js  whatsapp.js  chat.js  carousel.js  map.js  accordion.js
  img/  fotos (JPG + WebP), logo-qb.svg, og-image.jpg, favicons, clientes/logo-N.svg
  fonts/ poppins-{500,600,700,800}-latin.woff2  poppins-{500,700,800}-italic-latin.woff2
  icons/sprite.svg   ← íconos SVG de trazo (se insertan en línea en cada página)
tools/
  build.py      ← inserta los parciales en las páginas y genera qb.min.css
  imagenes.py   ← optimiza las fotos (JPG + WebP en 2–3 tamaños) o regenera placeholders
```

- Cada sección del HTML está marcada con `<!-- SECTION: nombre -->` → será un `template-parts/*.php`.
- Clases BEM con prefijo `qb-` (`qb-hero`, `qb-card__title`, `qb-btn--outline`…).
- **Después de editar un parcial o un CSS**, ejecuta `python3 tools/build.py`. Reemplaza los bloques
  `<!-- INCLUDE:nombre --> … <!-- /INCLUDE:nombre -->` de cada página y vuelve a generar `qb.min.css`.
  No edites a mano el contenido entre esos marcadores.

## Sistema de diseño (resumen)

- Colores en `assets/css/tokens.css` (custom properties). El naranja es solo para señales (CTAs, checks, acentos).
  Sobre naranja el texto va en azul-noche.
- Se añadió **un** token derivado: `--naranja-texto-gris: #a64f00`. Es el mismo naranja de texto, oscurecido
  porque `#b35500` sobre `#eef2f5` da 4.4:1 (no llega a AA). Solo se usa en antetítulos y enlaces de secciones grises.
- Poppins **alojada en el sitio** (`assets/fonts/`, licencia SIL OFL 1.1): 500, 600, 700 y 800 rectas; 500, 700 y 800
  cursivas; subconjunto latino. Se precargan 500 y 800 cursiva, con `display: swap` y una fuente de respaldo con
  métricas ajustadas (Arial al 113.73 %), para que la página no salte al cambiar de fuente. No depende de Google Fonts.
- **Plata metálica** (pedido del cliente): sobre fondos oscuros los títulos, cifras, el menú móvil y el título del chat
  usan `--metal`, el mismo degradado vertical de las letras del logo (#fff → #eef1f4 → #c7ced6 → #e4e8ec → #a3adb7),
  repetido en cada línea. El texto principal pasa de blanco a `--texto-claro` (#e4e8ec) y el de cuerpo a `--plata`
  (#c7ced6). Para aplicarlo a otro elemento, usa la clase `qb-metal`. En modo de alto contraste e impresión se ve plano.
- Diagonal de −10.6° en el panel del hero, los botones, la pestaña que separa secciones, el odómetro y sus filetes,
  los cortes de las fotos, las etiquetas de vehículos y la marca de los antetítulos.
- **Tipografía:** la cursiva 800 se reserva para el slogan del hero, las cifras y el logo. Los títulos de sección (h2–h4)
  van rectos en 700 con interletrado −0.022em, para que la cursiva destaque donde aparece.

## Dirección de arte de la home

- **Hero de la home** (`.qb-hero--foto`): la foto del taller (técnicos bajo los autos en los elevadores) ocupa todo el
  hero; no hay panel azul. En escritorio el texto va sobre un degradado azul-noche cuyo borde sigue la diagonal de
  −10.6°. En móvil la foto va arriba, limpia y grande (recorte cuadrado propio, `01-hero-taller-m`), y se funde con el
  texto. El contraste del texto sobre la foto se midió píxel a píxel: mínimo 4.6:1. Las páginas internas mantienen su hero.
- **Fotos con orden:** todas son rectángulos limpios, sin cortes diagonales que corten personas o vehículos, y en
  pocas proporciones: 4:5 para las series verticales, 16:9 para fotos sueltas y panorámica para las de ancho completo.
- **Odómetro** (`partials/cifras.html`, también en `flotas.html`): «050000» en tambores que ruedan hasta la cifra al entrar
  en pantalla. El cero de la izquierda está apagado y el tambor de las unidades es naranja (el que sigue girando).
  Sin JavaScript o con movimiento reducido, los tambores ya muestran la cifra final. El lector de pantalla lee
  «Más de 50 000 vehículos atendidos». Para cambiar la cifra, ajusta `--d` de cada tambor (dígito final).
- **Servicios como índice:** 4 filas grandes. En escritorio, la foto vertical de la derecha cambia según la fila con
  el cursor o el foco (solo CSS, `:has()`); en móvil cada fila lleva su miniatura. Los `id` `servicio-*` se mantienen.
- **Flotas como orden de trabajo:** lo que incluye el servicio, como una hoja de taller sobre la foto del asesor.
- **Así trabajamos** (`#como-trabajamos`): los 4 pasos de la visita (recibimos, encontramos la causa, te explicamos,
  hacemos el trabajo), con 4 fotos verticales iguales. Va numerado porque es un orden real.
- **Por qué Quick & Better:** panorámica del asesor revisando las unidades, y 3 razones en lista, sin íconos.
- **Dentro del taller:** una panorámica del área de pintura y debajo 4 fotos verticales iguales (cabina, lavado,
  detalle de pintura, secado).
- Menos antetítulos: solo donde dicen algo que el título no dice.

## Fotos: cómo reemplazarlas

Casi todos los espacios tienen **fotos reales** del cliente (recortadas con `FOCO` y, si hace falta acercarse, `RECORTE`
en `tools/imagenes.py`). Solo `11-grua` sigue como placeholder, y está sin uso.

El encuadre del hero se ajusta por página con variables CSS en `.qb-hero__media`:
`--foco` (escritorio) y `--foco-movil` (móvil), con valores de `object-position` (p. ej. `style="--foco: 30% 35%"`).
En WordPress puede salir de un campo ACF.

1. Crea `assets/img/originales/` y coloca allí cada foto con el **mismo nombre base** (JPG o PNG en buena resolución).
2. Ejecuta `python3 tools/imagenes.py optimizar` (requiere `pip install Pillow`).
   El script recorta cada foto al aspect ratio correcto (centrado) y genera el JPG y el WebP en todos los tamaños.
   **Nunca amplía:** el tamaño final de cada espacio cabe dentro del original (las fotos del cliente miden 2000 px
   por el lado mayor), y hay variantes para móvil y pantallas retina, con un enfoque suave tras reducir.
3. Si cambiaste tamaños en `FOTOS`, ejecuta `python3 tools/imagenes.py srcset`: reescribe en todas las páginas los
   `srcset`, el preload del hero y el `width`/`height` de cada `<img>` con las variantes reales.

| Archivo | Tamaño final | Qué debe mostrar |
|---|---|---|
| `01-hero-taller` | 2000×1116 (+ 1280 y 1600) | Hero de la home en escritorio: técnicos trabajando bajo autos en los elevadores |
| `01-hero-taller-m` | 1116×1116 (+ 480 y 760) | Recorte cuadrado de la misma foto para el hero en móvil (sale del mismo original) |
| `02-diagnostico` … `05-pintura` | 1600×1067 (3:2) | Fotos de cada servicio (`servicio.html`); sus versiones `-v` (1080×1350, 4:5) van en la lista de servicios de la home |
| `06-pickup` · `07-furgoneta` · `08-camion` | 860×645 (4:3) | Cada vehículo comercial frente a la sede (encuadre cerrado con `RECORTE`) |
| `09-flota-patio` | 1600×900 (16:9) | Furgoneta, camión y pick-up frente a la sede La Molina (hero de `flotas.html` y foto de flotas en la home) |
| `10-asesor-checklist` | 2000×875 (panorámica) | Asesor con checklist junto a las unidades («Por qué Quick & Better») |
| `11-grua` | 1200×800 | Grúa trasladando un vehículo (placeholder, sin uso) |
| `18-recepcion` · `19-inspeccion` · `20-explicacion` · `21-trabajo` | 1080×1350 (4:5) | Los 4 pasos de «Así trabajamos» |
| `22-taller-pintura` | 2000×848 (panorámica) | Área de pintura (foto ancha de «Dentro del taller») |
| `23-cabina` · `24-lavado` · `25-pintura-detalle` · `26-secado` | 1080×1350 (4:5) | Las 4 verticales de «Dentro del taller» |
| `13-sede-salamanca` · `14-sede-lamolina` | 1080×608 · 1200×675 (16:9) | Fachada de cada sede (fotos reales del cliente; la de Salamanca llegó a 1080 px) |
| `15-blog-mantenimiento` · `16-blog-diagnostico` · `17-blog-flotas` | 1100×619 (16:9) | Fotos de los artículos del blog |
| `clientes/logo-1.svg` … `logo-8.svg` | SVG (o PNG transparente de unos 400×160) | Logos de clientes, con su autorización |

## Datos por confirmar antes de publicar

- **Horarios** y **coordenadas** de cada sede: en el JSON-LD de `index.html` hay valores provisionales (marcados con un comentario).
- URLs de **redes sociales** (Facebook, Instagram, TikTok, YouTube) en `partials/footer.html`.
- Páginas de **Política de privacidad** y **Libro de Reclamaciones** (hoy son anclas `#`).
- **Logos de clientes** y los **3 artículos del blog** (títulos de ejemplo).
- En la versión estática, «Más información» de Mantenimiento, Reparación y Carrocería lleva al formulario
  con el servicio ya elegido. En WordPress debe apuntar a la página de cada servicio.

## Formulario

- Validación en vivo accesible: mensajes bajo cada campo, `aria-invalid`, resumen anunciado y foco en el primer error.
  El celular debe ser peruano de 9 dígitos y empezar en 9.
- «Empresa» despliega «N.º de unidades». En `flotas.html` viene preseleccionado (`data-preset-tipo` y `data-preset-servicio` en la sección).
- Al enviar: estado de carga, mensaje de éxito y botón «Enviar también por WhatsApp», que arma el mensaje con los datos.
- **Conexión con WordPress:** la función `submitForm()` de `assets/js/modules/form.js` es el único punto a cambiar.
  Allí están comentados los ejemplos para `admin-ajax.php`, Contact Form 7 (REST) y WPForms.
- El número y el mensaje de WhatsApp están centralizados en `modules/whatsapp.js`.
  Desde WordPress se pueden sobrescribir con `wp_localize_script('qb-main', 'qbConfig', ['whatsapp' => '51940666997', …])`.

## Asesor virtual (chat)

El botón flotante de WhatsApp abre el chat **«Asesor Quick & Better»** (`assets/js/modules/chat.js`).
Sin JavaScript el botón sigue abriendo WhatsApp directamente.

- Conversación guiada con botones y texto libre: agendar cita (servicio → sede → nombre → placa), servicios,
  empresas y flotas (unidades → empresa → nombre), sedes con «Cómo llegar» y hablar con un asesor.
- Siempre termina en **WhatsApp con el mensaje armado** (servicio, sede, nombre, placa o datos de la flota)
  o en el **formulario prellenado** de la página («Prefiero el formulario»).
- No da precios, plazos, horarios ni promociones: las preguntas sobre eso se derivan a un asesor con la consulta incluida.
- Los textos están en el objeto `GUION`, y los servicios y las sedes en `SERVICIOS` y `SEDES`. Desde WordPress se
  pueden pasar con `qbConfig.chat` (`servicios`, `sedes`, `urls: { servicio, flotas, contacto }`).
- Cualquier enlace con `data-chat-abrir` abre el chat.
- Accesible: diálogo no modal, conversación con `role="log"`, foco gestionado, Esc cierra y devuelve el foco al botón,
  pantalla completa en móvil con bloqueo de scroll, y sin animaciones con `prefers-reduced-motion`.

## Migración a WordPress (pasos sugeridos)

**1. Tema a medida (recomendado)** — `wp-content/themes/quickandbetter/`

```
style.css  functions.php  front-page.php  page-flotas.php  single-servicio.php  archive-servicio.php
header.php (partials/head + header)   footer.php (partials/footer)
template-parts/  hero.php  cifras.php  servicios.php  como-trabajamos.php  comerciales.php  flota.php  por-que.php  galeria.php
                 clientes.php  contacto.php  form-cita.php  sedes.php  blog.php  icons.php
assets/  (esta misma carpeta)
```

- Cada `<!-- SECTION: x -->` y cada parcial pasa a ser un `get_template_part('template-parts/x')`.
- `functions.php`: `wp_enqueue_style('qb', …/qb.min.css)` y `wp_enqueue_script` de cada módulo con
  `['strategy' => 'defer', 'in_footer' => true]`, y `main.js` al final con todos como dependencias.
  Precarga la foto del hero con `wp_preload_resources` o un `<link rel="preload">` en `wp_head`.
- Los menús (`register_nav_menus`: principal y footer) con un `Walker` que mantenga las clases `qb-nav__*`, el submenú y `aria-current`.
- Las imágenes salen de la Biblioteca de medios con `wp_get_attachment_image()`, que genera `srcset` y `sizes`.
  Mantén `fetchpriority="high"` en el hero y `loading="lazy"` en el resto.

**2. Contenido editable con ACF**

| Dónde | Campos |
|---|---|
| Página de opciones «Quick & Better» | teléfono/WhatsApp, mensaje prellenado, correo, redes, cifras (número del odómetro; repetidor de 3 datos: cifra, etiqueta), clientes (repetidor: logo, nombre) |
| CPT **Servicios** (`servicio`) | ícono, bajada, imagen, «qué incluye» (repetidor: ícono, título, texto), pasos (repetidor), FAQ (repetidor), valor del select del formulario |
| CPT o repetidor **Sedes** | nombre, dirección, referencia, foto, URL del mapa, lat/long, horario (alimenta las tarjetas y el JSON-LD) |
| Home (front-page) | textos del hero, servicios (repetidor: nombre, bajada, foto vertical, enlace), comerciales, flota (repetidor de ítems de la orden de trabajo), «así trabajamos» (repetidor: foto, título, texto), «por qué» (repetidor de razones) y galería (campo de galería ACF) |
| Entradas (blog nativo) | se listan las 3 últimas con `WP_Query` en `blog.php` |

**3. Formulario:** Contact Form 7 o WPForms con el marcado y las clases `qb-` de `form-cita.html`,
o un endpoint propio en `admin-ajax.php` / REST con nonce. Solo hay que cambiar `submitForm()`.

**4. SEO:** Yoast o Rank Math para title, description y Open Graph. Deja el JSON-LD `AutoRepair` (con los datos de las sedes desde ACF) en `wp_head`.

**5. Alternativa con bloques:** cada sección puede registrarse como bloque ACF (`acf_register_block_type`)
reutilizando el mismo template-part y CSS, para que el equipo arme páginas desde el editor.

## Pruebas realizadas

- Anchos 360, 390, 768, 1024 y 1440: sin scroll horizontal.
- axe-core (WCAG 2.0/2.1/2.2 A y AA y best-practices): 0 incidencias en las 4 páginas.
- Teclado: skip link, orden de tabulación lógico, foco naranja visible, submenú con Enter/Esc,
  menú móvil con trampa de foco, Esc y devolución del foco al botón.
- `prefers-reduced-motion`: sin animaciones ni carrusel en movimiento. Sin JavaScript, el contenido y las cifras se ven igual.
- Lighthouse (servidor con gzip y caché, como un hosting real), en móvil y escritorio:
  - Con el hero a foto completa y las fotos en alta: Home 95 en rendimiento en móvil y 99 en escritorio; 100 en
    accesibilidad, buenas prácticas y SEO. Flotas y Servicio, 97–99 en móvil. CLS 0.
- Pruebas de punta a punta de la home: 35 (incluye el odómetro armado, rodando y en la cifra final sin JS
  o con movimiento reducido, y el cambio de foto de servicios).
- Chat: 28 pruebas de punta a punta (flujos, mensajes de WhatsApp, formulario prellenado, teclado, móvil, movimiento
  reducido) y axe sin incidencias con el chat abierto.
  - Optimiza cada foto nueva con `tools/imagenes.py` (WebP calidad 78; el hero móvil, 70).
