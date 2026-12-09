-- Fase 1: Storage.
--   fotos    (público): fotos de productos y logos, en la carpeta {tienda_id}/...
--   vouchers (privado): capturas de Yape/Plin, en la carpeta {orden_id}/...

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('fotos', 'fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('vouchers', 'vouchers', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

-- fotos: lectura pública por URL; solo el dueño de la tienda escribe en su carpeta.

create policy "fotos: subir en mi tienda"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] in (
      select id::text from public.tiendas where dueno = (select auth.uid())
    )
  );

create policy "fotos: reemplazar en mi tienda"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] in (
      select id::text from public.tiendas where dueno = (select auth.uid())
    )
  );

create policy "fotos: borrar en mi tienda"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] in (
      select id::text from public.tiendas where dueno = (select auth.uid())
    )
  );

-- vouchers: sube el comprador mientras la orden espera pago; leen comprador y vendedor.

create policy "vouchers: subir a mi orden"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'vouchers'
    and (storage.foldername(name))[1] in (
      select id::text from public.ordenes
      where comprador = (select auth.uid()) and estado = 'pendiente_pago'
    )
  );

-- La RLS de ordenes ya limita a mis compras y a los pedidos de mi tienda.
create policy "vouchers: ver de mis órdenes"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'vouchers'
    and (storage.foldername(name))[1] in (select id::text from public.ordenes)
  );
