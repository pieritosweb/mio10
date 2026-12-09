-- Flujo: pendiente_pago → en_validacion → pagado → enviado ("En camino") → entregado.
-- Bloqueos: una tienda no puede bloquear a un comprador con pedidos en validación o pagados,
-- y al bloquear (en cualquier dirección) las órdenes que esperan pago pasan a anulado.

-- Datos existentes: órdenes con voucher que seguían en pendiente_pago.
update public.ordenes
set estado = 'en_validacion'
where estado = 'pendiente_pago' and voucher_path is not null;

-- Comprador: dirección y voucher → en_validacion. Puede reemplazar el voucher mientras se valida.
create or replace function public.registrar_pago(p_orden uuid, p_direccion text, p_voucher_path text)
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
  if v_orden.estado not in ('pendiente_pago', 'en_validacion') then
    raise exception 'Esta orden ya no espera pago';
  end if;
  if coalesce(trim(p_direccion), '') = '' then
    raise exception 'Falta la dirección de envío';
  end if;
  if p_voucher_path is null or p_voucher_path not like p_orden::text || '/%' then
    raise exception 'Voucher inválido';
  end if;

  update public.ordenes
  set direccion = trim(p_direccion), voucher_path = p_voucher_path, estado = 'en_validacion'
  where id = p_orden;
end;
$$;

-- Vendedor: valida el voucher → pagado.
create or replace function public.confirmar_pago(p_orden uuid)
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
  if v_orden.estado <> 'en_validacion' then
    raise exception 'La orden no tiene un voucher por validar';
  end if;

  update public.ordenes set estado = 'pagado' where id = p_orden;
end;
$$;

-- Vendedor: en camino. El código de seguimiento es opcional (motorizado local, etc.).
create or replace function public.marcar_enviado(p_orden uuid, p_tracking text)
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

  update public.ordenes
  set estado = 'enviado', tracking = nullif(trim(p_tracking), '')
  where id = p_orden;
end;
$$;

-- Cancelar: el comprador solo mientras espera pago; el vendedor también en validación
-- (voucher falso o inválido).
create or replace function public.cancelar_orden(p_orden uuid)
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
  if v_es_vendedor and v_orden.estado not in ('pendiente_pago', 'en_validacion') then
    raise exception 'Solo se cancelan órdenes que esperan pago o están en validación';
  end if;
  if not v_es_vendedor and v_orden.estado <> 'pendiente_pago' then
    raise exception 'Ya enviaste tu voucher: pide a la tienda que cancele';
  end if;

  update public.ordenes set estado = 'cancelado' where id = p_orden;
  perform public.devolver_stock(p_orden);
end;
$$;

-- Borrar cuenta: un vendedor no puede irse con pedidos en validación o pagados.
create or replace function public.borrar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_orden uuid;
begin
  if v_uid is null then
    raise exception 'Inicia sesión para borrar tu cuenta';
  end if;

  if exists (
    select 1 from public.ordenes o
    join public.tiendas t on t.id = o.tienda
    where t.dueno = v_uid and o.estado in ('en_validacion', 'pagado')
  ) then
    raise exception 'Tienes pedidos en validación o pagados sin enviar. Resuélvelos antes de borrar tu cuenta.';
  end if;

  for v_orden in
    select o.id from public.ordenes o
    left join public.tiendas t on t.id = o.tienda
    where o.estado = 'pendiente_pago' and (o.comprador = v_uid or t.dueno = v_uid)
    for update of o
  loop
    update public.ordenes set estado = 'cancelado' where id = v_orden;
    perform public.devolver_stock(v_orden);
  end loop;

  delete from auth.users where id = v_uid;
end;
$$;

-- Bloqueos ------------------------------------------------------------------

create function public.antes_de_bloquear()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orden uuid;
begin
  -- Una tienda no bloquea a quien ya le pagó y no recibió su planta.
  if exists (
    select 1 from public.ordenes o
    join public.tiendas t on t.id = o.tienda
    where t.dueno = new.bloqueador
      and o.comprador = new.bloqueado
      and o.estado in ('en_validacion', 'pagado')
  ) then
    raise exception 'Este comprador tiene pedidos en validación o pagados. Envíalos o cancélalos y devuélvele el dinero antes de bloquearlo.';
  end if;

  -- Las órdenes que esperan pago entre ambos se anulan y el stock vuelve a la tienda.
  for v_orden in
    select o.id from public.ordenes o
    join public.tiendas t on t.id = o.tienda
    where o.estado = 'pendiente_pago'
      and (
        (t.dueno = new.bloqueador and o.comprador = new.bloqueado)
        or (t.dueno = new.bloqueado and o.comprador = new.bloqueador)
      )
    for update of o
  loop
    update public.ordenes set estado = 'anulado' where id = v_orden;
    perform public.devolver_stock(v_orden);
  end loop;

  return new;
end;
$$;

revoke execute on function public.antes_de_bloquear() from public, anon, authenticated;

create trigger antes_de_bloquear
  before insert on public.bloqueos
  for each row execute function public.antes_de_bloquear();

-- Storage: el comprador puede subir o reemplazar el voucher también en validación.
drop policy "vouchers: subir a mi orden" on storage.objects;

create policy "vouchers: subir a mi orden"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'vouchers'
    and (storage.foldername(name))[1] in (
      select id::text from public.ordenes
      where comprador = (select auth.uid()) and estado in ('pendiente_pago', 'en_validacion')
    )
  );
