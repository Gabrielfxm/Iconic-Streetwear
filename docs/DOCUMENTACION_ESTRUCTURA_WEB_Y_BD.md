# Documentación Técnica — Arquitectura Web y Base de Datos (ICONIC Streetwear)

**Proyecto:** ICONIC Streetwear (E-Commerce & Plataforma Multimedia)  
**Stack Tecnológico:** HTML5 Semántico · CSS3 (Variables de Tema Dinámicas) · JavaScript Vanilla (ES6+) · Supabase Cloud (PostgreSQL + REST API + RLS) · EmailJS · WhatsApp API  
**Proyecto Supabase Cloud:** `iconic-streetwear` (`us-east-1` · `kqlsedojozrkaagzbkun`)  

---

## 1. Estructura de Carpetas y Archivos del Sitio Web

El proyecto está organizado de forma modular separando vistas, estilos, lógica JavaScript, multimedia, documentación y scripts de base de datos:

```text
CODIGO FUENTES/
├── index.html                        # Pantalla de bienvenida e ingreso a la tienda (raíz)
├── favicon.ico                       # Ícono del sitio en pestañas del navegador
├── robots.txt                        # Directivas para rastreadores (Googlebot, Bingbot)
├── sitemap.xml                       # Mapa del sitio XML para indexación SEO
├── .nojekyll                         # Desactiva procesamiento Jekyll en GitHub Pages
│
├── .github/
│   └── workflows/
│       └── deploy-pages.yml          # Publicación automática en GitHub Pages (CI/CD)
│
├── .vscode/
│   └── launch.json                   # Configuración de depuración local en Chrome
│
├── pages/                            # Páginas internas del sitio web
│   ├── home.html                     # Portada, destacados, Lookbook, Visor de Videos y FAQ
│   ├── catalogo.html                 # Catálogo completo (16 prendas), filtros y vista modal
│   ├── drops.html                    # Lanzamientos exclusivos con contador regresivo y registro VIP
│   ├── quienes-somos.html            # Identidad de marca, valores y propuesta streetwear
│   ├── mis-pedidos.html              # Historial automático de compras y rastreo por código
│   ├── contacto.html                 # Formulario de contacto y canales directos (WhatsApp)
│   └── carrito.html                  # Vista completa de bolsa, cupones y resumen de orden
│
├── css/
│   └── styles.css                    # Hoja de estilos global, temas dinámicos y diseño responsivo
│
├── js/
│   ├── supabase-config.js            # Credenciales públicas de Supabase Cloud y EmailJS
│   └── app.js                        # Lógica del catálogo, carrito, checkout, multimedia y API REST
│
├── assets/                           # Imágenes de producto, logotipo y galería de diseños
│   ├── logo.jpg / logo.svg
│   ├── *.jpg / *.png                 # Fotografías de poleras, hoodies, pantalones y accesorios
│   └── disenos/                      # Recursos gráficos complementarios
│
├── supabase/                         # Infraestructura de Base de Datos y Edge Functions
│   ├── sql/
│   │   └── supabase-schema.sql       # Script SQL maestro idempotente (7 tablas, triggers, RLS)
│   ├── migrations/
│   │   └── 20261203000001_iconic_structured_schema.sql
│   └── functions/
│       └── send-order-email/
│           └── index.ts              # Edge Function opcional para correos vía Resend
│
└── docs/                             # Documentación del proyecto y evidencias de prueba
    ├── DOCUMENTACION_PRACTICA_RA82.md
    ├── DOCUMENTACION_ESTRUCTURA_WEB_Y_BD.md
    └── evidencias/
        ├── 01-diagrama-bd-supabase.jpg
        ├── 02-prueba-movil-devtools.jpg
        ├── 03-prueba-chrome-desktop.jpg
        └── 04-prueba-edge-desktop.jpg
```

---

## 2. Arquitectura y Flujo de Navegación Frontend

