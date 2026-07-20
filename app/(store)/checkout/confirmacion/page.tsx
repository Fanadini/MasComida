import Link from 'next/link'
import { CheckCircle, XCircle } from 'lucide-react'

type SearchParams = Promise<{ orderId?: string; status?: string }>

export default async function ConfirmacionPage({ searchParams }: { searchParams: SearchParams }) {
  const { orderId, status } = await searchParams
  const isFailure = status === 'failure'

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      {isFailure ? (
        <>
          <XCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-800 mb-2">El pago no se completó</h1>
          <p className="text-gray-500 mb-6">
            Hubo un problema con el pago. Podés intentarlo de nuevo o elegir transferencia bancaria.
          </p>
          <Link href="/checkout" className="inline-block bg-orange-500 text-white px-6 py-3 rounded-2xl hover:bg-orange-600 transition-colors">
            Volver al checkout
          </Link>
        </>
      ) : (
        <>
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-800 mb-2">¡Pedido confirmado!</h1>
          <p className="text-gray-500 mb-2">
            Tu pago fue aprobado. {orderId && <span className="font-medium">Pedido #{orderId}</span>}
          </p>
          <p className="text-gray-400 text-sm mb-6">
            Te contactaremos pronto para coordinar la entrega a domicilio.
          </p>
          <Link href="/productos" className="inline-block bg-orange-500 text-white px-6 py-3 rounded-2xl hover:bg-orange-600 transition-colors">
            Seguir comprando
          </Link>
        </>
      )}
    </div>
  )
}
