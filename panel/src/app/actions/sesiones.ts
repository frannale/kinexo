'use server'

import { prisma } from '@/lib/prisma'
import { getSesionCentro } from '@/lib/acceso'

type NivelDificultadPercibida = 'FACIL' | 'ADECUADO' | 'DIFICIL'

interface RegistroInput {
  planEjercicioId: string
  completado: boolean
  nivelDolor: number | null
  dificultadPercibida: NivelDificultadPercibida | null
}

const DIFICULTADES: readonly string[] = ['FACIL', 'ADECUADO', 'DIFICIL']

// El paciente sale de la sesión iniciada, nunca de lo que manda el navegador.
export async function guardarSesion(
  planId: string,
  registros: RegistroInput[]
): Promise<{ ok: true } | { error: string }> {
  const { paciente, tenant } = await getSesionCentro()
  if (!paciente || !tenant) return { error: 'Tu sesión expiró. Volvé a iniciar sesión.' }

  // El plan tiene que ser uno activo de un tratamiento activo de este paciente.
  const plan = await prisma.plan.findFirst({
    where: {
      id: planId,
      estado: 'ACTIVO',
      tratamiento: { pacienteId: paciente.id, centroId: tenant.centroId, estado: 'ACTIVO' },
    },
    select: { id: true, planEjercicios: { where: { activo: true }, select: { id: true } } },
  })
  if (!plan) return { error: 'Este plan ya no está activo. Recargá la página.' }

  const delPlan = new Set(plan.planEjercicios.map((pe) => pe.id))
  const validos = registros.filter((r) => delPlan.has(r.planEjercicioId))
  if (validos.length === 0) return { error: 'No hay ejercicios para guardar.' }

  try {
    await prisma.$transaction(async (tx) => {
      const sesion = await tx.sesionPaciente.create({
        data: { pacienteId: paciente.id, planId: plan.id, fecha: new Date() },
      })

      await tx.registroEjercicio.createMany({
        data: validos.map((r) => ({
          sesionId: sesion.id,
          planEjercicioId: r.planEjercicioId,
          completado: Boolean(r.completado),
          nivelDolor:
            typeof r.nivelDolor === 'number' && r.nivelDolor >= 0 && r.nivelDolor <= 10
              ? Math.round(r.nivelDolor)
              : null,
          dificultadPercibida:
            r.dificultadPercibida && DIFICULTADES.includes(r.dificultadPercibida)
              ? r.dificultadPercibida
              : undefined,
        })),
      })
    })
  } catch {
    return { error: 'No pudimos guardar la sesión. Probá de nuevo.' }
  }

  return { ok: true }
}
