import { prisma } from '@/app/_lib/prisma'
import { getAdminFromRequest } from '@/app/_lib/auth'
import { NextRequest } from 'next/server'

export async function PUT(request: NextRequest, ctx: RouteContext<'/api/admin/orders/[id]'>) {
  const admin = await getAdminFromRequest()
  if (!admin) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await ctx.params
  const { status, paymentStatus } = await request.json()

  const order = await prisma.order.update({
    where: { id: Number(id) },
    data: {
      ...(status ? { status } : {}),
      ...(paymentStatus ? { paymentStatus } : {}),
    },
  })
  return Response.json(order)
}

export async function GET(_req: Request, ctx: RouteContext<'/api/admin/orders/[id]'>) {
  const admin = await getAdminFromRequest()
  if (!admin) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await ctx.params
  const order = await prisma.order.findUnique({
    where: { id: Number(id) },
    include: { items: { include: { product: true } } },
  })
  if (!order) return Response.json({ error: 'No encontrado' }, { status: 404 })
  return Response.json(order)
}
