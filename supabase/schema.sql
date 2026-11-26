-- =====================================================================
--  EASYGO · Esquema de base de datos (PostgreSQL / Supabase)
--  Ejecutar completo en: Supabase > SQL Editor > New query > Run
--  Es seguro volver a ejecutarlo: borra y recrea las tablas del proyecto.
-- =====================================================================

drop table if exists opinion_causas cascade;
drop table if exists alertas cascade;
drop table if exists opiniones cascade;
drop table if exists terminales cascade;
drop table if exists causas cascade;
drop table if exists servicios cascade;
drop table if exists configuracion cascade;

-- ---------- Servicios y causas de un voto negativo ----------
create table servicios (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nombre text not null,
  icono text not null default 'aula',
  orden int not null default 0,
  activo boolean not null default true
);

create table causas (
  id uuid primary key default gen_random_uuid(),
  servicio_id uuid not null references servicios(id) on delete cascade,
  texto text not null,
  orden int not null default 0,
  activo boolean not null default true
);
create index causas_servicio_idx on causas (servicio_id, orden);

-- ---------- Terminales (cada tablet / kiosko) ----------
-- No se guarda ningún dato de personas: solo un código anónimo del equipo.
create table terminales (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  servicio_id uuid references servicios(id) on delete set null,
  ultima_conexion timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Opiniones (100 % anónimas) ----------
create table opiniones (
  id uuid primary key default gen_random_uuid(),
  servicio_id uuid not null references servicios(id) on delete cascade,
  terminal_id uuid references terminales(id) on delete set null,
  calificacion smallint not null check (calificacion between 1 and 5),
  comentario text check (comentario is null or char_length(comentario) <= 300),
  created_at timestamptz not null default now()
);
create index opiniones_fecha_idx on opiniones (created_at desc);
create index opiniones_servicio_fecha_idx on opiniones (servicio_id, created_at desc);

create table opinion_causas (
  opinion_id uuid not null references opiniones(id) on delete cascade,
  causa_id uuid not null references causas(id) on delete cascade,
  primary key (opinion_id, causa_id)
);
create index opinion_causas_causa_idx on opinion_causas (causa_id);

-- ---------- Alertas ----------
create table alertas (
  id uuid primary key default gen_random_uuid(),
  servicio_id uuid references servicios(id) on delete cascade,
  terminal_id uuid references terminales(id) on delete cascade,
  tipo text not null check (tipo in ('pico_negativo','racha','caida','recurrente','terminal_inactivo')),
  detalle text not null,
  causa_principal text,
  estado text not null default 'nueva' check (estado in ('nueva','en_atencion','resuelta')),
  nota text,
  created_at timestamptz not null default now(),
  atendida_at timestamptz,
  resuelta_at timestamptz
);
create index alertas_estado_idx on alertas (estado, created_at desc);
create index alertas_tipo_idx on alertas (tipo, servicio_id, created_at desc);

-- ---------- Configuración de umbrales ----------
create table configuracion (
  clave text primary key,
  valor numeric not null,
  descripcion text not null
);

-- ---------- Seguridad (RLS) ----------
-- El kiosko NO escribe directo en la base: pasa por la API del servidor.
-- Aquí solo se permite: lectura pública de servicios/causas y control total al admin autenticado.
alter table servicios enable row level security;
alter table causas enable row level security;
alter table terminales enable row level security;
alter table opiniones enable row level security;
alter table opinion_causas enable row level security;
alter table alertas enable row level security;
alter table configuracion enable row level security;

create policy "servicios lectura publica" on servicios for select to anon, authenticated using (activo);
create policy "causas lectura publica" on causas for select to anon, authenticated using (activo);

create policy "admin servicios" on servicios for all to authenticated using (true) with check (true);
create policy "admin causas" on causas for all to authenticated using (true) with check (true);
create policy "admin terminales" on terminales for all to authenticated using (true) with check (true);
create policy "admin opiniones" on opiniones for all to authenticated using (true) with check (true);
create policy "admin opinion_causas" on opinion_causas for all to authenticated using (true) with check (true);
create policy "admin alertas" on alertas for all to authenticated using (true) with check (true);
create policy "admin configuracion" on configuracion for all to authenticated using (true) with check (true);
