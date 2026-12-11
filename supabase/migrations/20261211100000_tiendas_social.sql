-- Tiendas con seguidores, reseñas y estadísticas; políticas de envío por producto;
-- y cerrar la propia tienda. Los pedidos guardan el nombre de la tienda y de cada
-- producto para que el historial se siga leyendo aunque la tienda cierre.

-- Nombres guardados en los pedidos -------------------------------------------------

alter table public.ordenes add column tienda_nombre text;
alter table public.orden_items add column titulo text;

create function public.completar_orden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.tienda_nombre is null then
    select nombre into new.tienda_nombre from public.tiendas where id = new.tienda;
  end if;
  return new;
end;
$$;

create function public.completar_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.titulo is null then
    select titulo into new.titulo from public.productos where id = new.producto;
  end if;
  return new;
end;
$$;

revoke execute on function public.completar_orden(), public.completar_item() from public, anon, authenticated;

create trigger completar_orden before insert on public.ordenes
  for each row execute function public.completar_orden();
create trigger completar_item before insert on public.orden_items
  for each row execute function public.completar_item();

-- Sin disparar los avisos de pedidos (solo cambia una columna nueva).
update public.ordenes o set tienda_nombre = t.nombre from public.tiendas t where t.id = o.tienda;
update public.orden_items i set titulo = p.titulo from public.productos p where p.id = i.producto;

-- Políticas de envío del producto --------------------------------------------------

alter table public.productos
  add column politicas_envio text check (char_length(politicas_envio) <= 1000);

grant insert (politicas_envio), update (politicas_envio) on public.productos to authenticated;
grant select (politicas_envio) on public.productos to anon;

-- Estadísticas de la tienda (las mantienen los triggers de abajo) -------------------

alter table public.tiendas
  add column num_seguidores integer not null default 0,
  add column num_resenas integer not null default 0,
  add column calificacion numeric(2, 1),
  add column num_ventas integer not null default 0;

grant select (num_seguidores, num_resenas, calificacion, num_ventas) on public.tiendas to authenticated, anon;

-- Seguir tiendas -------------------------------------------------------------------

