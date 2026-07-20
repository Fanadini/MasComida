import { prisma } from '@/app/_lib/prisma'
import { getAdminFromRequest } from '@/app/_lib/auth'
import { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest()
  if (!admin) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const products = await prisma.product.findMany({ orderBy: { createdAt: 'desc' } })
  return Response.json(products)
}

export async function POST(request: NextRequest) {
  const admin = await getAdminFromRequest()
  if (!admin) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const data = await request.json()
  const product = await prisma.product.create({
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
  return Response.json(product, { status: 201 })
}
