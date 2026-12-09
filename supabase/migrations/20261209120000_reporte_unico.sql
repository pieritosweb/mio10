-- Un usuario solo puede tener un reporte abierto por objetivo.
-- Cuando el moderador lo marca como revisado o descartado, puede volver a reportar.

-- Por si hubiera duplicados: se queda el más antiguo abierto y el resto pasa a descartado.
update public.reportes r
set estado = 'descartado'
where r.estado = 'abierto'
  and exists (
    select 1 from public.reportes r2
    where r2.estado = 'abierto'
      and r2.reportante = r.reportante
      and r2.tipo = r.tipo
      and r2.objetivo = r.objetivo
      and (r2.creado_en, r2.id) < (r.creado_en, r.id)
  );

create unique index reportes_abierto_unico
  on public.reportes (reportante, tipo, objetivo)
  where estado = 'abierto';
