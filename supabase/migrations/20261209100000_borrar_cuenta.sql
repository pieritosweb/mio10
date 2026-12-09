-- Borrar cuenta desde la app (requisito de Google Play y App Store).
-- Borra el usuario de auth.users; las FK se encargan del resto:
--   perfiles, tiendas, productos y bloqueos se borran en cascada;
--   ordenes conserva el historial del otro lado (comprador/tienda en null);
--   reportes conserva el reporte (reportante en null).
-- Las fotos del bucket "fotos" las borra la app antes de llamar a esta función.

create function public.borrar_mi_cuenta()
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

  -- Un comprador ya pagó y espera su planta: no se puede desaparecer.
  if exists (
    select 1 from public.ordenes o
    join public.tiendas t on t.id = o.tienda
    where t.dueno = v_uid and o.estado = 'pagado'
  ) then
    raise exception 'Tienes pedidos pagados sin enviar. Envíalos o coordina con el comprador antes de borrar tu cuenta.';
  end if;

  -- Cancela las órdenes que esperan pago (como comprador o vendedor) y devuelve el stock.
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

revoke execute on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
