-- Spark chemistry: new activation profile, server-side Chemistry °, 3 sparks per event,
-- pg_cron purge 24h after the event, and an aggregate-only stats RPC for the Live Screen.
-- Applied via MCP as "spark_chemistry".
--
-- Privacy model (unchanged): spark_* tables have RLS enabled and NO policies, and anon/authenticated
-- have no table grants. Everything goes through SECURITY DEFINER RPCs that validate (id, token)
-- with private.spark_yo. The client never receives anyone else's gender, preference, age range,
-- "open to" ranges, single flag, first name (until mutual), attendee link or token.
--
-- Chemistry ° (0-100), computed in private.spark_detalle (viewer = a, other = b):
--   Hard filters (private.spark_compatibles): both confirmed 18+ · mutual preference both ways
--   ('everyone' matches any; 'nonbinary' is only matched by 'everyone') · each one's age range is
--   inside the other's "open to" · Singles only (viewer filter, only honoured if the viewer marked
--   single) · block/hide/report rules (private.spark_bloqueado / private.spark_oculto).
--   Points: shared interests 10 each (max 3 = 30) · vibe: same Saturday 15 + same event style 10 ·
--   intent: same 20, one is 'open' 12, dating vs casual 4 · age: same range 10, adjacent 5 ·
--   city: both linked to a Business attendee -> same attendees.ciudad 10 / different 0; unknown 5 ·
--   Business bonus 5 when both are linked and the business score (private.biz_score, a SQL port of
--   lib/scoring.ts calcularScore from the viewer's side) is HOT (>= 70).
--
-- Retention: the events table only has inicia_en. End of event = inicia_en + 1 day, so Spark data
-- is deleted at inicia_en + 48h. expira_en is set to that at join (if that moment already passed,
-- e.g. a recurring demo event, it falls back to now() + 24h). A pg_cron job runs every 15 minutes
-- and deletes expired non-demo profiles (likes and blocks cascade) plus reports whose two profiles
-- are both gone. Demo profiles (demo = true, fictional) are kept so the demo room keeps working.

-- 0) Start clean: no real Spark profiles survive a schema change (none exist today; demo rows are kept).
delete from public.spark_profiles where not demo;

-- 1) New profile columns -----------------------------------------------------------------------
alter table public.spark_profiles
  drop constraint if exists spark_profiles_busca_check,
  drop constraint if exists spark_profiles_plan_check,
  drop constraint if exists spark_profiles_intereses_check;

alter table public.spark_profiles
  add column if not exists soy          text,
  add column if not exists busco        text,
  add column if not exists edad         text,
  add column if not exists abierto_a    text[] not null default '{}',
  add column if not exists intencion    text,
  add column if not exists sabado       text,
  add column if not exists estilo       text,
  add column if not exists soltero      boolean not null default false,
  add column if not exists mayor_edad   boolean not null default false,
  add column if not exists sparks_usados integer not null default 0,
  add column if not exists attendee_id  uuid references public.attendees(id) on delete set null;

-- Demo profiles (fictional) get the new answers so the demo room has chemistry to show.
update public.spark_profiles set
  soy = v.soy, busco = v.busco, edad = v.edad, abierto_a = v.abierto, intencion = v.intencion,
  intereses = v.intereses, sabado = v.sabado, estilo = v.estilo, soltero = true, mayor_edad = true
