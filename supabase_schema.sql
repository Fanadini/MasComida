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

-- Productos iniciales (los que estaban hardcodeados en la web)
INSERT INTO productos (nombre, marca, categoria, animal, descripcion, presentacion, precio, stock) VALUES
  ('Royal Canin Medium Adult','Royal Canin','alimento','perro','Perros adultos medianos 11-25 kg','15 kg',28500,50),
  ('Royal Canin Mini Adult','Royal Canin','alimento','perro','Razas pequeñas hasta 10 kg','7.5 kg',24900,50),
  ('Royal Canin Indoor Cat','Royal Canin','alimento','gato','Gatos de interior, bolas de pelo','4 kg',19500,50),
  ('Royal Canin Kitten','Royal Canin','alimento','gato','Gatitos hasta 12 meses','2 kg',14900,50),
  ('Pro Plan Adult Large','Pro Plan','alimento','perro','Razas grandes, pollo y arroz','15 kg',31000,50),
  ('Pro Plan Cachorro','Pro Plan','alimento','perro','Cachorros todas las razas','7.5 kg',18500,50),
  ('Pro Plan Adulto Gato','Pro Plan','alimento','gato','Salmón y arroz, piel sana','7.5 kg',17800,50),
  ('Eukanuba Adult Medium','Eukanuba','alimento','perro','Nutrición premium con pollo','15 kg',26000,50),
  ('Pedigree Adulto','Pedigree','alimento','perro','Carne y vegetales seleccionados','21 kg',12500,50),
  ('Dog Chow Adulto','Dog Chow','alimento','perro','Equilibrio nutricional completo','21 kg',11800,50),
  ('Cat Chow Adulto','Cat Chow','alimento','gato','Salud urinaria, fórmula balanceada','15 kg',9200,50),
  ('Vitalcan Cachorro','Vitalcan','alimento','perro','Alto contenido proteico','21 kg',9500,50),
  ('Old Prince Adult','Old Prince','alimento','perro','Fórmula premium sin soja','15 kg',22000,50),
  ('Excellent Adulto Perro','Excellent','alimento','perro','Alta digestibilidad','21 kg',8900,50),
  ('Excellent Gato Adulto','Excellent','alimento','gato','Pelo brillante y saludable','10 kg',7800,50),
  ('Snack Dental Mediano','Pedigree','snack','perro','Limpieza dental','100 g',2800,50),
  ('Premio Barra Pollo','Dog Chow','snack','perro','Con pollo real','65 g',1900,50),
  ('Snack Entrenamiento','Excellent','snack','perro','Premios suaves','80 g',1500,50),
  ('Snack Crunchy Gato','Cat Chow','snack','gato','Atún y salmón','60 g',2100,50),
  ('Premio Cremoso Gato','Excellent','snack','gato','Relleno cremoso','40 g',1700,50);
