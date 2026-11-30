require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json({ limit: '8mb' })); // imágenes en base64 desde el admin
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

const mp = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
const BASE_URL = process.env.BASE_URL;
const FRONTEND_URL = process.env.FRONTEND_URL || BASE_URL;
const BUCKET = 'productos';

const ESTADOS = ['pendiente_pago', 'pago_pendiente', 'pagado', 'pago_rechazado',
  'confirmado', 'preparando', 'en_camino', 'entregado', 'cancelado'];
const CAMPOS_PRODUCTO = ['nombre', 'marca', 'categoria', 'animal', 'descripcion',
  'presentacion', 'precio', 'stock', 'imagen_url', 'activo'];

const wrap = fn => (req, res) => fn(req, res).catch(err => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message });
});
const fail = (status, message) => Object.assign(new Error(message), { status });

function limpiarProducto(body) {
  const p = {};
  for (const k of CAMPOS_PRODUCTO) if (body[k] !== undefined) p[k] = body[k];
  if (p.precio !== undefined) p.precio = Number(p.precio);
  if (p.stock !== undefined) p.stock = parseInt(p.stock, 10) || 0;
  return p;
}

// ═════════════════════════ PÚBLICO ═════════════════════════

app.get('/api/productos', wrap(async (req, res) => {
  const { data, error } = await supabase.from('productos')
    .select('id,nombre,marca,categoria,animal,descripcion,presentacion,precio,stock,imagen_url')
    .eq('activo', true).order('categoria').order('nombre');
  if (error) throw error;
  res.json(data);
}));

// El cliente manda solo ids y cantidades: precios y stock se toman de la base.
app.post('/crear-pedido', wrap(async (req, res) => {
  const { carrito, cliente } = req.body || {};
  if (!Array.isArray(carrito) || !carrito.length) throw fail(400, 'El carrito está vacío');
  if (!cliente?.nombre || !cliente?.telefono || !cliente?.direccion) throw fail(400, 'Faltan datos del cliente');

  const ids = carrito.map(i => Number(i.id));
  const { data: prods, error } = await supabase.from('productos').select('*').in('id', ids).eq('activo', true);
  if (error) throw error;

  const items = carrito.map(i => {
    const p = prods.find(x => x.id === Number(i.id));
    const qty = parseInt(i.qty, 10);
    if (!p) throw fail(400, 'Un producto ya no está disponible');
    if (!(qty > 0)) throw fail(400, 'Cantidad inválida');
    if (p.stock < qty) throw fail(400, `Sin stock suficiente de ${p.nombre} (quedan ${p.stock})`);
    return { id: p.id, title: `${p.nombre}${p.presentacion ? ' ' + p.presentacion : ''}`, quantity: qty, unit_price: Number(p.precio) };
  });
  const total = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const pedidoId = 'MC-' + crypto.randomBytes(4).toString('hex').toUpperCase();

  const { error: dbError } = await supabase.from('pedidos').insert({
    id: pedidoId,
    comprador_nombre: cliente.nombre,
    comprador_email: cliente.email || null,
    comprador_telefono: cliente.telefono,
    comprador_direccion: cliente.direccion,
    items, total, estado: 'pendiente_pago'
  });
  if (dbError) throw dbError;

  const back = s => `${FRONTEND_URL}/seguimiento.html?pedido=${pedidoId}&status=${s}`;
  const result = await new Preference(mp).create({ body: {
    items: items.map(i => ({ id: String(i.id), title: i.title, quantity: i.quantity, unit_price: i.unit_price, currency_id: 'ARS' })),
    payer: { name: cliente.nombre, ...(cliente.email ? { email: cliente.email } : {}) },
    external_reference: pedidoId,
    back_urls: { success: back('success'), failure: back('failure'), pending: back('pending') },
    auto_return: 'approved',
    notification_url: `${BASE_URL}/webhook`,
    statement_descriptor: 'MASCOMIDA'
  }});
  res.json({ checkoutUrl: result.init_point, pedidoId });
}));

async function descontarStock(items) {
  for (const i of items || []) {
    const { data: p } = await supabase.from('productos').select('stock').eq('id', i.id).single();
    if (p) await supabase.from('productos').update({ stock: Math.max(0, p.stock - i.quantity) }).eq('id', i.id);
  }
}

app.post('/webhook', async (req, res) => {
  res.sendStatus(200);
  const { type, data } = req.body || {};
  if (type !== 'payment' || !data?.id) return;
  try {
    const pago = await new Payment(mp).get({ id: data.id });
    const pedidoId = pago.external_reference;
    const nuevoEstado = { approved: 'pagado', rejected: 'pago_rechazado', pending: 'pago_pendiente', in_process: 'pago_pendiente' }[pago.status] || 'pendiente_pago';

    const { data: pedido } = await supabase.from('pedidos').select('estado,items').eq('id', pedidoId).single();
    if (!pedido) return;
    const yaPagado = !['pendiente_pago', 'pago_pendiente', 'pago_rechazado'].includes(pedido.estado);
    if (yaPagado) return; // no pisar estados posteriores ni descontar stock dos veces

    await supabase.from('pedidos').update({
      estado: nuevoEstado, mp_payment_id: String(data.id), mp_status: pago.status,
      updated_at: new Date().toISOString()
    }).eq('id', pedidoId);
    if (nuevoEstado === 'pagado') await descontarStock(pedido.items);
  } catch (err) { console.error('Webhook error:', err); }
});

