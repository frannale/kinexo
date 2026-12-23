'use client'

import { useActionState, useState, useTransition } from 'react'
import { crearInvitacionEquipo, revocarInvitacion, type LinkInvitacion } from '@/app/actions/invitaciones'

const inputClass =
  'rounded-xl border border-[#e2e8f0] bg-white px-3 py-2.5 text-sm text-[#0f1f3d] outline-none transition placeholder:text-[#94a3b8] focus:border-[#4a9af4]'

export function InvitarMiembroForm() {
  const [abierto, setAbierto] = useState(false)
  const [state, formAction, isPending] = useActionState<LinkInvitacion | null, FormData>(
    crearInvitacionEquipo,
    null,
  )
  const [copiado, setCopiado] = useState(false)

  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="cursor-pointer rounded-xl bg-[#4a9af4] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1a3050]"
      >
        + Invitar miembro
      </button>
    )
  }

  return (
    <div className="w-full rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
      <h2 className="mb-1 text-sm font-bold text-[#1a3050]">Invitar al equipo</h2>
      <p className="mb-4 text-xs text-[#64748b]">
        Generás un link de un solo uso, válido por 7 días. La persona lo abre, crea su cuenta y entra
        con el rol que elijas.
      </p>

      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rol" className="text-xs font-semibold text-[#334155]">Rol</label>
          <select id="rol" name="rol" defaultValue="KINESIOLOGO" className={inputClass}>
            <option value="KINESIOLOGO">Kinesiólogo</option>
            <option value="RECEPCIONISTA">Recepción (sin datos clínicos)</option>
            <option value="ADMIN_CENTRO">Administrador</option>
          </select>
        </div>
        <div className="flex min-w-56 flex-1 flex-col gap-1.5">
          <label htmlFor="email" className="text-xs font-semibold text-[#334155]">
            Email <span className="font-normal text-[#94a3b8]">(opcional)</span>
          </label>
          <input id="email" name="email" type="email" placeholder="nombre@centro.com" className={inputClass} />
        </div>
        <button
          type="submit"
          disabled={isPending}
          onClick={() => setCopiado(false)}
          className="cursor-pointer rounded-xl bg-[#4a9af4] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1a3050] disabled:opacity-60"
        >
          {isPending ? 'Generando...' : 'Generar link'}
        </button>
      </form>

      {state && !state.ok && <p className="mt-3 text-xs text-red-600">{state.error}</p>}

      {state?.ok && (
        <div className="mt-4 flex gap-2">
          <input
            readOnly
            value={state.url}
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 rounded-lg border border-[#e2e8f0] bg-[#f8fbff] px-3 py-2 text-xs text-[#334155]"
          />
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(state.url)
              setCopiado(true)
            }}
            className="cursor-pointer rounded-lg border border-[#4a9af4] px-3 py-2 text-xs font-bold text-[#4a9af4] transition hover:bg-[#eaf4ff]"
          >
            {copiado ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      )}
    </div>
  )
}

export function RevocarInvitacionButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition()
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(async () => { await revocarInvitacion(id) })}
      className="cursor-pointer text-xs font-semibold text-red-500 hover:underline disabled:opacity-50"
    >
      {isPending ? 'Anulando...' : 'Anular'}
    </button>
  )
}
