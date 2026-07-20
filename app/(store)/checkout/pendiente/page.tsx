import Link from 'next/link'
import { Clock } from 'lucide-react'

type SearchParams = Promise<{ orderId?: string }>

export default async function PendientePage({ searchParams }: { searchParams: SearchParams }) {
  const { orderId } = await searchParams

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <Clock className="w-16 h-16 text-orange-400 mx-auto mb-4" />
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Pedido pendiente de pago</h1>
      {orderId && <p className="text-gray-500 font-medium mb-2">Pedido #{orderId}</p>}
      <p className="text-gray-500 mb-4">
        Tu pedido fue registrado. Para completarlo por <strong>transferencia bancaria</strong>:
      </p>
      <div className="bg-orange-50 rounded-2xl p-6 text-left mb-6 space-y-2">
        <p className="font-bold text-gray-700">Datos bancarios</p>
        <p className="text-sm text-gray-600">Alias: <span className="font-mono font-medium">MASCOMIDA.PAGOS</span></p>
        <p className="text-sm text-gray-600">CBU: <span className="font-mono font-medium">0000000000000000000000</span></p>
        <p className="text-sm text-gray-600 mt-3">
          Enviá el comprobante de transferencia a{' '}
          <a href="mailto:pagos@mascomida.com.ar" className="text-orange-500 hover:underline">
            pagos@mascomida.com.ar
          </a>{' '}
          indicando tu número de pedido.
        </p>
      </div>
      <p className="text-sm text-gray-400 mb-6">
        Una vez confirmado el pago, coordinaremos la entrega a domicilio.
      </p>
      <Link href="/productos" className="inline-block bg-orange-500 text-white px-6 py-3 rounded-2xl hover:bg-orange-600 transition-colors">
        Seguir comprando
      </Link>
    </div>
  )
}