from (values
  ('Café de olla',    'woman',     'everyone', '25-34', array['18-24','25-34','35-44'], 'dating', array['coffee','travel','books'],          'brunch',  'deep'),
  ('Norteña',         'woman',     'men',      '25-34', array['18-24','25-34','35-44'], 'open',   array['live_music','dancing','food'],      'concert', 'first'),
  ('Montañista',      'man',       'women',    '35-44', array['25-34','35-44','45-54'], 'dating', array['outdoors','fitness','pets'],        'hike',    'deep'),
  ('Cinéfila',        'woman',     'everyone', '25-34', array['25-34','35-44'],         'dating', array['art','live_music','books'],         'concert', 'deep'),
  ('Taquero',         'man',       'everyone', '35-44', array['25-34','35-44','45-54'], 'casual', array['food','travel','gaming'],           'brunch',  'first'),
  ('Código y vino',   'nonbinary', 'everyone', '25-34', array['18-24','25-34','35-44'], 'open',   array['wine','food','travel'],             'couch',   'first'),
  ('Lector nocturno', 'man',       'men',      '25-34', array['18-24','25-34','35-44'], 'dating', array['books','art','coffee'],             'couch',   'deep'),
  ('Ritmo',           'nonbinary', 'everyone', '18-24', array['18-24','25-34'],         'casual', array['dancing','live_music','travel'],    'concert', 'first')
) as v(alias, soy, busco, edad, abierto, intencion, intereses, sabado, estilo)
where spark_profiles.demo and spark_profiles.alias = v.alias;
-- Any other demo row without answers: a neutral, open profile.
update public.spark_profiles set soy = 'nonbinary', busco = 'everyone', edad = '25-34',
  abierto_a = array['18-24','25-34','35-44','45-54','55+'], intencion = 'open', intereses = array['travel'],
  sabado = 'brunch', estilo = 'first', soltero = true, mayor_edad = true
where demo and soy is null;

alter table public.spark_profiles drop column if exists busca, drop column if exists plan;

alter table public.spark_profiles
  alter column soy set not null, alter column busco set not null, alter column edad set not null,
  alter column intencion set not null, alter column sabado set not null, alter column estilo set not null,
  alter column expira_en set default (now() + interval '24 hours'),
  add constraint spark_profiles_soy_check       check (soy in ('woman', 'man', 'nonbinary')),
  add constraint spark_profiles_busco_check     check (busco in ('women', 'men', 'everyone')),
  add constraint spark_profiles_edad_check      check (edad in ('18-24', '25-34', '35-44', '45-54', '55+')),
  add constraint spark_profiles_abierto_check   check (cardinality(abierto_a) between 1 and 5
                                                  and abierto_a <@ array['18-24','25-34','35-44','45-54','55+']),
  add constraint spark_profiles_intencion_check check (intencion in ('dating', 'casual', 'open')),
  add constraint spark_profiles_intereses_check check (cardinality(intereses) between 1 and 3
                                                  and intereses <@ array['travel','live_music','food','fitness','art','books',
                                                                         'outdoors','wine','coffee','dancing','pets','gaming']),
  add constraint spark_profiles_sabado_check    check (sabado in ('brunch', 'hike', 'concert', 'couch')),
  add constraint spark_profiles_estilo_check    check (estilo in ('first', 'deep')),
  add constraint spark_profiles_sparks_check    check (sparks_usados between 0 and 3);

create index if not exists spark_profiles_attendee_idx on public.spark_profiles (attendee_id);
create index if not exists spark_profiles_expira_idx on public.spark_profiles (expira_en) where not demo;

-- 2) Old RPCs whose shape changes ---------------------------------------------------------------
drop function if exists public.spark_unirse(uuid, text, text, text, text, text[], boolean);
drop function if exists public.spark_sala(uuid, uuid);
drop function if exists public.spark_matches(uuid, uuid);
drop function if exists public.spark_me_interesa(uuid, uuid, uuid);

-- 3) Private helpers (not exposed: private schema, EXECUTE revoked from PUBLIC) -----------------
create or replace function private.spark_le_atrae(p_busco text, p_soy text)
returns boolean language sql immutable set search_path to '' as $$
  select p_busco = 'everyone' or (p_busco = 'women' and p_soy = 'woman') or (p_busco = 'men' and p_soy = 'man');
$$;

create or replace function private.spark_edad_idx(p_edad text)
returns integer language sql immutable set search_path to '' as $$
  select array_position(array['18-24','25-34','35-44','45-54','55+'], p_edad);
$$;

-- Rough, deliberately vague label: the range midpoint rounded to a decade (18-24 -> 20s, 25-34 -> 30s...).
create or replace function private.spark_decada(p_edad text)
returns text language sql immutable set search_path to '' as $$
  select case p_edad when '18-24' then '20s' when '25-34' then '30s' when '35-44' then '40s'
                     when '45-54' then '50s' when '55+' then '55+' end;
$$;

