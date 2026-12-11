-- Carrito por tienda: una sola orden con varios productos de la misma tienda.
-- Todo o nada: si a un producto le falta stock, no se reserva ninguno.

create function public.comprar_carrito(p_items jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_item record;
  v_producto public.productos;
  v_titulo text;
  v_tienda uuid;
  v_total numeric := 0;
  v_orden uuid;
  v_ids uuid[] := '{}';
  v_cantidades integer[] := '{}';
  v_precios numeric[] := '{}';
begin
  if v_uid is null then
    raise exception 'Inicia sesión para comprar';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Tu carrito está vacío';
  end if;
  if jsonb_array_length(p_items) > 30 then
    raise exception 'Máximo 30 productos por pedido';
  end if;

  -- Un producto repetido se suma; el orden por id evita bloqueos cruzados entre compras.
  for v_item in
    select (e ->> 'producto')::uuid as producto, sum((e ->> 'cantidad')::integer)::integer as cantidad
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if v_item.cantidad is null or v_item.cantidad < 1 then
      raise exception 'Cantidad inválida';
    end if;

    update public.productos p
    set stock = p.stock - v_item.cantidad,
        estado = case when p.stock - v_item.cantidad = 0
                      then 'agotado'::public.estado_producto
                      else p.estado end
    where p.id = v_item.producto
      and p.tipo = 'fijo'
      and p.estado = 'publicado'
      and p.stock >= v_item.cantidad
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
      select titulo into v_titulo from public.productos where id = v_item.producto;
      raise exception '"%" ya no tiene stock suficiente. Ajusta tu carrito.', coalesce(v_titulo, 'Un producto');
    end if;

    if v_tienda is null then
      v_tienda := v_producto.tienda;
    elsif v_tienda <> v_producto.tienda then
      raise exception 'Un pedido es de una sola tienda';
    end if;

    v_ids := v_ids || v_producto.id;
    v_cantidades := v_cantidades || v_item.cantidad;
    v_precios := v_precios || v_producto.precio;
    v_total := v_total + v_producto.precio * v_item.cantidad;
  end loop;

  insert into public.ordenes (comprador, tienda, total, pagar_antes)
  values (v_uid, v_tienda, v_total, now() + interval '24 hours')
  returning id into v_orden;

  insert into public.orden_items (orden, producto, cantidad, precio_unitario)
  select v_orden, u.producto, u.cantidad, u.precio
  from unnest(v_ids, v_cantidades, v_precios) as u(producto, cantidad, precio);

  return v_orden;
end;
$$;

revoke execute on function public.comprar_carrito(jsonb) from public, anon;
grant execute on function public.comprar_carrito(jsonb) to authenticated;
