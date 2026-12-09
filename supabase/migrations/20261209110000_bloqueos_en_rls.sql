-- Los bloqueos ocultan productos en ambas direcciones, desde la base de datos:
-- si yo bloqueé a una tienda o la tienda me bloqueó, no veo sus productos
-- (feed, detalle, búsquedas futuras). Antes el feed filtraba en la app y solo
-- en una dirección, porque un usuario no puede leer los bloqueos que le hicieron.
-- La tienda sigue visible para no romper el historial de pedidos ya hechos.

create function public.hay_bloqueo(p_otro uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.bloqueos
    where (bloqueador = (select auth.uid()) and bloqueado = p_otro)
       or (bloqueador = p_otro and bloqueado = (select auth.uid()))
  );
$$;

revoke execute on function public.hay_bloqueo(uuid) from public, anon;
grant execute on function public.hay_bloqueo(uuid) to authenticated;

drop policy "ver productos visibles o los míos" on public.productos;

create policy "ver productos visibles o los míos"
  on public.productos for select to authenticated
  using (
    public.es_dueno_tienda(tienda)
    or (
      estado in ('publicado', 'agotado')
      and exists (
        select 1 from public.tiendas t
        where t.id = tienda
          and t.estado = 'aprobada'
          and not public.hay_bloqueo(t.dueno)
      )
    )
  );
