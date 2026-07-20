import { prisma } from '@/app/_lib/prisma'
import { signAdminToken } from '@/app/_lib/auth'
import { compare } from 'bcryptjs'
import { cookies } from 'next/headers'

export async function POST(request: Request) {
  const { email, password } = await request.json()

  const admin = await prisma.admin.findUnique({ where: { email } })
  if (!admin) return Response.json({ error: 'Credenciales inválidas' }, { status: 401 })

  const valid = await compare(password, admin.passwordHash)
  if (!valid) return Response.json({ error: 'Credenciales inválidas' }, { status: 401 })

  const token = await signAdminToken(admin.id)
  const cookieStore = await cookies()
  cookieStore.set('admin_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 8,
    path: '/',
  })

  return Response.json({ ok: true })
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete('admin_token')
  return Response.json({ ok: true })
}