```mermaid
flowchart TD
  ROOT["index.html (Bienvenida)"] --> HOME["pages/home.html (Inicio)"]
  HOME --> CAT["pages/catalogo.html (Catálogo y Filtros)"]
  HOME --> DROPS["pages/drops.html (Lanzamientos VIP)"]
  HOME --> ABOUT["pages/quienes-somos.html (Marca)"]
  HOME --> ORDERS["pages/mis-pedidos.html (Historial y Rastreo)"]
  HOME --> CONTACT["pages/contacto.html (Contacto y WhatsApp)"]
  CAT --> CART["pages/carrito.html (Bolsa y Checkout)"]
  CART --> SUPABASE["Supabase REST API (pedidos, pedido_items, productos, rastreo)"]
  CART --> EMAIL["EmailJS API (Confirmación automática al correo)"]
  CART --> WSP["WhatsApp API (829-485-7677)"]
```

### Módulos clave en `js/app.js`
1. **Resolución inteligente de rutas (`assetUrl`, `pageUrl`):** Permite que `index.html` (en raíz) y todas las vistas de `pages/` compartan el mismo código JavaScript sin romper enlaces ni imágenes.
2. **Motor de Temas Dinámicos:** Soporta 7 paletas predefinidas (`onyx`, `cyber`, `crimson`, `rose`, `acid`, `amber`, `cobalt`) y selector de color libre mediante variables CSS persistidas en `localStorage`.
3. **Catálogo e Inventario Sincronizado:** Al cargar cualquier página, `syncInventoryFromSupabase()` consulta existencias y precios reales desde la tabla `public.productos` y actualiza las etiquetas de stock en las tarjetas.
4. **Carrito + Checkout + Mis Pedidos:** Calcula subtotales, envío gratis sobre `RD$ 5,000` y cupones (`ICONIC10`, `VIP20`, `FREESHIP`); al confirmar el pedido genera un código único (`ICN-XXXX`), registra cabecera y detalle en Supabase, descuenta el stock, envía correo automático vía EmailJS (`service_2d8a1vf` / `template_xnubsbq`) y guarda la compra en **Mis Pedidos**.
5. **Módulos Multimedia sin Plug-ins Heredados:** Reproductor **Visor de Videos** (YouTube URL embebido + video local HTML5), **ICONIC Street Radio** (audio HTML5 + Web Audio API) y **Lightbox HD** para imágenes.

---

## 3. Estructura de la Base de Datos en Supabase (PostgreSQL)

La base de datos vive en el esquema `public` de **Supabase Cloud** con **7 tablas relacionales**, llaves foráneas indexadas, validaciones `CHECK`, triggers automáticos y políticas de seguridad **Row Level Security (RLS)** bajo principio de mínimo privilegio.

### Diagrama Entidad-Relación (ER)

```mermaid
erDiagram
  categorias ||--o{ productos : clasifica
  pedidos ||--o{ pedido_items : contiene
  productos ||--o{ pedido_items : referencia
  pedidos ||--o{ rastreo_pedidos : sincroniza

  categorias {
    text slug PK
    text nombre
    text descripcion
    int4 orden
    timestamptz created_at
  }

  productos {
    text id PK
    text titulo
    text categoria FK
    text precio
    int4 precio_numerico
    text imagen
    int4 stock
    jsonb tallas
    jsonb colores
    text especificaciones
    bool activo
    timestamptz created_at
    timestamptz updated_at
  }

  pedidos {
    uuid id PK
    text codigo_orden UK
    text cliente_nombre
    text cliente_email
    text cliente_telefono
    text cliente_direccion
    text cliente_ciudad
    text cliente_provincia
    text metodo_pago
    jsonb items
    int4 subtotal
    int4 descuento
    int4 envio
    int4 total
    text cupon
    text estado
    timestamptz created_at
    timestamptz updated_at
  }

  pedido_items {
    uuid id PK
    uuid pedido_id FK
    text producto_id FK
    text titulo
    text talla
    text color
    int4 cantidad
    int4 precio_unitario
    int4 subtotal_linea
    timestamptz created_at
  }

  rastreo_pedidos {
    text codigo_orden PK
    uuid pedido_id FK
    text estado
    text ciudad
    int4 total
    int4 items_count
    text items_resumen
    timestamptz created_at
    timestamptz updated_at
  }

  mensajes_contacto {
    uuid id PK
    text nombre
    text email
    text asunto
    text mensaje
    text estado
    timestamptz created_at
  }

  suscriptores_vip {
    uuid id PK
    text email UK
    bool activo
    timestamptz created_at
  }
```

