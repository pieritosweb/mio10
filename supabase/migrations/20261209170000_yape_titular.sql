-- Titular del Yape/Plin de la tienda ("A nombre de"), para que el comprador confirme
-- a quién le paga. Es tan privado como el WhatsApp: no se lee directo de la tabla.

alter table public.tiendas
  add column yape_titular text check (char_length(btrim(yape_titular)) between 3 and 80);

grant insert (yape_titular), update (yape_titular) on public.tiendas to authenticated;

-- whatsapp_tienda pasa a contacto_tienda: devuelve WhatsApp (también Yape/Plin) y titular.
drop function public.whatsapp_tienda(uuid);

create function public.contacto_tienda(p_tienda uuid)
returns table (whatsapp text, yape_titular text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tienda public.tiendas;
begin
  select * into v_tienda from public.tiendas t where t.id = p_tienda;
  if not found then
    return;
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
    whatsapp := v_tienda.whatsapp;
    yape_titular := v_tienda.yape_titular;
    return next;
  end if;
end;
$$;

revoke execute on function public.contacto_tienda(uuid) from public, anon;
grant execute on function public.contacto_tienda(uuid) to authenticated;
