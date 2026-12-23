import { prisma } from '@/lib/prisma'
import { puede, requireMiembro } from '@/lib/acceso'
import Header from '@/components/layout/Header'
import { InvitarMiembroForm, RevocarInvitacionButton } from './InvitarMiembro'

const rolLabel: Record<string, string> = {
  ADMIN_CENTRO:   'Admin',
  KINESIOLOGO:    'Kinesiólogo',
  RECEPCIONISTA:  'Recepcionista',
}

const rolStyle: Record<string, string> = {
  ADMIN_CENTRO:  'bg-purple-50 text-purple-600 border-purple-100',
  KINESIOLOGO:   'bg-blue-50   text-blue-600   border-blue-100',
  RECEPCIONISTA: 'bg-slate-50  text-slate-500  border-slate-100',
}

export default async function KinesiologosPage() {
  const { usuario, tenant } = await requireMiembro()
  const gestiona = puede(usuario.rol, 'equipo')

  const [usuarios, pendientes] = await Promise.all([
    prisma.usuario.findMany({
      where: { centroId: tenant.centroId, activo: true },
      orderBy: { apellido: 'asc' },
    }),
    gestiona
      ? prisma.invitacion.findMany({
          where: {
            centroId: tenant.centroId,
            tipo: 'EQUIPO',
            usadaEn: null,
            revocada: false,
            expiraEn: { gt: new Date() },
          },
          orderBy: { creadoEn: 'desc' },
          select: { id: true, rol: true, email: true, expiraEn: true },
        })
      : Promise.resolve([]),
  ])

  return (
    <>
      <Header
        title="Equipo"
        subtitle={`${usuarios.length} miembro${usuarios.length !== 1 ? 's' : ''} del centro`}
      />

      <main className="flex-1 overflow-y-auto bg-[#f6fbff] p-8">
        {gestiona && (
          <div className="mb-6 flex flex-col items-end gap-4">
            <InvitarMiembroForm />

            {pendientes.length > 0 && (
              <div className="w-full rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#64748b]">
                  Invitaciones sin usar
                </p>
                <ul className="divide-y divide-[#f1f5f9]">
                  {pendientes.map((inv) => (
                    <li key={inv.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-[#334155]">
                        {rolLabel[inv.rol ?? ''] ?? inv.rol}
                        {inv.email ? ` · ${inv.email}` : ''}
                        <span className="ml-2 text-xs text-[#94a3b8]">
                          vence el {inv.expiraEn.toLocaleDateString('es-AR')}
                        </span>
                      </span>
                      <RevocarInvitacionButton id={inv.id} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-[#e2e8f0] bg-white shadow-sm overflow-hidden">
          {usuarios.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center">
              <p className="text-sm text-[#94a3b8]">Sin miembros registrados</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e2e8f0] text-left text-xs font-bold uppercase tracking-wide text-[#64748b]">
                  <th className="px-6 py-3">Nombre</th>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Rol</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {usuarios.map((u) => {
                  const initials = `${u.nombre[0]}${u.apellido[0]}`.toUpperCase()
                  return (
                    <tr key={u.id} className="hover:bg-[#f8fbff] transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#eaf4ff] text-xs font-bold text-[#4a9af4]">
                            {initials}
                          </div>
                          <span className="font-semibold text-[#1a3050]">
                            {u.apellido}, {u.nombre}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[#64748b]">{u.email}</td>
                      <td className="px-6 py-4">
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${rolStyle[u.rol] ?? ''}`}>
                          {rolLabel[u.rol] ?? u.rol}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </>
  )
}
