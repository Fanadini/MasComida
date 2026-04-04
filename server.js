require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');
const { createClient } = require('@supabase/supabase-js');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

const mp = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
const BASE_URL = process.env.BASE_URL;

// ── CREAR PREFERENCIA DE PAGO ────────────────────────────────
app.post('/crear-preferencia', async (req, res) => {
  try {
    const { items, comprador, pedidoId } = req.body;

    const { error: dbError } = await supabase.from('pedidos').insert({
      id: pedidoId,
      comprador_nombre: comprador.nombre,
      comprador_email: comprador.email,
      comprador_telefono: comprador.telefono,
      comprador_direccion: comprador.direccion,
      items: items,
      total: items.reduce((s, i) => s + i.unit_price * i.quantity, 0),
      estado: 'pendiente_pago',
      created_at: new Date().toISOString()
    });
    if (dbError) throw dbError;

    const preference = new Preference(mp);
    const result = await preference.create({ body: {
      items: items.map(i => ({
        id: i.id.toString(), title: i.title,
        quantity: i.quantity, unit_price: i.unit_price, currency_id: 'ARS'
      })),
      payer: { name: comprador.nombre, email: comprador.email },
      external_reference: pedidoId,
      back_urls: {
        success: `${process.env.FRONTEND_URL}/seguimiento.html?pedido=${pedidoId}&status=success`,
        failure: `${process.env.FRONTEND_URL}/seguimiento.html?pedido=${pedidoId}&status=failure`,
        pending: `${process.env.FRONTEND_URL}/seguimiento.html?pedido=${pedidoId}&status=pending`
      },
      auto_return: 'approved',
      notification_url: `${BASE_URL}/webhook`,
      statement_descriptor: 'MASCOMIDA'
    }});

    res.json({ init_point: result.init_point, pedidoId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ── WEBHOOK MERCADO PAGO ─────────────────────────────────────
app.post('/webhook', async (req, res) => {
  res.sendStatus(200);
  const { type, data } = req.body;
  if (type !== 'payment') return;
  try {
    const payment = new Payment(mp);
    const pago = await payment.get({ id: data.id });
    const pedidoId = pago.external_reference;
    let nuevoEstado = 'pendiente_pago';
    if (pago.status === 'approved') nuevoEstado = 'pagado';
    else if (pago.status === 'rejected') nuevoEstado = 'pago_rechazado';
    else if (pago.status === 'pending') nuevoEstado = 'pago_pendiente';
    await supabase.from('pedidos').update({
      estado: nuevoEstado, mp_payment_id: data.id.toString(),
      mp_status: pago.status, updated_at: new Date().toISOString()
    }).eq('id', pedidoId);
  } catch (err) { console.error('Webhook error:', err); }
});

// ── OBTENER PEDIDO ───────────────────────────────────────────
app.get('/pedido/:id', async (req, res) => {
  try {
    const { data, error } = await supabase.from('pedidos').select('*').eq('id', req.params.id).single();
    if (error || !data) return res.status(404).json({ error: 'Pedido no encontrado' });
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── ADMIN: LISTAR PEDIDOS ────────────────────────────────────
app.get('/admin/pedidos', async (req, res) => {
  if (req.headers['x-admin-key'] !== process.env.ADMIN_KEY) return res.status(401).json({ error: 'No autorizado' });
  try {
    const { data, error } = await supabase.from('pedidos').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── ADMIN: CAMBIAR ESTADO ────────────────────────────────────
app.patch('/admin/pedidos/:id/estado', async (req, res) => {
  if (req.headers['x-admin-key'] !== process.env.ADMIN_KEY) return res.status(401).json({ error: 'No autorizado' });
  const { estado } = req.body;
  const validos = ['pagado','confirmado','preparando','en_camino','entregado','cancelado'];
  if (!validos.includes(estado)) return res.status(400).json({ error: 'Estado inválido' });
  try {
    const { data, error } = await supabase.from('pedidos').update({ estado, updated_at: new Date().toISOString() }).eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/', (req, res) => res.json({ status: 'Mascomida backend OK 🐾' }));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Mascomida backend en puerto ${PORT}`));
