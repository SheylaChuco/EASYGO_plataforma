-- =====================================================================
--  EASYGO · Datos de ejemplo (opcional, solo para que los gráficos no salgan vacíos)
--  Ejecutar DESPUÉS de seed.sql. Genera opiniones de los últimos 30 días.
--  Las opiniones más recientes tienen más de 3 horas de antigüedad para no
--  activar alertas por sí solas. Para borrarlas: delete from opiniones;
-- =====================================================================

do $$
declare
  s record;
  d int;
  n int;
  i int;
  r double precision;
  cal int;
  oid uuid;
  ts timestamptz;
  base double precision;
  hoy_lima timestamp := date_trunc('day', now() at time zone 'America/Lima');
  comentarios text[] := array[
    'Podrían mejorar la atención en horas punta.',
    'Muy buen servicio, gracias.',
    'Tardaron más de lo normal.',
    'Todo estuvo en orden.',
    'Falta mantenimiento.',
    'Excelente, sigan así.'
  ];
begin
  for s in select id, slug from servicios loop
    base := case s.slug
      when 'biblioteca' then 0.78 when 'cafeteria' then 0.58 when 'comedor' then 0.62
      when 'banos' then 0.42 when 'laboratorio' then 0.68 when 'secretaria' then 0.52
      else 0.72 end;
    for d in 0..29 loop
      n := 7 + floor(random() * 10)::int;
      for i in 1..n loop
        ts := (hoy_lima - make_interval(days => d) + make_interval(secs => (7 + random() * 13) * 3600)) at time zone 'America/Lima';
        continue when ts > now() - interval '3 hours';
        r := random();
        if r < base then
          cal := 4 + (random() < 0.5)::int;
        elsif r < base + (1 - base) * 0.3 then
          cal := 3;
        else
          cal := 1 + (random() < 0.55)::int;
        end if;
        insert into opiniones (servicio_id, calificacion, comentario, created_at)
        values (s.id, cal, case when random() < 0.12 then comentarios[1 + floor(random() * 6)::int] end, ts)
        returning id into oid;
        if cal <= 2 then
          insert into opinion_causas (opinion_id, causa_id)
          select oid, c.id from causas c where c.servicio_id = s.id
          order by random() limit 1 + (random() < 0.3)::int;
        end if;
      end loop;
    end loop;
  end loop;
end $$;
