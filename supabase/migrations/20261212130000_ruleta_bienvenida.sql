-- Ruleta de bienvenida: cada cuenta nueva gira una vez y gana un cupón en soles.
-- Por ahora el cupón solo se guarda (se mostrará en la app); se podrá usar cuando
-- existan los pagos dentro de la app. El premio se sortea aquí, nunca en el teléfono.

create table public.cupones (
  id uuid primary key default gen_random_uuid(),
  usuario uuid not null references public.perfiles (id) on delete cascade,
  origen text not null check (origen in ('bienvenida')),
  monto numeric(10, 2) not null check (monto > 0),
  pedido_minimo numeric(10, 2) not null default 0 check (pedido_minimo >= 0),
  vence_en timestamptz not null,
  usado_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (usuario, origen)
);

alter table public.cupones enable row level security;
revoke all on table public.cupones from anon, authenticated;
grant select on public.cupones to authenticated;

create policy "veo mis cupones" on public.cupones
  for select to authenticated using (usuario = (select auth.uid()));

-- Girar: una sola vez por cuenta (si ya giró, devuelve el mismo premio).
-- Probabilidades: S/ 5 → 55 %, S/ 10 → 30 %, S/ 15 → 12 %, S/ 30 → 3 %.
create function public.girar_ruleta()
returns table (monto numeric, pedido_minimo numeric, vence_en timestamptz, nuevo boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_cupon public.cupones;
  v_azar double precision := random();
begin
  if v_uid is null then
    raise exception 'Inicia sesión para girar';
  end if;
  if exists (select 1 from public.perfiles where id = v_uid and rol = 'admin') then
    raise exception 'Las cuentas admin no participan';
  end if;

  select * into v_cupon from public.cupones c where c.usuario = v_uid and c.origen = 'bienvenida';
  if found then
    return query select v_cupon.monto, v_cupon.pedido_minimo, v_cupon.vence_en, false;
    return;
  end if;

  insert into public.cupones (usuario, origen, monto, pedido_minimo, vence_en)
  values (
    v_uid, 'bienvenida',
    case when v_azar < 0.55 then 5 when v_azar < 0.85 then 10 when v_azar < 0.97 then 15 else 30 end,
    40,
    now() + interval '30 days'
  )
  on conflict (usuario, origen) do nothing
  returning * into v_cupon;

  -- Dos giros a la vez: el segundo devuelve el premio del primero.
  if v_cupon.id is null then
    select * into v_cupon from public.cupones c where c.usuario = v_uid and c.origen = 'bienvenida';
    return query select v_cupon.monto, v_cupon.pedido_minimo, v_cupon.vence_en, false;
    return;
  end if;

  return query select v_cupon.monto, v_cupon.pedido_minimo, v_cupon.vence_en, true;
end;
$$;

revoke execute on function public.girar_ruleta() from public, anon;
grant execute on function public.girar_ruleta() to authenticated;
