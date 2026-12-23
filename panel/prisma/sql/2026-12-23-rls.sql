-- Bloquea el acceso directo a las tablas desde la API pública de Supabase.
--
-- La clave "anon" viaja en el navegador, así que cualquiera puede usarla para
-- consultar la base por la API REST de Supabase. El panel lee y escribe todo
-- por Prisma (rol postgres, dueño de las tablas, que no está sujeto a RLS),
-- así que lo único que tiene que quedar abierto es leer el centro por su
-- subdominio, que hace src/proxy.ts.
--
-- Correr en el SQL Editor de Supabase. Se puede volver a correr, y conviene
-- hacerlo después de cada cambio de schema.

-- Todas las tablas del esquema public, incluidas las que agregue Prisma
-- (tablas intermedias de relaciones, etc.). Volver a correr tras cada migración.
do $$
declare t text;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- El proxy solo necesita estas cuatro columnas de los centros activos.
grant select (id, nombre, slug, activo) on public.centros to anon, authenticated;

drop policy if exists "centros activos visibles por subdominio" on public.centros;
create policy "centros activos visibles por subdominio"
  on public.centros for select
  to anon, authenticated
  using (activo = true);
