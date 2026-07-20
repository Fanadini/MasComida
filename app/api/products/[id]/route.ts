import { prisma } from '@/app/_lib/prisma'

export async function GET(_req: Request, ctx: RouteContext<'/api/products/[id]'>) {
  const { id } = await ctx.params
  const product = await prisma.product.findUnique({ where: { id: Number(id) } })
  if (!product) return Response.json({ error: 'Producto no encontrado' }, { status: 404 })
  return Response.json(product)
}
