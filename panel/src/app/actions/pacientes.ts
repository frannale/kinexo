'use server'

import { prisma } from '@/lib/prisma'
import { miembroParaAccion } from '@/lib/acceso'
import { redirect } from 'next/navigation'

export async function crearPaciente(_prev: { error: string } | null, formData: FormData) {
  const acceso = await miembroParaAccion('pacientes')
  if (!acceso.ok) return { error: acceso.error }
  const { tenant } = acceso

  const nombre = (formData.get('nombre') as string).trim()
  const apellido = (formData.get('apellido') as string).trim()

  if (!nombre || !apellido) return { error: 'Nombre y apellido son obligatorios' }

  const email = (formData.get('email') as string).trim() || null
  const telefono = (formData.get('telefono') as string).trim() || null
  const documento = (formData.get('documento') as string).trim() || null
  const fechaRaw = formData.get('fechaNacimiento') as string
  const informacionRelevante = (formData.get('informacionRelevante') as string).trim() || null

  let pacienteId: string
  try {
    const paciente = await prisma.paciente.create({
      data: {
        centroId: tenant.centroId,
        nombre,
        apellido,
        email,
        telefono,
        documento,
        fechaNacimiento: fechaRaw ? new Date(fechaRaw) : null,
        informacionRelevante,
      },
    })
    pacienteId = paciente.id
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Error al guardar'
    if (msg.includes('unique')) return { error: 'Ya existe un paciente con ese documento' }
    return { error: msg }
  }

  redirect(`/pacientes/${pacienteId}`)
}
