import { createClient } from '@supabase/supabase-js'

// Cliente con la clave de servicio: puede crear cuentas sin confirmar el email.
// Usar solo en código de servidor (server actions); nunca importarlo desde un
// componente 'use client'.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en las variables de entorno')
  }
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}
