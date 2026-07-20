import Navbar from '@/app/_components/Navbar'
import { CartProvider } from '@/app/_lib/cart-context'

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <Navbar />
      <main className="min-h-screen bg-gray-50">{children}</main>
      <footer className="bg-gray-800 text-gray-300 text-center py-6 text-sm">
        <p>© 2025 MascoMida · Alimento para tus mascotas</p>
        <p className="text-gray-500 mt-1">Envíos a domicilio · Lunes a Sábado</p>
      </footer>
    </CartProvider>
  )
}
