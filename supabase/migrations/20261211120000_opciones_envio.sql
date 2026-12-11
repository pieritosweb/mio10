-- Opciones de envío del producto (se eligen varias) además del texto de políticas.
-- "Solo Lima" y "Todo el Perú" se excluyen entre sí.

alter table public.productos
  add column envios text[] not null default '{}'
  check (
    envios <@ array['motorizado', 'auto', 'olva', 'shalom', 'agencias_buses', 'solo_lima', 'todo_peru']
    and not (envios @> array['solo_lima', 'todo_peru'])
  );

grant insert (envios), update (envios) on public.productos to authenticated;
grant select (envios) on public.productos to anon;
