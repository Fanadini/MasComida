import Link from 'next/link'
import { prisma } from '@/app/_lib/prisma'
import ProductCard from '@/app/_components/ProductCard'
import { ArrowRight, Truck, Shield, Star } from 'lucide-react'

export default async function HomePage() {
  const featured = await prisma.product.findMany({
    where: { active: true },
    take: 4,
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-orange-500 to-orange-600 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4">
            El mejor alimento para tu mascota 🐾
          </h1>
          <p className="text-orange-100 text-lg mb-8 max-w-2xl mx-auto">
            Alimentos secos, húmedos y snacks premium con envío a domicilio. Tu mascota lo merece.
          </p>
          <Link
            href="/productos"
            className="inline-flex items-center gap-2 bg-white text-orange-500 font-bold px-8 py-3 rounded-2xl hover:bg-orange-50 transition-colors shadow-lg"
          >
            Ver productos <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-white py-10 border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
          <div className="flex flex-col items-center gap-2">
            <Truck className="w-8 h-8 text-orange-400" />
            <h3 className="font-semibold text-gray-700">Envío a domicilio</h3>
            <p className="text-sm text-gray-400">Recibís tu pedido sin salir de casa</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Star className="w-8 h-8 text-orange-400" />
            <h3 className="font-semibold text-gray-700">Productos premium</h3>
            <p className="text-sm text-gray-400">Las mejores marcas seleccionadas</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Shield className="w-8 h-8 text-orange-400" />
            <h3 className="font-semibold text-gray-700">Pago seguro</h3>
            <p className="text-sm text-gray-400">MercadoPago y transferencia bancaria</p>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 px-4 max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Categorías</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { href: '/productos?category=seco', label: 'Alimento Seco', emoji: '🥣', desc: 'Croquetas y pellets' },
            { href: '/productos?category=humedo', label: 'Alimento Húmedo', emoji: '🥫', desc: 'Latas y sobres' },
            { href: '/productos?category=snack', label: 'Snacks y Premios', emoji: '🦴', desc: 'Golosinas y palitos' },
          ].map((cat) => (
            <Link
              key={cat.href}
              href={cat.href}
              className="bg-white rounded-2xl p-6 border border-gray-100 hover:border-orange-300 hover:shadow-md transition-all group text-center"
            >
              <div className="text-4xl mb-3">{cat.emoji}</div>
              <h3 className="font-bold text-gray-800 group-hover:text-orange-500 transition-colors">{cat.label}</h3>
              <p className="text-sm text-gray-400 mt-1">{cat.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="py-8 px-4 max-w-6xl mx-auto pb-16">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Últimos productos</h2>
            <Link href="/productos" className="text-orange-500 hover:underline text-sm flex items-center gap-1">
              Ver todos <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
