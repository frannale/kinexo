'use server'

import { prisma } from '@/lib/prisma'
import { miembroParaAccion } from '@/lib/acceso'
import { redirect } from 'next/navigation'

export async function crearEvaluacion(_prev: { error: string } | null, formData: FormData) {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return { error: acceso.error }
  const { usuario, tenant } = acceso

  const tratamiento = await prisma.tratamiento.findFirst({
    where: { id: formData.get('tratamientoId') as string, centroId: tenant.centroId },
    select: { id: true, pacienteId: true },
  })
  if (!tratamiento) return { error: 'Tratamiento no encontrado' }

  const nivelDolorRaw = formData.get('nivelDolor') as string
  const str = (key: string) => (formData.get(key) as string | null)?.trim() || null

  try {
    await prisma.evaluacion.create({
      data: {
        tratamientoId: tratamiento.id,
        kinesiologoId: usuario.id,
        nivelDolor:    nivelDolorRaw ? parseInt(nivelDolorRaw) : null,
        zonaCorporal:  str('zonaCorporal'),
        diagnostico:   str('diagnostico'),
        antecedentes:  str('antecedentes'),
        sintomas:      str('sintomas'),
        movilidad:     str('movilidad'),
        fuerza:        str('fuerza'),
        funcionalidad: str('funcionalidad'),
        limitaciones:  str('limitaciones'),
        observacionesProfesional: str('observacionesProfesional'),
      },
    })
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Error al guardar' }
  }

  redirect(`/pacientes/${tratamiento.pacienteId}/tratamientos/${tratamiento.id}`)
}
