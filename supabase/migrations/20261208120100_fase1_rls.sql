-- Fase 1: RLS y privilegios.
-- Regla general: la app solo lee con RLS; los cambios sensibles (comprar, estados de orden)
-- pasan por funciones RPC (ver la migración fase1_rpc). Los privilegios por columna impiden
-- que un usuario edite campos como perfiles.rol o tiendas.estado.

-- Helpers (security definer para evitar recursión entre políticas) ----------

create function public.es_dueno_tienda(p_tienda uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tiendas
    where id = p_tienda and dueno = (select auth.uid())
  );
$$;

-- ¿El perfil compró en alguna de mis tiendas? (el vendedor ve nombre y teléfono del comprador)
create function public.es_cliente_mio(p_perfil uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.ordenes o
    join public.tiendas t on t.id = o.tienda
    where o.comprador = p_perfil and t.dueno = (select auth.uid())
  );
$$;

revoke execute on function public.es_dueno_tienda(uuid) from public, anon;
revoke execute on function public.es_cliente_mio(uuid) from public, anon;
grant execute on function public.es_dueno_tienda(uuid) to authenticated;
grant execute on function public.es_cliente_mio(uuid) to authenticated;

-- Privilegios: se parte de cero y se da solo lo necesario a "authenticated".
-- "anon" no ve nada: la app exige iniciar sesión.

revoke all on table
  public.perfiles, public.tiendas, public.productos, public.ordenes,
  public.orden_items, public.reportes, public.bloqueos
from anon, authenticated;

alter table public.perfiles enable row level security;
alter table public.tiendas enable row level security;
alter table public.productos enable row level security;
alter table public.ordenes enable row level security;
alter table public.orden_items enable row level security;
alter table public.reportes enable row level security;
alter table public.bloqueos enable row level security;

-- perfiles -------------------------------------------------------------------

grant select on public.perfiles to authenticated;
grant update (nombre, telefono) on public.perfiles to authenticated;

create policy "ver mi perfil o el de mis clientes"
  on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or public.es_cliente_mio(id));

create policy "editar mi perfil"
  on public.perfiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- tiendas --------------------------------------------------------------------

grant select on public.tiendas to authenticated;
grant insert (nombre, logo_path, descripcion, ciudad, whatsapp) on public.tiendas to authenticated;
grant update (nombre, logo_path, descripcion, ciudad, whatsapp) on public.tiendas to authenticated;

create policy "ver tiendas aprobadas o la mía"
  on public.tiendas for select to authenticated
  using (estado = 'aprobada' or dueno = (select auth.uid()));

create policy "crear mi tienda"
  on public.tiendas for insert to authenticated
  with check (dueno = (select auth.uid()));

create policy "editar mi tienda"
  on public.tiendas for update to authenticated
  using (dueno = (select auth.uid()))
  with check (dueno = (select auth.uid()));

-- productos ------------------------------------------------------------------

grant select, delete on public.productos to authenticated;
grant insert (tienda, titulo, descripcion, categoria, fotos, tipo, precio, stock, estado)
  on public.productos to authenticated;
grant update (titulo, descripcion, categoria, fotos, tipo, precio, stock, estado)
  on public.productos to authenticated;

create policy "ver productos visibles o los míos"
  on public.productos for select to authenticated
  using (
    public.es_dueno_tienda(tienda)
    or (
      estado in ('publicado', 'agotado')
      and exists (select 1 from public.tiendas t where t.id = tienda and t.estado = 'aprobada')
    )
  );

create policy "crear productos en mi tienda"
  on public.productos for insert to authenticated
  with check (public.es_dueno_tienda(tienda));

create policy "editar mis productos"
  on public.productos for update to authenticated
  using (public.es_dueno_tienda(tienda))
  with check (public.es_dueno_tienda(tienda));

create policy "borrar mis productos"
  on public.productos for delete to authenticated
  using (public.es_dueno_tienda(tienda));

-- ordenes y orden_items: solo lectura; los cambios van por RPC ---------------

grant select on public.ordenes, public.orden_items to authenticated;

create policy "ver mis compras o los pedidos de mi tienda"
  on public.ordenes for select to authenticated
  using (comprador = (select auth.uid()) or public.es_dueno_tienda(tienda));

create policy "ver items de órdenes visibles"
  on public.orden_items for select to authenticated
  using (exists (select 1 from public.ordenes o where o.id = orden));

-- reportes -------------------------------------------------------------------

grant select on public.reportes to authenticated;
grant insert (tipo, objetivo, motivo) on public.reportes to authenticated;

create policy "ver mis reportes"
  on public.reportes for select to authenticated
  using (reportante = (select auth.uid()));

create policy "crear reportes"
  on public.reportes for insert to authenticated
  with check (reportante = (select auth.uid()));

-- bloqueos -------------------------------------------------------------------

grant select, delete on public.bloqueos to authenticated;
grant insert (bloqueado) on public.bloqueos to authenticated;

create policy "ver mis bloqueos"
  on public.bloqueos for select to authenticated
  using (bloqueador = (select auth.uid()));

create policy "bloquear"
  on public.bloqueos for insert to authenticated
  with check (bloqueador = (select auth.uid()));

create policy "desbloquear"
  on public.bloqueos for delete to authenticated
  using (bloqueador = (select auth.uid()));
