import { prisma } from '@/app/_lib/prisma'
import ProductCard from '@/app/_components/ProductCard'

type SearchParams = Promise<{ category?: string; animalType?: string }>

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const { category, animalType } = await searchParams

  const products = await prisma.product.findMany({
    where: {
      active: true,
      ...(category ? { category } : {}),
      ...(animalType ? { animalType } : {}),
    },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Productos</h1>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-8">
        <FilterLink href="/productos" active={!category && !animalType} label="Todos" />
        <FilterLink href="/productos?category=seco" active={category === 'seco'} label="🥣 Seco" />
        <FilterLink href="/productos?category=humedo" active={category === 'humedo'} label="🥫 Húmedo" />
        <FilterLink href="/productos?category=snack" active={category === 'snack'} label="🦴 Snacks" />
        <span className="w-px bg-gray-200 self-stretch mx-2" />
        <FilterLink href="/productos?animalType=perro" active={animalType === 'perro'} label="🐶 Perros" />
        <FilterLink href="/productos?animalType=gato" active={animalType === 'gato'} label="🐱 Gatos" />
      </div>

      {products.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-5xl mb-4">🐾</div>
          <p>No hay productos en esta categoría todavía.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}

function FilterLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <a
      href={href}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
        active
          ? 'bg-orange-500 text-white'
          : 'bg-white text-gray-600 border border-gray-200 hover:border-orange-300 hover:text-orange-500'
      }`}
    >
      {label}
    </a>
  )
}
