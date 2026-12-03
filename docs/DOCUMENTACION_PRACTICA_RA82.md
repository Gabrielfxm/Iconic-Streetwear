# Documentación de Práctica — RA8.2 (Criterios de Evaluación 6C)

**Proyecto:** ICONIC Streetwear (Tienda Web & Plataforma Multimedia)  
**Resultado de Aprendizaje (RA8.2):** Desarrollar aplicaciones web multimedia para satisfacer las necesidades del cliente según requerimientos establecidos.

---

## 1. Integración de Diseño Web, Consultas y Búsquedas
El sitio web está estructurado en páginas semánticas HTML5 enlazadas mediante navegación superior fija y menú móvil off-canvas:
- `index.html` — Pantalla de bienvenida e ingreso a la tienda (raíz del sitio).
- `pages/home.html` — Portada, destacados, catálogo destacado, Lookbook, **Visor de Videos**, preguntas frecuentes (FAQ), reseñas y comunidad.
- `pages/catalogo.html` — Catálogo completo con filtros interactivos por categoría (`Todos`, `Poleras`, `Hoodies`, `Pantalones`) y vista modal de detalle (`#product-modal`).
- `pages/drops.html` — Lanzamientos exclusivos con contador regresivo dinámico.
- `pages/quienes-somos.html` — Historia, identidad y valores de la marca.
- `pages/mis-pedidos.html` — Historial automático de compras realizadas y **Rastreo de Envíos** por código de orden.
- `pages/contacto.html` — Formulario de contacto validado y canales de atención.
- `pages/carrito.html` — Página dedicada del carrito con cálculo de subtotal, envío, cupones y resumen de pedido.
- **Organización por carpetas:** `pages/` (vistas internas), `css/styles.css` (hoja de estilos), `js/` (`app.js` y `supabase-config.js`), `assets/` (multimedia), `docs/` (documentación) y `supabase/` (`sql/`, `migrations/`, `functions/`).
- **Buscador global:** Integrado en la barra de navegación (`#nav-search-btn`) con filtrado en tiempo real sobre los productos en `js/app.js`.

### 1.1 Base de Datos en la Nube con Supabase (PostgreSQL)
El proyecto conecta la tienda estática directamente con **Supabase Cloud** mediante API REST (`fetch`) sin requerir servidor backend adicional:
- **Esquema SQL (`supabase/sql/supabase-schema.sql` y `supabase/migrations/`):** Define 7 tablas relacionales (`categorias`, `productos`, `pedidos`, `pedido_items`, `rastreo_pedidos`, `mensajes_contacto`, `suscriptores_vip`) con llaves foráneas indexadas, triggers de sincronización y políticas Row Level Security (RLS).
- **Configuración (`js/supabase-config.js`):** Conectado al proyecto cloud `iconic-streetwear` (`us-east-1`).
- **Sincronización y consultas en vivo:** Al cargar el sitio, `syncInventoryFromSupabase()` consulta precios y stock desde Supabase; al confirmar una compra, actualiza el stock en la nube, registra la orden en `pedidos`, `pedido_items` y `rastreo_pedidos`, y permite consultarla en `pages/mis-pedidos.html`.

---

## 2. Selección de Buscadores e Inclusión de Descriptores SEO
Se seleccionaron como motores de búsqueda principales **Google**, **Bing**, **Yahoo** y **DuckDuckGo**. En todas las páginas HTML se incluyeron las etiquetas meta apropiadas:
- `<meta name="description" ... />` — Resumen de cada página para resultados de búsqueda.
- `<meta name="keywords" ... />` — Palabras clave de streetwear, hoodies oversized y moda urbana.
- `<meta name="author" content="ICONIC Streetwear" />`
- `<meta name="robots" ... />`, `<meta name="googlebot" ... />` y `<meta name="bingbot" ... />` (`index, follow` en páginas públicas y `noindex, follow` en `carrito.html`).
- Descriptores sociales **Open Graph** (`og:title`, `og:description`, `og:image`, `og:type`), **Twitter Cards** (`twitter:card`) y datos estructurados **Schema.org JSON-LD** (`ClothingStore`) en `home.html`.
- Archivo `robots.txt` para orientar a los rastreadores hacia el mapa del sitio.
- Archivo `sitemap.xml` con las rutas, frecuencias de cambio y prioridades de las 7 páginas.

