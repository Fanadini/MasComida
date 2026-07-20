import { prisma } from '@/app/_lib/prisma'
import { notFound } from 'next/navigation'
import ProductForm from '../../ProductForm'

type Params = Promise<{ id: string }>

export default async function EditProductPage({ params }: { params: Params }) {
  const { id } = await params
  const product = await prisma.product.findUnique({ where: { id: Number(id) } })
  if (!product) notFound()

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Editar producto</h1>
      <ProductForm
        initial={{
          id: product.id,
          name: product.name,
          description: product.description,
          price: product.price,
          category: product.category,
          animalType: product.animalType,
          weight: product.weight ?? '',
          stock: product.stock,
          imageUrl: product.imageUrl ?? '',
          active: product.active,
        }}
      />
    </div>
  )
}
