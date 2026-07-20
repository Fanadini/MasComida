import { MercadoPagoConfig, Preference } from 'mercadopago'

export function getMPClient() {
  return new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN ?? '',
  })
}

export type MPItem = {
  id: string
  title: string
  quantity: number
  unit_price: number
  currency_id: string
}

export async function createPreference(items: MPItem[], orderId: number, baseUrl: string) {
  const client = getMPClient()
  const preference = new Preference(client)

  const response = await preference.create({
    body: {
      items,
      back_urls: {
        success: `${baseUrl}/checkout/confirmacion?orderId=${orderId}`,
        failure: `${baseUrl}/checkout/confirmacion?orderId=${orderId}&status=failure`,
        pending: `${baseUrl}/checkout/pendiente?orderId=${orderId}`,
      },
      auto_return: 'approved',
      notification_url: `${baseUrl}/api/webhooks/mercadopago`,
      external_reference: String(orderId),
    },
  })

  return response
}
