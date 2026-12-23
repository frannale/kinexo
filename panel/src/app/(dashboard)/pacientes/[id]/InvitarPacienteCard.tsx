'use client'

import { useState, useTransition } from 'react'
import { crearInvitacionPaciente } from '@/app/actions/invitaciones'

type Props = {
  pacienteId: string
  pacienteNombre: string
  centroNombre: string
  tieneCuenta: boolean
  pendienteHasta: string | null // vencimiento de un link ya enviado
}

export default function InvitarPacienteCard({
  pacienteId,
  pacienteNombre,
  centroNombre,
  tieneCuenta,
  pendienteHasta,
}: Props) {
  const [link, setLink] = useState<{ url: string; expiraEn: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [isPending, startTransition] = useTransition()

  function generar() {
    setError(null)
    setCopiado(false)
    startTransition(async () => {
      const r = await crearInvitacionPaciente(pacienteId)
      if (r.ok) setLink({ url: r.url, expiraEn: r.expiraEn })
      else setError(r.error)
    })
  }

  async function copiar() {
    if (!link) return
    await navigator.clipboard.writeText(link.url)
    setCopiado(true)
  }

  const fecha = (iso: string) =>
    new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })

  const mensaje = link
    ? `Hola ${pacienteNombre}! Desde ${centroNombre} te compartimos tu plan de ejercicios. Creá tu cuenta acá: ${link.url}`
    : ''

  return (
    <div className="mt-5 rounded-xl border border-[#e2e8f0] p-4">
      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-[#64748b]">App del paciente</p>

      {tieneCuenta ? (
        <p className="text-sm text-[#334155]">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500" />
          Ya tiene su cuenta y ve su plan desde el celular.
        </p>
      ) : link ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-[#334155]">
            Mandale este link. Sirve una sola vez y vence el {fecha(link.expiraEn)}.
          </p>
          <input
            readOnly
            value={link.url}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border border-[#e2e8f0] bg-[#f8fbff] px-3 py-2 text-xs text-[#334155]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={copiar}
              className="flex-1 cursor-pointer rounded-lg border border-[#4a9af4] px-3 py-2 text-xs font-bold text-[#4a9af4] transition hover:bg-[#eaf4ff]"
            >
              {copiado ? 'Copiado' : 'Copiar link'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 rounded-lg bg-[#25d366] px-3 py-2 text-center text-xs font-bold text-white transition hover:opacity-90"
            >
              Enviar por WhatsApp
            </a>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-[#64748b]">
            {pendienteHasta
              ? `Tiene un link enviado que vence el ${fecha(pendienteHasta)}. Si lo perdió, generá uno nuevo: el anterior deja de funcionar.`
              : 'Todavía no tiene cuenta. Generá un link para que la cree y vea su plan.'}
          </p>
          <button
            type="button"
            onClick={generar}
            disabled={isPending}
            className="cursor-pointer rounded-lg bg-[#4a9af4] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1a3050] disabled:opacity-60"
          >
            {isPending ? 'Generando...' : pendienteHasta ? 'Generar link nuevo' : 'Generar link de invitación'}
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  )
}
