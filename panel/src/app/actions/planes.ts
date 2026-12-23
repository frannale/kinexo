'use server'

import { prisma } from '@/lib/prisma'
import { miembroParaAccion } from '@/lib/acceso'
import { redirect } from 'next/navigation'

export async function crearPlan(_prev: { error: string } | null, formData: FormData) {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return { error: acceso.error }

  const tratamiento = await prisma.tratamiento.findFirst({
    where: { id: formData.get('tratamientoId') as string, centroId: acceso.tenant.centroId },
    select: { id: true, pacienteId: true },
  })
  if (!tratamiento) return { error: 'Tratamiento no encontrado' }

  const nombre = (formData.get('nombre') as string).trim()
  if (!nombre) return { error: 'El nombre del plan es obligatorio' }

  const str = (key: string) => (formData.get(key) as string | null)?.trim() || null

  try {
    await prisma.$transaction([
      prisma.plan.updateMany({
        where: { tratamientoId: tratamiento.id, estado: 'ACTIVO' },
        data: { estado: 'ARCHIVADO', motivoCambio: 'Reemplazado por nuevo plan' },
      }),
      prisma.plan.create({
        data: {
          tratamientoId: tratamiento.id,
          nombre,
          objetivo: str('objetivo'),
          frecuenciaSemanal: str('frecuenciaSemanal') ? parseInt(formData.get('frecuenciaSemanal') as string) : null,
          instrucciones: str('instrucciones'),
          recomendaciones: str('recomendaciones'),
        },
      }),
    ])
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Error al guardar el plan' }
  }

  redirect(`/pacientes/${tratamiento.pacienteId}/tratamientos/${tratamiento.id}`)
}

export async function agregarEjercicioAPlan(_prev: { error: string } | null, formData: FormData) {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return { error: acceso.error }
  const { centroId } = acceso.tenant

  const ejercicioId = formData.get('ejercicioId') as string
  if (!ejercicioId) return { error: 'Seleccioná un ejercicio' }

  const [plan, ejercicio] = await Promise.all([
    prisma.plan.findFirst({
      where: { id: formData.get('planId') as string, tratamiento: { centroId } },
      select: { id: true, tratamiento: { select: { id: true, pacienteId: true } } },
    }),
    prisma.ejercicio.findFirst({
      where: { id: ejercicioId, activo: true, OR: [{ centroId }, { centroId: null }] },
      select: { id: true },
    }),
  ])
  if (!plan) return { error: 'Plan no encontrado' }
  if (!ejercicio) return { error: 'Ejercicio no encontrado' }

  const diasSemana = formData.getAll('diasSemana') as string[]
  const int = (key: string) => (formData.get(key) as string) ? parseInt(formData.get(key) as string) : null

  try {
    const agg = await prisma.planEjercicio.aggregate({
      where: { planId: plan.id },
      _max: { orden: true },
    })

    await prisma.planEjercicio.create({
      data: {
        planId: plan.id,
        ejercicioId: ejercicio.id,
        series: int('series'),
        repeticiones: int('repeticiones'),
        duracionSegundos: int('duracionSegundos'),
        frecuenciaSemanal: int('frecuenciaSemanal'),
        diasSemana,
        orden: (agg._max.orden ?? 0) + 1,
        instruccionesEspecificas: (formData.get('instruccionesEspecificas') as string | null)?.trim() || null,
      },
    })
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Error al agregar ejercicio' }
  }

  redirect(`/pacientes/${plan.tratamiento.pacienteId}/tratamientos/${plan.tratamiento.id}`)
}

export async function quitarEjercicioDePlan(planEjercicioId: string) {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return { error: acceso.error }

  const pe = await prisma.planEjercicio.findFirst({
    where: { id: planEjercicioId, plan: { tratamiento: { centroId: acceso.tenant.centroId } } },
    select: { id: true, plan: { select: { tratamiento: { select: { id: true, pacienteId: true } } } } },
  })
  if (!pe) return { error: 'Ejercicio no encontrado en el plan' }

  try {
    await prisma.planEjercicio.update({
      where: { id: pe.id },
      data: { activo: false },
    })
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Error al quitar ejercicio' }
  }

  redirect(`/pacientes/${pe.plan.tratamiento.pacienteId}/tratamientos/${pe.plan.tratamiento.id}`)
}
