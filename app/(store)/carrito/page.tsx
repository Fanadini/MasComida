'use client'

import { useCart } from '@/app/_lib/cart-context'
import Link from 'next/link'
import Image from 'next/image'
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react'

export default function CartPage() {
  const { items, remove, updateQty, total } = useCart()

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <ShoppingBag className="w-16 h-16 text-gray-200 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-700 mb-2">Tu carrito está vacío</h1>
        <p className="text-gray-400 mb-6">¡Agregá algunos productos para tus mascotas!</p>
        <Link
          href="/productos"
          className="inline-flex items-center gap-2 bg-orange-500 text-white px-6 py-3 rounded-2xl hover:bg-orange-600 transition-colors"
        >
          Ver productos <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Tu carrito</h1>
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-6">
        {items.map((item, i) => (
          <div
            key={item.id}
            className={`flex items-center gap-4 p-4 ${i < items.length - 1 ? 'border-b border-gray-100' : ''}`}
          >
            <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-orange-50 flex items-center justify-center flex-shrink-0">
              {item.imageUrl ? (
                <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="64px" />
              ) : (
                <span className="text-2xl">🐾</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-800 truncate">{item.name}</p>
              {item.weight && <p className="text-sm text-gray-400">{item.weight}</p>}
              <p className="text-orange-500 font-bold">${item.price.toLocaleString('es-AR')}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateQty(item.id, item.quantity - 1)}
                className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-6 text-center font-semibold">{item.quantity}</span>
              <button
                onClick={() => updateQty(item.id, item.quantity + 1)}
                className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <div className="text-right min-w-[80px]">
              <p className="font-bold text-gray-800">${(item.price * item.quantity).toLocaleString('es-AR')}</p>
            </div>
            <button
              onClick={() => remove(item.id)}
              className="p-2 text-gray-300 hover:text-red-400 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-6">
        <div className="flex justify-between items-center text-lg mb-2">
          <span className="text-gray-600">Subtotal ({items.length} {items.length === 1 ? 'producto' : 'productos'})</span>
          <span className="font-bold text-gray-800">${total.toLocaleString('es-AR')}</span>
        </div>
        <p className="text-sm text-gray-400 mb-6">El costo de envío se coordina al confirmar el pedido.</p>
        <Link
          href="/checkout"
          className="flex items-center justify-center gap-2 w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-2xl transition-colors"
        >
          Continuar con la compra <ArrowRight className="w-5 h-5" />
        </Link>
        <Link href="/productos" className="block text-center text-sm text-gray-400 hover:text-gray-600 mt-3">
          ← Seguir comprando
        </Link>
      </div>
    </div>
  )
}
