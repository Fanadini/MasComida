import { prisma } from '@/app/_lib/prisma'
import { notFound } from 'next/navigation'
import OrderStatusForm from './OrderStatusForm'

type Params = Promise<{ id: string }>

export default async function OrderDetailPage({ params }: { params: Params }) {
  const { id } = await params
  const order = await prisma.order.findUnique({
    where: { id: Number(id) },
    include: { items: { include: { product: true } } },
  })
  if (!order) notFound()

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Pedido #{order.id}</h1>

      <div className="grid gap-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-bold text-gray-700 mb-3">Datos del cliente</h2>
          <div className="space-y-1 text-sm text-gray-600">
            <p><span className="font-medium">Nombre:</span> {order.customerName}</p>
            <p><span className="font-medium">Email:</span> {order.email}</p>
            <p><span className="font-medium">Teléfono:</span> {order.phone}</p>
            <p><span className="font-medium">Dirección:</span> {order.address}, {order.city}</p>
            {order.notes && <p><span className="font-medium">Notas:</span> {order.notes}</p>}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-bold text-gray-700 mb-3">Productos</h2>
          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-gray-700">{item.product.name} × {item.quantity}</span>
                <span className="font-medium">${(item.price * item.quantity).toLocaleString('es-AR')}</span>
              </div>
            ))}
            <div className="border-t pt-2 flex justify-between font-bold text-gray-800">
              <span>Total</span>
              <span className="text-orange-500">${order.total.toLocaleString('es-AR')}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-bold text-gray-700 mb-4">Actualizar estado</h2>
          <OrderStatusForm order={{ id: order.id, status: order.status, paymentStatus: order.paymentStatus }} />
        </div>
      </div>
    </div>
  )
}
