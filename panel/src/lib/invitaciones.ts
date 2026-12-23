import { createHash, randomBytes } from 'node:crypto'
import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

export const DIAS_VALIDEZ_INVITACION = 7

// El link lleva un token aleatorio; en la base solo se guarda su hash,
// así que una copia de la base no alcanza para usar invitaciones pendientes.
export function nuevoToken() {
  const token = randomBytes(32).toString('base64url')
  return { token, tokenHash: hashToken(token) }
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export function vencimientoInvitacion() {
  return new Date(Date.now() + DIAS_VALIDEZ_INVITACION * 24 * 60 * 60 * 1000)
}

// El link usa el mismo subdominio desde el que se generó, así el invitado cae
// directo en su centro (especificación, 34: no tiene que buscarlo).
export async function urlInvitacion(token: string) {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? ''
  const proto = h.get('x-forwarded-proto') ?? (host.includes('localhost') ? 'http' : 'https')
  return `${proto}://${host}/invitacion/${token}`
}

// Busca una invitación usable en el centro del subdominio actual.
export async function buscarInvitacionVigente(token: string, centroId: string) {
  return prisma.invitacion.findFirst({
    where: {
      tokenHash: hashToken(token),
      centroId,
      usadaEn: null,
      revocada: false,
      expiraEn: { gt: new Date() },
    },
    select: {
      id: true,
      tipo: true,
      rol: true,
      email: true,
      paciente: { select: { id: true, nombre: true, apellido: true, email: true, supabaseAuthId: true } },
    },
  })
}
