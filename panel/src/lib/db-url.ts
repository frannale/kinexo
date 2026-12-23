// URL de conexión a la base para la app (runtime).
// Prioridad: las que crea la integración de Supabase en Vercel, que van por el
// pooler (IPv4, puerto 6543); después DATABASE_URL, configurada a mano.
export const NOMBRES_DB_URL = ['POSTGRES_PRISMA_URL', 'POSTGRES_URL', 'DATABASE_URL'] as const

export function databaseUrl(): { url: string; variable: string } | null {
  for (const nombre of NOMBRES_DB_URL) {
    const url = process.env[nombre]?.trim()
    if (url) return { url: conSslCompatible(url), variable: nombre }
  }
  return null
}

// La integración entrega sslmode=require. pg 8 lo trata como verify-full y
// rechaza el certificado de Supabase, que no está en el almacén de Node.
// Con uselibpqcompat=true, require significa lo estándar de PostgreSQL:
// conexión cifrada, sin verificar la cadena del certificado.
// Para verificarla habría que cargar el certificado raíz de Supabase.
function conSslCompatible(url: string): string {
  try {
    const u = new URL(url)
    const modo = u.searchParams.get('sslmode')
    if (modo === 'require' && !u.searchParams.has('uselibpqcompat')) {
      u.searchParams.set('uselibpqcompat', 'true')
      return u.toString()
    }
  } catch {
    // URL no parseable: se usa tal cual y el chequeo de salud lo reporta.
  }
  return url
}
