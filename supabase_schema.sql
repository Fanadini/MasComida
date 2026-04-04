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
