-- Spark: seguridad (mayoría de edad + reglas, bloquear, reportar, métrica agregada para organizador).
-- Aplicada vía MCP como "spark_seguridad".
-- Modelo de privacidad intacto: tablas con RLS sin políticas; todo pasa por RPC SECURITY DEFINER
-- que validan el token secreto (private.spark_yo). Nunca se expone nombre_pila, tokens ni reportes.

-- 1) Bloqueos -----------------------------------------------------------------------------------
create table if not exists public.spark_bloqueos (
  de        uuid not null references public.spark_profiles(id) on delete cascade,
  para      uuid not null references public.spark_profiles(id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (de, para),
  check (de <> para)
);
create index if not exists spark_bloqueos_para_idx on public.spark_bloqueos (para);
alter table public.spark_bloqueos enable row level security;
revoke all on public.spark_bloqueos from anon, authenticated;

-- 2) Reportes -----------------------------------------------------------------------------------
-- de/para no llevan FK a propósito: si alguien sale de Spark el reporte (sin datos personales:
-- solo ids aleatorios + motivo) sigue contando para el umbral y para la métrica agregada.
create table if not exists public.spark_reportes (
  id        uuid primary key default gen_random_uuid(),
  event_id  uuid not null references public.events(id) on delete cascade,
  de        uuid not null,
  para      uuid not null,
  motivo    text not null check (motivo in ('incomodidad', 'lenguaje ofensivo', 'perfil falso', 'otro')),
  creado_en timestamptz not null default now(),
  unique (de, para),
  check (de <> para)
);
create index if not exists spark_reportes_para_idx on public.spark_reportes (para);
create index if not exists spark_reportes_event_idx on public.spark_reportes (event_id);
alter table public.spark_reportes enable row level security;
revoke all on public.spark_reportes from anon, authenticated;

-- Perfil oculto para todos si acumula >= 3 reportes de personas distintas.
create or replace function private.spark_oculto(p_para uuid)
returns boolean language sql stable set search_path to '' as $$
  select (select count(distinct r.de) from public.spark_reportes r where r.para = p_para) >= 3;
$$;
revoke all on function private.spark_oculto(uuid) from public;

-- ¿Hay bloqueo en cualquier dirección?
create or replace function private.spark_bloqueado(a uuid, b uuid)
returns boolean language sql stable set search_path to '' as $$
  select exists (select 1 from public.spark_bloqueos x where (x.de = a and x.para = b) or (x.de = b and x.para = a));
$$;
revoke all on function private.spark_bloqueado(uuid, uuid) from public;

-- 3) Alta con candado de mayoría de edad + reglas ----------------------------------------------
drop function if exists public.spark_unirse(uuid, text, text, text, text, text[]);
create function public.spark_unirse(
  p_event uuid, p_alias text, p_nombre_pila text, p_busca text, p_plan text, p_intereses text[],
  p_mayor_edad boolean default false
)
returns table(id uuid, token uuid)
language plpgsql security definer set search_path to '' as $function$
declare v_token uuid := gen_random_uuid(); v_id uuid;
begin
  if p_mayor_edad is not true then
    raise exception 'Para usar Spark debes confirmar que eres mayor de edad y aceptar las reglas';
  end if;
  if not exists (select 1 from public.events e where e.id = p_event and e.activo and e.spark_activo) then
    raise exception 'Spark no está activo en este evento';
  end if;
  delete from public.spark_profiles where expira_en <= now(); -- limpieza oportunista
  insert into public.spark_profiles (event_id, token_hash, alias, nombre_pila, busca, plan, intereses)
  values (p_event, sha256(convert_to(v_token::text, 'UTF8')), trim(p_alias), trim(p_nombre_pila), p_busca, p_plan, coalesce(p_intereses, '{}'))
  returning spark_profiles.id into v_id;
  return query select v_id, v_token;
end $function$;

