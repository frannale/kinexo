import { createClient } from '@supabase/supabase-js'
import { NOMBRES_CLAVE_SECRETA, supabaseClaveSecreta, supabaseUrl } from './env'

// Cliente con la clave secreta: puede crear cuentas sin confirmar el email.
// Usar solo en código de servidor (server actions); nunca importarlo desde un
// componente 'use client'.
export function createAdminClient() {
  const url = supabaseUrl()
  const key = supabaseClaveSecreta()
  if (!url || !key) {
    throw new Error(`Falta configurar en Vercel: ${NOMBRES_CLAVE_SECRETA[0]}`)
  }
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}
