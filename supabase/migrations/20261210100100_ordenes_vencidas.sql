-- Las reservas sin voucher que pasan su plazo quedan "vencido" (antes "cancelado").
-- "cancelado" queda solo para cuando el comprador (o el borrado de una cuenta) lo cancela.

create or replace function public.cancelar_ordenes_vencidas()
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
    update public.ordenes set estado = 'vencido' where id = v_id;
    perform public.devolver_stock(v_id);
    v_total := v_total + 1;
  end loop;
  return v_total;
end;
$$;

create or replace function public.notificar_orden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tienda public.tiendas;
  v_comprador text;
  v_codigo text := '#' || upper(left(new.id::text, 8));
  v_total text := 'S/ ' || to_char(new.total, 'FM999999990.00');
  v_ruta_comprador text := '/checkout/' || new.id;
  v_ruta_tienda text := '/pedidos';
begin
  select * into v_tienda from public.tiendas where id = new.tienda;
  select coalesce(nullif(btrim(nombre), ''), 'Un comprador') into v_comprador
  from public.perfiles where id = new.comprador;

  if tg_op = 'INSERT' then
    perform public.notificar(v_tienda.dueno, 'nuevo_pedido', '¡Nuevo pedido! 🌿',
      coalesce(v_comprador, 'Un comprador') || ' dijo ¡Mío! por ' || v_total || '. Espera su voucher.', v_ruta_tienda);
    return new;
  end if;

  if new.estado = old.estado then
    return new;
  end if;

  case new.estado
    when 'en_validacion' then
      perform public.notificar(v_tienda.dueno, 'voucher', 'Voucher recibido',
        'Revisa el pago del pedido ' || v_codigo || ' (' || v_total || ') y valídalo.', v_ruta_tienda);
    when 'pagado' then
      perform public.notificar(new.comprador, 'pago_validado', 'Pago validado ✓',
        v_tienda.nombre || ' confirmó tu pago. Está preparando tu pedido.', v_ruta_comprador);
    when 'enviado' then
      perform public.notificar(new.comprador, 'en_camino', 'Tu pedido va en camino 🚚',
        v_tienda.nombre || ' ya lo envió' ||
        coalesce('. Código de seguimiento: ' || nullif(btrim(new.tracking), ''), '.'), v_ruta_comprador);
    when 'entregado' then
      perform public.notificar(v_tienda.dueno, 'entregado', 'Pedido entregado',
        'El comprador confirmó que recibió el pedido ' || v_codigo || '.', v_ruta_tienda);
    when 'anulado' then
      perform public.notificar(new.comprador, 'anulado', 'Pedido anulado',
        v_tienda.nombre || ' anuló tu pedido ' || v_codigo || '.', v_ruta_comprador);
    when 'cancelado' then
      if auth.uid() is not distinct from new.comprador then
        perform public.notificar(v_tienda.dueno, 'cancelado', 'Pedido cancelado',
          'El comprador canceló el pedido ' || v_codigo || '. El stock volvió a tu tienda.', v_ruta_tienda);
      else
        perform public.notificar(new.comprador, 'cancelado', 'Pedido cancelado',
          'El pedido ' || v_codigo || ' de ' || v_tienda.nombre || ' se canceló.', v_ruta_comprador);
      end if;
    when 'vencido' then
      perform public.notificar(new.comprador, 'vencido', 'Tu pedido venció',
        'No recibimos tu voucher a tiempo y el pedido ' || v_codigo || ' venció.', v_ruta_comprador);
      perform public.notificar(v_tienda.dueno, 'vencido', 'Pedido vencido',
        'El pedido ' || v_codigo || ' venció sin pago. El stock volvió a tu tienda.', v_ruta_tienda);
    else
      null;
  end case;
  return new;
end;
$$;

-- Pedidos que el job ya había cancelado por falta de voucher (no los canceló nadie
-- a mano: sin voucher y con el plazo vencido antes de cambiar).
alter table public.ordenes disable trigger notificar_orden;
update public.ordenes set estado = 'vencido'
where estado = 'cancelado' and voucher_path is null and pagar_antes < actualizado_en;
alter table public.ordenes enable trigger notificar_orden;
