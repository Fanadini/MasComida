import { prisma } from '@/app/_lib/prisma'
import { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const animalType = searchParams.get('animalType')

  const products = await prisma.product.findMany({
    where: {
      active: true,
      ...(category ? { category } : {}),
      ...(animalType ? { animalType } : {}),
    },
    orderBy: { name: 'asc' },
  })

  return Response.json(products)
}
