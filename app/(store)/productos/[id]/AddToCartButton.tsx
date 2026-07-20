'use client'

import { useState } from 'react'
import { useCart } from '@/app/_lib/cart-context'
import { ShoppingCart, Plus, Minus } from 'lucide-react'

type Product = {
  id: number
  name: string
  price: number
  imageUrl: string | null
  weight: string | null
}

export default function AddToCartButton({ product }: { product: Product }) {
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const { add } = useCart()

  function handleAdd() {
    add({ id: product.id, name: product.name, price: product.price, quantity: qty, imageUrl: product.imageUrl, weight: product.weight })
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
        >
          <Minus className="w-4 h-4" />
        </button>
        <span className="w-8 text-center font-semibold text-gray-800">{qty}</span>
        <button
          onClick={() => setQty((q) => q + 1)}
          className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
      <button
        onClick={handleAdd}
        className={`flex items-center justify-center gap-2 py-3 px-6 rounded-2xl font-semibold transition-all ${
          added
            ? 'bg-green-500 text-white'
            : 'bg-orange-500 hover:bg-orange-600 text-white'
        }`}
      >
        <ShoppingCart className="w-5 h-5" />
        {added ? '¡Agregado!' : 'Agregar al carrito'}
      </button>
    </div>
  )
}
