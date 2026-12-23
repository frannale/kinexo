# Kinexo — Panel de administración

Panel web multi-tenant para centros de kinesiología. Permite gestionar pacientes, tratamientos, planes de ejercicio y hacer seguimiento clínico en tiempo real.

## Stack

- **Next.js 16** (App Router, Server Components, Server Actions)
- **Prisma 7** con driver adapter `@prisma/adapter-pg` (sin Prisma Accelerate)
- **Supabase** — auth (`@supabase/ssr`) + PostgreSQL
- **Tailwind CSS 4**
- **TypeScript**

## Arquitectura multi-tenant

Cada centro es un tenant identificado por su subdominio: `demo.kinexo.ar`, `centro.kinexo.ar`.

El archivo `src/proxy.ts` (equivalente al middleware de Next.js 16) resuelve el tenant a partir del subdominio, valida la sesión de Supabase y le inyecta los headers `x-centro-id`, `x-centro-slug` y `x-centro-nombre` a cada request. Los Server Components los leen vía `src/lib/tenant.ts`.

## Estructura del proyecto

```
panel/
├── prisma/
│   ├── schema.prisma       # Modelos: Centro, Usuario, Paciente, Tratamiento, Plan, Ejercicio, Evaluacion...
│   └── seed.ts             # Crea centro "demo" + usuario admin + pacientes de prueba
├── src/
│   ├── proxy.ts            # Middleware de tenant y auth (Next.js 16)
│   ├── lib/
│   │   ├── prisma.ts       # Cliente Prisma singleton con pg.Pool
│   │   ├── tenant.ts       # getTenant() — lee headers del proxy
│   │   └── supabase/       # Clientes Supabase (server / client)
│   ├── app/
│   │   ├── (auth)/login/   # Página de login
│   │   ├── (dashboard)/    # Panel admin (requiere auth + tenant)
│   │   │   ├── dashboard/
│   │   │   ├── pacientes/
│   │   │   ├── ejercicios/
│   │   │   ├── lesiones/
│   │   │   ├── kinesiologos/
│   │   │   └── configuracion/
│   │   ├── (paciente)/     # Vista del paciente (sesión de ejercicios)
│   │   │   └── sesion/[pacienteId]/
│   │   └── actions/        # Server Actions (pacientes, tratamientos, planes, evaluaciones, objetivos...)
│   └── components/
│       └── layout/         # Header, Sidebar, SidebarItem
└── public/
```

## Variables de entorno

Crear `.env.local` en `panel/`:

```env
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
DATABASE_URL=postgresql://postgres.<project>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres:<password>@db.<project>.supabase.co:5432/postgres
```

> La DB de Supabase en el plan gratuito es IPv6-only. El `DATABASE_URL` del pooler (puerto 6543, `pgbouncer=true`) es el que funciona en runtime. El `DIRECT_URL` se usa solo para migraciones (si tenés acceso IPv6).

> La base se toma de `POSTGRES_PRISMA_URL` (la crea la integración de Supabase en Vercel, va por el pooler), después `POSTGRES_URL` y por último `DATABASE_URL` (`src/lib/db-url.ts`).
>
> Son los nombres que crea la integración de Supabase en Vercel. También se aceptan los anteriores (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). Se leen solo en el servidor (`src/lib/supabase/env.ts`); si falta alguna, el sitio responde 503 diciendo cuál.

**Centro por defecto (para probar).** En un host sin subdominio el panel no sabe qué centro abrir. En los dominios `*.vercel.app` abre el centro `demo`; se puede elegir otro con `CENTRO_POR_DEFECTO=<slug>`. En cualquier otro dominio sin subdominio muestra una pantalla pidiendo entrar desde la dirección del centro.

**Chequeo de salud.** Después de cada deploy, abrir `/api/salud`: revisa variables, conexión a la base (y que no sea la directa, que Vercel no alcanza), tabla de invitaciones, login de Supabase, el centro del dominio y que los pacientes no se puedan leer con la clave pública. No muestra claves ni datos. Responde 200 si todo está bien y 503 si algo falla.