// Datos visibles para el cliente (sin teléfono ni notas internas)
app.get('/pedido/:id', wrap(async (req, res) => {
  const { data } = await supabase.from('pedidos')
    .select('id,comprador_nombre,comprador_email,comprador_direccion,items,total,estado,created_at,updated_at')
    .eq('id', req.params.id).single();
  if (!data) throw fail(404, 'Pedido no encontrado');
  res.json(data);
}));

// ═════════════════════════ ADMIN ═════════════════════════

const admin = express.Router();
admin.use((req, res, next) => {
  const key = req.headers['x-admin-key'] || '';
  const ok = process.env.ADMIN_KEY && key.length === process.env.ADMIN_KEY.length &&
    crypto.timingSafeEqual(Buffer.from(key), Buffer.from(process.env.ADMIN_KEY));
  if (!ok) return res.status(401).json({ error: 'No autorizado' });
  next();
});

admin.get('/ping', (req, res) => res.json({ ok: true }));

// ── Pedidos
admin.get('/pedidos', wrap(async (req, res) => {
  let q = supabase.from('pedidos').select('*').order('created_at', { ascending: false }).limit(500);
  if (req.query.estado) q = q.eq('estado', req.query.estado);
  const { data, error } = await q;
  if (error) throw error;
  res.json(data);
}));

admin.patch('/pedidos/:id', wrap(async (req, res) => {
  const cambios = { updated_at: new Date().toISOString() };
  if (req.body.estado !== undefined) {
    if (!ESTADOS.includes(req.body.estado)) throw fail(400, 'Estado inválido');
    cambios.estado = req.body.estado;
  }
  if (req.body.notas_admin !== undefined) cambios.notas_admin = req.body.notas_admin;
  const { data, error } = await supabase.from('pedidos').update(cambios).eq('id', req.params.id).select().single();
  if (error) throw error;
  res.json(data);
}));

// ── Productos
admin.get('/productos', wrap(async (req, res) => {
  const { data, error } = await supabase.from('productos').select('*').order('nombre');
  if (error) throw error;
  res.json(data);
}));

admin.post('/productos', wrap(async (req, res) => {
  const p = limpiarProducto(req.body);
  if (!p.nombre || !(p.precio >= 0)) throw fail(400, 'Nombre y precio son obligatorios');
  const { data, error } = await supabase.from('productos').insert(p).select().single();
  if (error) throw error;
  res.status(201).json(data);
}));

admin.put('/productos/:id', wrap(async (req, res) => {
  const p = { ...limpiarProducto(req.body), updated_at: new Date().toISOString() };
  const { data, error } = await supabase.from('productos').update(p).eq('id', req.params.id).select().single();
  if (error) throw error;
  res.json(data);
}));

admin.delete('/productos/:id', wrap(async (req, res) => {
  const { error } = await supabase.from('productos').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ ok: true });
}));

// Aumento/descuento masivo: { porcentaje: 10, marca?: 'Royal Canin', categoria?: 'alimento' }
admin.post('/productos/ajustar-precios', wrap(async (req, res) => {
  const pct = Number(req.body.porcentaje);
  if (!pct || pct < -90 || pct > 500) throw fail(400, 'Porcentaje inválido');
  let q = supabase.from('productos').select('id,precio');
  if (req.body.marca) q = q.eq('marca', req.body.marca);
  if (req.body.categoria) q = q.eq('categoria', req.body.categoria);
  const { data, error } = await q;
  if (error) throw error;
  for (const p of data) {
    const precio = Math.round(Number(p.precio) * (1 + pct / 100));
    await supabase.from('productos').update({ precio, updated_at: new Date().toISOString() }).eq('id', p.id);
  }
  res.json({ actualizados: data.length });
}));

// Subir imagen: { nombre: 'foto.jpg', contenido: 'data:image/jpeg;base64,...' }
admin.post('/imagenes', wrap(async (req, res) => {
  const m = /^data:(image\/(png|jpe?g|webp));base64,(.+)$/.exec(req.body.contenido || '');
  if (!m) throw fail(400, 'Formato de imagen no soportado (usá JPG, PNG o WEBP)');
  const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
  const ruta = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(ruta, Buffer.from(m[3], 'base64'), { contentType: m[1] });
  if (error) throw error;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(ruta);
  res.json({ url: data.publicUrl });
}));

app.use('/admin/api', admin);

app.get('/health', (req, res) => res.json({ status: 'Mascomida backend OK 🐾' }));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Mascomida en http://localhost:${PORT}`));
