import type { Metadata } from 'next'
import { requirePaciente } from '@/lib/acceso'
import PlanDelPaciente from './PlanDelPaciente'

export const metadata: Metadata = {
  title: 'Kinexo — Mi sesión',
  manifest: '/api/manifest',
  appleWebApp: {
    capable: true,
    title: 'Kinexo',
    statusBarStyle: 'default',
  },
}

export default async function MiPlanPage() {
  // Solo el propio paciente, con su cuenta, ve su plan.
  const { paciente, tenant } = await requirePaciente()
  return <PlanDelPaciente pacienteId={paciente.id} centroId={tenant.centroId} />
}