create or replace function private.spark_compatibles(a public.spark_profiles, b public.spark_profiles)
returns boolean language sql stable set search_path to '' as $$
  select a.mayor_edad and b.mayor_edad
     and private.spark_le_atrae(a.busco, b.soy) and private.spark_le_atrae(b.busco, a.soy)
     and a.edad = any(b.abierto_a) and b.edad = any(a.abierto_a);
$$;

-- SQL port of lib/scoring.ts calcularScore(yo = a, otro = b). Same weights and rounding.
create or replace function private.biz_score(a public.attendees, b public.attendees)
returns integer language sql stable set search_path to '' as $$
  with c as (
    select
      (select count(distinct lower(x)) from unnest(a.servicios) x
        where lower(x) in (select lower(y) from unnest(b.necesidades) y)) as vendo,
      (select count(distinct lower(x)) from unnest(a.necesidades) x
        where lower(x) in (select lower(y) from unnest(b.servicios) y)) as compro,
      exists (select 1 from unnest(a.asociaciones) x where lower(x) in (select lower(y) from unnest(b.asociaciones) y)) as asoc,
      (select count(distinct lower(x)) from unnest(a.intereses) x
        where lower(x) in (select lower(y) from unnest(b.intereses) y)) as inter,
      array_position(array['<100k','100k-500k','500k-2M','>2M'], a.presupuesto) as pa,
      array_position(array['<100k','100k-500k','500k-2M','>2M'], b.presupuesto) as pb
  )
  select least(100,
      round(least(1.0, (c.vendo * 0.6 + c.compro * 0.4) / 1.2) * 35)
    + case when c.pa is null or c.pb is null then 0 else round((1 - abs(c.pa - c.pb) / 3.0) * 15) end
    + round(case b.ciclo_compra when 'inmediato' then 1 when '3m' then 0.75 when '6m' then 0.45 when '12m' then 0.2 else 0 end * 15)
    + case when a.industria = b.industria then 10 else 4 end
    + case when a.ciudad = b.ciudad then 10 else 3 end
    + case when c.asoc then 10 else 0 end
    + least(5, c.inter * 3)
  )::int
  from c;
$$;

-- Everything the viewer (a) may learn about another profile (b). Never returns b's private answers.
create or replace function private.spark_detalle(a public.spark_profiles, b public.spark_profiles)
returns table(quimica integer, comunes text[], vibra text, razones text[], negocio integer)
language sql stable set search_path to '' as $$
  with base as (
    select
      array(select unnest(b.intereses) intersect select unnest(a.intereses) order by 1) as comunes,
      a.sabado = b.sabado as mismo_sabado,
      a.estilo = b.estilo as mismo_estilo,
      case when a.intencion = b.intencion then 20 when 'open' in (a.intencion, b.intencion) then 12 else 4 end as p_int,
      abs(private.spark_edad_idx(a.edad) - private.spark_edad_idx(b.edad)) as dedad,
      (select x from public.attendees x where x.id = a.attendee_id and x.event_id = a.event_id) as aa,
      (select x from public.attendees x where x.id = b.attendee_id and x.event_id = b.event_id) as bb
  ), pts as (
    select base.*,
      case when (aa).id is not null and (bb).id is not null then private.biz_score(aa, bb) end as negocio,
      case when (aa).id is null or (bb).id is null then 5 when (aa).ciudad = (bb).ciudad then 10 else 0 end as p_ciudad
    from base
  )
  select
    least(100,
      least(3, cardinality(comunes)) * 10
      + case when mismo_sabado then 15 else 0 end + case when mismo_estilo then 10 else 0 end
      + p_int
      + case dedad when 0 then 10 when 1 then 5 else 0 end
      + p_ciudad
      + case when coalesce(negocio, 0) >= 70 then 5 else 0 end
    )::int,
    comunes,
    case
      when mismo_sabado then 'both_' || a.sabado
      when a.intencion = b.intencion and a.intencion = 'dating' then 'both_real'
      when a.intencion = b.intencion and a.intencion = 'casual' then 'both_easy'
      when mismo_estilo then 'same_energy'
      when a.intencion = b.intencion then 'both_open'
      when cardinality(comunes) > 0 then 'shared_taste'
      else 'new_story'
    end,
    -- City and Business points are left out of the reasons on purpose: they would reveal that the
    -- other person linked a Business profile.
    array_remove(array[
      case when cardinality(comunes) > 0 then 'interests' end,
      case when mismo_sabado then 'same_saturday' end,
      case when mismo_estilo then 'same_style' end,
      case p_int when 20 then 'same_intent' when 12 then 'open_intent' end,
      case dedad when 0 then 'same_age' when 1 then 'close_age' end
    ], null),
    negocio
  from pts;
