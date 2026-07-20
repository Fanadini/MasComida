'use client'

import Link from 'next/link'
import { useCart } from '@/app/_lib/cart-context'
import { ShoppingCart, PawPrint } from 'lucide-react'

export default function Navbar() {
  const { count } = useCart()

  return (
    <header className="bg-orange-500 text-white shadow-md sticky top-0 z-50">
      <nav className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl hover:text-orange-100 transition-colors">
          <PawPrint className="w-6 h-6" />
          MascoMida
        </Link>
        <div className="flex items-center gap-6">
          <Link href="/" className="hover:text-orange-100 transition-colors hidden sm:block">
            Inicio
          </Link>
          <Link href="/productos" className="hover:text-orange-100 transition-colors hidden sm:block">
            Productos
          </Link>
          <Link href="/carrito" className="relative flex items-center gap-1 hover:text-orange-100 transition-colors">
            <ShoppingCart className="w-6 h-6" />
            {count > 0 && (
              <span className="absolute -top-2 -right-2 bg-white text-orange-500 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {count > 9 ? '9+' : count}
              </span>
            )}
            <span className="hidden sm:block">Carrito</span>
          </Link>
        </div>
      </nav>
    </header>
  )
}
