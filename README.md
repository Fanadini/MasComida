# Mascomida 🐾

Tienda online + panel de administración. Un solo servidor Node (Express) sirve todo:

| URL | Qué es |
|---|---|
| `/` | Tienda para clientes (catálogo, carrito, pago con Mercado Pago o pedido por WhatsApp) |
| `/seguimiento.html?pedido=MC-XXXX` | Seguimiento del pedido para el cliente |
| `/admin` | Panel admin: resumen de ventas, pedidos (estado, notas, WhatsApp al cliente), productos (precios, stock, imágenes, visibilidad, aumento masivo %) |

## Puesta en marcha
1. **Supabase**: ejecutar `supabase_schema.sql` completo en el SQL Editor (crea tablas y bucket de imágenes).
2. **Variables**: copiar `env.example` a `.env` y completar (MP, Supabase, `ADMIN_KEY` larga y secreta).
3. `npm install` y `npm start` → http://localhost:3000
4. **Deploy** (Render u otro): comando `npm start`, cargar las mismas variables. En Mercado Pago el webhook queda en `BASE_URL/webhook`.

## Lista del proveedor
En **Admin → Productos → Importar lista del proveedor** se sube el Excel completo tal cual llega (`public/lista-proveedor.js` lo interpreta). Antes de aplicar se ve un resumen con los cambios de costo.
- Precio de venta = costo × (1 + margen). Margen por defecto 35%, editable por producto o masivo.
- Si un precio se cambia a mano queda **manual** y las listas siguientes no lo pisan (botón ↺ para volver a automático).
- Costo 0 o producto que deja de figurar → "sin stock del proveedor" (se muestra como Sin stock en la tienda).
- Los productos nuevos entran ocultos (salvo que se tilde "Publicar nuevos"); se pueden mostrar en bloque con los filtros.

## Cómo funciona
- Los precios y el stock se leen de la base: el cliente solo manda ids y cantidades, así nadie puede alterar el precio.
- Cuando Mercado Pago confirma el pago, el pedido pasa a **Pagado** y se descuenta el stock.
- El admin entra con `ADMIN_KEY`.
