-- Navegar sin cuenta: los invitados (rol "anon") ven el catálogo público:
-- productos publicados o agotados de tiendas aprobadas, y esas tiendas.
-- Nada de pedidos, perfiles, WhatsApp ni titular del Yape.

grant select (
  id, tienda, titulo, descripcion, categoria, fotos, tipo, precio, stock, estado, creado_en, actualizado_en
) on public.productos to anon;

grant select (
  id, dueno, nombre, logo_path, descripcion, ciudad, estado, ruc_verificado, creado_en
) on public.tiendas to anon;

create policy "invitados ven tiendas aprobadas"
  on public.tiendas for select to anon
  using (estado = 'aprobada');

create policy "invitados ven productos visibles"
  on public.productos for select to anon
  using (
    estado in ('publicado', 'agotado')
    and exists (select 1 from public.tiendas t where t.id = tienda and t.estado = 'aprobada')
  );
