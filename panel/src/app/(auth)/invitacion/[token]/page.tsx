import Link from 'next/link'
import { getTenant } from '@/lib/tenant'
import { buscarInvitacionVigente } from '@/lib/invitaciones'
import AuthShell from '../../AuthShell'
import AceptarInvitacionForm from './AceptarInvitacionForm'

export const metadata = { title: 'Crear tu cuenta — Kinexo' }

const rolTexto: Record<string, string> = {
  ADMIN_CENTRO: 'administrador',
  KINESIOLOGO: 'kinesiólogo',
  RECEPCIONISTA: 'recepción',
}

export default async function InvitacionPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const tenant = await getTenant()
  const inv = tenant ? await buscarInvitacionVigente(token, tenant.centroId) : null

  if (!tenant || !inv || (inv.tipo === 'PACIENTE' && (!inv.paciente || inv.paciente.supabaseAuthId))) {
    return (
      <AuthShell subtitulo="Link de invitación">
        <div className="flex flex-col gap-4 text-center">
          <p className="font-bold text-[#1a3050]">Este link ya no es válido</p>
          <p className="text-sm text-[#64748b]">
            Puede que haya vencido, que ya se haya usado o que el centro haya generado uno nuevo.
            Pedile al centro que te mande otro.
          </p>
          <Link href="/login" className="text-sm font-semibold text-[#4a9af4] hover:underline">
            Ya tengo cuenta: ingresar
          </Link>
        </div>
      </AuthShell>
    )
  }

  const esPaciente = inv.tipo === 'PACIENTE'

  return (
    <AuthShell
      subtitulo={
        esPaciente ? (
          <>
            Hola {inv.paciente!.nombre}: <strong>{tenant.centroNombre}</strong> te invitó a seguir tu
            tratamiento desde el celular.
          </>
        ) : (
          <>
            <strong>{tenant.centroNombre}</strong> te invitó a sumarte al equipo como{' '}
            {rolTexto[inv.rol ?? 'KINESIOLOGO']}.
          </>
        )
      }
      pie="Si ya tenés una cuenta de Kinexo con ese email, ingresá tu contraseña actual."
    >
      <AceptarInvitacionForm
        token={token}
        tipo={inv.tipo}
        emailSugerido={inv.email ?? inv.paciente?.email ?? ''}
      />
    </AuthShell>
  )
}
