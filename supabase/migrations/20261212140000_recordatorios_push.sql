-- Recordatorios push diarios (10:00 de Lima):
--   1. sin_leer: notificaciones sin abrir con más de 2 días → un recordatorio por tanda
--      (no se repite si no llegan notificaciones nuevas desde el último).
--   2. bienvenida: cuenta nueva (1 a 7 días, no admin) que no giró la ruleta → máximo 2
--      recordatorios, con al menos 3 días entre uno y otro.
-- Son push directos: no crean filas en notificaciones (no inflan la campanita).

create table public.recordatorios (
  id bigint generated always as identity primary key,
  usuario uuid not null references public.perfiles (id) on delete cascade,
  tipo text not null check (tipo in ('sin_leer', 'bienvenida')),
  enviado_en timestamptz not null default now()
);

create index recordatorios_usuario_idx on public.recordatorios (usuario, tipo, enviado_en desc);

alter table public.recordatorios enable row level security;
revoke all on table public.recordatorios from anon, authenticated;

-- Push a todos los dispositivos de un usuario (sin guardar notificación).
create function public.push_directo(p_usuario uuid, p_titulo text, p_cuerpo text, p_ruta text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mensajes jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', t.token,
    'title', p_titulo,
    'body', p_cuerpo,
    'sound', 'default',
    'channelId', 'default',
    'data', jsonb_build_object('ruta', p_ruta)
  ))
  into v_mensajes
  from public.push_tokens t
  where t.usuario = p_usuario;

  if v_mensajes is null then
    return false;
  end if;
  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := v_mensajes,
    headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
  );
  return true;
end;
$$;

revoke execute on function public.push_directo(uuid, text, text, text) from public, anon, authenticated;

create function public.enviar_recordatorios()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
begin
  -- 1. Notificaciones sin leer con más de 2 días.
  for v in
    select n.usuario, count(*) as cantidad
    from public.notificaciones n
    where not n.leida
      and n.creado_en < now() - interval '2 days'
      -- Solo si hay alguna sin leer posterior al último recordatorio (una vez por tanda).
      and n.creado_en > coalesce(
        (select max(r.enviado_en) from public.recordatorios r
          where r.usuario = n.usuario and r.tipo = 'sin_leer'),
        '-infinity'::timestamptz)
    group by n.usuario
  loop
    if public.push_directo(
      v.usuario,
      'Tienes novedades en Mío 10',
      case when v.cantidad = 1 then 'Tienes 1 notificación sin leer. Échale un ojo 🌿'
           else 'Tienes ' || v.cantidad || ' notificaciones sin leer. Échales un ojo 🌿' end,
      '/notificaciones'
    ) then
      insert into public.recordatorios (usuario, tipo) values (v.usuario, 'sin_leer');
    end if;
  end loop;

  -- 2. Regalo de bienvenida sin reclamar.
  for v in
    select p.id as usuario
    from public.perfiles p
    where p.rol <> 'admin'
      and p.creado_en between now() - interval '7 days' and now() - interval '1 day'
      and not exists (select 1 from public.cupones c where c.usuario = p.id and c.origen = 'bienvenida')
      and (select count(*) from public.recordatorios r where r.usuario = p.id and r.tipo = 'bienvenida') < 2
      and not exists (
        select 1 from public.recordatorios r
        where r.usuario = p.id and r.tipo = 'bienvenida' and r.enviado_en > now() - interval '3 days'
      )
  loop
    if public.push_directo(
      v.usuario,
      'Tu regalo de bienvenida te espera 🎁',
      'Gira la ruleta y gana hasta S/ 30 de descuento. ¡Solo por unos días!',
      '/'
    ) then
      insert into public.recordatorios (usuario, tipo) values (v.usuario, 'bienvenida');
    end if;
  end loop;
end;
$$;

revoke execute on function public.enviar_recordatorios() from public, anon, authenticated;

-- 15:00 UTC = 10:00 en Lima (sin horario de verano).
select cron.schedule('enviar-recordatorios', '0 15 * * *', $$ select public.enviar_recordatorios(); $$);
