-- Envíos y políticas por defecto de la tienda: cada producto nuevo (o clonado) parte de ellos
-- y se pueden cambiar en el producto.

alter table public.tiendas
  add column envios_defecto text[] not null default '{}'
  check (
    envios_defecto <@ array['motorizado', 'auto', 'olva', 'shalom', 'agencias_buses', 'solo_lima', 'todo_peru']
    and not (envios_defecto @> array['solo_lima', 'todo_peru'])
  ),
  add column politicas_defecto text check (char_length(politicas_defecto) <= 1000);

grant select (envios_defecto, politicas_defecto) on public.tiendas to authenticated;
grant insert (envios_defecto, politicas_defecto), update (envios_defecto, politicas_defecto)
  on public.tiendas to authenticated;

-- Las tiendas que ya existen parten de lo que usaron en su último producto.
update public.tiendas t
set envios_defecto = p.envios,
    politicas_defecto = p.politicas_envio
from (
  select distinct on (tienda) tienda, envios, politicas_envio
  from public.productos
  order by tienda, creado_en desc
) p
where p.tienda = t.id;
