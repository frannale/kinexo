import { requireMiembro } from '@/lib/acceso'
import PlanDelPaciente from '../../mi-plan/PlanDelPaciente'

export const metadata = { title: 'Kinexo — Vista previa del paciente' }

// El equipo clínico ve la pantalla del paciente, sin poder registrar nada.
export default async function VistaPreviaPage({
  params,
}: {
  params: Promise<{ pacienteId: string }>
}) {
  const { pacienteId } = await params
  const { tenant } = await requireMiembro('clinico')

  return (
    <>
      <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
        Vista previa: así ve el paciente su plan de hoy. Lo que marques acá no se guarda.
      </div>
      <PlanDelPaciente pacienteId={pacienteId} centroId={tenant.centroId} vistaPrevia />
    </>
  )
}
