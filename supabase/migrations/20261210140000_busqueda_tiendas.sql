-- Buscador general: las tiendas también se buscan sin tildes (nombre, ciudad y descripción).

alter table public.tiendas
  add column busqueda text generated always as
    (public.sin_tildes(nombre || ' ' || coalesce(ciudad, '') || ' ' || coalesce(descripcion, ''))) stored;

create index tiendas_busqueda_idx on public.tiendas
  using gin (busqueda extensions.gin_trgm_ops);

-- tiendas se lee por columnas (el WhatsApp es privado): se suma la nueva.
grant select (busqueda) on public.tiendas to authenticated, anon;
