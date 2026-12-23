import { logout } from '@/app/actions/auth'
import { getSesionCentro } from '@/lib/acceso'
import AuthShell from '../AuthShell'

export const metadata = { title: 'Sin acceso — Kinexo' }

// Cuenta válida, pero que no pertenece al centro de este subdominio.
export default async function SinAccesoPage() {
  const { email, tenant } = await getSesionCentro()

  return (
    <AuthShell subtitulo={tenant?.centroNombre ?? 'Kinexo'}>
      <div className="flex flex-col gap-4 text-center">
        <p className="font-bold text-[#1a3050]">Tu cuenta no tiene acceso a este centro</p>
        <p className="text-sm text-[#64748b]">
          {email ? <>Ingresaste como <strong>{email}</strong>. </> : null}
          Si trabajás o te atendés acá, pedile al centro un link de invitación.
        </p>
        <form action={logout}>
          <button
            type="submit"
            className="w-full cursor-pointer rounded-xl border border-[#e2e8f0] py-3 text-sm font-bold text-[#334155] transition hover:bg-[#f8fbff]"
          >
            Ingresar con otra cuenta
          </button>
        </form>
      </div>
    </AuthShell>
  )
}
