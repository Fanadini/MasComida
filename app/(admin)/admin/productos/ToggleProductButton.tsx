'use client'

import { useRouter } from 'next/navigation'
import { EyeOff, Eye } from 'lucide-react'

export default function ToggleProductButton({ id, active }: { id: number; active: boolean }) {
  const router = useRouter()

  async function toggle() {
    await fetch(`/api/admin/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !active }),
    })
    router.refresh()
  }

  return (
    <button onClick={toggle} className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors" title={active ? 'Desactivar' : 'Activar'}>
      {active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  )
}
