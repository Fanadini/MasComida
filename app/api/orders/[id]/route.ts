import { prisma } from '@/app/_lib/prisma'

export async function GET(_req: Request, ctx: RouteContext<'/api/orders/[id]'>) {
  const { id } = await ctx.params
  const order = await prisma.order.findUnique({
    where: { id: Number(id) },
    include: { items: { include: { product: true } } },
  })
  if (!order) return Response.json({ error: 'Pedido no encontrado' }, { status: 404 })
  return Response.json(order)
}
