import { prisma } from '@/app/_lib/prisma'
import Link from 'next/link'
import { Package, ShoppingBag, DollarSign, Clock } from 'lucide-react'

export default async function AdminDashboard() {
  const [totalOrders, pendingOrders, totalProducts, recentOrders] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: 'pendiente' } }),
    prisma.product.count({ where: { active: true } }),
    prisma.order.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { items: true } }),
  ])

  const revenue = await prisma.order.aggregate({ _sum: { total: true }, where: { paymentStatus: 'aprobado' } })

  const statusColors: Record<string, string> = {
    pendiente: 'bg-yellow-100 text-yellow-700',
    confirmado: 'bg-blue-100 text-blue-700',
    en_camino: 'bg-purple-100 text-purple-700',
    entregado: 'bg-green-100 text-green-700',
    cancelado: 'bg-red-100 text-red-700',
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Pedidos totales', value: totalOrders, icon: ShoppingBag, color: 'text-blue-500' },
          { label: 'Pedidos pendientes', value: pendingOrders, icon: Clock, color: 'text-yellow-500' },
          { label: 'Productos activos', value: totalProducts, icon: Package, color: 'text-orange-500' },
          { label: 'Ingresos confirmados', value: `$${(revenue._sum.total ?? 0).toLocaleString('es-AR')}`, icon: DollarSign, color: 'text-green-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-2">
              <Icon className={`w-5 h-5 ${color}`} />
              <p className="text-sm text-gray-500">{label}</p>
            </div>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-700">Últimos pedidos</h2>
          <Link href="/admin/pedidos" className="text-sm text-orange-500 hover:underline">Ver todos</Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-gray-400 text-sm">Todavía no hay pedidos.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b">
                  <th className="pb-2 font-medium">#</th>
                  <th className="pb-2 font-medium">Cliente</th>
                  <th className="pb-2 font-medium">Total</th>
                  <th className="pb-2 font-medium">Estado</th>
                  <th className="pb-2 font-medium">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-2 text-gray-500">#{order.id}</td>
                    <td className="py-2 font-medium text-gray-800">{order.customerName}</td>
                    <td className="py-2 text-gray-700">${order.total.toLocaleString('es-AR')}</td>
                    <td className="py-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="py-2 text-gray-400">
                      {new Date(order.createdAt).toLocaleDateString('es-AR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
