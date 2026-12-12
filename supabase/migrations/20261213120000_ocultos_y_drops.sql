-- 1. Un producto ocultado por un admin no se puede volver a publicar (solo un admin lo libera).
-- 2. Drops programados: el vendedor fija fecha y hora; se avisa 10 min antes y se publica solo.

-- Columnas -------------------------------------------------------------------------

alter table public.productos
  add column oculto_por_admin boolean not null default false,
  -- Con fecha, un borrador es un drop programado (visible como "próximo drop").
  add column publica_en timestamptz,
  add column drop_avisado boolean not null default false;

grant select (oculto_por_admin, publica_en) on public.productos to anon, authenticated;
grant insert (publica_en), update (publica_en) on public.productos to authenticated;

-- Reglas al guardar ---------------------------------------------------------------

create function public.reglas_producto()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Solo un borrador puede estar programado; al publicarse o archivarse se borra la fecha.
  if new.estado <> 'borrador' then
    new.publica_en := null;
  end if;

  if not public.es_admin() then
    if tg_op = 'UPDATE' and old.oculto_por_admin
       and (new.estado in ('publicado', 'agotado') or new.publica_en is not null) then
      raise exception 'Un admin ocultó este producto: no se puede volver a publicar. Escríbenos si crees que es un error.';
    end if;

    if new.publica_en is not null
       and (tg_op = 'INSERT' or new.publica_en is distinct from old.publica_en) then
      if new.publica_en <= now() + interval '5 minutes' then
        raise exception 'Programa el drop con al menos 5 minutos de anticipación.';
      end if;
      if new.publica_en > now() + interval '30 days' then
        raise exception 'Un drop se puede programar hasta con 30 días de anticipación.';
      end if;
      if coalesce(cardinality(new.fotos), 0) = 0 or new.stock < 1 then
        raise exception 'Para programar un drop la planta necesita al menos una foto y stock.';
      end if;
    end if;
  end if;

  -- Si cambia la hora, se vuelve a avisar 10 minutos antes.
  if tg_op = 'UPDATE' and new.publica_en is distinct from old.publica_en then
    new.drop_avisado := false;
  end if;
  return new;
end;
$$;

revoke execute on function public.reglas_producto() from public, anon, authenticated;

create trigger reglas_producto
  before insert or update on public.productos
  for each row execute function public.reglas_producto();

-- Ocultar y liberar (admin) -------------------------------------------------------------

