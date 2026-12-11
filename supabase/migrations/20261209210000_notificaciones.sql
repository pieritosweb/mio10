-- Notificaciones: se guardan en una tabla (pantalla y campanita en la app, en tiempo real)
-- y, si el usuario tiene tokens push, también se envían por el servicio push de Expo.
-- Las crean solo los triggers de la base: el cliente no puede inventarse notificaciones.

create extension if not exists pg_net with schema extensions;

-- Tablas ------------------------------------------------------------------------

create table public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  usuario uuid not null references public.perfiles (id) on delete cascade,
  tipo text not null,
  titulo text not null,
  cuerpo text not null,
  -- Pantalla que abre al tocarla (ruta de expo-router).
  ruta text,
  leida boolean not null default false,
  creado_en timestamptz not null default now()
);

create index notificaciones_usuario_idx on public.notificaciones (usuario, creado_en desc);

create table public.push_tokens (
  token text primary key,
  usuario uuid not null references public.perfiles (id) on delete cascade,
  plataforma text,
  actualizado_en timestamptz not null default now()
);

create index push_tokens_usuario_idx on public.push_tokens (usuario);

alter table public.notificaciones enable row level security;
alter table public.push_tokens enable row level security;

revoke all on table public.notificaciones, public.push_tokens from anon, authenticated;
grant select, delete on public.notificaciones to authenticated;
grant update (leida) on public.notificaciones to authenticated;
grant select, delete on public.push_tokens to authenticated;

create policy "veo mis notificaciones" on public.notificaciones
  for select to authenticated using (usuario = (select auth.uid()));
create policy "marco mis notificaciones" on public.notificaciones
  for update to authenticated using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
create policy "borro mis notificaciones" on public.notificaciones
  for delete to authenticated using (usuario = (select auth.uid()));

create policy "veo mis tokens" on public.push_tokens
  for select to authenticated using (usuario = (select auth.uid()));
create policy "borro mis tokens" on public.push_tokens
  for delete to authenticated using (usuario = (select auth.uid()));

-- Tiempo real para la campanita (respeta la RLS de arriba).
alter publication supabase_realtime add table public.notificaciones;

-- Registrar el token push del dispositivo. Un teléfono puede cambiar de cuenta:
-- el token pasa al usuario actual.
create function public.registrar_push_token(p_token text, p_plataforma text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión';
  end if;
  insert into public.push_tokens (token, usuario, plataforma)
  values (p_token, auth.uid(), p_plataforma)
  on conflict (token) do update
    set usuario = excluded.usuario, plataforma = excluded.plataforma, actualizado_en = now();
end;
$$;

revoke execute on function public.registrar_push_token(text, text) from public, anon;
grant execute on function public.registrar_push_token(text, text) to authenticated;

-- Crear y enviar ----------------------------------------------------------------

create function public.notificar(p_usuario uuid, p_tipo text, p_titulo text, p_cuerpo text, p_ruta text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notificaciones (usuario, tipo, titulo, cuerpo, ruta)
  select p_usuario, p_tipo, p_titulo, p_cuerpo, p_ruta
  where p_usuario is not null;
$$;

revoke execute on function public.notificar(uuid, text, text, text, text) from public, anon, authenticated;

-- Al crear una notificación, se manda push a los dispositivos del usuario (si tiene).
create function public.enviar_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mensajes jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', t.token,
    'title', new.titulo,
    'body', new.cuerpo,
    'sound', 'default',
    'channelId', 'default',
    'data', jsonb_build_object('ruta', new.ruta, 'notificacion', new.id)
  ))
  into v_mensajes
  from public.push_tokens t
  where t.usuario = new.usuario;

  if v_mensajes is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_mensajes,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
    );
  end if;
  return new;
end;
$$;

revoke execute on function public.enviar_push() from public, anon, authenticated;

create trigger enviar_push
  after insert on public.notificaciones
  for each row execute function public.enviar_push();

-- Eventos de pedidos ----------------------------------------------------------------

create function public.notificar_orden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tienda public.tiendas;
  v_comprador text;
  v_codigo text := '#' || upper(left(new.id::text, 8));
  v_total text := 'S/ ' || to_char(new.total, 'FM999999990.00');
  v_ruta_comprador text := '/checkout/' || new.id;
  v_ruta_tienda text := '/pedidos';