$$;

revoke all on function private.spark_le_atrae(text, text) from public;
revoke all on function private.spark_edad_idx(text) from public;
revoke all on function private.spark_decada(text) from public;
revoke all on function private.spark_compatibles(public.spark_profiles, public.spark_profiles) from public;
revoke all on function private.biz_score(public.attendees, public.attendees) from public;
revoke all on function private.spark_detalle(public.spark_profiles, public.spark_profiles) from public;

-- 4) Join (6 taps) ------------------------------------------------------------------------------
create function public.spark_unirse(
  p_event uuid, p_alias text, p_nombre_pila text,
  p_soy text, p_busco text, p_edad text, p_abierto_a text[], p_intencion text,
  p_intereses text[], p_sabado text, p_estilo text,
  p_mayor_edad boolean default false, p_soltero boolean default false,
  p_attendee uuid default null, p_attendee_token uuid default null
)
returns table(id uuid, token uuid)
language plpgsql security definer set search_path to '' as $function$
declare v_token uuid := gen_random_uuid(); v_id uuid; v_att uuid; v_inicio timestamptz; v_expira timestamptz;
begin
  if p_mayor_edad is not true then raise exception 'SPARK_AGE: confirm you are 18 or older'; end if;
  select e.inicia_en into v_inicio from public.events e where e.id = p_event and e.activo and e.spark_activo;
  if not found then raise exception 'SPARK_OFF: Spark is off for this event'; end if;
  delete from public.spark_profiles sp where sp.expira_en <= now() and not sp.demo; -- opportunistic cleanup
  if not private.spark_cupo_ok(p_event) then raise exception 'SPARK_FULL: Spark is full for this event'; end if;
  if char_length(trim(coalesce(p_alias, ''))) < 2 or char_length(trim(coalesce(p_nombre_pila, ''))) < 2 then
    raise exception 'SPARK_INVALID: alias and first name need at least 2 characters';
  end if;
  -- Optional, private link to a Business profile: only if the attendee token is valid for this event.
  if p_attendee is not null and p_attendee_token is not null and exists (
       select 1 from private.attendee_tokens t join public.attendees a on a.id = t.attendee_id
       where t.attendee_id = p_attendee and t.token_hash = private.hash_token(p_attendee_token) and a.event_id = p_event) then
    v_att := p_attendee;
  end if;
  -- End of event = inicia_en + 1 day; Spark data lives 24h more.
  v_expira := coalesce(v_inicio, now()) + interval '48 hours';
  if v_expira <= now() then v_expira := now() + interval '24 hours'; end if;

  insert into public.spark_profiles (event_id, token_hash, alias, nombre_pila, soy, busco, edad, abierto_a, intencion,
                                     intereses, sabado, estilo, soltero, mayor_edad, attendee_id, expira_en)
  values (p_event, sha256(convert_to(v_token::text, 'UTF8')), trim(p_alias), trim(p_nombre_pila), p_soy, p_busco, p_edad,
          coalesce(p_abierto_a, '{}'), p_intencion, coalesce(p_intereses, '{}'), p_sabado, p_estilo,
          coalesce(p_soltero, false), true, v_att, v_expira)
  returning spark_profiles.id into v_id;
  return query select v_id, v_token;
exception when check_violation then
  raise exception 'SPARK_INVALID: some answers are not valid';
end $function$;

-- 5) My state: sparks left, my single flag (to offer "Singles only"), people with Spark on -------
create function public.spark_estado(p_id uuid, p_token uuid)
returns table(alias text, sparks_left integer, soltero boolean, en_sala integer)
language plpgsql stable security definer set search_path to '' as $function$
declare yo public.spark_profiles;
begin
  yo := private.spark_yo(p_id, p_token);
  if yo.id is null then raise exception 'SPARK_SESSION: Spark session invalid or expired'; end if;
  return query select yo.alias, 3 - yo.sparks_usados, yo.soltero,
    (select count(*)::int from public.spark_profiles o
      where o.event_id = yo.event_id and o.id <> yo.id and o.expira_en > now() and not private.spark_oculto(o.id));
