-- Una persona o negocio, una tienda: el DNI y el RUC no se repiten entre verificaciones.
-- (Reenviar desde la misma tienda actualiza su propia fila, así que no choca consigo misma.)

create unique index verificaciones_dni_unico on public.verificaciones (dni);

create unique index verificaciones_ruc_unico on public.verificaciones (ruc) where ruc is not null;
