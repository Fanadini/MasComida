import { prisma } from '@/app/_lib/prisma'
import { getAdminFromRequest } from '@/app/_lib/auth'
import { NextRequest } from 'next/server'

export async function PUT(request: NextRequest, ctx: RouteContext<'/api/admin/products/[id]'>) {
  const admin = await getAdminFromRequest()
  if (!admin) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await ctx.params
  const data = await request.json()

  const product = await prisma.product.update({
    where: { id: Number(id) },
    data: {
      name: data.name,
      description: data.description,
      price: Number(data.price),
      category: data.category,
      animalType: data.animalType,
      weight: data.weight ?? null,
      stock: Number(data.stock),
      imageUrl: data.imageUrl ?? null,
      active: data.active ?? true,
    },
  })
  return Response.json(product)
}

export async function DELETE(_req: Request, ctx: RouteContext<'/api/admin/products/[id]'>) {
  const admin = await getAdminFromRequest()
  if (!admin) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await ctx.params
  await prisma.product.update({ where: { id: Number(id) }, data: { active: false } })
  return Response.json({ ok: true })
}
