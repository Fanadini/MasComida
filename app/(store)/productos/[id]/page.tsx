import { prisma } from '@/app/_lib/prisma'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import AddToCartButton from './AddToCartButton'

type Params = Promise<{ id: string }>

export default async function ProductPage({ params }: { params: Params }) {
  const { id } = await params
  const product = await prisma.product.findUnique({ where: { id: Number(id), active: true } })
  if (!product) notFound()

  const categoryLabel: Record<string, string> = {
    seco: 'Alimento Seco',
    humedo: 'Alimento Húmedo',
    snack: 'Snacks y Premios',
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="md:flex">
          <div className="md:w-1/2 relative h-72 md:h-auto bg-orange-50 flex items-center justify-center min-h-64">
            {product.imageUrl ? (
              <Image
                src={product.imageUrl}
                alt={product.name}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
                priority
              />
            ) : (
              <span className="text-8xl">🐾</span>
            )}
          </div>
          <div className="md:w-1/2 p-8">
            <div className="flex gap-2 mb-3">
              <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full font-medium">
                {categoryLabel[product.category] ?? product.category}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 mb-1">{product.name}</h1>
            {product.weight && <p className="text-gray-500 mb-3">{product.weight}</p>}
            <p className="text-gray-600 mb-6">{product.description}</p>
            <div className="text-3xl font-extrabold text-orange-500 mb-6">
              ${product.price.toLocaleString('es-AR')}
            </div>
            {product.stock > 0 ? (
              <AddToCartButton product={product} />
            ) : (
              <p className="text-red-400 font-medium">Sin stock disponible</p>
            )}
            <p className="text-sm text-gray-400 mt-4">
              Stock disponible: {product.stock} unidades
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
