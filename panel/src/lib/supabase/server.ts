import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { configSupabasePublica } from './env'

// Para Server Components, Route Handlers y Server Actions
export async function createClient() {
  const cookieStore = await cookies()
  const { url, key } = configSupabasePublica()

  return createServerClient(
    url,
    key,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // En Server Components no se pueden setear cookies — se ignora.
            // El middleware es responsable de refrescar la sesión.
          }
        },
      },
    }
  )
}
