'use server'

import { prisma } from '@/lib/prisma'
import { miembroParaAccion } from '@/lib/acceso'
import { redirect } from 'next/navigation'

export async function crearObjetivo(_prev: { error: string } | null, formData: FormData) {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return { error: acceso.error }

  const tratamiento = await prisma.tratamiento.findFirst({
    where: { id: formData.get('tratamientoId') as string, centroId: acceso.tenant.centroId },
    select: { id: true, pacienteId: true },
  })
  if (!tratamiento) return { error: 'Tratamiento no encontrado' }

  const str = (key: string) => (formData.get(key) as string | null)?.trim() || null
  const descripcion = str('descripcion') ?? ''

  if (!descripcion) return { error: 'La descripción es obligatoria' }

  const parseNum = (key: string) => {
    const v = str(key)
    return v !== null ? parseFloat(v) : null
  }

  try {
    await prisma.objetivoTratamiento.create({
      data: {
        tratamientoId:   tratamiento.id,
        descripcion,
        indicadorNombre: str('indicadorNombre'),
        valorInicial:    parseNum('valorInicial'),
        valorActual:     parseNum('valorInicial'),
        valorObjetivo:   parseNum('valorObjetivo'),
        unidad:          str('unidad'),
      },
    })
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Error al guardar' }
  }

  redirect(`/pacientes/${tratamiento.pacienteId}/tratamientos/${tratamiento.id}`)
}

// El destino del redirect sale de la base, no de lo que manda el navegador.
export async function actualizarValorObjetivo(objetivoId: string, nuevoValor: number) {
  const acceso = await miembroParaAccion('clinico')
  if (!acceso.ok) return { error: acceso.error }

  const objetivo = await prisma.objetivoTratamiento.findFirst({
    where: { id: objetivoId, tratamiento: { centroId: acceso.tenant.centroId } },
    select: { id: true, tratamiento: { select: { id: true, pacienteId: true } } },
  })
  if (!objetivo) return { error: 'Objetivo no encontrado' }

  try {
    await prisma.objetivoTratamiento.update({
      where: { id: objetivo.id },
      data: { valorActual: nuevoValor },
    })
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Error al actualizar' }
  }

  redirect(`/pacientes/${objetivo.tratamiento.pacienteId}/tratamientos/${objetivo.tratamiento.id}`)
}