> **Nota para publicación final:** Al desplegar en un dominio definitivo, reemplazar `https://iconic-streetwear.com/` dentro de `robots.txt` y `sitemap.xml` por la URL real publicada.

---

## 3. Publicación Automática, Publicación Manual y Verificación Periódica

### 3.1 Publicación Automática
El proyecto incluye un flujo automatizado de integración y despliegue continuo en `.github/workflows/deploy-pages.yml` para **GitHub Pages**:
1. Al subir el proyecto a un repositorio de GitHub en la rama `main`.
2. En **Settings → Pages → Source**, seleccionar **GitHub Actions**.
3. Cada cambio enviado (`git push`) ejecuta automáticamente el despliegue y publica la versión actualizada sin pasos manuales adicionales.

### 3.2 Publicación Manual (para archivos o entornos sin despliegue automático)
Cuando el servidor utilizado no disponga de publicación automática (por ejemplo, hosting tradicional vía cPanel o FTP como FileZilla) o para archivos que requieren ajuste manual posterior:
1. Subir todos los archivos de la carpeta raíz (`index.html`, `robots.txt`, `sitemap.xml`, `favicon.ico`) junto con las carpetas (`pages/`, `css/`, `js/`, `assets/`) respetando los nombres exactos en minúsculas.
2. Verificar manualmente que `robots.txt` y `sitemap.xml` queden accesibles en la raíz del dominio (`https://tudominio/sitemap.xml`) con la URL real actualizada.
3. Comprobar que el **Visor de Videos** cargue bajo protocolo `https://` (en `http://` o `https://` YouTube habilita la cabecera `Referer` y evita el bloqueo `Error 153` propio de abrir archivos locales `file://`).

### 3.3 Lista de Verificación Periódica de la Página Publicada
Se recomienda revisar periódicamente después de cada actualización:
- Carga correcta de todas las páginas (`index.html` a `carrito.html`) sin errores `404` en la consola (`F12`).
- Carga completa de las imágenes de `assets/` y respuesta correcta del **Visor de Videos**.
- Funcionamiento de filtros de categoría, buscador global, carrito de compras y formulario de contacto tanto en escritorio como en teléfono.
- Estado del mapa del sitio (`sitemap.xml`) y `robots.txt`.

---

## 4. Verificación de Calidad, Usabilidad y Herramientas de Depuración

### 4.1 Módulo Integrado de Auditoría (`ICONIC_DEBUG`)
El sitio incluye un módulo propio en `js/app.js` (`window.ICONIC_DEBUG`) ejecutable desde la consola del navegador (`F12`):
- `ICONIC_DEBUG.depurarCompatibilidadNavegador()` — Detecta navegador, plataforma, resolución, `localStorage`/`sessionStorage`, códecs HTML5 de audio/video, Web Audio API, CSS Grid y Flexbox.
- `ICONIC_DEBUG.depurarMultimedia()` — Verifica estado del reproductor de audio ambiental, video HTML5 y estado activo del embed de YouTube.
- `ICONIC_DEBUG.depurarEstadoCarrito()` — Audita ítems, subtotal, envío, cupón y total.
- `ICONIC_DEBUG.depurarEnlaces()` — Lista y valida los enlaces internos y externos del documento.
- `ICONIC_DEBUG.depurarCalidadYUsabilidad()` — Comprueba presencia de `title`, `meta[name="viewport"]`, descriptores SEO, ausencia de desbordamiento horizontal en móvil (`scrollWidth <= innerWidth`), atributos `alt` e integridad de imágenes cargadas.
- `ICONIC_DEBUG.ejecutarAuditoriaCompleta()` — Ejecuta todas las auditorías en la consola del navegador (`F12`).