create or replace function public.admin_ocultar_producto(p_producto uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede hacer esto';
  end if;
  update public.productos
  set estado = 'archivado', oculto_por_admin = true, publica_en = null
  where id = p_producto;
  if not found then
    raise exception 'Producto no encontrado';
  end if;
  perform public.notificar(
    (select t.dueno from public.productos p join public.tiendas t on t.id = p.tienda where p.id = p_producto),
    'producto_oculto', 'Ocultamos un producto',
    'Uno de tus productos fue retirado del catálogo tras un reporte y no se puede volver a publicar. Escríbenos si crees que es un error.',
    '/vendedor/productos'
  );
end;
$$;

create function public.admin_liberar_producto(p_producto uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede hacer esto';
  end if;
  update public.productos set oculto_por_admin = false where id = p_producto and oculto_por_admin;
  if not found then
    raise exception 'El producto no está oculto';
  end if;
  perform public.notificar(
    (select t.dueno from public.productos p join public.tiendas t on t.id = p.tienda where p.id = p_producto),
    'producto_liberado', 'Ya puedes publicar tu producto',
    'Revisamos tu producto y puedes volver a publicarlo cuando quieras.',
    '/vendedor/productos/' || p_producto
  );
end;
$$;

revoke execute on function public.admin_liberar_producto(uuid) from public, anon;
grant execute on function public.admin_liberar_producto(uuid) to authenticated;

-- Ver próximos drops ---------------------------------------------------------------------

drop policy "ver productos visibles o los míos" on public.productos;

create policy "ver productos visibles o los míos"
  on public.productos for select to authenticated
  using (
    public.es_dueno_tienda(tienda)
    or (
      (estado in ('publicado', 'agotado') or (estado = 'borrador' and publica_en is not null))
      and exists (
        select 1 from public.tiendas t
        where t.id = tienda
          and t.estado = 'aprobada'
          and not public.hay_bloqueo(t.dueno)
      )
    )
  );

drop policy "invitados ven productos visibles" on public.productos;

create policy "invitados ven productos visibles"
  on public.productos for select to anon
  using (
    (estado in ('publicado', 'agotado') or (estado = 'borrador' and publica_en is not null))
    and exists (select 1 from public.tiendas t where t.id = tienda and t.estado = 'aprobada')
  );

-- Avisos al salir un drop -------------------------------------------------------------------

-- Favoritos: al salir un drop guardado, "Ya salió" en lugar de "Volvió".
create or replace function public.avisar_favoritos()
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

  if old.estado = 'borrador' and old.publica_en is not null then
    v_tipo := 'drop_salio';
    v_titulo := '🔥 Ya salió: ' || new.titulo;
    v_cuerpo := 'El drop que guardaste ya está a la venta. ¡Di mío antes que otro!';
  elsif old.estado in ('agotado', 'archivado', 'borrador') and new.stock > 0 then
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

-- Seguidores: un drop siempre avisa (sin el límite de 3 horas) y no repite a quien ya lo guardó.
create or replace function public.avisar_seguidores()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tienda public.tiendas;
  v_drop boolean := tg_op = 'UPDATE' and old.estado = 'borrador' and old.publica_en is not null;
begin
  if new.estado <> 'publicado' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.estado not in ('borrador', 'archivado') then
    return new;
  end if;

  select * into v_tienda from public.tiendas t where t.id = new.tienda;
  if v_tienda.estado <> 'aprobada'
     or (not v_drop and v_tienda.ultimo_aviso_seguidores > now() - interval '3 hours') then
    return new;
  end if;

  if not v_drop then
    update public.tiendas set ultimo_aviso_seguidores = now() where id = v_tienda.id;
  end if;

  insert into public.notificaciones (usuario, tipo, titulo, cuerpo, ruta)
  select s.usuario,
         case when v_drop then 'drop_salio' else 'planta_nueva' end,
         case when v_drop then '🔥 ¡Salió el drop de ' || v_tienda.nombre || '!'
              else '🌱 ' || v_tienda.nombre || ' publicó una planta' end,
         new.titulo || ' a S/ ' || to_char(new.precio, 'FM999990.00') || '. ¡Corre a decir mío!',
         '/producto/' || new.id
  from public.seguidos s
  where s.tienda = v_tienda.id
    and s.usuario <> v_tienda.dueno
    and not (v_drop and exists (select 1 from public.favoritos f where f.producto = new.id and f.usuario = s.usuario))
    and not exists (
      select 1 from public.bloqueos b
      where (b.bloqueador = s.usuario and b.bloqueado = v_tienda.dueno)
         or (b.bloqueador = v_tienda.dueno and b.bloqueado = s.usuario)
    );
  return new;
end;
$$;

-- Cada minuto: aviso 10 min antes y publicación a la hora -----------------------------------

create function public.procesar_drops()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_drop record;
begin
  -- Aviso previo a seguidores y a quien lo guardó (una vez por drop).
  for v_drop in
    select p.id, p.titulo, p.publica_en, t.id as tienda, t.nombre, t.dueno
    from public.productos p
    join public.tiendas t on t.id = p.tienda and t.estado = 'aprobada'
    where p.estado = 'borrador'
      and p.publica_en is not null
      and not p.drop_avisado
      and p.publica_en <= now() + interval '10 minutes'
      and p.publica_en > now()
  loop
    insert into public.notificaciones (usuario, tipo, titulo, cuerpo, ruta)
    select u.usuario, 'drop_pronto',
           '⏰ En ' || greatest(1, ceil(extract(epoch from v_drop.publica_en - now()) / 60))::int
             || ' min: drop de ' || v_drop.nombre,
           v_drop.titulo || '. Ten la app abierta y di ¡Mío! primero.',
           '/producto/' || v_drop.id
    from (
      select s.usuario from public.seguidos s where s.tienda = v_drop.tienda
      union
      select f.usuario from public.favoritos f where f.producto = v_drop.id
    ) u
    where u.usuario <> v_drop.dueno
      and not exists (
        select 1 from public.bloqueos b
        where (b.bloqueador = u.usuario and b.bloqueado = v_drop.dueno)
           or (b.bloqueador = v_drop.dueno and b.bloqueado = u.usuario)
      );
    update public.productos set drop_avisado = true where id = v_drop.id;
  end loop;

  -- Publicación: los triggers avisan "ya salió" a seguidores y favoritos.
  update public.productos p
  set estado = 'publicado'
  from public.tiendas t
  where t.id = p.tienda
    and t.estado = 'aprobada'
    and p.estado = 'borrador'
    and p.publica_en is not null
    and p.publica_en <= now()
    and not p.oculto_por_admin;
end;
$$;

revoke execute on function public.procesar_drops() from public, anon, authenticated;

select cron.schedule('procesar-drops', '* * * * *', $$ select public.procesar_drops(); $$);

-- Productos ocultos de una tienda, para liberarlos desde su ficha admin (la RLS no deja verlos).
create function public.admin_productos_ocultos(p_tienda uuid)
returns table (id uuid, titulo text, fotos text[], actualizado_en timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede hacer esto';
  end if;
  return query
    select p.id, p.titulo, p.fotos, p.actualizado_en
    from public.productos p
    where p.tienda = p_tienda and p.oculto_por_admin
    order by p.actualizado_en desc;
end;
$$;

revoke execute on function public.admin_productos_ocultos(uuid) from public, anon;
grant execute on function public.admin_productos_ocultos(uuid) to authenticated;