-- 4) Sala: excluye bloqueos en ambas direcciones y perfiles con >= 3 reportes ------------------
create or replace function public.spark_sala(p_id uuid, p_token uuid)
returns table(id uuid, alias text, busca text, plan_comun boolean, intereses_comunes text[], afinidad integer, ya_te_interesa boolean)
language plpgsql stable security definer set search_path to '' as $function$
declare yo public.spark_profiles;
begin
  yo := private.spark_yo(p_id, p_token);
  if yo.id is null then raise exception 'Sesión Spark inválida o expirada'; end if;
  return query
  select o.id, o.alias, o.busca, (o.plan = yo.plan),
         array(select unnest(o.intereses) intersect select unnest(yo.intereses)),
         least(100,
           cardinality(array(select unnest(o.intereses) intersect select unnest(yo.intereses))) * 15
           + case when o.plan = yo.plan then 20 else 0 end
           + case when o.busca = yo.busca then 35 when 'lo que surja' in (o.busca, yo.busca) then 20 else 0 end
         )::int,
         exists (select 1 from public.spark_likes l where l.de = yo.id and l.para = o.id)
  from public.spark_profiles o
  where o.event_id = yo.event_id and o.id <> yo.id and o.expira_en > now()
    and not private.spark_bloqueado(yo.id, o.id)
    and not private.spark_oculto(o.id)
  order by 6 desc;
end $function$;

-- 5) Matches: sin bloqueados ni perfiles ocultos ------------------------------------------------
create or replace function public.spark_matches(p_id uuid, p_token uuid)
returns table(id uuid, alias text, nombre_pila text, plan text, intereses_comunes text[])
language plpgsql stable security definer set search_path to '' as $function$
declare yo public.spark_profiles;
begin
  yo := private.spark_yo(p_id, p_token);
  if yo.id is null then raise exception 'Sesión Spark inválida o expirada'; end if;
  return query
  select o.id, o.alias, o.nombre_pila, o.plan,
         array(select unnest(o.intereses) intersect select unnest(yo.intereses))
  from public.spark_profiles o
  join public.spark_likes a on a.de = yo.id and a.para = o.id
  join public.spark_likes b on b.de = o.id and b.para = yo.id
  where o.expira_en > now()
    and not private.spark_bloqueado(yo.id, o.id)
    and not private.spark_oculto(o.id);
end $function$;

-- 6) Me interesa: no se puede elegir a alguien bloqueado u oculto (mensaje neutro) -------------
create or replace function public.spark_me_interesa(p_id uuid, p_token uuid, p_para uuid)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare yo public.spark_profiles; o public.spark_profiles; v_af int;
begin
  yo := private.spark_yo(p_id, p_token);
  if yo.id is null then raise exception 'Sesión Spark inválida o expirada'; end if;
  select * into o from public.spark_profiles sp where sp.id = p_para and sp.event_id = yo.event_id and sp.expira_en > now();
  if o.id is null or private.spark_bloqueado(yo.id, o.id) or private.spark_oculto(o.id) then
    raise exception 'Esa persona ya no está en Spark';
  end if;
  insert into public.spark_likes (de, para) values (yo.id, o.id) on conflict do nothing;
  if o.demo then
    v_af := cardinality(array(select unnest(o.intereses) intersect select unnest(yo.intereses))) * 15
            + case when o.plan = yo.plan then 20 else 0 end
            + case when o.busca = yo.busca then 35 when 'lo que surja' in (o.busca, yo.busca) then 20 else 0 end;
    if v_af >= 50 then
      insert into public.spark_likes (de, para) values (o.id, yo.id) on conflict do nothing;
      return true;
    end if;
  end if;
  return exists (select 1 from public.spark_likes l where l.de = o.id and l.para = yo.id);
end $function$;