begin
  select * into v_tienda from public.tiendas where id = new.tienda;
  select coalesce(nullif(btrim(nombre), ''), 'Un comprador') into v_comprador
  from public.perfiles where id = new.comprador;

  if tg_op = 'INSERT' then
    perform public.notificar(v_tienda.dueno, 'nuevo_pedido', '¡Nuevo pedido! 🌿',
      coalesce(v_comprador, 'Un comprador') || ' dijo ¡Mío! por ' || v_total || '. Espera su voucher.', v_ruta_tienda);
    return new;
  end if;

  if new.estado = old.estado then
    return new;
  end if;

  case new.estado
    when 'en_validacion' then
      perform public.notificar(v_tienda.dueno, 'voucher', 'Voucher recibido',
        'Revisa el pago del pedido ' || v_codigo || ' (' || v_total || ') y valídalo.', v_ruta_tienda);
    when 'pagado' then
      perform public.notificar(new.comprador, 'pago_validado', 'Pago validado ✓',
        v_tienda.nombre || ' confirmó tu pago. Está preparando tu pedido.', v_ruta_comprador);
    when 'enviado' then
      perform public.notificar(new.comprador, 'en_camino', 'Tu pedido va en camino 🚚',
        v_tienda.nombre || ' ya lo envió' ||
        coalesce('. Código de seguimiento: ' || nullif(btrim(new.tracking), ''), '.'), v_ruta_comprador);
    when 'entregado' then
      perform public.notificar(v_tienda.dueno, 'entregado', 'Pedido entregado',
        'El comprador confirmó que recibió el pedido ' || v_codigo || '.', v_ruta_tienda);
    when 'anulado' then
      perform public.notificar(new.comprador, 'anulado', 'Pedido anulado',
        v_tienda.nombre || ' anuló tu pedido ' || v_codigo || '.', v_ruta_comprador);
    when 'cancelado' then
      if auth.uid() is not distinct from new.comprador then
        perform public.notificar(v_tienda.dueno, 'cancelado', 'Pedido cancelado',
          'El comprador canceló el pedido ' || v_codigo || '. El stock volvió a tu tienda.', v_ruta_tienda);
      else
        -- Sin usuario: lo canceló el job por falta de pago.
        perform public.notificar(new.comprador, 'vencido', 'Tu pedido venció',
          'No recibimos tu voucher a tiempo y el pedido ' || v_codigo || ' se canceló.', v_ruta_comprador);
        perform public.notificar(v_tienda.dueno, 'vencido', 'Pedido vencido',
          'El pedido ' || v_codigo || ' venció sin pago. El stock volvió a tu tienda.', v_ruta_tienda);
      end if;
    else
      null;
  end case;
  return new;
end;
$$;

revoke execute on function public.notificar_orden() from public, anon, authenticated;

create trigger notificar_orden
  after insert or update of estado on public.ordenes
  for each row execute function public.notificar_orden();

-- Eventos de tiendas y verificación -------------------------------------------------

create function public.notificar_tienda()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.estado = old.estado then
    return new;
  end if;
  if new.estado = 'aprobada' then
    perform public.notificar(new.dueno, 'tienda_aprobada',
      case when old.estado = 'suspendida' then 'Tu tienda volvió a estar activa' else '¡Tu tienda está aprobada! 🎉' end,
      'Tus plantas publicadas ya aparecen en el feed.', '/vendedor');
  elsif new.estado = 'suspendida' then
    perform public.notificar(new.dueno, 'tienda_suspendida', 'Tu tienda fue suspendida',
      coalesce(new.motivo_suspension, 'Escríbenos para más detalles.'), '/vendedor');
  end if;
  return new;
end;
$$;

revoke execute on function public.notificar_tienda() from public, anon, authenticated;

create trigger notificar_tienda
  after update of estado on public.tiendas
  for each row execute function public.notificar_tienda();

create function public.notificar_verificacion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tienda public.tiendas;
begin
  if tg_op = 'UPDATE' and new.estado = old.estado and new.consentimiento_en = old.consentimiento_en then
    return new;
  end if;
  select * into v_tienda from public.tiendas where id = new.tienda;

  if new.estado = 'pendiente' then
    -- Aviso a todos los admins.
    insert into public.notificaciones (usuario, tipo, titulo, cuerpo, ruta)
    select p.id, 'verificacion_nueva', 'Verificación por revisar',
      v_tienda.nombre || ' envió sus documentos.', '/admin/' || new.tienda
    from public.perfiles p
    where p.rol = 'admin';
  elsif new.estado = 'rechazada' then
    perform public.notificar(v_tienda.dueno, 'verificacion_rechazada', 'Verificación rechazada',
      coalesce(new.motivo_rechazo, 'Revisa tus datos') || '. Corrige y reenvía.', '/vendedor/verificacion');
  end if;
  return new;
end;
$$;

revoke execute on function public.notificar_verificacion() from public, anon, authenticated;

create trigger notificar_verificacion
  after insert or update on public.verificaciones
  for each row execute function public.notificar_verificacion();
