'use client'

import { useState } from 'react'
import { useCart } from '@/app/_lib/cart-context'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CreditCard, Building2, ArrowRight, Loader2 } from 'lucide-react'

export default function CheckoutPage() {
  const { items, total, clear } = useCart()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<'mercadopago' | 'transferencia'>('mercadopago')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    notes: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <p className="text-gray-500">Tu carrito está vacío.</p>
        <Link href="/productos" className="text-orange-500 hover:underline mt-2 block">
          Ver productos
        </Link>
      </div>
    )
  }

  function validate() {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Ingresá tu nombre'
    if (!form.email.includes('@')) e.email = 'Email inválido'
    if (!form.phone.trim()) e.phone = 'Ingresá tu teléfono'
    if (!form.address.trim()) e.address = 'Ingresá tu dirección'
    if (!form.city.trim()) e.city = 'Ingresá tu ciudad'
    return e
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    setLoading(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: { name: form.name, email: form.email, phone: form.phone, address: form.address, city: form.city, notes: form.notes },
          items: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
          paymentMethod,
        }),
      })
      const data = await res.json()

      if (!res.ok) throw new Error(data.error ?? 'Error al crear el pedido')

      clear()

      if (paymentMethod === 'mercadopago' && data.initPoint) {
        window.location.href = data.initPoint
      } else {
        router.push(`/checkout/pendiente?orderId=${data.orderId}`)
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error inesperado')
      setLoading(false)
    }
  }

  function field(key: keyof typeof form, label: string, placeholder: string, type = 'text') {
    return (
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input
          type={type}
          value={form[key]}
          onChange={(e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setErrors((er) => ({ ...er, [key]: '' })) }}
          placeholder={placeholder}
          className={`w-full border rounded-xl px-4 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-300 ${errors[key] ? 'border-red-400' : 'border-gray-200'}`}
        />
        {errors[key] && <p className="text-xs text-red-500 mt-1">{errors[key]}</p>}
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Finalizar compra</h1>
      <form onSubmit={handleSubmit}>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Left column */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="font-bold text-gray-700 mb-4">Datos de contacto</h2>
              {field('name', 'Nombre completo', 'Juan García')}
              {field('email', 'Email', 'juan@email.com', 'email')}
              {field('phone', 'Teléfono / WhatsApp', '1112345678', 'tel')}
            </div>
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="font-bold text-gray-700 mb-4">Dirección de entrega</h2>
              {field('address', 'Calle y número', 'Av. Corrientes 1234')}
              {field('city', 'Ciudad', 'Buenos Aires')}
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Notas adicionales (opcional)</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Piso, depto, horarios de entrega..."
                  rows={3}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-300 resize-none"
                />
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="font-bold text-gray-700 mb-4">Método de pago</h2>
              <div className="space-y-3">
                <label className={`flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer transition-colors ${paymentMethod === 'mercadopago' ? 'border-orange-400 bg-orange-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <input type="radio" name="payment" value="mercadopago" checked={paymentMethod === 'mercadopago'} onChange={() => setPaymentMethod('mercadopago')} className="accent-orange-500" />
                  <CreditCard className="w-5 h-5 text-blue-500" />
                  <div>
                    <p className="font-medium text-gray-800">MercadoPago</p>
                    <p className="text-xs text-gray-400">Tarjetas, débito, crédito, Mercado Crédito</p>
                  </div>
                </label>
                <label className={`flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer transition-colors ${paymentMethod === 'transferencia' ? 'border-orange-400 bg-orange-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <input type="radio" name="payment" value="transferencia" checked={paymentMethod === 'transferencia'} onChange={() => setPaymentMethod('transferencia')} className="accent-orange-500" />
                  <Building2 className="w-5 h-5 text-green-500" />
                  <div>
                    <p className="font-medium text-gray-800">Transferencia bancaria</p>
                    <p className="text-xs text-gray-400">CBU/CVU · Enviamos datos al confirmar</p>
                  </div>
                </label>
              </div>
            </div>

            {/* Order summary */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="font-bold text-gray-700 mb-4">Tu pedido</h2>
              <div className="space-y-2 mb-4">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm text-gray-600">
                    <span>{item.name} × {item.quantity}</span>
                    <span className="font-medium">${(item.price * item.quantity).toLocaleString('es-AR')}</span>
                  </div>
                ))}
              </div>
              <div className="border-t pt-3 flex justify-between font-bold text-gray-800">
                <span>Total</span>
                <span className="text-orange-500 text-lg">${total.toLocaleString('es-AR')}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-4 rounded-2xl transition-colors"
            >
              {loading ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Procesando...</>
              ) : (
                <>{paymentMethod === 'mercadopago' ? 'Pagar con MercadoPago' : 'Confirmar pedido'} <ArrowRight className="w-5 h-5" /></>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
