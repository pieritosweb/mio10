-- Búsqueda del feed sin tildes ni mayúsculas: columna generada con título y descripción
-- normalizados. La app busca cada palabra por separado dentro de ella.

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- unaccent no es immutable (depende del diccionario por defecto); fijándolo sí se puede
-- usar en una columna generada.
create function public.sin_tildes(p_texto text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(p_texto, '')));
$$;

alter table public.productos
  add column busqueda text generated always as
    (public.sin_tildes(titulo || ' ' || coalesce(descripcion, ''))) stored;

create index productos_busqueda_idx on public.productos
  using gin (busqueda extensions.gin_trgm_ops);

-- Los invitados leen productos por columnas (ver invitados.sql).
grant select (busqueda) on public.productos to anon;
