// URL de conexión a la base para la app (runtime).
// Prioridad: las que crea la integración de Supabase en Vercel, que van por el
// pooler (IPv4, puerto 6543); después DATABASE_URL, configurada a mano.
export const NOMBRES_DB_URL = ['POSTGRES_PRISMA_URL', 'POSTGRES_URL', 'DATABASE_URL'] as const

export function databaseUrl(): { url: string; variable: string } | null {
  for (const nombre of NOMBRES_DB_URL) {
    const url = process.env[nombre]?.trim()
    if (url) return { url, variable: nombre }
  }
  return null
}
