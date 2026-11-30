# Mascomida 🐾

Tienda online + panel de administración. Un solo servidor Node (Express) sirve todo:

| URL | Qué es |
|---|---|
| `/` | Tienda para clientes (catálogo, carrito, pago con Mercado Pago o pedido por WhatsApp) |
| `/seguimiento.html?pedido=MC-XXXX` | Seguimiento del pedido para el cliente |
| `/admin` | Panel admin: resumen de ventas, pedidos (estado, notas, WhatsApp al cliente), productos (precios, stock, imágenes, visibilidad, aumento masivo %) |

## Puesta en marcha
1. **Supabase**: ejecutar `supabase_schema.sql` completo en el SQL Editor (crea tablas, bucket de imágenes y carga los productos iniciales).
2. **Variables**: copiar `env.example` a `.env` y completar (MP, Supabase, `ADMIN_KEY` larga y secreta).
3. `npm install` y `npm start` → http://localhost:3000
4. **Deploy** (Render u otro): comando `npm start`, cargar las mismas variables. En Mercado Pago el webhook queda en `BASE_URL/webhook`.

## Cómo funciona
- Los precios y el stock se leen de la base: el cliente solo manda ids y cantidades, así nadie puede alterar el precio.
- Cuando Mercado Pago confirma el pago, el pedido pasa a **Pagado** y se descuenta el stock.
- El admin entra con `ADMIN_KEY`.
