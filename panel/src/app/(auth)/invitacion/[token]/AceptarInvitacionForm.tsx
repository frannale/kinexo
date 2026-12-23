'use client'

import { useActionState } from 'react'
import { aceptarInvitacion } from '@/app/actions/invitaciones'

const inputClass =
  'rounded-xl border border-[#e2e8f0] bg-white px-4 py-3 text-sm text-[#0f1f3d] outline-none transition placeholder:text-[#94a3b8] focus:border-[#4a9af4] focus:ring-3 focus:ring-[#4a9af4]/10'

export default function AceptarInvitacionForm({
  token,
  tipo,
  emailSugerido,
}: {
  token: string
  tipo: 'EQUIPO' | 'PACIENTE'
  emailSugerido: string
}) {
  const [state, formAction, isPending] = useActionState(aceptarInvitacion.bind(null, token), null)

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state?.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {state.error}
        </div>
      )}

      {tipo === 'EQUIPO' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="nombre" className="text-sm font-semibold text-[#334155]">Nombre</label>
            <input id="nombre" name="nombre" required autoComplete="given-name" className={inputClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="apellido" className="text-sm font-semibold text-[#334155]">Apellido</label>
            <input id="apellido" name="apellido" required autoComplete="family-name" className={inputClass} />
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-semibold text-[#334155]">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={emailSugerido}
          placeholder="tu@email.com"
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold text-[#334155]">Contraseña</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          className={inputClass}
        />
      </div>

      <label className="flex items-start gap-2 text-xs text-[#64748b]">
        <input type="checkbox" name="aceptaTerminos" required className="mt-0.5" />
        <span>
          {tipo === 'PACIENTE'
            ? 'Acepto que el centro registre mi actividad y cómo me siento para hacer el seguimiento de mi tratamiento. Kinexo no reemplaza la consulta con mi kinesiólogo.'
            : 'Me comprometo a usar la información de los pacientes solo para su atención en este centro.'}
        </span>
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="mt-2 w-full cursor-pointer rounded-xl bg-[#4a9af4] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1a3050] disabled:opacity-60"
      >
        {isPending ? 'Creando tu cuenta...' : 'Crear mi cuenta'}
      </button>
    </form>
  )
}
