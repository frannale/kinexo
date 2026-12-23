-- Bloquea el acceso directo a las tablas desde la API pública de Supabase.
--
-- La clave "anon" viaja en el navegador, así que cualquiera puede usarla para
-- consultar la base por la API REST de Supabase. El panel lee y escribe todo
-- por Prisma (rol postgres, dueño de las tablas, que no está sujeto a RLS),
-- así que lo único que tiene que quedar abierto es leer el centro por su
-- subdominio, que hace src/proxy.ts.
--
-- Correr una vez en el SQL Editor de Supabase. Se puede volver a correr.

do $$
declare t text;
begin
  foreach t in array array[
    'centros','usuarios','pacientes','tratamientos','evaluaciones',
    'objetivos_tratamiento','ejercicios','planes','plan_ejercicios',
    'sesiones_paciente','registros_ejercicio','alertas','lesiones',
    'invitaciones','_LesionToTratamiento'
  ] loop
    if to_regclass(format('public.%I', t)) is not null then
      execute format('alter table public.%I enable row level security', t);
      execute format('revoke all on public.%I from anon, authenticated', t);
    end if;
  end loop;
end $$;

-- El proxy solo necesita estas cuatro columnas de los centros activos.
grant select (id, nombre, slug, activo) on public.centros to anon, authenticated;

drop policy if exists "centros activos visibles por subdominio" on public.centros;
create policy "centros activos visibles por subdominio"
  on public.centros for select
  to anon, authenticated
  using (activo = true);