## Desarrollo local

```bash
cd panel
npm install
npm run dev
```

Accedé como `demo.localhost:3000` para cargar el tenant de prueba.

Para que el subdominio funcione en local, `localhost` ya es reconocido por el proxy — no necesitás editar `/etc/hosts`.

## Acceso, roles e invitaciones

Estar logueado no alcanza: `src/lib/acceso.ts` verifica en cada página y en cada server action que la cuenta pertenezca **al centro del subdominio** y que su rol tenga el permiso necesario. Todas las consultas filtran por `centroId`, también cuando el ID llega desde un formulario.

| Permiso         | Admin | Kinesiólogo | Recepción |
|-----------------|:-----:|:-----------:|:---------:|
| `clinico` (tratamientos, evaluaciones, planes, alertas) | ✓ | ✓ | — |
| `pacientes` (listado, alta, contacto, invitarlos)       | ✓ | ✓ | ✓ |
| `biblioteca` (ejercicios y lesiones propias)            | ✓ | ✓ | — |
| `equipo` (invitar y anular invitaciones)                | ✓ | — | — |
| `configuracion`                                         | ✓ | — | — |

**Invitaciones.** Desde *Equipo* (admin) o desde la ficha de un paciente se genera un link de un solo uso, válido 7 días: `https://<centro>.kinexo.ar/invitacion/<token>`. Quien lo abre crea su cuenta y queda asociado al centro con el rol elegido, o como ese paciente. En la base solo se guarda el hash del token. Generar un link nuevo para un paciente anula el anterior.

**Paciente.** Entra con su cuenta a `/mi-plan`; ya no hay acceso por ID en la URL (`/sesion/<id>` redirige ahí). El equipo clínico tiene una vista previa en `/vista-previa/<pacienteId>` que no guarda nada.

**Para activarlo en Supabase** (una vez, en el SQL Editor):

1. `prisma/sql/2026-12-23-invitaciones.sql`: crea la tabla de invitaciones.
2. `prisma/sql/2026-12-23-rls.sql`: activa RLS y cierra la API pública. La clave anon viaja en el navegador; sin esto, cualquiera podría leer las tablas con ella.

Además, `SUPABASE_SECRET_KEY` tiene que estar cargada en Vercel: se usa para crear las cuentas de los invitados.

## Schema y migraciones

Se usa `prisma db push` en lugar de `prisma migrate dev` (Supabase free tier no tiene shadow DB). Para cambios de schema en producción, ejecutar el SQL directamente en el SQL Editor de Supabase y luego regenerar el cliente:

```bash
npx prisma generate
```

## Seed

```bash
npm run seed
```

Crea:
- Centro "demo" (slug: `demo`)
- Usuario admin (`admin@demo.kinexo.ar` / `Kinexo123!`) en Supabase Auth + tabla `usuarios`
- 5 pacientes de prueba

## Deploy (Vercel)

- **Root Directory**: `panel`
- **Framework Preset**: Next.js
- **Build Command**: `next build` (el `postinstall` corre `prisma generate` automáticamente)
- Agregar todas las variables de entorno en Vercel → Settings → Environment Variables

## Módulos implementados

| Módulo | Ruta |
|--------|------|
| Dashboard | `/dashboard` |
| Pacientes | `/pacientes` |
| Ficha paciente | `/pacientes/[id]` |
| Nuevo tratamiento | `/pacientes/[id]/tratamientos/nuevo` |
| Tratamiento + plan | `/pacientes/[id]/tratamientos/[tid]` |
| Nueva evaluación clínica | `/pacientes/[id]/tratamientos/[tid]/evaluaciones/nueva` |
| Ejercicios | `/ejercicios` |
| Lesiones | `/lesiones` |
| Kinesiólogos | `/kinesiologos` |
| Configuración | `/configuracion` |
| Sesión del paciente | `/sesion/[pacienteId]` |
