-- Un celular, una persona: el teléfono del perfil viene del login y no se edita,
-- y dos tiendas no pueden compartir WhatsApp (que también es su Yape/Plin).

revoke update (telefono) on public.perfiles from authenticated;

create unique index perfiles_telefono_unico on public.perfiles (telefono) where telefono is not null;

-- Se comparan solo los dígitos, para que "+51987..." y "51987..." cuenten como el mismo.
create unique index tiendas_whatsapp_unico
  on public.tiendas ((regexp_replace(whatsapp, '\D', '', 'g')))
  where whatsapp is not null;
