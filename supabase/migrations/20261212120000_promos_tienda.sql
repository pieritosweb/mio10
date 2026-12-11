-- Promociones de la tienda: un mensaje propio (banner) y un descuento para seguidores
-- en su primera compra en la tienda ("Síguenos y llévate 15% en tu primera compra").
--
-- El descuento lo aplica la base al crear la orden (trigger), así vale igual para
-- comprar y comprar_carrito sin tocarlas. Uno por persona y tienda; si el pedido se
-- cancela, vence o se anula, el descuento vuelve a estar disponible.

alter table public.tiendas
  add column promo_texto text check (char_length(promo_texto) <= 140),
  add column descuento_seguidores smallint not null default 0 check (descuento_seguidores between 0 and 50);

grant insert (promo_texto, descuento_seguidores), update (promo_texto, descuento_seguidores)
  on public.tiendas to authenticated;
grant select (promo_texto, descuento_seguidores) on public.tiendas to authenticated, anon;

alter table public.ordenes
  add column descuento numeric(10, 2) not null default 0 check (descuento >= 0);

grant select (descuento) on public.ordenes to authenticated;

-- Descuentos de seguidor ya usados (uno por persona y tienda) ------------------------

create table public.descuentos_usados (
  usuario uuid not null references public.perfiles (id) on delete cascade,
  tienda uuid not null references public.tiendas (id) on delete cascade,
  -- Diferida: la fila se reserva en el trigger "before insert" de la orden, antes de que exista.
  orden uuid not null references public.ordenes (id) on delete cascade deferrable initially deferred,
  creado_en timestamptz not null default now(),
  primary key (usuario, tienda)
);

create index descuentos_usados_orden_idx on public.descuentos_usados (orden);

alter table public.descuentos_usados enable row level security;
revoke all on table public.descuentos_usados from anon, authenticated;
grant select on public.descuentos_usados to authenticated;

create policy "veo mis descuentos usados" on public.descuentos_usados
  for select to authenticated using (usuario = (select auth.uid()));

-- Aplicar al crear la orden ----------------------------------------------------------

create function public.aplicar_descuento_seguidor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_porcentaje smallint;
  v_reservado boolean;
begin
  if new.comprador is null or new.tienda is null then
    return new;
  end if;

  select t.descuento_seguidores into v_porcentaje from public.tiendas t where t.id = new.tienda;
  if coalesce(v_porcentaje, 0) = 0
     or not exists (select 1 from public.seguidos s where s.usuario = new.comprador and s.tienda = new.tienda) then
    return new;
  end if;

  -- Reserva atómica: si ya lo usó (o hay otra compra en curso que lo tomó), no se aplica.
  insert into public.descuentos_usados (usuario, tienda, orden)
  values (new.comprador, new.tienda, new.id)
  on conflict do nothing
  returning true into v_reservado;

  if v_reservado then
    new.descuento := round(new.total * v_porcentaje / 100.0, 2);
    new.total := new.total - new.descuento;
  end if;
  return new;
end;
$$;

revoke execute on function public.aplicar_descuento_seguidor() from public, anon, authenticated;

create trigger aplicar_descuento_seguidor
  before insert on public.ordenes
  for each row execute function public.aplicar_descuento_seguidor();

-- Devolver el descuento si el pedido no se concreta ----------------------------------

create function public.devolver_descuento_seguidor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.estado in ('cancelado', 'vencido', 'anulado') and old.estado is distinct from new.estado then
    delete from public.descuentos_usados where orden = new.id;
  end if;
  return new;
end;
$$;

revoke execute on function public.devolver_descuento_seguidor() from public, anon, authenticated;

create trigger devolver_descuento_seguidor
  after update of estado on public.ordenes
  for each row execute function public.devolver_descuento_seguidor();
