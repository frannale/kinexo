import { prisma } from '@/lib/prisma'
import { extractSlug } from '@/lib/tenant'
import {
  NOMBRES_CLAVE_PUBLICA,
  NOMBRES_CLAVE_SECRETA,
  NOMBRES_URL,
  supabaseClavePublica,
  supabaseClaveSecreta,
  supabaseUrl,
} from '@/lib/supabase/env'
import { databaseUrl, NOMBRES_DB_URL } from '@/lib/db-url'

export const dynamic = 'force-dynamic'

// Chequeo de salud: dice qué parte de la configuración falla, sin mostrar
// claves ni datos. Abrir /api/salud después de cada deploy.

type Chequeo = { nombre: string; ok: boolean; detalle: string; aviso?: boolean }

const TIMEOUT_MS = 8000

async function conTimeout<T>(p: Promise<T>): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error('TIMEOUT')), TIMEOUT_MS)),
  ])
}

function codigoError(e: unknown): string {
  if (e instanceof Error && e.message === 'TIMEOUT') return 'no respondió a tiempo'
  if (e instanceof TypeError) return 'no se pudo conectar'
  const code = (e as { code?: string })?.code
  // Mensaje corto y sin URLs, para no exponer datos de conexión.
  const msg = e instanceof Error
    ? e.message.replace(/\w+:\/\/\S+/g, '[url]').replace(/\s+/g, ' ').trim().slice(-160)
    : ''
  return [code && `error ${code}`, msg].filter(Boolean).join(': ') || 'error desconocido'
}

export async function GET(request: Request) {
  const chequeos: Chequeo[] = []
  const url = supabaseUrl()
  const clavePublica = supabaseClavePublica()
  const db = databaseUrl()
  const dbUrl = db?.url

  // 1. Variables
  chequeos.push(
    { nombre: 'Variable URL de Supabase', ok: !!url, detalle: url ? 'cargada' : `falta ${NOMBRES_URL[0]}` },
    {
      nombre: 'Variable clave pública de Supabase',
      ok: !!clavePublica,
      detalle: clavePublica ? 'cargada' : `falta ${NOMBRES_CLAVE_PUBLICA[0]}`,
    },
    {
      nombre: 'Variable clave secreta de Supabase',
      ok: !!supabaseClaveSecreta(),
      detalle: supabaseClaveSecreta()
        ? 'cargada'
        : `falta ${NOMBRES_CLAVE_SECRETA[0]} (sin ella no se pueden aceptar invitaciones)`,
    },
  )

  if (!dbUrl) {
    chequeos.push({ nombre: 'Conexión configurada', ok: false, detalle: `falta ${NOMBRES_DB_URL.join(' o ')}` })
  } else {
    let host = ''
    let puerto = ''
    try {
      const u = new URL(dbUrl)
      host = u.hostname
      puerto = u.port
    } catch {
      chequeos.push({ nombre: `Variable ${db!.variable}`, ok: false, detalle: 'no es una URL válida' })
    }
    if (host) {
      const directa = host.startsWith('db.') && host.endsWith('.supabase.co')
      chequeos.push({
        nombre: `Variable ${db!.variable}`,
        ok: !directa,
        detalle: directa
          ? `apunta a la conexión directa ${host}:${puerto || '5432'} (solo IPv6, Vercel no llega): usar la del Transaction pooler, aws-…pooler.supabase.com:6543`
          : host.includes('pooler.supabase.com') && puerto !== '6543'
            ? `usa el pooler pero no el puerto 6543 (${host}:${puerto})`
            : `cargada (${host}:${puerto || '5432'})`,
        aviso: !directa && host.includes('pooler.supabase.com') && puerto !== '6543',
      })
    }
  }

  // 2. Base de datos
  if (dbUrl) {
    try {
      const t0 = Date.now()
      await conTimeout(prisma.$queryRaw`select 1`)
      chequeos.push({ nombre: 'Conexión a la base', ok: true, detalle: `responde (${Date.now() - t0} ms)` })

      const [fila] = await conTimeout(
        prisma.$queryRaw<{ existe: boolean }[]>`select to_regclass('public.invitaciones') is not null as existe`,
      )
      chequeos.push({
        nombre: 'Tabla de invitaciones',
        ok: !!fila?.existe,
        detalle: fila?.existe ? 'existe' : 'falta: correr prisma/sql/2026-12-23-invitaciones.sql',
      })
    } catch (e) {
      chequeos.push({
        nombre: 'Conexión a la base',
        ok: false,
        detalle: `no conecta (${codigoError(e)}). ¿Base pausada o URL de la base incorrecta?`,
      })
    }
  }

  // 3. Supabase (auth, centro y exposición de datos)
  if (url && clavePublica) {
    const headers = { apikey: clavePublica, Authorization: `Bearer ${clavePublica}` }

    try {
      const r = await conTimeout(fetch(`${url}/auth/v1/health`, { headers, cache: 'no-store' }))
      chequeos.push({
        nombre: 'Login de Supabase',
        ok: r.ok,
        detalle: r.ok ? 'responde' : `responde con error ${r.status} (¿clave pública incorrecta o proyecto pausado?)`,
      })
    } catch (e) {
      chequeos.push({ nombre: 'Login de Supabase', ok: false, detalle: `no responde (${codigoError(e)})` })
    }

    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? ''
    const slug =
      extractSlug(host) ??
      process.env.CENTRO_POR_DEFECTO?.trim() ??
      (host.split(':')[0].endsWith('.vercel.app') ? 'demo' : null)
    if (slug) {
      try {
        const r = await conTimeout(
          fetch(`${url}/rest/v1/centros?select=id&slug=eq.${encodeURIComponent(slug)}&activo=eq.true`, {
            headers,
            cache: 'no-store',
          }),
        )
        const filas = r.ok ? ((await r.json()) as unknown[]) : []
        chequeos.push({
          nombre: `Centro "${slug}"`,
          ok: filas.length === 1,
          detalle:
            filas.length === 1
              ? 'encontrado'
              : r.ok
                ? 'no existe o está inactivo'
                : `no se puede leer (error ${r.status}): revisar prisma/sql/2026-12-23-rls.sql`,
        })
      } catch (e) {
        chequeos.push({ nombre: `Centro "${slug}"`, ok: false, detalle: `no responde (${codigoError(e)})` })
      }
    }

    // Con la clave pública (que viaja en el navegador) no se tiene que poder leer pacientes.
    try {
      const r = await conTimeout(
        fetch(`${url}/rest/v1/pacientes?select=id&limit=1`, { headers, cache: 'no-store' }),
      )
      const expuesta = r.ok && ((await r.json()) as unknown[]).length > 0
      chequeos.push({
        nombre: 'Datos protegidos (RLS)',
        ok: !expuesta,
        aviso: !expuesta && r.ok,
        detalle: expuesta
          ? 'los pacientes se pueden leer con la clave pública: correr prisma/sql/2026-12-23-rls.sql'
          : r.ok
            ? 'sin acceso a filas (revisar igual que el RLS esté aplicado)'
            : 'bloqueados',
      })
    } catch (e) {
      chequeos.push({ nombre: 'Datos protegidos (RLS)', ok: false, detalle: `no se pudo verificar (${codigoError(e)})` })
    }
  }

  const ok = chequeos.every((c) => c.ok)
  // Qué versión está respondiendo: las variables se fijan al crear cada deploy.
  const deploy = {
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    entorno: process.env.VERCEL_ENV ?? null,
  }
  return Response.json(
    { ok, deploy, chequeos },
    { status: ok ? 200 : 503, headers: { 'cache-control': 'no-store' } },
  )
}
