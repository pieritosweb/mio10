-- Verificación de identidad de vendedores y revisión por admins desde la app.
-- El vendedor envía DNI (anverso y reverso), selfie con el DNI y RUC opcional.
-- Un admin (perfiles.rol = 'admin') aprueba, rechaza con motivo o suspende la tienda.
-- Las fotos van al bucket privado "identidad", en la carpeta {tienda_id}/.

create type public.estado_verificacion as enum ('pendiente', 'aprobada', 'rechazada');

-- Helper ---------------------------------------------------------------------

create function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles
    where id = (select auth.uid()) and rol = 'admin'
  );
$$;

revoke execute on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;

-- Tiendas: insignia de RUC y motivo de suspensión (los fija un admin) -------

alter table public.tiendas
  add column ruc_verificado boolean not null default false,
  add column motivo_suspension text check (char_length(motivo_suspension) <= 500);

-- Verificaciones -------------------------------------------------------------

create table public.verificaciones (
  id uuid primary key default gen_random_uuid(),
  tienda uuid not null unique references public.tiendas (id) on delete cascade,
  nombre_completo text not null check (char_length(nombre_completo) between 5 and 120),
  dni text not null check (dni ~ '^[0-9]{8}$'),
  ruc text check (ruc ~ '^(10|20)[0-9]{9}$'),
  dni_frente_path text not null,
  dni_reverso_path text not null,
  selfie_path text not null,
  estado public.estado_verificacion not null default 'pendiente',
  motivo_rechazo text check (char_length(motivo_rechazo) <= 500),
  consentimiento_en timestamptz not null default now(),
  revisado_por uuid references public.perfiles (id) on delete set null,
  revisado_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index verificaciones_estado_idx on public.verificaciones (estado, creado_en);

create trigger verificaciones_actualizado_en
  before update on public.verificaciones
  for each row execute function public.set_actualizado_en();

-- Solo lectura desde la app; los cambios van por RPC.
revoke all on table public.verificaciones from anon, authenticated;
grant select on public.verificaciones to authenticated;
alter table public.verificaciones enable row level security;

create policy "ver mi verificación o todas si soy admin"
  on public.verificaciones for select to authenticated
  using (public.es_dueno_tienda(tienda) or public.es_admin());

-- Los admins ven todas las tiendas y los perfiles (para revisar solicitudes y reportes).
create policy "admins ven todas las tiendas"
  on public.tiendas for select to authenticated
  using (public.es_admin());

create policy "admins ven todos los perfiles"
  on public.perfiles for select to authenticated
  using (public.es_admin());

-- Vendedor: enviar o reenviar la verificación --------------------------------

create function public.enviar_verificacion(
  p_nombre_completo text,
  p_dni text,
  p_ruc text,
  p_dni_frente_path text,
  p_dni_reverso_path text,
  p_selfie_path text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tienda public.tiendas;
  v_actual public.verificaciones;
  v_carpeta text;
begin
  select * into v_tienda from public.tiendas where dueno = auth.uid();
  if not found then
    raise exception 'Primero registra tu tienda';
  end if;
  if v_tienda.estado = 'suspendida' then
    raise exception 'Tu tienda está suspendida. Escríbenos para revisarlo.';
  end if;

  select * into v_actual from public.verificaciones where tienda = v_tienda.id for update;
  if found and v_actual.estado = 'aprobada' then
    raise exception 'Tu identidad ya está verificada';
  end if;

  v_carpeta := v_tienda.id::text || '/%';
  if p_dni_frente_path not like v_carpeta
     or p_dni_reverso_path not like v_carpeta
     or p_selfie_path not like v_carpeta then
    raise exception 'Fotos inválidas';
  end if;

  insert into public.verificaciones (
    tienda, nombre_completo, dni, ruc, dni_frente_path, dni_reverso_path, selfie_path
  ) values (
    v_tienda.id, trim(p_nombre_completo), p_dni, nullif(trim(p_ruc), ''),
    p_dni_frente_path, p_dni_reverso_path, p_selfie_path
  )
  on conflict (tienda) do update set
    nombre_completo = excluded.nombre_completo,
    dni = excluded.dni,
    ruc = excluded.ruc,
    dni_frente_path = excluded.dni_frente_path,
    dni_reverso_path = excluded.dni_reverso_path,
    selfie_path = excluded.selfie_path,
    estado = 'pendiente',
    motivo_rechazo = null,
    consentimiento_en = now(),
    revisado_por = null,
    revisado_en = null;
end;
$$;

-- Admin: aprobar (también reactiva una tienda suspendida) -------------------

create function public.aprobar_tienda(p_tienda uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_verificacion public.verificaciones;
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede aprobar tiendas';
  end if;

  select * into v_verificacion from public.verificaciones where tienda = p_tienda for update;
  if not found or v_verificacion.estado = 'rechazada' then
    raise exception 'La tienda no tiene una verificación por aprobar';
  end if;

  update public.verificaciones
  set estado = 'aprobada', motivo_rechazo = null, revisado_por = auth.uid(), revisado_en = now()
  where tienda = p_tienda;

  update public.tiendas
  set estado = 'aprobada', ruc_verificado = (v_verificacion.ruc is not null), motivo_suspension = null
  where id = p_tienda;
end;
$$;

-- Admin: rechazar la verificación con motivo (la tienda sigue pendiente) -----

create function public.rechazar_verificacion(p_tienda uuid, p_motivo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede rechazar verificaciones';
  end if;
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'Escribe el motivo del rechazo';
  end if;

  update public.verificaciones
  set estado = 'rechazada', motivo_rechazo = trim(p_motivo), revisado_por = auth.uid(), revisado_en = now()
  where tienda = p_tienda and estado = 'pendiente';
  if not found then
    raise exception 'La verificación no está pendiente';
  end if;
end;
$$;

-- Admin: suspender una tienda (deja de verse en el feed) -------------------

create function public.suspender_tienda(p_tienda uuid, p_motivo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un admin puede suspender tiendas';
  end if;
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'Escribe el motivo de la suspensión';
  end if;

  update public.tiendas
  set estado = 'suspendida', motivo_suspension = trim(p_motivo)
  where id = p_tienda;
  if not found then
    raise exception 'Tienda no encontrada';
  end if;
end;
$$;

revoke execute on function
  public.enviar_verificacion(text, text, text, text, text, text),
  public.aprobar_tienda(uuid),
  public.rechazar_verificacion(uuid, text),
  public.suspender_tienda(uuid, text)
from public, anon;

grant execute on function
  public.enviar_verificacion(text, text, text, text, text, text),
  public.aprobar_tienda(uuid),
  public.rechazar_verificacion(uuid, text),
  public.suspender_tienda(uuid, text)
to authenticated;

-- Storage: bucket privado "identidad" ----------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('identidad', 'identidad', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "identidad: subir a mi tienda"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'identidad'
    and (storage.foldername(name))[1] in (
      select id::text from public.tiendas where dueno = (select auth.uid())
    )
  );

create policy "identidad: ver la mía o todas si soy admin"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'identidad'
    and (
      public.es_admin()
      or (storage.foldername(name))[1] in (
        select id::text from public.tiendas where dueno = (select auth.uid())
      )
    )
  );

-- El dueño la borra al cerrar su cuenta.
create policy "identidad: borrar la mía"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'identidad'
    and (storage.foldername(name))[1] in (
      select id::text from public.tiendas where dueno = (select auth.uid())
    )
  );