-- 7) Bloquear (ocultar): desaparecen mutuamente y se borra cualquier "me interesa" entre ambos --
create or replace function public.spark_bloquear(p_id uuid, p_token uuid, p_para uuid)
returns void language plpgsql security definer set search_path to '' as $function$
declare yo public.spark_profiles;
begin
  yo := private.spark_yo(p_id, p_token);
  if yo.id is null then raise exception 'Sesión Spark inválida o expirada'; end if;
  if p_para is null or p_para = yo.id then raise exception 'Perfil no válido'; end if;
  if not exists (select 1 from public.spark_profiles sp where sp.id = p_para and sp.event_id = yo.event_id) then
    raise exception 'Esa persona ya no está en Spark';
  end if;
  insert into public.spark_bloqueos (de, para) values (yo.id, p_para) on conflict do nothing;
  delete from public.spark_likes l where (l.de = yo.id and l.para = p_para) or (l.de = p_para and l.para = yo.id);
end $function$;

-- 8) Reportar: guarda el motivo (nunca visible para anon) y además bloquea ----------------------
create or replace function public.spark_reportar(p_id uuid, p_token uuid, p_para uuid, p_motivo text)
returns void language plpgsql security definer set search_path to '' as $function$
declare yo public.spark_profiles;
begin
  yo := private.spark_yo(p_id, p_token);
  if yo.id is null then raise exception 'Sesión Spark inválida o expirada'; end if;
  if p_motivo is null or p_motivo not in ('incomodidad', 'lenguaje ofensivo', 'perfil falso', 'otro') then
    raise exception 'Motivo de reporte no válido';
  end if;
  if p_para is null or p_para = yo.id then raise exception 'Perfil no válido'; end if;
  if not exists (select 1 from public.spark_profiles sp where sp.id = p_para and sp.event_id = yo.event_id) then
    raise exception 'Esa persona ya no está en Spark';
  end if;
  insert into public.spark_reportes (event_id, de, para, motivo) values (yo.event_id, yo.id, p_para, p_motivo)
  on conflict (de, para) do nothing;
  perform public.spark_bloquear(p_id, p_token, p_para);
end $function$;

-- 9) Métricas del organizador: solo agregados; se AGREGA spark_reportes al final --------------
drop function if exists public.evento_metricas(uuid, uuid);
create function public.evento_metricas(p_event uuid, p_token uuid)
returns table(asistentes bigint, spark_perfiles bigint, spark_matches bigint, spark_reportes bigint)
language plpgsql stable security definer set search_path to '' as $function$
begin
  if not private.es_admin(p_event, p_token) then raise exception 'No autorizado'; end if;
  return query select
    (select count(*) from public.attendees a where a.event_id = p_event),
    (select count(*) from public.spark_profiles s where s.event_id = p_event and s.expira_en > now() and not s.demo),
    (select count(*) / 2 from public.spark_likes l1 join public.spark_likes l2 on l1.de = l2.para and l1.para = l2.de
       join public.spark_profiles s on s.id = l1.de where s.event_id = p_event),
    (select count(*) from public.spark_reportes r where r.event_id = p_event);
end $function$;

-- Permisos: solo vía API con anon/authenticated; nunca PUBLIC.
revoke all on function public.spark_unirse(uuid, text, text, text, text, text[], boolean) from public;
revoke all on function public.spark_sala(uuid, uuid) from public;
revoke all on function public.spark_matches(uuid, uuid) from public;
revoke all on function public.spark_me_interesa(uuid, uuid, uuid) from public;
revoke all on function public.spark_bloquear(uuid, uuid, uuid) from public;
revoke all on function public.spark_reportar(uuid, uuid, uuid, text) from public;
revoke all on function public.evento_metricas(uuid, uuid) from public;
grant execute on function public.spark_unirse(uuid, text, text, text, text, text[], boolean) to anon, authenticated, service_role;
grant execute on function public.spark_sala(uuid, uuid) to anon, authenticated, service_role;
grant execute on function public.spark_matches(uuid, uuid) to anon, authenticated, service_role;
grant execute on function public.spark_me_interesa(uuid, uuid, uuid) to anon, authenticated, service_role;
grant execute on function public.spark_bloquear(uuid, uuid, uuid) to anon, authenticated, service_role;
grant execute on function public.spark_reportar(uuid, uuid, uuid, text) to anon, authenticated, service_role;
grant execute on function public.evento_metricas(uuid, uuid) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
