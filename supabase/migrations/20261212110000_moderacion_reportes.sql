-- Moderación de reportes desde el panel admin de la app.
-- Los admins leen y resuelven por RPC (no por RLS: así "mis reportes" sigue siendo solo mío).

alter table public.reportes
  add column resuelto_por uuid references public.perfiles (id) on delete set null,
  add column resuelto_en timestamptz,
  add column nota text check (char_length(nota) <= 500);

create index reportes_objetivo_idx on public.reportes (tipo, objetivo, estado);

-- Aviso a los admins por cada reporte nuevo -----------------------------------------

create function public.notificar_reporte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_que text;
begin
  v_que := case new.tipo
    when 'producto' then coalesce((select titulo from public.productos where id = new.objetivo), 'un producto')
    when 'tienda' then coalesce((select nombre from public.tiendas where id = new.objetivo), 'una tienda')
    else coalesce((select nullif(btrim(nombre), '') from public.perfiles where id = new.objetivo), 'un usuario')
  end;

  insert into public.notificaciones (usuario, tipo, titulo, cuerpo, ruta)
  select p.id, 'reporte_nuevo', 'Nuevo reporte',
         'Reportaron ' || v_que || ': ' || left(new.motivo, 80),
         '/admin/reporte/' || new.id
  from public.perfiles p
  where p.rol = 'admin';
  return new;
end;
$$;

revoke execute on function public.notificar_reporte() from public, anon, authenticated;

create trigger notificar_reporte
  after insert on public.reportes
  for each row execute function public.notificar_reporte();

-- Lista para el admin ---------------------------------------------------------------

create function public.admin_reportes(p_estado public.estado_reporte default null)
returns table (
  id uuid,
  tipo public.tipo_reporte,
  objetivo uuid,
  motivo text,
  estado public.estado_reporte,
  creado_en timestamptz,
  nota text,
  resuelto_en timestamptz,
  reportante uuid,
  reportante_nombre text,
  objetivo_nombre text,
  -- Tienda y usuario detrás del objetivo (para ir a su ficha o suspenderla).
  objetivo_tienda uuid,
  objetivo_usuario uuid,
  -- Reportes abiertos sobre el mismo objetivo (de distintas personas).
  abiertos_objetivo bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede hacer esto';
  end if;
  return query
    select r.id, r.tipo, r.objetivo, r.motivo, r.estado, r.creado_en, r.nota, r.resuelto_en,
           r.reportante, pr.nombre,
           case r.tipo
             when 'producto' then prod.titulo
             when 'tienda' then t.nombre
             else pu.nombre
           end,
           case r.tipo
             when 'producto' then prod.tienda
             when 'tienda' then t.id
             else (select tu.id from public.tiendas tu where tu.dueno = pu.id)
           end,
           case r.tipo
             when 'producto' then (select tp.dueno from public.tiendas tp where tp.id = prod.tienda)
             when 'tienda' then t.dueno
             else pu.id
           end,
           (select count(*) from public.reportes r2
             where r2.tipo = r.tipo and r2.objetivo = r.objetivo and r2.estado = 'abierto')
    from public.reportes r
    left join public.perfiles pr on pr.id = r.reportante
    left join public.productos prod on r.tipo = 'producto' and prod.id = r.objetivo
    left join public.tiendas t on r.tipo = 'tienda' and t.id = r.objetivo
    left join public.perfiles pu on r.tipo = 'usuario' and pu.id = r.objetivo
    where p_estado is null or r.estado = p_estado
    order by (r.estado = 'abierto') desc, r.creado_en desc
    limit 300;
end;
$$;

revoke execute on function public.admin_reportes(public.estado_reporte) from public, anon;
grant execute on function public.admin_reportes(public.estado_reporte) to authenticated;

-- Resolver: revisado (se tomó acción) o descartado (no había falta) -------------------
-- Resuelve también los demás reportes abiertos sobre el mismo objetivo y avisa a quienes reportaron.

create function public.admin_resolver_reporte(p_reporte uuid, p_estado public.estado_reporte, p_nota text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reporte public.reportes;
  v_cuerpo text;
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede hacer esto';
  end if;
  if p_estado not in ('revisado', 'descartado') then
    raise exception 'Estado inválido';
  end if;

  select * into v_reporte from public.reportes where id = p_reporte;
  if not found then
    raise exception 'Reporte no encontrado';
  end if;

  v_cuerpo := case p_estado
    when 'revisado' then 'Gracias por avisarnos. Revisamos tu reporte y tomamos acción.'
    else 'Revisamos tu reporte y no encontramos una falta a las reglas. Gracias por avisarnos.'
  end;

  with resueltos as (
    update public.reportes
    set estado = p_estado,
        nota = nullif(btrim(p_nota), ''),
        resuelto_por = auth.uid(),
        resuelto_en = now()
    where (id = p_reporte or (tipo = v_reporte.tipo and objetivo = v_reporte.objetivo))
      and estado = 'abierto'
    returning reportante
  )
  insert into public.notificaciones (usuario, tipo, titulo, cuerpo, ruta)
  select distinct reportante, 'reporte_resuelto', 'Revisamos tu reporte', v_cuerpo, null::text
  from resueltos
  where reportante is not null;
end;
$$;

revoke execute on function public.admin_resolver_reporte(uuid, public.estado_reporte, text) from public, anon;
grant execute on function public.admin_resolver_reporte(uuid, public.estado_reporte, text) to authenticated;

-- Ocultar un producto reportado (pasa a archivado; el vendedor lo ve en sus productos) ---

create function public.admin_ocultar_producto(p_producto uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede hacer esto';
  end if;
  update public.productos set estado = 'archivado' where id = p_producto;
  if not found then
    raise exception 'Producto no encontrado';
  end if;
  perform public.notificar(
    (select t.dueno from public.productos p join public.tiendas t on t.id = p.tienda where p.id = p_producto),
    'producto_oculto', 'Ocultamos un producto',
    'Uno de tus productos fue retirado del catálogo tras un reporte. Escríbenos si crees que es un error.',
    '/vendedor/productos'
  );
end;
$$;

revoke execute on function public.admin_ocultar_producto(uuid) from public, anon;
grant execute on function public.admin_ocultar_producto(uuid) to authenticated;
