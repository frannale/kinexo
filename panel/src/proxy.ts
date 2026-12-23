import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { extractSlug } from '@/lib/tenant'
import { configSupabasePublica } from '@/lib/supabase/env'

// Rutas accesibles sin sesión iniciada
const PUBLIC_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password', '/invitacion/']

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // El chequeo de salud tiene que responder aunque la configuración esté rota.
  if (pathname === '/api/salud') return NextResponse.next()

  // ── 1. Crear cliente Supabase (Edge-compatible, sin Prisma) ──────────────
  // Necesario para refrescar el token de sesión en cada request.
  let response = NextResponse.next({ request })

  // Si falta configuración, decirlo claro en vez de un 500 genérico.
  let supabaseConfig: { url: string; key: string }
  try {
    supabaseConfig = configSupabasePublica()
  } catch (e) {
    console.error(e)
    return new NextResponse(
      `Kinexo no está configurado: ${e instanceof Error ? e.message : 'faltan variables de Supabase'}`,
      { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } },
    )
  }

  const supabase = createServerClient(
    supabaseConfig.url,
    supabaseConfig.key,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // Propaga las cookies al request y al response
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresca el token si está por vencer (no usar getSession — es inseguro en server)
  const { data: { user } } = await supabase.auth.getUser()

  // ── 2. Resolver tenant por subdominio ────────────────────────────────────
  const host = request.headers.get('host') ?? ''
  const slug = extractSlug(host) ?? centroPorDefecto(host)

  // Sin subdominio ni centro por defecto: el panel no sabe qué centro mostrar.
  if (!slug) {
    if (pathname === '/sin-centro') return response
    return NextResponse.rewrite(new URL('/sin-centro', request.url))
  }

  // Consultar el centro por slug usando el cliente Supabase (funciona en Edge)
  // Requiere política RLS: centros son legibles por el rol anon si activo = true
  const { data: centro, error } = await supabase
    .from('centros')
    .select('id, nombre, slug, activo')
    .eq('slug', slug)
    .eq('activo', true)
    .single()

  // Centro no encontrado o inactivo → 404
  if (error || !centro) {
    // PGRST116 = no hay ningún centro activo con ese slug. Otro código suele
    // ser la base pausada, una clave inválida o falta de permiso (RLS).
    console.error(
      `[proxy] centro "${slug}" no disponible`,
      error ? { code: error.code, message: error.message, details: error.details } : 'sin datos',
    )
    return NextResponse.rewrite(new URL('/not-found', request.url))
  }

  // ── 3. Control de acceso ─────────────────────────────────────────────────
  const isPublicRoute = PUBLIC_ROUTES.some(r => pathname.startsWith(r))

  if (!user && !isPublicRoute) {
    // No autenticado accediendo a ruta protegida → login
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (user && pathname === '/login') {
    // Ya autenticado intentando entrar al login → dashboard
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // ── 4. Inyectar info del tenant en headers para Server Components ────────
  response.headers.set('x-centro-id',     centro.id)
  response.headers.set('x-centro-slug',   centro.slug)
  response.headers.set('x-centro-nombre', centro.nombre)

  return response
}

// Para probar sin dominio propio: en un host sin subdominio (p. ej.
// kinexo-admin.vercel.app) se abre el centro de CENTRO_POR_DEFECTO.
// En los dominios *.vercel.app, si la variable no está, se usa "demo".
// Con un dominio propio (centro.kinexo.ar) no se usa.
function centroPorDefecto(host: string): string | null {
  const configurado = process.env.CENTRO_POR_DEFECTO?.trim()
  if (configurado) return configurado
  const hostname = host.split(':')[0]
  if (hostname.endsWith('.vercel.app')) return 'demo'
  return null
}

export const config = {
  matcher: [
    // Excluye archivos estáticos y rutas internas de Next.js
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
