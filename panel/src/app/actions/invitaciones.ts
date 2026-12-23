'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { miembroParaAccion } from '@/lib/acceso'
import { getTenant } from '@/lib/tenant'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  buscarInvitacionVigente,
  nuevoToken,
  urlInvitacion,
  vencimientoInvitacion,
} from '@/lib/invitaciones'
import type { RolUsuario } from '@/generated/prisma/client'

export type LinkInvitacion =
  | { ok: true; url: string; expiraEn: string }
  | { ok: false; error: string }

const ROLES: readonly RolUsuario[] = ['ADMIN_CENTRO', 'KINESIOLOGO', 'RECEPCIONISTA']

// ── Crear ───────────────────────────────────────────────────────────────────

export async function crearInvitacionPaciente(pacienteId: string): Promise<LinkInvitacion> {
  const acceso = await miembroParaAccion('pacientes')
  if (!acceso.ok) return acceso
  const { usuario, tenant } = acceso

  const paciente = await prisma.paciente.findFirst({
    where: { id: pacienteId, centroId: tenant.centroId, activo: true },
    select: { id: true, email: true, supabaseAuthId: true },
  })
  if (!paciente) return { ok: false, error: 'Paciente no encontrado' }
  if (paciente.supabaseAuthId) return { ok: false, error: 'Este paciente ya tiene su cuenta creada.' }

  const { token, tokenHash } = nuevoToken()
  const expiraEn = vencimientoInvitacion()

  // Un link vigente por paciente: generar uno nuevo invalida el anterior.
  await prisma.$transaction([
    prisma.invitacion.updateMany({
      where: { pacienteId: paciente.id, usadaEn: null, revocada: false },
      data: { revocada: true },
    }),
    prisma.invitacion.create({
      data: {
        centroId: tenant.centroId,
        tipo: 'PACIENTE',
        tokenHash,
        pacienteId: paciente.id,
        email: paciente.email,
        creadoPorId: usuario.id,
        expiraEn,
      },
    }),
  ])

  revalidatePath(`/pacientes/${paciente.id}`)
  return { ok: true, url: await urlInvitacion(token), expiraEn: expiraEn.toISOString() }
}

export async function crearInvitacionEquipo(
  _prev: LinkInvitacion | null,
  formData: FormData,
): Promise<LinkInvitacion> {
  const acceso = await miembroParaAccion('equipo')
  if (!acceso.ok) return acceso
  const { usuario, tenant } = acceso

  const rol = formData.get('rol') as RolUsuario
  if (!ROLES.includes(rol)) return { ok: false, error: 'Elegí un rol' }
  const email = ((formData.get('email') as string | null) ?? '').trim().toLowerCase() || null

  if (email) {
    const yaEsta = await prisma.usuario.findFirst({
      where: { centroId: tenant.centroId, email, activo: true },
      select: { id: true },
    })
    if (yaEsta) return { ok: false, error: 'Ya hay alguien del equipo con ese email.' }
  }

  const { token, tokenHash } = nuevoToken()
  const expiraEn = vencimientoInvitacion()

  await prisma.invitacion.create({
    data: {
      centroId: tenant.centroId,
      tipo: 'EQUIPO',
      tokenHash,
      rol,
      email,
      creadoPorId: usuario.id,
      expiraEn,
    },
  })

  revalidatePath('/kinesiologos')
  return { ok: true, url: await urlInvitacion(token), expiraEn: expiraEn.toISOString() }
}

export async function revocarInvitacion(id: string) {
  const inv = await prisma.invitacion.findUnique({
    where: { id },
    select: { id: true, centroId: true, tipo: true, pacienteId: true },
  })
  if (!inv) return { error: 'Invitación no encontrada' }

  const acceso = await miembroParaAccion(inv.tipo === 'EQUIPO' ? 'equipo' : 'pacientes')
  if (!acceso.ok) return { error: acceso.error }
  if (acceso.tenant.centroId !== inv.centroId) return { error: 'Invitación no encontrada' }

  await prisma.invitacion.update({ where: { id: inv.id }, data: { revocada: true } })
  revalidatePath(inv.tipo === 'EQUIPO' ? '/kinesiologos' : `/pacientes/${inv.pacienteId}`)
  return { ok: true }
}

// ── Aceptar ─────────────────────────────────────────────────────────────────

