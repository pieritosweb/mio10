-- Fase 1: funciones RPC (¡Mío! en venta directa y ciclo de vida de la orden).
-- Todas son security definer: validan quién llama y en qué estado está la orden.

-- ¡Mío! en venta directa ---------------------------------------------------
-- Resta stock de forma atómica y crea la orden. El UPDATE con "stock >= cantidad"
-- bloquea la fila: si dos personas tocan ¡Mío! a la vez sobre el último stock, solo una gana.

create function public.comprar(p_producto uuid, p_cantidad integer default 1)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_producto public.productos;
  v_orden uuid;
begin
  if v_uid is null then
    raise exception 'Inicia sesión para comprar';
  end if;
  if p_cantidad is null or p_cantidad < 1 then
    raise exception 'Cantidad inválida';
  end if;

  update public.productos p
  set stock = p.stock - p_cantidad,
      estado = case when p.stock - p_cantidad = 0
                    then 'agotado'::public.estado_producto
                    else p.estado end
  where p.id = p_producto
    and p.tipo = 'fijo'
    and p.estado = 'publicado'
    and p.stock >= p_cantidad
    and exists (
      select 1 from public.tiendas t
      where t.id = p.tienda
        and t.estado = 'aprobada'
        and t.dueno <> v_uid
        and not exists (
          select 1 from public.bloqueos b
          where (b.bloqueador = t.dueno and b.bloqueado = v_uid)
             or (b.bloqueador = v_uid and b.bloqueado = t.dueno)
        )
    )
  returning * into v_producto;

  if not found then
    raise exception 'Alguien dijo mío primero: ya no está disponible';
  end if;

  insert into public.ordenes (comprador, tienda, total, pagar_antes)
  values (v_uid, v_producto.tienda, v_producto.precio * p_cantidad, now() + interval '24 hours')
  returning id into v_orden;

  insert into public.orden_items (orden, producto, cantidad, precio_unitario)
  values (v_orden, v_producto.id, p_cantidad, v_producto.precio);

  return v_orden;
end;
$$;

-- Devuelve el stock de una orden cancelada (uso interno) -------------------

