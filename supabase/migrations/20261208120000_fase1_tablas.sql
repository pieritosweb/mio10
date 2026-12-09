-- Fase 1: tablas base (tiendas y venta a precio fijo).
-- Subastas y pujas van en la fase 2.

-- Tipos ---------------------------------------------------------------------

create type public.rol_usuario as enum ('comprador', 'vendedor', 'admin');
create type public.estado_tienda as enum ('pendiente', 'aprobada', 'suspendida');
create type public.tipo_producto as enum ('fijo', 'subasta');
create type public.estado_producto as enum ('borrador', 'publicado', 'agotado', 'archivado');
create type public.estado_orden as enum ('pendiente_pago', 'pagado', 'enviado', 'entregado', 'cancelado');
create type public.tipo_reporte as enum ('producto', 'tienda', 'usuario');
create type public.estado_reporte as enum ('abierto', 'revisado', 'descartado');

-- Utilidad: mantener actualizado_en ----------------------------------------

create function public.set_actualizado_en()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

-- perfiles -------------------------------------------------------------------

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text check (char_length(nombre) <= 80),
  telefono text check (char_length(telefono) <= 20),
  rol public.rol_usuario not null default 'comprador',
  creado_en timestamptz not null default now()
);

-- Crea el perfil al registrarse (OTP o Google).
create function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre, telefono)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.phone
  );
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- tiendas --------------------------------------------------------------------
-- Suposición: una tienda por usuario.

create table public.tiendas (
  id uuid primary key default gen_random_uuid(),
  dueno uuid not null unique default auth.uid() references public.perfiles (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 60),
  logo_path text,
  descripcion text check (char_length(descripcion) <= 1000),
  ciudad text check (char_length(ciudad) <= 60),
  whatsapp text check (whatsapp ~ '^\+?[0-9]{9,15}$'),
  estado public.estado_tienda not null default 'pendiente',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create trigger tiendas_actualizado_en
  before update on public.tiendas
  for each row execute function public.set_actualizado_en();

-- Al registrar una tienda, el dueño pasa a ser vendedor.
create function public.marcar_vendedor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.perfiles set rol = 'vendedor'
  where id = new.dueno and rol = 'comprador';
  return new;
end;
$$;

create trigger al_crear_tienda
  after insert on public.tiendas
  for each row execute function public.marcar_vendedor();

-- productos ------------------------------------------------------------------

create table public.productos (
  id uuid primary key default gen_random_uuid(),
  tienda uuid not null references public.tiendas (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 3 and 80),
  descripcion text check (char_length(descripcion) <= 2000),
  categoria text check (char_length(categoria) <= 40),
  fotos text[] not null default '{}' check (cardinality(fotos) <= 8),  -- rutas en el bucket "fotos"
  tipo public.tipo_producto not null default 'fijo',
  precio numeric(10, 2) not null check (precio > 0),                 -- soles
  stock integer not null default 1 check (stock >= 0),
  estado public.estado_producto not null default 'borrador',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index productos_tienda_idx on public.productos (tienda);
create index productos_feed_idx on public.productos (estado, creado_en desc);
create index productos_categoria_idx on public.productos (categoria) where estado = 'publicado';

create trigger productos_actualizado_en
  before update on public.productos
  for each row execute function public.set_actualizado_en();

-- ordenes --------------------------------------------------------------------
-- comprador y tienda quedan en null si se borra la cuenta, para conservar el historial del otro lado.

create table public.ordenes (
  id uuid primary key default gen_random_uuid(),
  comprador uuid references public.perfiles (id) on delete set null,
  tienda uuid references public.tiendas (id) on delete set null,
  total numeric(10, 2) not null check (total >= 0),
  estado public.estado_orden not null default 'pendiente_pago',
  direccion text check (char_length(direccion) <= 300),
  voucher_path text,                -- ruta en el bucket privado "vouchers"
  tracking text check (char_length(tracking) <= 100),
  pagar_antes timestamptz,          -- vence la reserva si no hay voucher
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index ordenes_comprador_idx on public.ordenes (comprador, creado_en desc);
create index ordenes_tienda_idx on public.ordenes (tienda, creado_en desc);
create index ordenes_vencidas_idx on public.ordenes (pagar_antes)
  where estado = 'pendiente_pago' and voucher_path is null;

create trigger ordenes_actualizado_en
  before update on public.ordenes
  for each row execute function public.set_actualizado_en();

create table public.orden_items (
  id uuid primary key default gen_random_uuid(),
  orden uuid not null references public.ordenes (id) on delete cascade,
  producto uuid references public.productos (id) on delete set null,
  cantidad integer not null check (cantidad > 0),
  precio_unitario numeric(10, 2) not null check (precio_unitario > 0)
);

create index orden_items_orden_idx on public.orden_items (orden);
create index orden_items_producto_idx on public.orden_items (producto);

-- reportes y bloqueos (requisito de las tiendas de apps) -------------------
-- La moderación se hace desde el panel de Supabase.

create table public.reportes (
  id uuid primary key default gen_random_uuid(),
  reportante uuid default auth.uid() references public.perfiles (id) on delete set null,
  tipo public.tipo_reporte not null,
  objetivo uuid not null,          -- id del producto, tienda o perfil
  motivo text not null check (char_length(motivo) between 3 and 1000),
  estado public.estado_reporte not null default 'abierto',
  creado_en timestamptz not null default now()
);

create table public.bloqueos (
  bloqueador uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  bloqueado uuid not null references public.perfiles (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (bloqueador, bloqueado),
  check (bloqueador <> bloqueado)
);

create index bloqueos_bloqueado_idx on public.bloqueos (bloqueado);
