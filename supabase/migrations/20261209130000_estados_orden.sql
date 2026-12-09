-- Estados nuevos de la orden (van solos: Postgres no deja usar un valor de enum
-- en la misma transacción en que se agrega).
--   en_validacion: el comprador subió voucher y dirección; la tienda debe validar.
--   anulado:       la orden se canceló por un bloqueo entre comprador y tienda.

alter type public.estado_orden add value if not exists 'en_validacion' after 'pendiente_pago';
alter type public.estado_orden add value if not exists 'anulado';
