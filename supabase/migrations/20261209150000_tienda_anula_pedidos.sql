-- Cuando la tienda deja sin efecto un pedido, queda "anulado" (como al bloquear al comprador).
-- "cancelado" queda para el comprador y para los pedidos que vencen sin pago.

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
    raise exception 'Solo se anulan pedidos que esperan pago o están en validación';
  end if;
  if not v_es_vendedor and v_orden.estado <> 'pendiente_pago' then
    raise exception 'Ya enviaste tu voucher: pide a la tienda que anule el pedido';
  end if;

  update public.ordenes
  set estado = case when v_es_vendedor then 'anulado'::public.estado_orden else 'cancelado'::public.estado_orden end
  where id = p_orden;
  perform public.devolver_stock(p_orden);
end;
$$;
