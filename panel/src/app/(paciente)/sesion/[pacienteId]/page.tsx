import { redirect } from 'next/navigation'

// Ruta vieja: el plan ya no se abre por ID, sino con la cuenta del paciente.
// Se mantiene para que los accesos directos ya instalados sigan funcionando.
export default function SesionLegacyPage() {
  redirect('/mi-plan')
}
