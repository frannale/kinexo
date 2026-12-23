'use server'

import { prisma } from '@/lib/prisma'
import { miembroParaAccion } from '@/lib/acceso'
import { revalidatePath } from 'next/cache'

export async function getAlertasNoLeidas() {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return []

  return prisma.alerta.findMany({
    where: { centroId: acceso.tenant.centroId, leida: false },
    orderBy: { creadoEn: 'desc' },
    take: 30,
    select: {
      id: true,
      tipo: true,
      descripcion: true,
      leida: true,
      resuelta: true,
      creadoEn: true,
      paciente:    { select: { id: true, nombre: true, apellido: true } },
      tratamiento: { select: { id: true, nombre: true } },
    },
  })
}

export async function marcarAlertaLeida(id: string) {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return

  await prisma.alerta.updateMany({
    where: { id, centroId: acceso.tenant.centroId },
    data: { leida: true },
  })
  revalidatePath('/', 'layout')
}

export async function marcarTodasLeidas() {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return

  await prisma.alerta.updateMany({
    where: { centroId: acceso.tenant.centroId, leida: false },
    data: { leida: true },
  })
  revalidatePath('/', 'layout')
}
