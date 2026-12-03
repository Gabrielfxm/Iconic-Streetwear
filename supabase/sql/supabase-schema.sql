-- =========================================================================
-- ESQUEMA ESTRUCTURADO Y RELACIONAL EN LA NUBE (SUPABASE / POSTGRESQL)
-- Proyecto: ICONIC Streetwear
-- Arquitectura: 7 tablas normalizadas, llaves foráneas indexadas, triggers y RLS
-- =========================================================================

-- 1. TABLA MAESTRA DE CATEGORÍAS
CREATE TABLE IF NOT EXISTS public.categorias (
  slug TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  orden INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.categorias (slug, nombre, descripcion, orden)
VALUES
  ('POLERAS', 'Poleras Oversized', 'Camisetas boxy fit en algodón heavyweight', 1),
  ('HOODIES', 'Hoodies & Zip Hoodies', 'Sudaderas de alto gramaje 420g-460g', 2),
  ('PANTALONES', 'Pantalones Baggy & Cargo', 'Siluetas wide-leg, denim raw y cargo táctico', 3),
  ('ACCESORIOS', 'Accesorios & Street Gear', 'Lentes, joyería heavy y complementos urbanos', 4)
ON CONFLICT (slug) DO NOTHING;

-- 2. TABLA DE PRODUCTOS E INVENTARIO
CREATE TABLE IF NOT EXISTS public.productos (
  id TEXT PRIMARY KEY,
  titulo TEXT NOT NULL,
  categoria TEXT NOT NULL,
  precio TEXT NOT NULL,
  precio_numerico INTEGER NOT NULL CHECK (precio_numerico >= 0),
  imagen TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 10 CHECK (stock >= 0),
  tallas JSONB NOT NULL DEFAULT '[]'::jsonb,
  colores JSONB NOT NULL DEFAULT '[]'::jsonb,
  especificaciones TEXT,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.productos
  ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'productos_categoria_fkey'
      AND conrelid = 'public.productos'::regclass
  ) THEN
    ALTER TABLE public.productos
      ADD CONSTRAINT productos_categoria_fkey
      FOREIGN KEY (categoria) REFERENCES public.categorias(slug)
      ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_productos_categoria ON public.productos (categoria);
CREATE INDEX IF NOT EXISTS idx_productos_activo ON public.productos (activo);

-- 3. TABLA DE PEDIDOS (CABECERA DE CHECKOUT)
CREATE TABLE IF NOT EXISTS public.pedidos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_orden TEXT NOT NULL UNIQUE,
  cliente_nombre TEXT NOT NULL,
  cliente_email TEXT NOT NULL,
  cliente_telefono TEXT NOT NULL,
  cliente_direccion TEXT NOT NULL,
  cliente_ciudad TEXT NOT NULL,
  cliente_provincia TEXT NOT NULL,
  metodo_pago TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  descuento INTEGER NOT NULL DEFAULT 0 CHECK (descuento >= 0),
  envio INTEGER NOT NULL DEFAULT 0 CHECK (envio >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  cupon TEXT,
  estado TEXT NOT NULL DEFAULT 'confirmado',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'pedidos_metodo_pago_check'
      AND conrelid = 'public.pedidos'::regclass
  ) THEN
    ALTER TABLE public.pedidos
      ADD CONSTRAINT pedidos_metodo_pago_check
      CHECK (metodo_pago IN ('card', 'transfer', 'wsp', 'cash'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'pedidos_estado_check'
      AND conrelid = 'public.pedidos'::regclass
  ) THEN
    ALTER TABLE public.pedidos
      ADD CONSTRAINT pedidos_estado_check
      CHECK (estado IN ('confirmado', 'whatsapp', 'preparando', 'enviado', 'entregado', 'cancelado'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_pedidos_created_at ON public.pedidos (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado ON public.pedidos (estado);
CREATE INDEX IF NOT EXISTS idx_pedidos_email ON public.pedidos (cliente_email);

-- 4. TABLA RELACIONAL DE ARTÍCULOS POR PEDIDO (DETALLE DE COMPRA)
CREATE TABLE IF NOT EXISTS public.pedido_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id UUID NOT NULL REFERENCES public.pedidos(id) ON DELETE CASCADE,
  producto_id TEXT REFERENCES public.productos(id) ON DELETE SET NULL,
  titulo TEXT NOT NULL,
  talla TEXT,
  color TEXT,
  cantidad INTEGER NOT NULL DEFAULT 1 CHECK (cantidad >= 1),
  precio_unitario INTEGER NOT NULL CHECK (precio_unitario >= 0),
  subtotal_linea INTEGER GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pedido_items_pedido_id ON public.pedido_items (pedido_id);
CREATE INDEX IF NOT EXISTS idx_pedido_items_producto_id ON public.pedido_items (producto_id);

-- 5. TABLA PÚBLICA DE RASTREO DE ENVÍOS (CONSULTA POR CÓDIGO SIN EXPONER DATOS PERSONALES)
CREATE TABLE IF NOT EXISTS public.rastreo_pedidos (
  codigo_orden TEXT PRIMARY KEY,
  pedido_id UUID REFERENCES public.pedidos(id) ON DELETE SET NULL,
  estado TEXT NOT NULL DEFAULT 'confirmado',
  ciudad TEXT NOT NULL,
  total INTEGER NOT NULL CHECK (total >= 0),
  items_count INTEGER NOT NULL DEFAULT 1 CHECK (items_count >= 1),
  items_resumen TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.rastreo_pedidos
  ADD COLUMN IF NOT EXISTS pedido_id UUID REFERENCES public.pedidos(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rastreo_pedidos_estado_check'
      AND conrelid = 'public.rastreo_pedidos'::regclass
  ) THEN
    ALTER TABLE public.rastreo_pedidos
      ADD CONSTRAINT rastreo_pedidos_estado_check
      CHECK (estado IN ('confirmado', 'whatsapp', 'preparando', 'enviado', 'entregado', 'cancelado'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_rastreo_pedidos_pedido_id ON public.rastreo_pedidos (pedido_id);
CREATE INDEX IF NOT EXISTS idx_rastreo_pedidos_created_at ON public.rastreo_pedidos (created_at DESC);

-- 6. TABLA DE MENSAJES DE CONTACTO
CREATE TABLE IF NOT EXISTS public.mensajes_contacto (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  email TEXT NOT NULL,
  asunto TEXT NOT NULL,
  mensaje TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'nuevo',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.mensajes_contacto
  ADD COLUMN IF NOT EXISTS estado TEXT NOT NULL DEFAULT 'nuevo';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'mensajes_contacto_estado_check'
      AND conrelid = 'public.mensajes_contacto'::regclass
  ) THEN
    ALTER TABLE public.mensajes_contacto
      ADD CONSTRAINT mensajes_contacto_estado_check
      CHECK (estado IN ('nuevo', 'leido', 'respondido'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_mensajes_contacto_created_at ON public.mensajes_contacto (created_at DESC);

-- 7. TABLA DE SUSCRIPTORES VIP (DROPS)
CREATE TABLE IF NOT EXISTS public.suscriptores_vip (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.suscriptores_vip
  ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT true;

-- =========================================================================
-- FUNCIONES Y TRIGGERS AUTOMÁTICOS (SECURITY INVOKER)
-- =========================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_pedido_estado_to_rastreo()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE public.rastreo_pedidos
  SET estado = NEW.estado,
      updated_at = NOW()
  WHERE codigo_orden = NEW.codigo_orden
     OR pedido_id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_productos_updated_at ON public.productos;
CREATE TRIGGER trg_productos_updated_at
  BEFORE UPDATE ON public.productos
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_pedidos_updated_at ON public.pedidos;
CREATE TRIGGER trg_pedidos_updated_at
  BEFORE UPDATE ON public.pedidos
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_rastreo_updated_at ON public.rastreo_pedidos;
CREATE TRIGGER trg_rastreo_updated_at
  BEFORE UPDATE ON public.rastreo_pedidos
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_pedidos_sync_rastreo ON public.pedidos;
CREATE TRIGGER trg_pedidos_sync_rastreo
  AFTER UPDATE OF estado ON public.pedidos
  FOR EACH ROW
  WHEN (OLD.estado IS DISTINCT FROM NEW.estado)
  EXECUTE FUNCTION public.sync_pedido_estado_to_rastreo();

-- =========================================================================
-- PERMISOS EXPLÍCITOS DATA API & SEGURIDAD DE FILAS (RLS - MÍNIMO PRIVILEGIO)
-- =========================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.categorias TO anon, authenticated;
GRANT SELECT, UPDATE ON public.productos TO anon, authenticated;
GRANT INSERT ON public.pedidos TO anon, authenticated;
GRANT INSERT ON public.pedido_items TO anon, authenticated;
GRANT INSERT ON public.mensajes_contacto TO anon, authenticated;
GRANT INSERT ON public.suscriptores_vip TO anon, authenticated;
GRANT SELECT, INSERT ON public.rastreo_pedidos TO anon, authenticated;

ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedido_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rastreo_pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mensajes_contacto ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suscriptores_vip ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica de categorias" ON public.categorias;
CREATE POLICY "Lectura publica de categorias"
  ON public.categorias FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Lectura publica de productos" ON public.productos;
CREATE POLICY "Lectura publica de productos"
  ON public.productos FOR SELECT
  TO anon, authenticated
  USING (activo = true);

DROP POLICY IF EXISTS "Actualizacion de stock tienda" ON public.productos;
CREATE POLICY "Actualizacion de stock tienda"
  ON public.productos FOR UPDATE
  TO anon, authenticated
  USING (activo = true AND length(trim(id)) > 0)
  WITH CHECK (stock >= 0);

DROP POLICY IF EXISTS "Registro publico de pedidos" ON public.pedidos;
CREATE POLICY "Registro publico de pedidos"
  ON public.pedidos FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(codigo_orden)) > 0 AND length(trim(cliente_nombre)) > 0 AND total >= 0);

DROP POLICY IF EXISTS "Registro publico de items de pedido" ON public.pedido_items;
CREATE POLICY "Registro publico de items de pedido"
  ON public.pedido_items FOR INSERT
  TO anon, authenticated
  WITH CHECK (cantidad >= 1 AND precio_unitario >= 0 AND length(trim(titulo)) > 0);

DROP POLICY IF EXISTS "Envio de mensajes de contacto" ON public.mensajes_contacto;
CREATE POLICY "Envio de mensajes de contacto"
  ON public.mensajes_contacto FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(nombre)) > 0 AND length(trim(email)) > 0 AND length(trim(mensaje)) > 0);

DROP POLICY IF EXISTS "Registro de suscriptores VIP" ON public.suscriptores_vip;
CREATE POLICY "Registro de suscriptores VIP"
  ON public.suscriptores_vip FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(email)) > 3);

DROP POLICY IF EXISTS "Consulta publica de rastreo" ON public.rastreo_pedidos;
CREATE POLICY "Consulta publica de rastreo"
  ON public.rastreo_pedidos FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Registro publico de rastreo" ON public.rastreo_pedidos;
CREATE POLICY "Registro publico de rastreo"
  ON public.rastreo_pedidos FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(codigo_orden)) > 0 AND total >= 0 AND items_count >= 1);

-- =========================================================================
-- DATOS INICIALES: 16 PRENDAS DEL CATÁLOGO ICONIC STREETWEAR
-- =========================================================================
INSERT INTO public.productos (id, titulo, categoria, precio, precio_numerico, imagen, stock, tallas, colores, especificaciones)
VALUES
  ('polera-seraphim-black', 'POLERA OVERSIZED "SERAPHIM GOTHIC"', 'POLERAS', 'RD$ 1,750', 1750, 'assets/polera-seraphim-black.jpg', 18, '["S","M","L","XL","XXL"]', '["Washed Black","Vintage Charcoal"]', 'Heavyweight Cotton 260g • Seraphim Halo Print • Boxy Fit'),
  ('polera-spider-flame', 'POLERA OVERSIZED "SP5DER CYBER FLAME"', 'POLERAS', 'RD$ 1,750', 1750, 'assets/polera-spider-flame.jpg', 14, '["S","M","L","XL","XXL"]', '["Charcoal Grey"]', 'Algodón Peinado 260g • Chrome Spider & Pink Flame'),
  ('polera-moonlies-ufo', 'POLERA OVERSIZED "MOONLIES SCI-FI"', 'POLERAS', 'RD$ 1,850', 1850, 'assets/polera-moonlies-ufo.jpg', 9, '["S","M","L","XL"]', '["Washed Anthracite"]', 'Algodón Premium 280g • Acid Wash'),
  ('polera-gothic-cross', 'POLERA OVERSIZED "CHROME GOTHIC CROSS"', 'POLERAS', 'RD$ 1,750', 1750, 'assets/polera-gothic-cross.jpg', 12, '["S","M","L","XL","XXL"]', '["Blackout"]', 'Heavyweight 260g • Chrome Cross Metallic Print'),
  ('polera-grind-lips', 'POLERA OVERSIZED "GRIND LIPS & GRILLZ"', 'POLERAS', 'RD$ 1,650', 1650, 'assets/polera-grind-lips.jpg', 15, '["S","M","L","XL"]', '["Vintage Pitch Black"]', 'Algodón Peinado 250g • Y2K Grillz Artwork'),
  ('hoodie-fall', 'HOODIE "FALL" ICARUS', 'HOODIES', 'RD$ 3,250', 3250, 'assets/hoodie-fall.png', 8, '["S","M","L","XL","XXL"]', '["Negro Lavado","Gris Oscuro"]', 'Algodón Heavyweight 420g • Graphic Print'),
  ('hoodie-seraphim', 'HOODIE "SERAPHIM" ANGEL', 'HOODIES', 'RD$ 3,450', 3450, 'assets/hoodie-seraphim.jpg', 11, '["S","M","L","XL","XXL"]', '["Negro Deslavado","Gris Grafito"]', 'Algodón Heavyweight 450g • Seraphim Art'),
  ('hoodie-spider-cyber', 'HOODIE "SP5DER CYBER" BONE', 'HOODIES', 'RD$ 3,450', 3450, 'assets/hoodie-spider-white.jpg', 10, '["S","M","L","XL","XXL"]', '["Blanco Hueso"]', 'French Terry 450g • Chrome Tribal & Spider'),
  ('zip-hoodie-moonlies', 'ZIP HOODIE "MOONLIES UFO"', 'HOODIES', 'RD$ 3,650', 3650, 'assets/hoodie-moonlies-ufo.jpg', 7, '["S","M","L","XL"]', '["Midnight Acid Charcoal"]', 'Cremallera YKK Acero Bidireccional • Felpa 460g'),
  ('hoodie-grind-lips', 'HOODIE "GRIND LIPS"', 'HOODIES', 'RD$ 3,250', 3250, 'assets/hoodie-grind-lips.jpg', 12, '["S","M","L","XL","XXL"]', '["Negro Vintage"]', 'Algodón Heavyweight 420g • Serigrafía Alta Resistencia'),
  ('hoodie-nirvana-heart', 'ZIP HOODIE "NIRVANA HEART"', 'HOODIES', 'RD$ 3,450', 3450, 'assets/hoodie-nirvana-heart.jpg', 9, '["S","M","L","XL","XXL"]', '["Washed Raven Black"]', 'Cremallera Metálica Pulida • Doble Capucha'),
  ('pantalon-baggy-letras-grey', 'PANTALÓN BAGGY "LETRAS GOTHIC"', 'PANTALONES', 'RD$ 2,850', 2850, 'assets/pantalon-baggy-letras-grey.jpg', 14, '["S","M","L","XL"]', '["Gris Heather Washed"]', 'Algodón Felpa 420g • Tiro Alto Wide-Leg'),
  ('pantalon-baggy-letras-pink', 'PANTALÓN BAGGY "LETRAS PINK"', 'PANTALONES', 'RD$ 2,850', 2850, 'assets/pantalon-baggy-letras-pink.jpg', 8, '["S","M","L","XL"]', '["Negro Lavado"]', 'Heavyweight 420g • Pink Tribal'),
  ('pantalon-baggy-letras-crimson', 'PANTALÓN BAGGY "LETRAS BLOOD CRIMSON"', 'PANTALONES', 'RD$ 2,850', 2850, 'assets/pantalon-baggy-letras-crimson.jpg', 11, '["S","M","L","XL"]', '["Negro Carbón"]', 'Heavyweight 420g • Crimson Red Serigraphy'),
  ('pantalon-cargo-tactical', 'PANTALÓN CARGO "TACTICAL PARACHUTE"', 'PANTALONES', 'RD$ 3,150', 3150, 'assets/pantalon-cargo-tactical.jpg', 13, '["S","M","L","XL"]', '["Tech Black"]', 'Nylon Ripstop & Algodón • Bolsillos 3D • Hebillas'),
  ('pantalon-denim-distressed', 'PANTALÓN BAGGY DENIM "RAW DISTRESSED"', 'PANTALONES', 'RD$ 3,250', 3250, 'assets/pantalon-denim-distressed.jpg', 6, '["30","32","34","36"]', '["Vintage Stone Wash"]', 'Denim 14oz • Rotos Manuales & Refuerzos')
ON CONFLICT (id) DO NOTHING;
