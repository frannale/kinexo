import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getTenant, type TenantInfo } from '@/lib/tenant'
import { prisma } from '@/lib/prisma'
import type { RolUsuario } from '@/generated/prisma/client'

// ─────────────────────────────────────────────
// Permisos por rol
//
// clinico       → tratamientos, evaluaciones, objetivos, planes, alertas
// pacientes     → listado, alta y datos de contacto de pacientes, invitarlos
// biblioteca    → ejercicios y lesiones propias del centro
// equipo        → invitar y dar de baja miembros del equipo
// configuracion → datos del centro
// ─────────────────────────────────────────────

export type Permiso = 'clinico' | 'pacientes' | 'biblioteca' | 'equipo' | 'configuracion'

const PERMISOS: Record<RolUsuario, readonly Permiso[]> = {
  ADMIN_CENTRO:  ['clinico', 'pacientes', 'biblioteca', 'equipo', 'configuracion'],
  KINESIOLOGO:   ['clinico', 'pacientes', 'biblioteca'],
  // Tareas administrativas, sin información clínica (especificación, 5.4).
  RECEPCIONISTA: ['pacientes'],
}

export function puede(rol: RolUsuario, permiso: Permiso): boolean {
  return PERMISOS[rol].includes(permiso)
}

export function permisosDe(rol: RolUsuario): readonly Permiso[] {
  return PERMISOS[rol]
}

export type MiembroCentro = {
  id: string
  nombre: string
  apellido: string
  email: string
  rol: RolUsuario
}

export type PacienteSesion = {
  id: string
  nombre: string
  apellido: string
}

type SesionCentro = {
  authUserId: string | null
  email: string | null
  tenant: TenantInfo | null
  usuario: MiembroCentro | null
  paciente: PacienteSesion | null
}

// Quién está usando el sistema en este centro. Se resuelve una vez por request.
// Estar logueado no alcanza: la cuenta tiene que pertenecer al centro del subdominio.
export const getSesionCentro = cache(async (): Promise<SesionCentro> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const tenant = await getTenant()

  if (!user || !tenant) {
    return { authUserId: user?.id ?? null, email: user?.email ?? null, tenant, usuario: null, paciente: null }
  }

  const [usuario, paciente] = await Promise.all([
    prisma.usuario.findFirst({
      where: { supabaseAuthId: user.id, centroId: tenant.centroId, activo: true },
      select: { id: true, nombre: true, apellido: true, email: true, rol: true },
    }),
    prisma.paciente.findFirst({
      where: { supabaseAuthId: user.id, centroId: tenant.centroId, activo: true },
      select: { id: true, nombre: true, apellido: true },
    }),
  ])

  return { authUserId: user.id, email: user.email ?? null, tenant, usuario, paciente }
})

// ── Para páginas ────────────────────────────────────────────────────────────

// Exige un miembro del equipo del centro. Si falta el permiso, vuelve al inicio.
export async function requireMiembro(permiso?: Permiso) {
  const s = await getSesionCentro()

  if (!s.authUserId) redirect('/login')
  if (!s.tenant) redirect('/login')
  if (!s.usuario) redirect(s.paciente ? '/mi-plan' : '/sin-acceso')
  if (permiso && !puede(s.usuario.rol, permiso)) redirect('/dashboard')

  return { usuario: s.usuario, tenant: s.tenant }
}

// Exige un paciente del centro con cuenta propia.
export async function requirePaciente() {
  const s = await getSesionCentro()

  if (!s.authUserId || !s.tenant) redirect('/login')
  if (!s.paciente) redirect(s.usuario ? '/dashboard' : '/sin-acceso')

  return { paciente: s.paciente, tenant: s.tenant }
}

// ── Para server actions ─────────────────────────────────────────────────────
// No redirigen: devuelven un error que el formulario puede mostrar.

type ResultadoAcceso =
  | { ok: true; usuario: MiembroCentro; tenant: TenantInfo }
  | { ok: false; error: string }

export async function miembroParaAccion(permiso: Permiso): Promise<ResultadoAcceso> {
  const s = await getSesionCentro()

  if (!s.authUserId) return { ok: false, error: 'Tu sesión expiró. Volvé a iniciar sesión.' }
  if (!s.tenant || !s.usuario) return { ok: false, error: 'No tenés acceso a este centro.' }
  if (!puede(s.usuario.rol, permiso)) return { ok: false, error: 'Tu rol no tiene permiso para hacer esto.' }

  return { ok: true, usuario: s.usuario, tenant: s.tenant }
}
