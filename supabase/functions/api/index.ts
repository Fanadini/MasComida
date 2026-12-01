// Mascomida API — Supabase Edge Function (reemplaza al server Express).
// Rutas (todas bajo /functions/v1/api):
//   GET  /productos            catálogo publicado (público)
//   POST /crear-pedido         crea pedido + preferencia de Mercado Pago (público)
//   POST /webhook              notificaciones de Mercado Pago
//   GET  /pedido/:id           seguimiento para el cliente (público)
//   POST /arrepentimiento      botón de arrepentimiento (público)
//   *    /admin/...            panel admin (header x-admin-key)
// Secrets necesarios: ADMIN_KEY, MP_ACCESS_TOKEN, FRONTEND_URL
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const supabase = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const ADMIN_KEY = Deno.env.get('ADMIN_KEY') || '';
const MP_TOKEN = Deno.env.get('MP_ACCESS_TOKEN') || '';
const FRONTEND_URL = (Deno.env.get('FRONTEND_URL') || '').replace(/\/$/, '');
const WEBHOOK_URL = `${SUPABASE_URL}/functions/v1/api/webhook`;
const BUCKET = 'productos';

const ESTADOS = ['pendiente_pago', 'pago_pendiente', 'pagado', 'pago_rechazado',
  'confirmado', 'preparando', 'en_camino', 'entregado', 'cancelado'];
const CAMPOS_PRODUCTO = ['nombre', 'marca', 'categoria', 'animal', 'descripcion',
  'presentacion', 'precio', 'stock', 'imagen_url', 'activo', 'costo', 'margen', 'precio_manual', 'destacado'];
const precioDesde = (costo: number, margen: number) => Math.round(Number(costo) * (1 + Number(margen ?? 35) / 100));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-key',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
class Fail extends Error { constructor(public status: number, msg: string) { super(msg); } }
const fail = (status: number, msg: string) => new Fail(status, msg);
const ahora = () => new Date().toISOString();
const hex = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');

