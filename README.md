# Mascomida 🐾

Tienda online + panel de administración.

- **Web** (carpeta `public/`): se publica sola en GitHub Pages con cada cambio en `main` (`.github/workflows/pages.yml`).
- **API** (`supabase/functions/api`): Supabase Edge Function con pedidos, Mercado Pago y admin. La dirección está en `public/config.js`.
- **Base de datos e imágenes**: Supabase (`supabase_schema.sql`).

| Página | Qué es |
|---|---|
| `index.html` | Tienda (catálogo, carrito, Mercado Pago o WhatsApp) |
| `seguimiento.html?pedido=MC-XXXX` | Seguimiento del pedido |
| `admin.html` | Admin: ventas, pedidos, productos, imágenes, lista del proveedor, envíos programados, arrepentimientos |
| `entregas.html`, `cambios.html` | Formas de entrega y Cambios y devoluciones |
| `arrepentimiento.html` | Botón de arrepentimiento (genera código de solicitud) |

## Configuración (Supabase → Edge Functions → Secrets)
- `ADMIN_KEY`: clave para entrar al admin.
- `MP_ACCESS_TOKEN`: token de Mercado Pago (sin esto, solo funciona el pedido por WhatsApp).
- `FRONTEND_URL`: `https://fanadini.github.io/MasComida`

Webhook de Mercado Pago: `https://bowfjhxlonuwcvmjdhog.supabase.co/functions/v1/api/webhook` (se envía solo en cada pago).

## Lista del proveedor
Admin → Productos → **Importar lista del proveedor**: se sube el Excel completo (`public/lista-proveedor.js` lo interpreta) y se ve un resumen antes de aplicar.
- Precio de venta = costo × (1 + margen). Margen 35% por defecto, editable por producto o masivo.
- Precio cambiado a mano = **manual**: las listas siguientes no lo pisan (↺ lo vuelve a automático).
- Costo 0 o producto que deja de figurar → "sin stock del proveedor".
- **Sin imagen no se publica**: tocar la miniatura en la tabla para subirla.
