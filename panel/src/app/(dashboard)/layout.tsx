import { prisma } from '@/lib/prisma'
import { permisosDe, puede, requireMiembro } from '@/lib/acceso'
import Sidebar from '@/components/layout/Sidebar'
import NotificationsBell from '@/components/layout/NotificationsBell'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Solo miembros del equipo de este centro. Cada página repite el chequeo
  // (layout y página se renderizan en paralelo), esto cubre el menú y la campanita.
  const { usuario, tenant } = await requireMiembro()
  const veAlertas = puede(usuario.rol, 'clinico')

  const unreadCount = veAlertas
    ? await prisma.alerta.count({ where: { centroId: tenant.centroId, leida: false } })
    : 0

  return (
    <div className="flex h-full">
      <Sidebar
        centroNombre={tenant.centroNombre}
        usuarioNombre={`${usuario.nombre} ${usuario.apellido}`}
        usuarioRol={usuario.rol}
        permisos={permisosDe(usuario.rol)}
      />

      {/* Main */}
      <div className="relative flex flex-1 flex-col overflow-hidden">
        {veAlertas && (
          <div className="absolute right-8 top-3.5 z-40">
            <NotificationsBell initialCount={unreadCount} />
          </div>
        )}
        {children}
      </div>
    </div>
  )
}