function igualSeguro(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function limpiarProducto(body: Record<string, any>) {
  const p: Record<string, any> = {};
  for (const k of CAMPOS_PRODUCTO) if (body[k] !== undefined) p[k] = body[k];
  if (p.precio !== undefined) p.precio = Number(p.precio);
  if (p.stock !== undefined) p.stock = p.stock === null || p.stock === '' ? null : Math.max(0, parseInt(p.stock, 10) || 0);
  if (p.costo !== undefined) p.costo = p.costo === null || p.costo === '' ? null : Number(p.costo);
  if (p.margen !== undefined) p.margen = Number(p.margen);
  return p;
}

async function mp(path: string, init: RequestInit = {}) {
  if (!MP_TOKEN) throw fail(503, 'El pago online no está configurado todavía. Pedí por WhatsApp 🙏');
  const r = await fetch('https://api.mercadopago.com' + path, {
    ...init, headers: { Authorization: `Bearer ${MP_TOKEN}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const data = await r.json();
  if (!r.ok) throw fail(502, 'Mercado Pago: ' + (data.message || r.status));
  return data;
}

// ═════════════════════════ PÚBLICO ═════════════════════════

async function productosPublicos() {
  const todos: any[] = [];
  for (let desde = 0; ; desde += 1000) { // PostgREST devuelve hasta 1000 filas por consulta
    const { data, error } = await supabase.from('productos')
      .select('id,nombre,marca,categoria,animal,descripcion,presentacion,precio,stock,imagen_url,disponible_proveedor,destacado')
      .eq('activo', true).gt('precio', 0).not('imagen_url', 'is', null).order('categoria').order('nombre').order('id')
      .range(desde, desde + 999);
    if (error) throw error;
    todos.push(...data);
    if (data.length < 1000) break;
  }
  return json(todos);
}

async function crearPedido(body: any) {
  const { carrito, cliente } = body || {};
  if (!Array.isArray(carrito) || !carrito.length) throw fail(400, 'El carrito está vacío');
  if (!cliente?.nombre || !cliente?.telefono || !cliente?.direccion) throw fail(400, 'Faltan datos del cliente');

  const ids = carrito.map((i: any) => Number(i.id));
  const { data: prods, error } = await supabase.from('productos').select('*').in('id', ids).eq('activo', true);
  if (error) throw error;

  const items = carrito.map((i: any) => {
    const p = prods!.find(x => x.id === Number(i.id));
    const qty = parseInt(i.qty, 10);
    if (!p) throw fail(400, 'Un producto ya no está disponible');
    if (!(qty > 0)) throw fail(400, 'Cantidad inválida');
    if (!p.imagen_url) throw fail(400, `${p.nombre} no está publicado`);
    if (!p.disponible_proveedor || !(Number(p.precio) > 0)) throw fail(400, `${p.nombre} está sin stock`);
    if (p.stock !== null && p.stock < qty) throw fail(400, `Sin stock suficiente de ${p.nombre} (quedan ${p.stock})`);
    return { id: p.id, title: `${p.nombre}${p.presentacion ? ' ' + p.presentacion : ''}`, quantity: qty, unit_price: Number(p.precio) };
  });
  const total = items.reduce((s: number, i: any) => s + i.unit_price * i.quantity, 0);
  const pedidoId = 'MC-' + hex(4).toUpperCase();

  if (!MP_TOKEN) throw fail(503, 'El pago online no está configurado todavía. Pedí por WhatsApp 🙏');
  const { error: dbError } = await supabase.from('pedidos').insert({
    id: pedidoId, comprador_nombre: cliente.nombre, comprador_email: cliente.email || null,
    comprador_telefono: cliente.telefono, comprador_direccion: cliente.direccion,
    items, total, estado: 'pendiente_pago',
    frecuencia_dias: [30, 45, 60].includes(Number(body.frecuencia_dias)) ? Number(body.frecuencia_dias) : null,
  });
  if (dbError) throw dbError;

  const back = (s: string) => `${FRONTEND_URL}/seguimiento.html?pedido=${pedidoId}&status=${s}`;
  const pref = await mp('/checkout/preferences', { method: 'POST', body: JSON.stringify({
    items: items.map((i: any) => ({ id: String(i.id), title: i.title, quantity: i.quantity, unit_price: i.unit_price, currency_id: 'ARS' })),
    payer: { name: cliente.nombre, ...(cliente.email ? { email: cliente.email } : {}) },
    external_reference: pedidoId,
    back_urls: { success: back('success'), failure: back('failure'), pending: back('pending') },
    auto_return: 'approved',
    notification_url: WEBHOOK_URL,
    statement_descriptor: 'MASCOMIDA',
  }) });
  return json({ checkoutUrl: pref.init_point, pedidoId });
}

async function descontarStock(items: any[]) {
  for (const i of items || []) {
    const { data: p } = await supabase.from('productos').select('stock').eq('id', i.id).single();
    if (p && p.stock !== null) await supabase.from('productos').update({ stock: Math.max(0, p.stock - i.quantity) }).eq('id', i.id);
  }
}

async function webhook(url: URL, body: any) {
  const tipo = body?.type || url.searchParams.get('type') || url.searchParams.get('topic');
  const pagoId = body?.data?.id || url.searchParams.get('data.id') || url.searchParams.get('id');
  if (tipo !== 'payment' || !pagoId) return json({ ok: true });
  try {
    const pago = await mp(`/v1/payments/${encodeURIComponent(pagoId)}`);
    const pedidoId = pago.external_reference;
    const nuevoEstado = ({ approved: 'pagado', rejected: 'pago_rechazado', pending: 'pago_pendiente', in_process: 'pago_pendiente' } as any)[pago.status] || 'pendiente_pago';
    const { data: pedido } = await supabase.from('pedidos').select('estado,items').eq('id', pedidoId).single();
    if (!pedido) return json({ ok: true });
    // no pisar estados posteriores ni descontar stock dos veces
    if (!['pendiente_pago', 'pago_pendiente', 'pago_rechazado'].includes(pedido.estado)) return json({ ok: true });
    await supabase.from('pedidos').update({
      estado: nuevoEstado, mp_payment_id: String(pagoId), mp_status: pago.status, updated_at: ahora(),
    }).eq('id', pedidoId);
    if (nuevoEstado === 'pagado') await descontarStock(pedido.items);
  } catch (e) { console.error('Webhook error:', e); }
  return json({ ok: true });
}

async function pedidoPublico(id: string) {
  const { data } = await supabase.from('pedidos')
    .select('id,comprador_nombre,comprador_email,comprador_direccion,items,total,estado,frecuencia_dias,created_at,updated_at')
    .eq('id', id).single();
  if (!data) throw fail(404, 'Pedido no encontrado');
  return json(data);
}

// Botón de arrepentimiento (Res. 424/2020): registra la solicitud y devuelve un código
async function arrepentimiento(body: any) {
  const nombre = String(body?.nombre || '').trim().slice(0, 120);
  const contacto = String(body?.contacto || '').trim().slice(0, 120);
  if (!nombre || !contacto) throw fail(400, 'Completá tu nombre y un teléfono o email');
  const codigo = 'ARR-' + hex(4).toUpperCase();
  const { error } = await supabase.from('arrepentimientos').insert({
    codigo, nombre, contacto,
    pedido_id: String(body.pedido_id || '').trim().slice(0, 40) || null,
    motivo: String(body.motivo || '').trim().slice(0, 1000) || null,
  });
  if (error) throw error;
  return json({ codigo });
}

// ═════════════════════════ ADMIN ═════════════════════════

async function admin(req: Request, ruta: string[], url: URL, body: any) {
  if (!igualSeguro(req.headers.get('x-admin-key') || '', ADMIN_KEY)) throw fail(401, 'No autorizado');
  const [rec, id, accion] = ruta;
  const m = req.method;

  if (rec === 'ping') return json({ ok: true });

  if (rec === 'pedidos' && m === 'GET') {
    let q = supabase.from('pedidos').select('*').order('created_at', { ascending: false }).limit(500);
    const est = url.searchParams.get('estado');
    if (est) q = q.eq('estado', est);
    const { data, error } = await q;
    if (error) throw error;
    return json(data);
  }
  if (rec === 'pedidos' && id && m === 'PATCH') {
    const cambios: Record<string, any> = { updated_at: ahora() };
    if (body.estado !== undefined) {
      if (!ESTADOS.includes(body.estado)) throw fail(400, 'Estado inválido');
      cambios.estado = body.estado;
    }
    if (body.notas_admin !== undefined) cambios.notas_admin = body.notas_admin;
    const { data, error } = await supabase.from('pedidos').update(cambios).eq('id', id).select().single();
    if (error) throw error;
    return json(data);
  }

  if (rec === 'productos' && !id && m === 'GET') {
    // PostgREST devuelve hasta 1000 filas por consulta: paginamos
    const todos: any[] = [];
    for (let desde = 0; ; desde += 1000) {
      const { data, error } = await supabase.from('productos').select('*').order('nombre').range(desde, desde + 999);
      if (error) throw error;
      todos.push(...data);
      if (data.length < 1000) break;
    }
    return json(todos);
  }
  if (rec === 'productos' && !id && m === 'POST') {
    const p = limpiarProducto(body);
    if (!p.precio_manual && p.costo > 0) p.precio = precioDesde(p.costo, p.margen);
    if (!p.nombre || !(p.precio >= 0)) throw fail(400, 'Nombre y precio son obligatorios');
    const { data, error } = await supabase.from('productos').insert(p).select().single();
    if (error) throw error;
    return json(data, 201);
  }
  if (rec === 'productos' && id === 'ajustar-precios' && m === 'POST') {
    const pct = Number(body.porcentaje);
    const modoMargen = body.modo === 'margen';
    if (modoMargen ? !(pct >= 0 && pct <= 1000) : (!pct || pct < -90 || pct > 500)) throw fail(400, 'Porcentaje inválido');
    let q = supabase.from('productos').select('id,precio,costo').limit(5000);
    if (body.marca) q = q.eq('marca', body.marca);
    if (body.categoria) q = q.eq('categoria', body.categoria);
    const { data, error } = await q;
    if (error) throw error;
    let n = 0;
    for (const p of data) {
      const cambios: Record<string, any> = modoMargen
        ? { margen: pct, precio_manual: false, updated_at: ahora(), ...(p.costo > 0 ? { precio: precioDesde(p.costo, pct) } : {}) }
        : { precio: Math.round(Number(p.precio) * (1 + pct / 100)), precio_manual: true, updated_at: ahora() };
      const { error: e } = await supabase.from('productos').update(cambios).eq('id', p.id);
      if (!e) n++;
    }
    return json({ actualizados: n });
  }
  if (rec === 'productos' && id === 'visibilidad' && m === 'POST') {
    const ids = (body.ids || []).map(Number).filter(Boolean);
    if (!ids.length) throw fail(400, 'Sin productos');
    for (let i = 0; i < ids.length; i += 200) {
      const { error } = await supabase.from('productos').update({ activo: !!body.activo }).in('id', ids.slice(i, i + 200));
      if (error) throw error;
    }
    return json({ actualizados: ids.length });
  }
  if (rec === 'productos' && id && m === 'PUT') {
    const { data: actual } = await supabase.from('productos').select('*').eq('id', id).single();
    if (!actual) throw fail(404, 'Producto no encontrado');
    const p: Record<string, any> = { ...limpiarProducto(body), updated_at: ahora() };
    // Precio cargado a mano => queda fijo (la lista no lo pisa), salvo que se pida volver a automático.
    if (p.precio !== undefined && p.precio_manual === undefined) p.precio_manual = true;
    const final = { ...actual, ...p };
    if (!final.precio_manual && final.costo > 0 && (p.costo !== undefined || p.margen !== undefined || p.precio_manual === false))
      p.precio = precioDesde(final.costo, final.margen);
    const { data, error } = await supabase.from('productos').update(p).eq('id', id).select().single();
    if (error) throw error;
    return json(data);
  }
  if (rec === 'productos' && id && m === 'DELETE') {
    const { error } = await supabase.from('productos').delete().eq('id', id);
    if (error) throw error;
    return json({ ok: true });
  }

  if (rec === 'importar-costos' && m === 'POST') return importarCostos(body);

  if (rec === 'arrepentimientos' && m === 'GET') {
    const { data, error } = await supabase.from('arrepentimientos').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) throw error;
    return json(data);
  }
  if (rec === 'arrepentimientos' && id && m === 'PATCH') {
    if (!['pendiente', 'resuelto'].includes(body.estado)) throw fail(400, 'Estado inválido');
    const { data, error } = await supabase.from('arrepentimientos').update({ estado: body.estado }).eq('id', id).select().single();
    if (error) throw error;
    return json(data);
  }

  if (rec === 'imagenes' && m === 'POST') {
    const mm = /^data:(image\/(png|jpe?g|webp));base64,(.+)$/.exec(body.contenido || '');
    if (!mm) throw fail(400, 'Formato de imagen no soportado (usá JPG, PNG o WEBP)');
    const ext = mm[2] === 'jpeg' ? 'jpg' : mm[2];
    const ruta = `${Date.now()}-${hex(3)}.${ext}`;
    const bytes = Uint8Array.from(atob(mm[3]), c => c.charCodeAt(0));
    const { error } = await supabase.storage.from(BUCKET).upload(ruta, bytes, { contentType: mm[1] });
    if (error) throw error;
    return json({ url: supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl });
  }

  throw fail(404, 'Ruta no encontrada');
}

// Importar lista completa del proveedor (ya leída del Excel en el navegador).
// - Existentes: se actualiza costo y, si el precio no es manual, precio = costo + margen.
// - Nuevos: se crean (ocultos salvo publicar_nuevos).
// - Costo 0 o que ya no figuran en la lista: quedan "sin stock del proveedor".
async function importarCostos(body: any) {
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length < 10) throw fail(400, 'La lista parece vacía o incompleta');
  const margenNuevos = Number(body.margen ?? 35);
  const t = ahora();

  const actuales: any[] = [];
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await supabase.from('productos').select('*').not('codigo_proveedor', 'is', null).range(desde, desde + 999);
    if (error) throw error;
    actuales.push(...data);
    if (data.length < 1000) break;
  }
  const porCodigo = new Map(actuales.map(p => [p.codigo_proveedor, p]));
  const enLista = new Set<string>();
  const filas: any[] = [];
  const r = { nuevos: 0, actualizados: 0, sin_stock: 0, faltantes: 0 };

  for (const it of items) {
    const codigo = String(it.codigo || '').slice(0, 300);
    const costo = Number(it.costo);
    if (!codigo || !it.nombre || !(costo >= 0) || enLista.has(codigo)) continue;
    enLista.add(codigo);
    const disponible = costo > 0;
    if (!disponible) r.sin_stock++;
    const ex = porCodigo.get(codigo);
    if (ex) {
      const { id: _i, created_at: _c, ...resto } = ex;
      filas.push({ ...resto, costo: disponible ? costo : ex.costo, disponible_proveedor: disponible,
        precio: !ex.precio_manual && disponible ? precioDesde(costo, ex.margen) : ex.precio,
        ultima_importacion: t, updated_at: t });
      r.actualizados++;
    } else {
      filas.push({ codigo_proveedor: codigo, nombre: String(it.nombre).slice(0, 200), marca: it.marca || null,
        categoria: it.categoria || 'otros', animal: it.animal || 'ambos', presentacion: it.presentacion || null,
        descripcion: null, imagen_url: null, stock: null, costo: disponible ? costo : null, margen: margenNuevos,
        precio: disponible ? precioDesde(costo, margenNuevos) : 0, precio_manual: false,
        disponible_proveedor: disponible, activo: !!body.publicar_nuevos, ultima_importacion: t, updated_at: t });
      r.nuevos++;
    }
  }
  for (const ex of actuales) if (!enLista.has(ex.codigo_proveedor) && ex.disponible_proveedor) {
    const { id: _i, created_at: _c, ...resto } = ex;
    filas.push({ ...resto, disponible_proveedor: false, updated_at: t });
    r.faltantes++;
  }
  for (let i = 0; i < filas.length; i += 300) {
    const { error } = await supabase.from('productos').upsert(filas.slice(i, i + 300), { onConflict: 'codigo_proveedor', defaultToNull: false });
    if (error) throw error;
  }
  return json(r);
}

// ═════════════════════════ ROUTER ═════════════════════════

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  const partes = url.pathname.split('/').filter(Boolean);
  const i = partes.indexOf('api');
  const ruta = partes.slice(i + 1).map(decodeURIComponent);
  let body: any = {};
  if (!['GET', 'DELETE'].includes(req.method)) { try { body = await req.json(); } catch { body = {}; } }

  try {
    const [r0, r1] = ruta;
    if (r0 === 'productos' && req.method === 'GET') return await productosPublicos();
    if (r0 === 'crear-pedido' && req.method === 'POST') return await crearPedido(body);
    if (r0 === 'webhook') return await webhook(url, body);
    if (r0 === 'pedido' && r1 && req.method === 'GET') return await pedidoPublico(r1);
    if (r0 === 'arrepentimiento' && req.method === 'POST') return await arrepentimiento(body);
    if (r0 === 'admin') return await admin(req, ruta.slice(1), url, body);
    if (!r0 || r0 === 'health') return json({ status: 'Mascomida API OK 🐾' });
    throw fail(404, 'Ruta no encontrada');
  } catch (e: any) {
    if (!(e instanceof Fail)) console.error(e);
    return json({ error: e.message || 'Error del servidor' }, e instanceof Fail ? e.status : 500);
  }
});
