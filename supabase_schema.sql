-- Ejecutar esto en Supabase SQL Editor
CREATE TABLE pedidos (
  id TEXT PRIMARY KEY,
  comprador_nombre TEXT,
  comprador_email TEXT,
  comprador_telefono TEXT,
  comprador_direccion TEXT,
  items JSONB,
  total NUMERIC,
  estado TEXT DEFAULT 'pendiente_pago',
  mp_payment_id TEXT,
  mp_status TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_pedidos_estado ON pedidos(estado);
CREATE INDEX idx_pedidos_created ON pedidos(created_at DESC);

-- ═══════════════ v2: catálogo administrable ═══════════════
-- Ejecutar en Supabase SQL Editor (después del script de pedidos)

CREATE TABLE IF NOT EXISTS productos (
  id BIGSERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  marca TEXT,
  categoria TEXT NOT NULL DEFAULT 'alimento',   -- alimento | snack | accesorio ...
  animal TEXT NOT NULL DEFAULT 'perro',         -- perro | gato
  descripcion TEXT,
  presentacion TEXT,                            -- ej: 15 kg
  precio NUMERIC NOT NULL CHECK (precio >= 0),
  stock INTEGER NOT NULL DEFAULT 0,
  imagen_url TEXT,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_productos_activo ON productos(activo);

ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS notas_admin TEXT;

-- El backend usa la service key (ignora RLS). Bloqueamos acceso directo desde el navegador:
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;

-- Bucket público para imágenes de productos
INSERT INTO storage.buckets (id, name, public) VALUES ('productos','productos',true)
ON CONFLICT (id) DO NOTHING;

-- Los productos se cargan desde el admin: "Importar lista del proveedor".

-- ═══════════════ v3: costos del proveedor ═══════════════
ALTER TABLE productos ADD COLUMN IF NOT EXISTS codigo_proveedor TEXT UNIQUE;   -- clave para reconocer el producto en cada lista nueva
ALTER TABLE productos ADD COLUMN IF NOT EXISTS costo NUMERIC;
ALTER TABLE productos ADD COLUMN IF NOT EXISTS margen NUMERIC NOT NULL DEFAULT 35;   -- % de remarque sobre el costo
ALTER TABLE productos ADD COLUMN IF NOT EXISTS precio_manual BOOLEAN NOT NULL DEFAULT FALSE; -- TRUE = la lista no pisa el precio
ALTER TABLE productos ADD COLUMN IF NOT EXISTS disponible_proveedor BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE productos ADD COLUMN IF NOT EXISTS ultima_importacion TIMESTAMPTZ;
-- stock vacío (NULL) = no se controla stock propio
ALTER TABLE productos ALTER COLUMN stock DROP NOT NULL;
ALTER TABLE productos ALTER COLUMN stock DROP DEFAULT;

-- ═══════════════ v4: destacados, envío programado, botón de arrepentimiento ═══════════════
ALTER TABLE productos ADD COLUMN IF NOT EXISTS destacado BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS frecuencia_dias INTEGER;   -- 30 / 45 / 60 = envío programado
CREATE TABLE IF NOT EXISTS arrepentimientos (
  id BIGSERIAL PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  contacto TEXT NOT NULL,
  pedido_id TEXT,
  motivo TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE arrepentimientos ENABLE ROW LEVEL SECURITY;
