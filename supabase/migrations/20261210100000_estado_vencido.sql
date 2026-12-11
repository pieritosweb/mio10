-- Estado nuevo: vencido (el comprador no envió el voucher a tiempo). Va solo: Postgres
-- no deja usar un valor de enum en la misma transacción en que se agrega.

alter type public.estado_orden add value if not exists 'vencido';