### 4.2 Herramientas de Depuración por Navegador
| Navegador | Motor | Herramienta de Depuración utilizada | Aspectos verificados |
| :--- | :--- | :--- | :--- |
| **Google Chrome** | Blink / V8 | Chrome DevTools (`F12` / Device Toolbar) | Consola JS, Network, Responsive móvil (`390x844`), Lighthouse |
| **Mozilla Firefox** | Gecko / SpiderMonkey | Firefox Developer Tools (`F12` / Diseño adaptable) | Inspector CSS Grid/Flex, Consola, compatibilidad fuentes e iframes |
| **Microsoft Edge / Explorer** | Blink (Edge) / Trident (legacy) | Edge DevTools (`F12`) y etiqueta `<meta http-equiv="X-UA-Compatible" content="IE=edge" />` | Modo estándar, renderizado de formularios, controles táctiles |
| **Opera / Safari** | Blink / WebKit | Opera DevTools / Safari Web Inspector | Soporte `-webkit-backdrop-filter`, `playsinline` en video móvil y viewport |

---

## 5. Navegadores: Tipos, «Plug-ins» y Descripción de Complementos

### 5.1 Tipos de Navegadores y Evolución de los «Plug-ins»
- **Navegadores modernos (multiplataforma):** Google Chrome, Mozilla Firefox, Microsoft Edge, Apple Safari y Opera (versiones de escritorio y móviles).
- **Diferencia con «plug-ins» heredados:** Anteriormente la web dependía de complementos externos propietarios (NPAPI, ActiveX, Adobe Flash Player, Java Applets, Silverlight), los cuales fueron retirados por seguridad e incompatibilidad en teléfonos móviles.
- **Solución implementada en ICONIC:** Se emplean estándares abiertos HTML5/CSS3/ES6 sin requerir descargas externas del usuario (`<video>`, `<audio>`, Web Audio API e `<iframe>` estándar para YouTube).

### 5.2 Descripción de los Complementos Multimedia e Interactivos del Sitio
1. **Complemento para Imágenes (`Lightbox HD`):** Visor modal a pantalla completa con ampliación de fotos del catálogo, navegación entre imágenes de galería, carga local de imágenes y cierre con tecla `ESC`.
2. **Complemento para Música (`ICONIC Street Radio`):** Widget flotante global basado en HTML5 `<audio>` y Web Audio API con control de reproducción, selector de pistas, control de volumen, visualizador de ecualizador y carga de archivos de audio locales.
3. **Complemento para Video (`Visor de Videos`):** Sección `#video-spot` en `home.html` que integra reproductor HTML5 MP4/WebM con atributo `playsinline` para teléfonos, inserción dinámica de enlaces de YouTube (`youtube.com/watch`, `youtu.be`, `shorts`, `live`, `embed`) con persistencia en `localStorage`, respaldo inteligente ante modo local `file://` (Error 153) y carga de archivos locales.
4. **Complemento para Contenidos (`FAQ Dinámico, Filtros & Buscador`):** Acordeón interactivo `<details>`/`<summary>` en preguntas frecuentes, filtros instantáneos de catálogo sin recargar la página y buscador global en tiempo real.

---

## 6. Matriz de Registro para Evidencias (Navegadores y Máquinas Virtuales)

> Completa esta tabla con tus capturas reales antes de la exposición práctica:

| Entorno de Prueba | Sistema Operativo | Navegador / Versión | Resultado Visual & Responsive | Estado Consola (`F12`) | Evidencia (Captura) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Equipo Principal | Windows 10/11 | Google Chrome | `[Pendiente captura]` | `[0 errores]` | `captura-chrome.png` |
| Equipo Principal | Windows 10/11 | Mozilla Firefox | `[Pendiente captura]` | `[0 errores]` | `captura-firefox.png` |
| Equipo Principal | Windows 10/11 | Microsoft Edge | `[Pendiente captura]` | `[0 errores]` | `captura-edge.png` |
| Teléfono / Emulador | Android / iOS | Chrome / Safari Móvil | `[Pendiente captura]` | `[Sin desbordamiento]` | `captura-movil.png` |
| Máquina Virtual (VirtualBox/VMware) | Linux (Ubuntu) | Firefox / Chromium | `[Pendiente captura]` | `[0 errores]` | `captura-vm-ubuntu.png` |
