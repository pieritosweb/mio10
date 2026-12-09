-- El WhatsApp de una tienda deja de ser legible por cualquier usuario: el contacto directo
-- es solo por un pedido, para que la venta pase por la app.
-- Lo ven: el dueño, los admins y los compradores con un pedido en esa tienda (sin bloqueo).

revoke select on public.tiendas from authenticated;
grant select (
  id, dueno, nombre, logo_path, descripcion, ciudad, estado,
  ruc_verificado, motivo_suspension, creado_en, actualizado_en
) on public.tiendas to authenticated;

create function public.whatsapp_tienda(p_tienda uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tienda public.tiendas;
begin
  select * into v_tienda from public.tiendas where id = p_tienda;
  if not found then
    return null;
  end if;

  if v_tienda.dueno = auth.uid()
     or public.es_admin()
     or (
       exists (
         select 1 from public.ordenes o
         where o.tienda = p_tienda and o.comprador = auth.uid()
       )
       and not public.hay_bloqueo(v_tienda.dueno)
     ) then
    return v_tienda.whatsapp;
  end if;

  return null;
end;
$$;

revoke execute on function public.whatsapp_tienda(uuid) from public, anon;
grant execute on function public.whatsapp_tienda(uuid) to authenticated;
