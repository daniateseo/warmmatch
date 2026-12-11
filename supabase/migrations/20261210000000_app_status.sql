-- Tabla mínima para validar la conexión desde la app (lectura pública, sin escritura anónima)
create table if not exists public.app_status (
  id bigint generated always as identity primary key,
  mensaje text not null,
  creado_en timestamptz not null default now()
);

alter table public.app_status enable row level security;

create policy "lectura publica de app_status"
  on public.app_status for select
  to anon, authenticated
  using (true);

insert into public.app_status (mensaje) values ('WarmMatch conectado a Supabase');