end $function$;

-- 6) The room: compatible cards only, ranked by Chemistry °. Mutual ones live in spark_matches. ---
create function public.spark_sala(p_id uuid, p_token uuid, p_solo_solteros boolean default false)
returns table(id uuid, alias text, decada text, quimica integer, intereses_comunes text[], vibra text, razones text[], ya_enviado boolean)
language plpgsql stable security definer set search_path to '' as $function$
declare yo public.spark_profiles;
begin
  yo := private.spark_yo(p_id, p_token);
  if yo.id is null then raise exception 'SPARK_SESSION: Spark session invalid or expired'; end if;
  return query
  select o.id, o.alias, private.spark_decada(o.edad), d.quimica, d.comunes, d.vibra, d.razones,
         exists (select 1 from public.spark_likes l where l.de = yo.id and l.para = o.id)
  from public.spark_profiles o
  cross join lateral private.spark_detalle(yo, o) d
  where o.event_id = yo.event_id and o.id <> yo.id and o.expira_en > now()
    and private.spark_compatibles(yo, o)
    and (not (coalesce(p_solo_solteros, false) and yo.soltero) or o.soltero)
    and not private.spark_bloqueado(yo.id, o.id)
    and not private.spark_oculto(o.id)
    and not (exists (select 1 from public.spark_likes a where a.de = yo.id and a.para = o.id)
         and exists (select 1 from public.spark_likes b where b.de = o.id and b.para = yo.id))
  order by d.quimica desc, o.alias;
end $function$;

-- 7) Mutuals: first name revealed only here. Business degrees only if both linked a Business profile.
create function public.spark_matches(p_id uuid, p_token uuid)
returns table(id uuid, alias text, nombre_pila text, decada text, quimica integer, intereses_comunes text[], vibra text, razones text[], negocio integer)
language plpgsql stable security definer set search_path to '' as $function$
declare yo public.spark_profiles;
begin
  yo := private.spark_yo(p_id, p_token);
  if yo.id is null then raise exception 'SPARK_SESSION: Spark session invalid or expired'; end if;
  return query
  select o.id, o.alias, o.nombre_pila, private.spark_decada(o.edad), d.quimica, d.comunes, d.vibra, d.razones, d.negocio
  from public.spark_profiles o
  join public.spark_likes a on a.de = yo.id and a.para = o.id
  join public.spark_likes b on b.de = o.id and b.para = yo.id
  cross join lateral private.spark_detalle(yo, o) d
  where o.expira_en > now()
    and not private.spark_bloqueado(yo.id, o.id)
    and not private.spark_oculto(o.id)
  order by d.quimica desc;
end $function$;

-- 8) Send a spark: 3 per person per event (hiding someone does not refund it) -------------------
create function public.spark_enviar(p_id uuid, p_token uuid, p_para uuid)
returns table(mutuo boolean, sparks_left integer)
language plpgsql security definer set search_path to '' as $function$
declare yo public.spark_profiles; o public.spark_profiles; v_q int;
begin
  -- Lock my row so two quick taps cannot spend the same spark twice.
  select sp.* into yo from public.spark_profiles sp
  where sp.id = p_id and sp.token_hash = sha256(convert_to(p_token::text, 'UTF8')) and sp.expira_en > now()
  for update;
  if yo.id is null then raise exception 'SPARK_SESSION: Spark session invalid or expired'; end if;

  select * into o from public.spark_profiles sp where sp.id = p_para and sp.event_id = yo.event_id and sp.expira_en > now();
  if o.id is null or o.id = yo.id or private.spark_bloqueado(yo.id, o.id) or private.spark_oculto(o.id)
     or not private.spark_compatibles(yo, o) then
    raise exception 'SPARK_GONE: that person is no longer in Spark';
  end if;

  if not exists (select 1 from public.spark_likes l where l.de = yo.id and l.para = o.id) then
    if yo.sparks_usados >= 3 then raise exception 'SPARK_LIMIT: you have used your 3 sparks for this event'; end if;
    insert into public.spark_likes (de, para) values (yo.id, o.id);
    update public.spark_profiles set sparks_usados = sparks_usados + 1 where spark_profiles.id = yo.id;
    yo.sparks_usados := yo.sparks_usados + 1;
    -- Demo profiles (fictional) answer back when chemistry is at least WARM.
    if o.demo then
      select d.quimica into v_q from private.spark_detalle(o, yo) d;
      if v_q >= 45 then insert into public.spark_likes (de, para) values (o.id, yo.id) on conflict do nothing; end if;
    end if;
  end if;

  return query select exists (select 1 from public.spark_likes l where l.de = o.id and l.para = yo.id), 3 - yo.sparks_usados;
