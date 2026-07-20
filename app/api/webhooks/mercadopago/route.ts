import { prisma } from '@/app/_lib/prisma'
import { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  const body = await request.json()

  if (body.type === 'payment') {
    const paymentId = body.data?.id
    if (!paymentId) return Response.json({ ok: true })

    const { getMPClient } = await import('@/app/_lib/mercadopago')
    const { Payment } = await import('mercadopago')
    const client = getMPClient()
    const paymentClient = new Payment(client)
    const payment = await paymentClient.get({ id: paymentId })

    const orderId = Number(payment.external_reference)
    const status = payment.status

    if (orderId) {
      await prisma.order.update({
        where: { id: orderId },
        data: {
          mpPaymentId: String(paymentId),
          paymentStatus: status === 'approved' ? 'aprobado' : status === 'rejected' ? 'rechazado' : 'pendiente',
          ...(status === 'approved' ? { status: 'confirmado' } : {}),
        },
      })
    }
  }

  return Response.json({ ok: true })
}
