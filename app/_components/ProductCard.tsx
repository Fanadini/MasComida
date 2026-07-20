'use client'

import { useCart } from '@/app/_lib/cart-context'
import Link from 'next/link'
import Image from 'next/image'
import { ShoppingCart } from 'lucide-react'

type Product = {
  id: number
  name: string
  description: string
  price: number
  category: string
  animalType: string
  weight: string | null
  stock: number
  imageUrl: string | null
}

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()

  const categoryLabel: Record<string, string> = {
    seco: 'Alimento Seco',
    humedo: 'Alimento Húmedo',
    snack: 'Snacks y Premios',
  }

  const animalLabel: Record<string, string> = {
    perro: '🐶 Perros',
    gato: '🐱 Gatos',
    ambos: '🐾 Perros y Gatos',
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow flex flex-col">
      <Link href={`/productos/${product.id}`}>
        <div className="relative h-48 bg-orange-50 flex items-center justify-center">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          ) : (
            <span className="text-6xl">🐾</span>
          )}
        </div>
      </Link>
      <div className="p-4 flex flex-col flex-1">
        <div className="flex gap-2 flex-wrap mb-2">
          <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
            {categoryLabel[product.category] ?? product.category}
          </span>
          <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
            {animalLabel[product.animalType] ?? product.animalType}
          </span>
        </div>
        <Link href={`/productos/${product.id}`}>
          <h3 className="font-semibold text-gray-800 hover:text-orange-500 transition-colors">{product.name}</h3>
        </Link>
        {product.weight && <p className="text-sm text-gray-500 mt-0.5">{product.weight}</p>}
        <p className="text-sm text-gray-400 mt-1 line-clamp-2 flex-1">{product.description}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-lg font-bold text-orange-500">
            ${product.price.toLocaleString('es-AR')}
          </span>
          {product.stock > 0 ? (
            <button
              onClick={() =>
                add({
                  id: product.id,
                  name: product.name,
                  price: product.price,
                  quantity: 1,
                  imageUrl: product.imageUrl,
                  weight: product.weight,
                })
              }
              className="flex items-center gap-1 bg-orange-500 hover:bg-orange-600 text-white text-sm px-3 py-1.5 rounded-xl transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              Agregar
            </button>
          ) : (
            <span className="text-xs text-red-400 font-medium">Sin stock</span>
          )}
        </div>
      </div>
    </div>
  )
}