### Descripción detallada de tablas y relaciones

| Tabla | Propósito | Clave Primaria / Relaciones | Seguridad RLS (`anon` / `authenticated`) |
| :--- | :--- | :--- | :--- |
| `public.categorias` | Catálogo maestro de categorías (`POLERAS`, `HOODIES`, `PANTALONES`, `ACCESORIOS`) | PK: `slug` | Solo `SELECT` público |
| `public.productos` | Inventario maestro de las 16 prendas, precios, tallas, colores y stock | PK: `id` · FK: `categoria` → `categorias(slug)` | `SELECT` de prendas activas y `UPDATE` de stock (`stock >= 0`) |
| `public.pedidos` | Cabecera completa de cada compra confirmada desde el checkout | PK: `id` (`uuid`) · `UNIQUE`: `codigo_orden` | Solo `INSERT` público (protege teléfono, correo y dirección privada) |
| `public.pedido_items` | Detalle relacional normalizado por prenda, talla, color y cantidad | PK: `id` · FK: `pedido_id` → `pedidos(id)` · FK: `producto_id` → `productos(id)` | Solo `INSERT` público (con `subtotal_linea` generado automáticamente) |
| `public.rastreo_pedidos` | Consulta pública por código de orden (`ICN-XXXX`) sin exponer datos privados | PK: `codigo_orden` · FK opcional: `pedido_id` → `pedidos(id)` | `SELECT` e `INSERT` públicos |
| `public.mensajes_contacto` | Mensajes enviados desde `pages/contacto.html` con seguimiento de estado | PK: `id` (`uuid`) | Solo `INSERT` público |
| `public.suscriptores_vip` | Correos registrados para alertas de lanzamientos en `pages/drops.html` | PK: `id` (`uuid`) · `UNIQUE`: `email` | Solo `INSERT` público |

### Triggers e Índices Implementados
- **Índices de rendimiento:** `idx_productos_categoria`, `idx_productos_activo`, `idx_pedidos_created_at`, `idx_pedidos_estado`, `idx_pedidos_email`, `idx_pedido_items_pedido_id`, `idx_pedido_items_producto_id`, `idx_rastreo_pedidos_pedido_id`, `idx_rastreo_pedidos_created_at`, `idx_mensajes_contacto_created_at`.
- **Triggers (`SECURITY INVOKER`):**
  - `set_updated_at()` en `productos`, `pedidos` y `rastreo_pedidos`.
  - `sync_pedido_estado_to_rastreo()`: al actualizar el `estado` de una orden en `public.pedidos` desde el panel de Supabase, se actualiza automáticamente en `public.rastreo_pedidos`.

---

## 4. Evidencias de Base de Datos y Pruebas Multi-Navegador

### 4.1 Diagrama de Tablas en Supabase (Schema Visualizer)
Captura del esquema `public` en el proyecto `iconic-streetwear` mostrando las 7 tablas y sus relaciones mediante llaves foráneas:

![Diagrama de tablas en Supabase](evidencias/01-diagrama-bd-supabase.jpg)

### 4.2 Prueba Responsiva Móvil e Inspección DevTools (iPhone 16 Pro Max — 440×956)
Verificación de diseño adaptable, variables CSS dinámicas y ausencia de desbordamiento horizontal en pantalla móvil:

![Prueba móvil en DevTools](evidencias/02-prueba-movil-devtools.jpg)

### 4.3 Prueba de Compatibilidad en Google Chrome (Escritorio)
Validación de navegación superior, barra de anuncios, hero principal, paleta activa y reproductor flotante **ICONIC Street Radio**:

![Prueba en Google Chrome](evidencias/03-prueba-chrome-desktop.jpg)

### 4.4 Prueba de Compatibilidad en Microsoft Edge (Escritorio)
Validación cruzada en Microsoft Edge comprobando renderizado tipográfico, tema libre (`#ff0000`) y respuesta visual idéntica:

![Prueba en Microsoft Edge](evidencias/04-prueba-edge-desktop.jpg)
