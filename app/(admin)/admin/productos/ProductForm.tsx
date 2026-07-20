'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

type Product = {
  id?: number
  name: string
  description: string
  price: number
  category: string
  animalType: string
  weight: string
  stock: number
  imageUrl: string
  active: boolean
}

const empty: Product = { name: '', description: '', price: 0, category: 'seco', animalType: 'perro', weight: '', stock: 0, imageUrl: '', active: true }

export default function ProductForm({ initial }: { initial?: Product }) {
  const router = useRouter()
  const [form, setForm] = useState<Product>(initial ?? empty)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function set(key: keyof Product, value: string | number | boolean) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const url = form.id ? `/api/admin/products/${form.id}` : '/api/admin/products'
      const method = form.id ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error')
      router.push('/admin/productos')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 max-w-2xl space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del producto *</label>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} required
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-300" placeholder="Royal Canin Adult 15kg" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Descripción *</label>
          <textarea value={form.description} onChange={(e) => set('description', e.target.value)} required rows={3}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-300 resize-none" placeholder="Alimento completo para perros adultos..." />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Precio (ARS) *</label>
          <input type="number" value={form.price} onChange={(e) => set('price', Number(e.target.value))} required min={0}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-300" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Stock *</label>
          <input type="number" value={form.stock} onChange={(e) => set('stock', Number(e.target.value))} required min={0}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-300" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Categoría *</label>
          <select value={form.category} onChange={(e) => set('category', e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white">
            <option value="seco">Alimento Seco</option>
            <option value="humedo">Alimento Húmedo</option>
            <option value="snack">Snacks y Premios</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Para *</label>
          <select value={form.animalType} onChange={(e) => set('animalType', e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white">
            <option value="perro">Perros</option>
            <option value="gato">Gatos</option>
            <option value="ambos">Perros y Gatos</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Peso / Presentación</label>
          <input value={form.weight} onChange={(e) => set('weight', e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-300" placeholder="15kg, 400g, Pack x6..." />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">URL de imagen</label>
          <input value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-300" placeholder="https://..." />
        </div>
        <div className="sm:col-span-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} className="accent-orange-500 w-4 h-4" />
            <span className="text-sm font-medium text-gray-700">Producto activo (visible en la tienda)</span>
          </label>
        </div>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-xl font-medium transition-colors disabled:opacity-60">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {form.id ? 'Guardar cambios' : 'Crear producto'}
        </button>
        <button type="button" onClick={() => router.push('/admin/productos')}
          className="px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
          Cancelar
        </button>
      </div>
    </form>
  )
}
