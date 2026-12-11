-- Panel admin: una cuenta admin no abre tienda (los avisos de verificaciones por revisar
-- ya los manda notificar_verificacion),
-- dar o quitar admin, lista y detalle de usuarios, y ventas por tienda en un rango de fechas.

-- Un admin no puede tener tienda ------------------------------------------------

create function public.tienda_sin_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.perfiles where id = new.dueno and rol = 'admin') then
    raise exception 'Una cuenta admin no puede abrir tienda';
  end if;
  return new;
end;
$$;

revoke execute on function public.tienda_sin_admin() from public, anon, authenticated;

create trigger tienda_sin_admin
  before insert on public.tiendas
  for each row execute function public.tienda_sin_admin();

-- Dar o quitar admin ----------------------------------------------------------------

create function public.admin_cambiar_rol(p_usuario uuid, p_admin boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles;
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede hacer esto';
  end if;
  if p_usuario = auth.uid() then
    raise exception 'No puedes cambiar tu propio rol';
  end if;

  select * into v_perfil from public.perfiles where id = p_usuario for update;
  if not found then
    raise exception 'Usuario no encontrado';
  end if;

  if p_admin then
    if v_perfil.rol = 'admin' then
      return;
    end if;
    if exists (select 1 from public.tiendas where dueno = p_usuario) then
      raise exception 'Esta cuenta tiene una tienda. Debe cerrarla antes de ser admin.';
    end if;
    update public.perfiles set rol = 'admin' where id = p_usuario;
    perform public.notificar(p_usuario, 'admin', 'Ahora eres admin',
      'Ya puedes revisar tiendas, usuarios y ventas desde el panel.', '/panel');
  else
    if v_perfil.rol <> 'admin' then
      return;
    end if;
    update public.perfiles set rol = 'comprador' where id = p_usuario;
  end if;
end;
$$;

revoke execute on function public.admin_cambiar_rol(uuid, boolean) from public, anon;
grant execute on function public.admin_cambiar_rol(uuid, boolean) to authenticated;

-- Lista de usuarios -------------------------------------------------------------------

create function public.admin_usuarios()
returns table (
  id uuid,
  nombre text,
  telefono text,
  avatar text,
  rol public.rol_usuario,
  creado_en timestamptz,
  tienda_id uuid,
  tienda_nombre text,
  tienda_estado public.estado_tienda,
  compras bigint
)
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
    select p.id, p.nombre, p.telefono, p.avatar, p.rol, p.creado_en,
           t.id, t.nombre, t.estado,
           (select count(*) from public.ordenes o
             where o.comprador = p.id and o.estado in ('pagado', 'enviado', 'entregado'))
    from public.perfiles p
    left join public.tiendas t on t.dueno = p.id
    order by p.creado_en desc;
end;
$$;

revoke execute on function public.admin_usuarios() from public, anon;
grant execute on function public.admin_usuarios() to authenticated;

-- Detalle de un usuario -------------------------------------------------------------

create function public.admin_detalle_usuario(p_usuario uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_resultado jsonb;
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede hacer esto';
  end if;

  select jsonb_build_object(
    'perfil', jsonb_build_object(
      'id', p.id, 'nombre', p.nombre, 'telefono', p.telefono, 'avatar', p.avatar,
      'rol', p.rol, 'creado_en', p.creado_en
    ),
    'tienda', (
      select jsonb_build_object(
        'id', t.id, 'nombre', t.nombre, 'estado', t.estado, 'ciudad', t.ciudad,
        'creado_en', t.creado_en, 'num_ventas', t.num_ventas, 'calificacion', t.calificacion,
        'num_resenas', t.num_resenas, 'num_seguidores', t.num_seguidores,
        'verificacion', (select v.estado from public.verificaciones v where v.tienda = t.id),
        'productos', (select count(*) from public.productos pr where pr.tienda = t.id and pr.estado = 'publicado'),
        'vendido', (
          select coalesce(sum(o.total), 0) from public.ordenes o
          where o.tienda = t.id and o.estado in ('pagado', 'enviado', 'entregado')
        )
      )
      from public.tiendas t where t.dueno = p.id
    ),
    'compras', (
      select jsonb_build_object(
        'pedidos', count(*),
        'pagados', count(*) filter (where o.estado in ('pagado', 'enviado', 'entregado')),
        'entregados', count(*) filter (where o.estado = 'entregado'),
        'vencidos', count(*) filter (where o.estado = 'vencido'),
        'cancelados', count(*) filter (where o.estado in ('cancelado', 'anulado')),
        'gastado', coalesce(sum(o.total) filter (where o.estado in ('pagado', 'enviado', 'entregado')), 0),
        'ultima', max(o.creado_en)
      )
      from public.ordenes o where o.comprador = p.id
    ),
    'sigue', (select count(*) from public.seguidos s where s.usuario = p.id),
    'resenas', (select count(*) from public.resenas r where r.autor = p.id),
    'reportes_recibidos', (select count(*) from public.reportes r where r.tipo = 'usuario' and r.objetivo = p.id),
    'bloqueado_por', (select count(*) from public.bloqueos b where b.bloqueado = p.id)
  )
  into v_resultado
  from public.perfiles p
  where p.id = p_usuario;

  return v_resultado;
end;
$$;

revoke execute on function public.admin_detalle_usuario(uuid) from public, anon;
grant execute on function public.admin_detalle_usuario(uuid) to authenticated;

-- Ventas por tienda en un rango (null = sin límite) -------------------------------------
-- Cuenta pedidos pagados, enviados o entregados, por fecha de creación del pedido.

create function public.admin_ventas(p_desde timestamptz, p_hasta timestamptz)
returns table (
  tienda uuid,
  nombre text,
  estado public.estado_tienda,
  pedidos bigint,
  unidades bigint,
  total numeric,
  entregados bigint
)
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
    with v as (
      select o.id, o.tienda, o.total, o.estado
      from public.ordenes o
      where o.estado in ('pagado', 'enviado', 'entregado')
        and (p_desde is null or o.creado_en >= p_desde)
        and (p_hasta is null or o.creado_en < p_hasta)
    )
    select t.id, t.nombre, t.estado,
           count(v.id),
           coalesce((select sum(i.cantidad) from public.orden_items i join v v2 on v2.id = i.orden
                     where v2.tienda = t.id), 0)::bigint,
           coalesce(sum(v.total), 0),
           count(v.id) filter (where v.estado = 'entregado')
    from public.tiendas t
    left join v on v.tienda = t.id
    group by t.id
    order by coalesce(sum(v.total), 0) desc, t.nombre;
end;
$$;

revoke execute on function public.admin_ventas(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_ventas(timestamptz, timestamptz) to authenticated;
