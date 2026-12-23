import { logout } from '@/app/actions/auth'
import type { Permiso } from '@/lib/acceso'
import SidebarItem from './SidebarItem'

// SVG icons
const icons = {
  dashboard: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>
  ),
  pacientes: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  ejercicios: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>
      <line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>
    </svg>
  ),
  kinesiólogos: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  lesiones: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2v-4M9 21H5a2 2 0 0 1-2-2v-4m0 0h18"/>
    </svg>
  ),
  configuracion: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  logout: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
      <polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
}

// permiso: null → visible para todo el equipo
const navItems: { href: string; label: string; icon: React.ReactNode; permiso: Permiso | null }[] = [
  { href: '/dashboard',     label: 'Dashboard',     icon: icons.dashboard,     permiso: null },
  { href: '/pacientes',     label: 'Pacientes',     icon: icons.pacientes,     permiso: 'pacientes' },
  { href: '/ejercicios',    label: 'Ejercicios',    icon: icons.ejercicios,    permiso: 'biblioteca' },
  { href: '/lesiones',      label: 'Lesiones',      icon: icons.lesiones,      permiso: 'biblioteca' },
  { href: '/kinesiologos',  label: 'Equipo',        icon: icons.kinesiólogos,  permiso: null },
  { href: '/configuracion', label: 'Configuración', icon: icons.configuracion, permiso: 'configuracion' },
]

const rolLabel: Record<string, string> = {
  ADMIN_CENTRO:  'Administrador',
  KINESIOLOGO:   'Kinesiólogo',
  RECEPCIONISTA: 'Recepción',
}

interface SidebarProps {
  centroNombre: string
  usuarioNombre: string
  usuarioRol: string
  permisos: readonly Permiso[]
}

export default function Sidebar({ centroNombre, usuarioNombre, usuarioRol, permisos }: SidebarProps) {
  const initials = usuarioNombre
    .split(' ')
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const visibles = navItems.filter((i) => i.permiso === null || permisos.includes(i.permiso))

  return (
    <aside className="flex h-full w-64 flex-col border-r border-[#e2e8f0] bg-white">
      {/* Logo + centro */}
      <div className="flex h-16 flex-shrink-0 items-center gap-3 border-b border-[#e2e8f0] px-5">
        <span className="text-xl font-extrabold tracking-tight text-[#1a3050]">
          Kine<span className="text-[#4a9af4]">xo</span>
        </span>
        <span className="h-4 w-px bg-[#e2e8f0]" />
        <span className="truncate text-xs font-semibold text-[#64748b]">{centroNombre}</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="flex flex-col gap-0.5">
          {visibles.map((item) => (
            <SidebarItem key={item.href} href={item.href} label={item.label} icon={item.icon} />
          ))}
        </div>
      </nav>

      {/* User + logout */}
      <div className="flex-shrink-0 border-t border-[#e2e8f0] p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#eaf4ff] text-xs font-bold text-[#4a9af4]">
            {initials}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-xs font-semibold text-[#334155]">{usuarioNombre}</span>
            <span className="truncate text-[11px] text-[#94a3b8]">{rolLabel[usuarioRol] ?? usuarioRol}</span>
          </div>
        </div>

        <form action={logout}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#94a3b8] transition hover:bg-red-50 hover:text-red-500 cursor-pointer"
          >
            {icons.logout}
            Cerrar sesión
          </button>
        </form>
      </div>
    </aside>
  )
}