create table public.seguidos (
  usuario uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  tienda uuid not null references public.tiendas (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (usuario, tienda)
);

create index seguidos_tienda_idx on public.seguidos (tienda);

alter table public.seguidos enable row level security;

grant select, delete on public.seguidos to authenticated;
grant insert (tienda) on public.seguidos to authenticated;

create policy "ver las tiendas que sigo"
  on public.seguidos for select to authenticated
  using (usuario = (select auth.uid()));

create policy "seguir tiendas aprobadas ajenas"
  on public.seguidos for insert to authenticated
  with check (
    usuario = (select auth.uid())
    and exists (
      select 1 from public.tiendas t
      where t.id = tienda and t.estado = 'aprobada' and t.dueno <> (select auth.uid())
    )
  );

create policy "dejar de seguir"
  on public.seguidos for delete to authenticated
  using (usuario = (select auth.uid()));

create function public.contar_seguidores()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tienda uuid := coalesce(new.tienda, old.tienda);
begin
  update public.tiendas
  set num_seguidores = (select count(*) from public.seguidos where tienda = v_tienda)
  where id = v_tienda;
  return null;
end;
$$;

create trigger contar_seguidores after insert or delete on public.seguidos
  for each row execute function public.contar_seguidores();

-- Reseñas: una por pedido entregado, solo del comprador -----------------------------

create table public.resenas (
  id uuid primary key default gen_random_uuid(),
  orden uuid not null unique references public.ordenes (id) on delete cascade,
  tienda uuid not null references public.tiendas (id) on delete cascade,
  autor uuid references public.perfiles (id) on delete set null,
  -- Nombre de pila guardado: perfiles no se lee públicamente.
  autor_nombre text not null,
  estrellas smallint not null check (estrellas between 1 and 5),
  comentario text check (char_length(comentario) <= 500),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index resenas_tienda_idx on public.resenas (tienda, creado_en desc);

alter table public.resenas enable row level security;

-- Se escribe solo con resenar_orden().
grant select on public.resenas to anon, authenticated;

create policy "reseñas públicas"
  on public.resenas for select to anon, authenticated
  using (true);

create function public.resenar_orden(p_orden uuid, p_estrellas integer, p_comentario text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_orden public.ordenes;
  v_nombre text;
begin
  select * into v_orden from public.ordenes where id = p_orden;
  if v_orden.id is null or v_orden.comprador is distinct from v_uid then
    raise exception 'Este pedido no es tuyo';
  end if;
  if v_orden.estado <> 'entregado' then
    raise exception 'Podrás calificar cuando confirmes que recibiste tu pedido';
  end if;
  if v_orden.tienda is null then
    raise exception 'Esta tienda ya no existe';
  end if;
  if p_estrellas is null or p_estrellas not between 1 and 5 then
    raise exception 'Elige de 1 a 5 estrellas';
  end if;

  select coalesce(split_part(nullif(btrim(nombre), ''), ' ', 1), 'Comprador') into v_nombre
  from public.perfiles where id = v_uid;

  insert into public.resenas (orden, tienda, autor, autor_nombre, estrellas, comentario)
  values (p_orden, v_orden.tienda, v_uid, coalesce(v_nombre, 'Comprador'), p_estrellas,
          nullif(btrim(p_comentario), ''))
  on conflict (orden) do update
    set estrellas = excluded.estrellas,
        comentario = excluded.comentario,
        actualizado_en = now();
end;
$$;

create function public.contar_resenas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tienda uuid := coalesce(new.tienda, old.tienda);
begin
  update public.tiendas t
  set num_resenas = r.total, calificacion = r.promedio
  from (
    select count(*)::integer as total, round(avg(estrellas), 1) as promedio
    from public.resenas where tienda = v_tienda
  ) r
  where t.id = v_tienda;
  return null;
end;
$$;

create trigger contar_resenas after insert or update or delete on public.resenas
  for each row execute function public.contar_resenas();

create function public.notificar_resena()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dueno uuid;
begin
  select dueno into v_dueno from public.tiendas where id = new.tienda;
  perform public.notificar(v_dueno, 'resena', 'Nueva reseña ' || repeat('★', new.estrellas),
    new.autor_nombre || coalesce(': ' || new.comentario, ' calificó su compra.'), '/tienda/' || new.tienda);
  return new;
end;
$$;

create trigger notificar_resena after insert on public.resenas
  for each row execute function public.notificar_resena();

-- Ventas: pedidos entregados --------------------------------------------------------

create function public.contar_ventas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.tienda is not null and (new.estado = 'entregado' or old.estado = 'entregado') then
    update public.tiendas
    set num_ventas = (select count(*) from public.ordenes where tienda = new.tienda and estado = 'entregado')
    where id = new.tienda;
  end if;
  return null;
end;
$$;

create trigger contar_ventas after update of estado on public.ordenes
  for each row execute function public.contar_ventas();

update public.tiendas t
set num_ventas = (select count(*) from public.ordenes o where o.tienda = t.id and o.estado = 'entregado');

revoke execute on function
  public.contar_seguidores(), public.contar_resenas(), public.notificar_resena(), public.contar_ventas()
from public, anon, authenticated;

-- Cerrar mi tienda ------------------------------------------------------------------
-- Con p_solo_validar la app comprueba antes de borrar las fotos y documentos (Storage
-- solo deja borrarlos mientras la tienda existe); luego llama sin él para cerrarla.

create function public.cerrar_mi_tienda(p_solo_validar boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_tienda uuid;
  v_orden uuid;
begin
  select id into v_tienda from public.tiendas where dueno = v_uid;
  if v_tienda is null then
    raise exception 'No tienes una tienda';
  end if;

  if exists (
    select 1 from public.ordenes
    where tienda = v_tienda and estado in ('en_validacion', 'pagado', 'enviado')
  ) then
    raise exception 'Tienes pedidos pagados, por validar o en camino. Complétalos antes de cerrar tu tienda.';
  end if;

  if p_solo_validar then
    return;
  end if;

  -- Los que esperan pago se anulan (el comprador recibe el aviso).
  for v_orden in
    select id from public.ordenes where tienda = v_tienda and estado = 'pendiente_pago' for update
  loop
    update public.ordenes set estado = 'anulado' where id = v_orden;
  end loop;

  -- Se van productos, verificación, reseñas y seguidores; los pedidos quedan sin tienda.
  delete from public.tiendas where id = v_tienda;

  update public.perfiles set rol = 'comprador' where id = v_uid and rol = 'vendedor';
end;
$$;

revoke execute on function public.resenar_orden(uuid, integer, text), public.cerrar_mi_tienda(boolean)
from public, anon;
grant execute on function public.resenar_orden(uuid, integer, text), public.cerrar_mi_tienda(boolean)
to authenticated;
