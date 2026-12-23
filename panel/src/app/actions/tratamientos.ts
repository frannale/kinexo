'use server'

import { prisma } from '@/lib/prisma'
import { miembroParaAccion } from '@/lib/acceso'
import { redirect } from 'next/navigation'

export async function crearTratamiento(_prev: { error: string } | null, formData: FormData) {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return { error: acceso.error }
  const { centroId } = acceso.tenant

  const nombre = (formData.get('nombre') as string).trim()
  const kinesiologoId = formData.get('kinesiologoId') as string

  if (!nombre) return { error: 'El nombre es obligatorio' }
  if (!kinesiologoId) return { error: 'Seleccioná un kinesiólogo responsable' }

  const lesionIdsPedidos = formData.getAll('lesionIds') as string[]

  // Todo lo que llega del formulario tiene que ser de este centro.
  const [paciente, kinesiologo, lesiones] = await Promise.all([
    prisma.paciente.findFirst({
      where: { id: formData.get('pacienteId') as string, centroId },
      select: { id: true },
    }),
    prisma.usuario.findFirst({
      where: { id: kinesiologoId, centroId, activo: true },
      select: { id: true },
    }),
    lesionIdsPedidos.length > 0
      ? prisma.lesion.findMany({
          where: { id: { in: lesionIdsPedidos }, OR: [{ centroId }, { centroId: null }] },
          select: { id: true },
        })
      : Promise.resolve([]),
  ])
  if (!paciente) return { error: 'Paciente no encontrado' }
  if (!kinesiologo) return { error: 'El kinesiólogo elegido no es de este centro' }

  const str = (key: string) => (formData.get(key) as string | null)?.trim() || null

  let tratamientoId: string
  try {
    const t = await prisma.tratamiento.create({
      data: {
        centroId,
        pacienteId: paciente.id,
        kinesiologoId: kinesiologo.id,
        nombre,
        motivoConsulta: str('motivoConsulta'),
        diagnostico: str('diagnostico'),
        zonaCorporal: str('zonaCorporal'),
        fechaFinEstimada: str('fechaFinEstimada') ? new Date(formData.get('fechaFinEstimada') as string) : null,
        observaciones: str('observaciones'),
        lesiones: lesiones.length > 0
          ? { connect: lesiones.map(({ id }) => ({ id })) }
          : undefined,
      },
    })
    tratamientoId = t.id
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Error al guardar' }
  }

  redirect(`/pacientes/${paciente.id}/tratamientos/${tratamientoId}`)
}