create function public.devolver_stock(p_orden uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.productos p
  set stock = p.stock + oi.cantidad,
      estado = case when p.estado = 'agotado'
                    then 'publicado'::public.estado_producto
                    else p.estado end
  from public.orden_items oi
  where oi.orden = p_orden and oi.producto = p.id;
$$;

-- Comprador: dirección y voucher de Yape/Plin --------------------------------
-- El archivo se sube antes al bucket "vouchers" en la carpeta {orden_id}/.

create function public.registrar_pago(p_orden uuid, p_direccion text, p_voucher_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orden public.ordenes;
begin
  select * into v_orden from public.ordenes where id = p_orden for update;

  if not found or v_orden.comprador is distinct from auth.uid() then
    raise exception 'Orden no encontrada';
  end if;
  if v_orden.estado <> 'pendiente_pago' then
    raise exception 'Esta orden ya no espera pago';
  end if;
  if coalesce(trim(p_direccion), '') = '' then
    raise exception 'Falta la dirección de envío';
  end if;
  if p_voucher_path is null or p_voucher_path not like p_orden::text || '/%' then
    raise exception 'Voucher inválido';
  end if;

  update public.ordenes
  set direccion = trim(p_direccion), voucher_path = p_voucher_path
  where id = p_orden;
end;
$$;

-- Vendedor: confirmar pago ---------------------------------------------------

create function public.confirmar_pago(p_orden uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orden public.ordenes;
begin
  select * into v_orden from public.ordenes where id = p_orden for update;

  if not found or not public.es_dueno_tienda(v_orden.tienda) then
    raise exception 'Orden no encontrada';
  end if;
  if v_orden.estado <> 'pendiente_pago' or v_orden.voucher_path is null then
    raise exception 'La orden no tiene un voucher por confirmar';
  end if;

  update public.ordenes set estado = 'pagado' where id = p_orden;
end;
$$;

-- Vendedor: marcar enviado con tracking -------------------------------------

create function public.marcar_enviado(p_orden uuid, p_tracking text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orden public.ordenes;
begin
  select * into v_orden from public.ordenes where id = p_orden for update;

  if not found or not public.es_dueno_tienda(v_orden.tienda) then
    raise exception 'Orden no encontrada';
  end if;
  if v_orden.estado <> 'pagado' then
    raise exception 'Solo se envían órdenes pagadas';
  end if;
  if coalesce(trim(p_tracking), '') = '' then
    raise exception 'Falta el código de seguimiento';
  end if;

  update public.ordenes set estado = 'enviado', tracking = trim(p_tracking) where id = p_orden;
end;
$$;

-- Comprador: confirmar que recibió ------------------------------------------

create function public.confirmar_entrega(p_orden uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orden public.ordenes;
begin
  select * into v_orden from public.ordenes where id = p_orden for update;

  if not found or v_orden.comprador is distinct from auth.uid() then
    raise exception 'Orden no encontrada';
  end if;
  if v_orden.estado <> 'enviado' then
    raise exception 'La orden aún no fue enviada';
  end if;

  update public.ordenes set estado = 'entregado' where id = p_orden;
end;
$$;

-- Cancelar (solo mientras espera pago) --------------------------------------
-- Comprador: solo si aún no subió voucher. Vendedor: también si el voucher no es válido.

create function public.cancelar_orden(p_orden uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orden public.ordenes;
  v_es_vendedor boolean;
begin
  select * into v_orden from public.ordenes where id = p_orden for update;

  if not found then
    raise exception 'Orden no encontrada';
  end if;
  v_es_vendedor := public.es_dueno_tienda(v_orden.tienda);
  if not v_es_vendedor and v_orden.comprador is distinct from auth.uid() then
    raise exception 'Orden no encontrada';
  end if;
  if v_orden.estado <> 'pendiente_pago' then
    raise exception 'Solo se cancelan órdenes que esperan pago';
  end if;
  if not v_es_vendedor and v_orden.voucher_path is not null then
    raise exception 'Ya enviaste tu voucher: pide al vendedor que cancele';
  end if;

  update public.ordenes set estado = 'cancelado' where id = p_orden;
  perform public.devolver_stock(p_orden);
end;
$$;

-- pg_cron: cancela reservas vencidas sin voucher -----------------------------

create function public.cancelar_ordenes_vencidas()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_total integer := 0;
begin
  for v_id in
    select id from public.ordenes
    where estado = 'pendiente_pago' and voucher_path is null and pagar_antes < now()
    for update skip locked
  loop
    update public.ordenes set estado = 'cancelado' where id = v_id;
    perform public.devolver_stock(v_id);
    v_total := v_total + 1;
  end loop;
  return v_total;
end;
$$;

-- Permisos: Postgres da EXECUTE a todos por defecto; se restringe. --------

revoke execute on function
  public.comprar(uuid, integer),
  public.devolver_stock(uuid),
  public.registrar_pago(uuid, text, text),
  public.confirmar_pago(uuid),
  public.marcar_enviado(uuid, text),
  public.confirmar_entrega(uuid),
  public.cancelar_orden(uuid),
  public.cancelar_ordenes_vencidas(),
  public.set_actualizado_en(),
  public.crear_perfil(),
  public.marcar_vendedor()
from public, anon, authenticated;

grant execute on function
  public.comprar(uuid, integer),
  public.registrar_pago(uuid, text, text),
  public.confirmar_pago(uuid),
  public.marcar_enviado(uuid, text),
  public.confirmar_entrega(uuid),
  public.cancelar_orden(uuid)
to authenticated;

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'cancelar-ordenes-vencidas',
  '*/15 * * * *',
  $$ select public.cancelar_ordenes_vencidas(); $$
);
