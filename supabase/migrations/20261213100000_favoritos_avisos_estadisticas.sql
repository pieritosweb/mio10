-- Favoritos de plantas con avisos, aviso a seguidores por planta nueva y estadísticas del vendedor.

-- 1. Favoritos -------------------------------------------------------------------

create table public.favoritos (
  usuario uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  producto uuid not null references public.productos (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (usuario, producto)
);

create index favoritos_producto_idx on public.favoritos (producto);

alter table public.favoritos enable row level security;

grant select, delete on public.favoritos to authenticated;
grant insert (producto) on public.favoritos to authenticated;

create policy "ver mis favoritos"
  on public.favoritos for select to authenticated
  using (usuario = (select auth.uid()));

create policy "guardar favoritos"
  on public.favoritos for insert to authenticated
  with check (usuario = (select auth.uid()));

create policy "quitar favoritos"
  on public.favoritos for delete to authenticated
  using (usuario = (select auth.uid()));

-- Avisa a quienes guardaron la planta: bajó de precio, quedan pocas o volvió a estar disponible.
-- No avisa al dueño ni a quien tenga un bloqueo con la tienda (en cualquier dirección).
create function public.avisar_favoritos()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_titulo text;
  v_cuerpo text;
  v_tipo text;
  v_dueno uuid;
begin
  select t.dueno into v_dueno
  from public.tiendas t
  where t.id = new.tienda and t.estado = 'aprobada';
  if v_dueno is null or new.estado <> 'publicado' then
    return new;
  end if;

  if old.estado in ('agotado', 'archivado', 'borrador') and new.stock > 0 then
    v_tipo := 'favorito_volvio';
    v_titulo := '🌿 Volvió: ' || new.titulo;
    v_cuerpo := 'La planta que guardaste está disponible otra vez.';
  elsif new.precio < old.precio then
    v_tipo := 'favorito_precio';
    v_titulo := '💸 Bajó de precio: ' || new.titulo;
    v_cuerpo := 'Ahora a S/ ' || to_char(new.precio, 'FM999990.00') || ' (antes S/ '
      || to_char(old.precio, 'FM999990.00') || ').';
  elsif old.stock > 2 and new.stock between 1 and 2 then
    v_tipo := 'favorito_pocas';
    v_titulo := '⏳ Quedan pocas: ' || new.titulo;
    v_cuerpo := case when new.stock = 1 then 'Solo queda 1.' else 'Solo quedan 2.' end
      || ' Di ¡Mío! antes que otro.';
  else
    return new;
  end if;

  insert into public.notificaciones (usuario, tipo, titulo, cuerpo, ruta)
  select f.usuario, v_tipo, v_titulo, v_cuerpo, '/producto/' || new.id
  from public.favoritos f
  where f.producto = new.id
    and f.usuario <> v_dueno
    and not exists (
      select 1 from public.bloqueos b
      where (b.bloqueador = f.usuario and b.bloqueado = v_dueno)
         or (b.bloqueador = v_dueno and b.bloqueado = f.usuario)
    );
  return new;
end;
$$;

revoke execute on function public.avisar_favoritos() from public, anon, authenticated;

create trigger avisar_favoritos
  after update of precio, stock, estado on public.productos
  for each row execute function public.avisar_favoritos();

-- 2. Aviso a seguidores por planta nueva ----------------------------------------------

-- Una tienda avisa como máximo cada 3 horas, para no saturar si sube varias plantas seguidas.
alter table public.tiendas add column ultimo_aviso_seguidores timestamptz;

create function public.avisar_seguidores()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tienda public.tiendas;
begin
  if new.estado <> 'publicado' then
    return new;
  end if;
  -- Solo cuando se publica por primera vez (o sale de borrador/archivado), no al reponer stock.
  if tg_op = 'UPDATE' and old.estado not in ('borrador', 'archivado') then
    return new;
  end if;

  select * into v_tienda from public.tiendas t where t.id = new.tienda;
  if v_tienda.estado <> 'aprobada'
     or v_tienda.ultimo_aviso_seguidores > now() - interval '3 hours' then
    return new;
  end if;

  update public.tiendas set ultimo_aviso_seguidores = now() where id = v_tienda.id;

  insert into public.notificaciones (usuario, tipo, titulo, cuerpo, ruta)
  select s.usuario, 'planta_nueva',
         '🌱 ' || v_tienda.nombre || ' publicó una planta',
         new.titulo || ' a S/ ' || to_char(new.precio, 'FM999990.00') || '. ¡Corre a decir mío!',
         '/producto/' || new.id
  from public.seguidos s
  where s.tienda = v_tienda.id
    and s.usuario <> v_tienda.dueno
    and not exists (
      select 1 from public.bloqueos b
      where (b.bloqueador = s.usuario and b.bloqueado = v_tienda.dueno)
         or (b.bloqueador = v_tienda.dueno and b.bloqueado = s.usuario)
    );
  return new;
end;
$$;

revoke execute on function public.avisar_seguidores() from public, anon, authenticated;

create trigger avisar_seguidores
  after insert or update of estado on public.productos
  for each row execute function public.avisar_seguidores();

-- 3. Estadísticas del vendedor ----------------------------------------------------

-- Vistas del detalle de cada planta, agrupadas por día (Lima).
create table public.vistas_producto (
  producto uuid not null references public.productos (id) on delete cascade,
  dia date not null,
  cantidad integer not null default 0,
  primary key (producto, dia)
);

alter table public.vistas_producto enable row level security;
-- Sin políticas: solo se escribe con registrar_vista y se lee con mis_estadisticas.

create function public.registrar_vista(p_producto uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- La tienda no suma vistas mirando sus propias plantas.
  if exists (
    select 1 from public.productos p join public.tiendas t on t.id = p.tienda
    where p.id = p_producto and t.dueno = (select auth.uid())
  ) then
    return;
  end if;
  insert into public.vistas_producto (producto, dia, cantidad)
  values (p_producto, (now() at time zone 'America/Lima')::date, 1)
  on conflict (producto, dia) do update set cantidad = public.vistas_producto.cantidad + 1;
end;
$$;

-- También cuentan los invitados que miran sin cuenta.
revoke execute on function public.registrar_vista(uuid) from public;
grant execute on function public.registrar_vista(uuid) to anon, authenticated;

-- Resumen de la tienda del usuario en un rango (null = sin límite).
-- Cuentan como venta los pedidos pagados, enviados o entregados.
create function public.mis_estadisticas(p_desde timestamptz, p_hasta timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tienda uuid;
  v_resultado jsonb;
begin
  select id into v_tienda from public.tiendas where dueno = (select auth.uid());
  if v_tienda is null then
    raise exception 'No tienes tienda';
  end if;

  with ventas as (
    select o.id, o.total, o.estado
    from public.ordenes o
    where o.tienda = v_tienda
      and o.estado in ('pagado', 'enviado', 'entregado')
      and (p_desde is null or o.creado_en >= p_desde)
      and (p_hasta is null or o.creado_en < p_hasta)
  ),
  items as (
    select i.producto, coalesce(i.titulo, p.titulo, 'Planta') as titulo, i.cantidad, i.cantidad * i.precio_unitario as monto
    from public.orden_items i
    join ventas v on v.id = i.orden
    left join public.productos p on p.id = i.producto
  ),
  vistas as (
    select vp.producto, sum(vp.cantidad)::bigint as vistas
    from public.vistas_producto vp
    join public.productos p on p.id = vp.producto and p.tienda = v_tienda
    where (p_desde is null or vp.dia >= (p_desde at time zone 'America/Lima')::date)
      and (p_hasta is null or vp.dia < (p_hasta at time zone 'America/Lima')::date)
    group by vp.producto
  )
  select jsonb_build_object(
    'pedidos', (select count(*) from ventas),
    'entregados', (select count(*) from ventas where estado = 'entregado'),
    'total', (select coalesce(sum(total), 0) from ventas),
    'unidades', (select coalesce(sum(cantidad), 0) from items),
    'seguidores', (select num_seguidores from public.tiendas where id = v_tienda),
    'seguidores_nuevos', (
      select count(*) from public.seguidos s
      where s.tienda = v_tienda
        and (p_desde is null or s.creado_en >= p_desde)
        and (p_hasta is null or s.creado_en < p_hasta)
    ),
    'vistas', (select coalesce(sum(vistas), 0) from vistas),
    'favoritos', (
      select count(*) from public.favoritos f
      join public.productos p on p.id = f.producto and p.tienda = v_tienda
    ),
    'mas_vendidos', coalesce((
      select jsonb_agg(x order by x.unidades desc, x.monto desc)
      from (
        select producto, max(titulo) as titulo, sum(cantidad)::bigint as unidades, sum(monto) as monto
        from items group by producto
        order by sum(cantidad) desc, sum(monto) desc
        limit 5
      ) x
    ), '[]'::jsonb),
    'mas_vistos', coalesce((
      select jsonb_agg(x order by x.vistas desc)
      from (
        select v.producto, p.titulo, v.vistas
        from vistas v join public.productos p on p.id = v.producto
        order by v.vistas desc
        limit 5
      ) x
    ), '[]'::jsonb)
  ) into v_resultado;

  return v_resultado;
end;
$$;

revoke execute on function public.mis_estadisticas(timestamptz, timestamptz) from public, anon;
grant execute on function public.mis_estadisticas(timestamptz, timestamptz) to authenticated;