export async function aceptarInvitacion(
  token: string,
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const tenant = await getTenant()
  if (!tenant) return { error: 'Centro no encontrado' }

  const inv = await buscarInvitacionVigente(token, tenant.centroId)
  if (!inv) return { error: 'Este link ya no es válido. Pedile uno nuevo al centro.' }

  const email = ((formData.get('email') as string | null) ?? '').trim().toLowerCase()
  const password = (formData.get('password') as string | null) ?? ''
  const nombre = ((formData.get('nombre') as string | null) ?? '').trim()
  const apellido = ((formData.get('apellido') as string | null) ?? '').trim()

  if (!email || !email.includes('@')) return { error: 'Ingresá un email válido.' }
  if (password.length < 8) return { error: 'La contraseña tiene que tener al menos 8 caracteres.' }
  if (inv.tipo === 'EQUIPO' && (!nombre || !apellido)) return { error: 'Completá nombre y apellido.' }
  if (formData.get('aceptaTerminos') !== 'on') return { error: 'Tenés que aceptar las condiciones para continuar.' }
  if (inv.tipo === 'PACIENTE' && (!inv.paciente || inv.paciente.supabaseAuthId)) {
    return { error: 'Este paciente ya tiene su cuenta creada. Ingresá desde el login.' }
  }

  // 1. Cuenta de acceso: se crea, o si el email ya tiene una, se pide su contraseña.
  const admin = createAdminClient()
  const supabase = await createClient()
  let authUserId: string
  let cuentaNueva = false

  const creada = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (creada.data.user) {
    authUserId = creada.data.user.id
    cuentaNueva = true
  } else {
    const yaExiste = creada.error?.code === 'email_exists' || creada.error?.status === 422
    if (!yaExiste) return { error: 'No pudimos crear la cuenta. Probá de nuevo en unos minutos.' }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error || !data.user) {
      return { error: 'Ya existe una cuenta con ese email. Ingresá la contraseña de esa cuenta.' }
    }
    authUserId = data.user.id
  }

  // 2. Vincular la cuenta al centro y marcar el link como usado, todo junto.
  try {
    await prisma.$transaction(async (tx) => {
      const marcada = await tx.invitacion.updateMany({
        where: { id: inv.id, usadaEn: null, revocada: false },
        data: { usadaEn: new Date() },
      })
      if (marcada.count !== 1) throw new Error('INVITACION_USADA')

      if (inv.tipo === 'EQUIPO') {
        const enOtroCentro = await tx.usuario.findUnique({ where: { supabaseAuthId: authUserId } })
        if (enOtroCentro) throw new Error('CUENTA_EN_OTRO_CENTRO')
        await tx.usuario.create({
          data: {
            centroId: tenant.centroId,
            supabaseAuthId: authUserId,
            nombre,
            apellido,
            email,
            rol: inv.rol ?? 'KINESIOLOGO',
          },
        })
      } else {
        const enOtroCentro = await tx.paciente.findUnique({ where: { supabaseAuthId: authUserId } })
        if (enOtroCentro) throw new Error('CUENTA_EN_OTRO_CENTRO')
        const vinculado = await tx.paciente.updateMany({
          where: { id: inv.paciente!.id, centroId: tenant.centroId, supabaseAuthId: null },
          data: { supabaseAuthId: authUserId, email: inv.paciente!.email ?? email },
        })
        if (vinculado.count !== 1) throw new Error('INVITACION_USADA')
      }
    })
  } catch (e: unknown) {
    if (cuentaNueva) await admin.auth.admin.deleteUser(authUserId)
    const motivo = e instanceof Error ? e.message : ''
    if (motivo === 'CUENTA_EN_OTRO_CENTRO') {
      return { error: 'Esa cuenta ya está asociada a otro centro. Usá otro email.' }
    }
    if (motivo === 'INVITACION_USADA') {
      return { error: 'Este link ya fue usado. Pedile uno nuevo al centro.' }
    }
    if (motivo.includes('Unique constraint')) {
      return { error: 'Ya hay alguien del equipo con ese email en este centro.' }
    }
    return { error: 'No pudimos completar el alta. Probá de nuevo.' }
  }

  // 3. Dejar la sesión iniciada.
  if (cuentaNueva) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) redirect('/login')
  }

  redirect(inv.tipo === 'EQUIPO' ? '/dashboard' : '/mi-plan')
}