end $function$;

-- 9) Aggregate-only stats for the Live Screen. Zeros until 5 real profiles, so nobody is identifiable.
create or replace function public.spark_room_stats(p_event uuid)
returns table(profiles integer, sparks_sent integer, mutual integer)
language plpgsql stable security definer set search_path to '' as $function$
begin
  if not exists (select 1 from public.events e where e.id = p_event and e.activo and e.spark_activo)
     or (select count(*) from public.spark_profiles s where s.event_id = p_event and s.expira_en > now() and not s.demo) < 5 then
    return query select 0, 0, 0;
    return;
  end if;
  return query select
    (select count(*)::int from public.spark_profiles s where s.event_id = p_event and s.expira_en > now()),
    (select coalesce(sum(s.sparks_usados), 0)::int from public.spark_profiles s where s.event_id = p_event and s.expira_en > now()),
    (select (count(*) / 2)::int from public.spark_likes l1
       join public.spark_likes l2 on l1.de = l2.para and l1.para = l2.de
       join public.spark_profiles s on s.id = l1.de
       where s.event_id = p_event and s.expira_en > now());
end $function$;

-- 10) Purge job ---------------------------------------------------------------------------------
create or replace function private.spark_purgar()
returns void language plpgsql security definer set search_path to '' as $function$
begin
  -- Safety net for profiles created before expira_en followed the event: inicia_en + 48h.
  delete from public.spark_profiles sp using public.events e
  where sp.event_id = e.id and not sp.demo and e.inicia_en is not null
    and e.inicia_en + interval '48 hours' <= now() and sp.creado_en < e.inicia_en + interval '48 hours';
  delete from public.spark_profiles sp where sp.expira_en <= now() and not sp.demo;
  -- Reports only carry random ids + reason; once both profiles are gone they go too.
  delete from public.spark_reportes r
  where not exists (select 1 from public.spark_profiles p where p.id = r.de)
    and not exists (select 1 from public.spark_profiles p where p.id = r.para);
end $function$;
revoke all on function private.spark_purgar() from public;

create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'spark_purge';
select cron.schedule('spark_purge', '*/15 * * * *', 'select private.spark_purgar()');

-- 11) Grants: API roles only, never PUBLIC -------------------------------------------------------
revoke all on function public.spark_unirse(uuid, text, text, text, text, text, text[], text, text[], text, text, boolean, boolean, uuid, uuid) from public;
revoke all on function public.spark_estado(uuid, uuid) from public;
revoke all on function public.spark_sala(uuid, uuid, boolean) from public;
revoke all on function public.spark_matches(uuid, uuid) from public;
revoke all on function public.spark_enviar(uuid, uuid, uuid) from public;
revoke all on function public.spark_room_stats(uuid) from public;
grant execute on function public.spark_unirse(uuid, text, text, text, text, text, text[], text, text[], text, text, boolean, boolean, uuid, uuid) to anon, authenticated, service_role;
grant execute on function public.spark_estado(uuid, uuid) to anon, authenticated, service_role;
grant execute on function public.spark_sala(uuid, uuid, boolean) to anon, authenticated, service_role;
grant execute on function public.spark_matches(uuid, uuid) to anon, authenticated, service_role;
grant execute on function public.spark_enviar(uuid, uuid, uuid) to anon, authenticated, service_role;
grant execute on function public.spark_room_stats(uuid) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
