import { prisma } from '@/app/_lib/prisma'
import Link from 'next/link'
import { Plus, Pencil } from 'lucide-react'
import ToggleProductButton from './ToggleProductButton'

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({ orderBy: { createdAt: 'desc' } })

  const categoryLabel: Record<string, string> = { seco: 'Seco', humedo: 'Húmedo', snack: 'Snack' }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Productos</h1>
        <Link
          href="/admin/productos/nuevo"
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" /> Nuevo producto
        </Link>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr className="text-left text-gray-500">
              <th className="px-4 py-3 font-medium">Producto</th>
              <th className="px-4 py-3 font-medium">Categoría</th>
              <th className="px-4 py-3 font-medium">Precio</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {products.map((p) => (
              <tr key={p.id} className={!p.active ? 'opacity-50' : ''}>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-800">{p.name}</p>
                  {p.weight && <p className="text-gray-400 text-xs">{p.weight}</p>}
                </td>
                <td className="px-4 py-3 text-gray-600">{categoryLabel[p.category] ?? p.category}</td>
                <td className="px-4 py-3 font-medium text-orange-500">${p.price.toLocaleString('es-AR')}</td>
                <td className="px-4 py-3 text-gray-600">{p.stock}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {p.active ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Link href={`/admin/productos/${p.id}/editar`} className="p-1.5 text-gray-400 hover:text-orange-500 transition-colors">
                      <Pencil className="w-4 h-4" />
                    </Link>
                    <ToggleProductButton id={p.id} active={p.active} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && (
          <p className="text-center text-gray-400 py-10">No hay productos aún.</p>
        )}
      </div>
    </div>
  )
}
