-- Avatar del usuario: uno de los avatares de plantas de la app ("preset:<nombre>") o una
-- foto propia en el bucket público "avatares", dentro de su carpeta ("<uid>/...").

alter table public.perfiles
  add column avatar text
  check (
    avatar is null
    or avatar ~ '^preset:[a-z]{2,20}$'
    -- Solo una foto de su propia carpeta: no puede apuntar a archivos de otros.
    or (char_length(avatar) <= 200 and starts_with(avatar, id::text || '/'))
  );

grant update (avatar) on public.perfiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

create policy "avatares: subir a mi carpeta"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatares: borrar los míos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Reseñas: el avatar del autor se guarda junto a su nombre (perfiles no es público) ----

alter table public.resenas add column autor_avatar text;

create or replace function public.resenar_orden(p_orden uuid, p_estrellas integer, p_comentario text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_orden public.ordenes;
  v_perfil public.perfiles;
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

  select * into v_perfil from public.perfiles where id = v_uid;

  insert into public.resenas (orden, tienda, autor, autor_nombre, autor_avatar, estrellas, comentario)
  values (p_orden, v_orden.tienda, v_uid, public.nombre_de_pila(v_perfil.nombre), v_perfil.avatar, p_estrellas,
          nullif(btrim(p_comentario), ''))
  on conflict (orden) do update
    set estrellas = excluded.estrellas,
        comentario = excluded.comentario,
        autor_nombre = excluded.autor_nombre,
        autor_avatar = excluded.autor_avatar,
        actualizado_en = now();
end;
$$;

create function public.nombre_de_pila(p_nombre text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(split_part(nullif(btrim(p_nombre), ''), ' ', 1), 'Comprador');
$$;

-- Si cambia su nombre o avatar, sus reseñas lo reflejan.
create function public.actualizar_autor_resenas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.resenas
  set autor_nombre = public.nombre_de_pila(new.nombre), autor_avatar = new.avatar
  where autor = new.id;
  return null;
end;
$$;

create trigger actualizar_autor_resenas
  after update of nombre, avatar on public.perfiles
  for each row execute function public.actualizar_autor_resenas();

revoke execute on function public.actualizar_autor_resenas() from public, anon, authenticated;
