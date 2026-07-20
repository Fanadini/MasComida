import { prisma } from '@/app/_lib/prisma'
import { getAdminFromRequest } from '@/app/_lib/auth'

export async function GET() {
  const admin = await getAdminFromRequest()
  if (!admin) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const orders = await prisma.order.findMany({
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return Response.json(orders)
}
