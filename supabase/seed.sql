-- =====================================================================
--  EASYGO · Datos iniciales: servicios, causas y umbrales de alertas
--  Ejecutar DESPUÉS de schema.sql
-- =====================================================================

insert into servicios (slug, nombre, icono, orden) values
  ('biblioteca', 'Biblioteca', 'biblioteca', 1),
  ('cafeteria', 'Cafetería', 'cafeteria', 2),
  ('comedor', 'Comedor', 'comedor', 3),
  ('banos', 'Baños', 'banos', 4),
  ('laboratorio', 'Laboratorio', 'laboratorio', 5),
  ('secretaria', 'Secretaría', 'secretaria', 6),
  ('aula', 'Aula', 'aula', 7);

with c(slug, texto, orden) as (values
  ('biblioteca','Mucho ruido',1),
  ('biblioteca','No encontré el libro que buscaba',2),
  ('biblioteca','Pocos asientos o espacio',3),
  ('biblioteca','Computadoras con fallas',4),
  ('biblioteca','Atención lenta o poco amable',5),
  ('biblioteca','Wifi lento',6),
  ('biblioteca','Otro',99),

  ('cafeteria','Mucha cola',1),
  ('cafeteria','Precios altos',2),
  ('cafeteria','La comida no estaba en buen estado',3),
  ('cafeteria','Atención poco amable',4),
  ('cafeteria','Faltaba variedad',5),
  ('cafeteria','Poca limpieza',6),
  ('cafeteria','Otro',99),

  ('comedor','Mucha espera',1),
  ('comedor','Porción pequeña',2),
  ('comedor','La comida estaba fría o sin sabor',3),
  ('comedor','Faltaban mesas',4),
  ('comedor','Poca limpieza',5),
  ('comedor','Atención poco amable',6),
  ('comedor','Otro',99),

  ('banos','Falta de limpieza',1),
  ('banos','Sin papel o jabón',2),
  ('banos','Mal olor',3),
  ('banos','Algo malogrado (caño, puerta, luz)',4),
  ('banos','Sin agua',5),
  ('banos','Otro',99),

  ('laboratorio','Equipos malogrados',1),
  ('laboratorio','Faltaban materiales',2),
  ('laboratorio','Internet o software con fallas',3),
  ('laboratorio','Mucho calor o poco espacio',4),
  ('laboratorio','Poca atención del personal',5),
  ('laboratorio','Otro',99),

  ('secretaria','Mucha espera',1),
  ('secretaria','Poca información clara',2),
  ('secretaria','Atención poco amable',3),
  ('secretaria','El trámite demoró mucho',4),
  ('secretaria','Sistema o página con fallas',5),
  ('secretaria','Otro',99),

  ('aula','Proyector o pizarra con fallas',1),
  ('aula','Mucho calor o frío',2),
  ('aula','Carpetas en mal estado',3),
  ('aula','Ruido externo',4),
  ('aula','Poca iluminación',5),
  ('aula','Wifi lento',6),
  ('aula','Otro',99)
)
insert into causas (servicio_id, texto, orden)
select s.id, c.texto, c.orden from c join servicios s on s.slug = c.slug;

-- Umbrales de alertas. Valores pensados para una DEMO (se notan con pocos votos).
-- Para uso real súbelos desde el panel: Configuración.
insert into configuracion (clave, valor, descripcion) values
  ('pico_negativo_votos', 2, 'Votos negativos (carita 1 o 2) que activan la alerta de pico'),
  ('pico_negativo_minutos', 10, 'Ventana de tiempo del pico, en minutos'),
  ('racha_muy_mala', 3, 'Votos "Muy mal" seguidos en un servicio que activan la alerta de racha'),
  ('caida_puntos', 1, 'Puntos que debe bajar el promedio de la última hora frente al del día'),
  ('caida_min_votos', 5, 'Mínimo de votos en la última hora para evaluar la caída'),
  ('recurrente_votos', 5, 'Veces que se repite la misma causa para activar el problema recurrente'),
  ('recurrente_minutos', 60, 'Ventana de tiempo del problema recurrente, en minutos'),
  ('terminal_inactivo_horas', 2, 'Horas sin conexión para marcar un terminal como inactivo'),
  ('votos_max_por_minuto', 5, 'Votos máximos por minuto de un mismo terminal (anti spam)');
