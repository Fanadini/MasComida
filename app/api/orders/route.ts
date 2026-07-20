import { prisma } from '@/app/_lib/prisma'
import { createPreference } from '@/app/_lib/mercadopago'
import { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { customer, items, paymentMethod } = body

  if (!customer || !items?.length || !paymentMethod) {
    return Response.json({ error: 'Datos incompletos' }, { status: 400 })
  }

  const productIds: number[] = items.map((i: { productId: number }) => i.productId)
  const products = await prisma.product.findMany({ where: { id: { in: productIds } } })

  let total = 0
  const orderItems = items.map((item: { productId: number; quantity: number }) => {
    const product = products.find((p) => p.id === item.productId)
    if (!product) throw new Error(`Producto ${item.productId} no encontrado`)
    const price = product.price
    total += price * item.quantity
    return { productId: product.id, quantity: item.quantity, price }
  })

  const order = await prisma.order.create({
    data: {
      customerName: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      notes: customer.notes ?? '',
      total,
      paymentMethod,
      items: { create: orderItems },
    },
  })

  if (paymentMethod === 'mercadopago') {
    const baseUrl = request.headers.get('origin') ?? process.env.NEXT_PUBLIC_BASE_URL ?? ''
    const mpItems = items.map((item: { productId: number; quantity: number }) => {
      const product = products.find((p) => p.id === item.productId)!
      return {
        id: String(product.id),
        title: product.name,
        quantity: item.quantity,
        unit_price: product.price,
        currency_id: 'ARS',
      }
    })
    const preference = await createPreference(mpItems, order.id, baseUrl)
    return Response.json({ orderId: order.id, initPoint: preference.init_point })
  }

  return Response.json({ orderId: order.id })
}
