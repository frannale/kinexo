// Variables de Supabase. Se aceptan los nombres que crea la integración de
// Supabase en Vercel (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY)
// y los nombres anteriores del proyecto. Solo se usan en el servidor.

function primera(...nombres: string[]): string | undefined {
  for (const n of nombres) {
    const v = process.env[n]?.trim()
    if (v) return v
  }
  return undefined
}

export const NOMBRES_URL = ['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']
export const NOMBRES_CLAVE_PUBLICA = [
  'SUPABASE_PUBLISHABLE_KEY',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
]
export const NOMBRES_CLAVE_SECRETA = ['SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY']

export function supabaseUrl() {
  return primera(...NOMBRES_URL)
}

export function supabaseClavePublica() {
  return primera(...NOMBRES_CLAVE_PUBLICA)
}

export function supabaseClaveSecreta() {
  return primera(...NOMBRES_CLAVE_SECRETA)
}

// Para el cliente con la sesión del usuario (proxy y server components).
export function configSupabasePublica(): { url: string; key: string } {
  const url = supabaseUrl()
  const key = supabaseClavePublica()
  const faltan = [
    !url && NOMBRES_URL[0],
    !key && NOMBRES_CLAVE_PUBLICA[0],
  ].filter(Boolean)
  if (!url || !key) {
    throw new Error(`Falta configurar en Vercel: ${faltan.join(', ')}`)
  }
  return { url, key }
}
