import AuthShell from '../AuthShell'

export const metadata = { title: 'Elegí tu centro — Kinexo' }

// El panel se usa desde la dirección de cada centro (micentro.kinexo.ar).
export default function SinCentroPage() {
  return (
    <AuthShell subtitulo="Panel para centros de kinesiología">
      <div className="flex flex-col gap-3 text-center">
        <p className="font-bold text-[#1a3050]">Entrá desde la dirección de tu centro</p>
        <p className="text-sm text-[#64748b]">
          Cada centro tiene su propia dirección, por ejemplo <strong>micentro.kinexo.ar</strong>.
          Si no la tenés, pedísela al administrador de tu centro.
        </p>
      </div>
    </AuthShell>
  )
}
