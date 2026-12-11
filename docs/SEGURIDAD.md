# Revisión de seguridad: WarmMatch

**Fecha:** 10 de diciembre de 2026 (foto tomada alrededor de las 01:56 UTC del 11 de diciembre).
**Alcance:** proyecto Supabase `hhvnekrgyfpgouadewwj` (schemas `public` y `private`, Realtime) y el cliente Next.js en este repo.
**Tipo:** solo lectura. **No se aplicó ningún cambio.** Las pruebas de escritura corrieron dentro de un bloque que termina en `raise exception`, así que todo se revirtió.

> Mientras se hacía esta revisión, otra persona estaba modificando los objetos de Spark (`spark_*`). Los hallazgos de Spark describen las definiciones que había en ese momento. Hay que volver a verificarlos después de esos cambios.

## Cómo se revisó

- Se leyeron las políticas (`pg_policies`), los permisos de tabla (`information_schema.role_table_grants`), los permisos de función (`has_function_privilege`, `proacl`) y el código de cada función (`pg_get_functiondef`).
- Las pruebas se hicieron como el rol `anon`, con `set_config('role','anon', true)` dentro de un bloque `DO` que siempre termina en error, para que nada quede guardado. Se probó lectura y escritura directa en tablas, cada RPC con tokens aleatorios y con el token de otra persona, altas masivas y entradas demasiado grandes.
- Se revisó qué publica Realtime (`pg_publication_tables`) y la identidad de réplica de cada tabla.
- Se corrió `get_advisors` de seguridad y de rendimiento.

## Lo que está bien

- **`private` no está expuesto.** `anon` y `authenticated` no tienen `USAGE` sobre el schema. Leer `private.attendee_tokens` o `private.event_admins` y llamar `private.es_admin` da `permission denied for schema private`.
- **Las tablas no se pueden escribir directo.** Como `anon`, `INSERT` en `attendees`, `events` y `spark_profiles` falla por RLS. `UPDATE` y `DELETE` sobre `attendees`, `events`, `companies` y `app_status` afectan 0 filas.
- **Spark no se puede leer directo.** `spark_profiles` y `spark_likes` devuelven 0 filas a `anon` porque tienen RLS sin políticas.
- **Un token no sirve para otra persona ni para otro evento.** Se probó lo siguiente y todo dio `No autorizado`, `Sesión Spark inválida o expirada` o `Esa persona ya no está en Spark`:
  - el token del asistente A sobre el asistente B (`perfil_actualizar`, `perfil_borrar`);
  - el token de un asistente usado como llave de organizador (`evento_metricas`);
  - la llave de organizador de un evento usada en otro (`evento_configurar`);
  - el token Spark de A sobre B (`spark_sala`);
  - un "me interesa" a alguien de otro evento (`spark_me_interesa`).
- **No hay inyección SQL ni problemas de `search_path`.** Las 13 funciones `SECURITY DEFINER` tienen `SET search_path TO ''`, usan nombres totalmente calificados (`public.`, `private.`) y no usan SQL dinámico (`EXECUTE`/`format`). Los parámetros siempre llegan como valores, nunca como texto de SQL.
- **Los secretos son fuertes y se guardan con hash.** Los tokens son UUID v4 (122 bits aleatorios) y en la base solo queda `sha256`. Con esa entropía no hace falta sal.
- **La liga privada del organizador** pasa la llave en el fragmento (`#id=…&t=…`), que no llega al servidor, y la app la borra de la barra con `history.replaceState`.

## Hallazgos, de más a menos grave

| # | Severidad | Hallazgo |
|---|-----------|----------|
| 1 | **Alta** | Cualquiera con la anon key (que va en el bundle público) lee **todos los asistentes de todos los eventos**, con presupuesto y ciclo de compra, y los recibe en vivo por Realtime |
| 2 | **Alta** | `referrals` acepta `INSERT` anónimo con referidor falso, comisión y fecha arbitrarias, y su lectura es pública |
| 3 | **Media** | El código del evento no es secreto (`events.codigo` es público), así que cualquiera entra a cualquier sala abierta desde fuera |
| 4 | **Media** | Abuso por volumen: no hay límite por minuto en `evento_unirse` ni en `spark_unirse`, y el tope global de `evento_crear` deja que una sola persona bloquee a todos los organizadores |
| 5 | **Media** | Spark: se entra sin estar en la sala, el "me interesa" no tiene límite y los perfiles vencidos no se borran solos |
| 6 | **Media** | Validación de entrada incompleta: textos y arreglos sin tamaño máximo ni catálogo (se aceptaron 200 KB por campo) |
| 7 | Baja | Permisos de tabla demasiado amplios (`TRUNCATE`, `TRIGGER`, …) para `anon`/`authenticated`, RLS apagado en `private.*` y `token_hash` de Spark en `public` |
| 8 | Baja | Los topes (`max_asistentes`, 30 eventos/hora) se pueden rebasar con altas simultáneas |
| 9 | Baja | No hay retención ni botón para borrar el perfil de negocio, y los secretos viven en `localStorage` |
| 10 | Info | Avisos 0028/0029 de los advisors (`SECURITY DEFINER` ejecutable por `anon`) y uno de rendimiento |

---

### 1. Alta: todos los asistentes de todos los eventos son públicos, también por Realtime

**Evidencia**
- La política `attendees lectura` es `FOR SELECT TO anon, authenticated USING (true)`.
- Como `anon`, `select count(*) from public.attendees` devuelve todas las filas, sin filtrar por evento. Por API: `GET /rest/v1/attendees?select=*` con la anon key trae a todos.
- Columnas expuestas: `nombre`, `empresa`, `cargo`, `ciudad`, `industria`, `servicios`, `necesidades`, `asociaciones`, `intereses`, y también `presupuesto` y `ciclo_compra`, que son datos comercialmente sensibles.
- `public.attendees` está en `supabase_realtime` con todas sus columnas. El filtro `event_id=eq.…` lo pone el cliente y es opcional: quien se suscriba sin filtro recibe las altas y los cambios de **todos** los eventos.

**Por qué importa.** Que el nombre y la empresa los vea la gente de la misma sala es parte del producto. Que cualquier persona en internet pueda bajar la base completa de todos los eventos (quién fue, a qué empresa representa, cuánto presupuesto tiene y qué tan pronto compra) no lo es. Para una cámara empresarial eso es un padrón comercial filtrado. En México además choca con la LFPDPPP (finalidad y proporcionalidad).

**Arreglo propuesto, en dos tiempos**

*a) Rápido, sin login: leer la sala con el token del asistente y usar Realtime solo como aviso.*

```sql
-- 1. Quitar la lectura directa
drop policy "attendees lectura" on public.attendees;
revoke select on public.attendees from anon, authenticated;

-- 2. La sala se lee con el token del asistente, y solo la de su evento
create or replace function public.sala_asistentes(p_id uuid, p_token uuid)
returns table (id uuid, nombre text, empresa text, cargo text, industria text, servicios text[],
               necesidades text[], presupuesto text, ciclo_compra text, ciudad text,
               asociaciones text[], intereses text[], creado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_event uuid;
begin
  select a.event_id into v_event
  from public.attendees a join private.attendee_tokens t on t.attendee_id = a.id
  where a.id = p_id and t.token_hash = private.hash_token(p_token);
  if v_event is null then raise exception 'No autorizado'; end if;
  return query
    select a.id, a.nombre, a.empresa, a.cargo, a.industria, a.servicios, a.necesidades, a.presupuesto,
           a.ciclo_compra, a.ciudad, a.asociaciones, a.intereses, a.creado_en
    from public.attendees a where a.event_id = v_event;
end $$;
revoke execute on function public.sala_asistentes(uuid, uuid) from public;
grant execute on function public.sala_asistentes(uuid, uuid) to anon;

-- 3. Realtime: dejar de publicar la tabla y mandar solo un aviso sin datos por evento
alter publication supabase_realtime drop table public.attendees;

create or replace function private.avisar_sala() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(jsonb_build_object('tipo', tg_op), 'cambio',
                        'sala:' || coalesce(new.event_id, old.event_id)::text, false);
  return null;
end $$;
create trigger attendees_aviso after insert or update or delete on public.attendees
  for each row execute function private.avisar_sala();
```

El cliente (`components/sala/SalaCliente.tsx`) escucha el broadcast `sala:<event_id>` y, cuando llega un aviso, vuelve a llamar `sala_asistentes`. Fuera de la sala solo se sabe que "alguien entró", no quién. También hay que ajustar `lib/scoring.ts` y el tipo `Asistente`, porque `event_id` ya no viene en la fila.

*b) Definitivo: Supabase Anonymous Sign-ins.* Cada asistente obtiene un `auth.uid()` sin crear cuenta. Se guarda `attendees.user_id` y RLS limita la lectura a "mi evento". Con eso Realtime `postgres_changes` vuelve a respetar RLS y se puede retirar el token propio.

```sql
alter table public.attendees add column user_id uuid default auth.uid();

create or replace function private.mis_eventos() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select a.event_id from public.attendees a where a.user_id = (select auth.uid())
$$;
grant usage on schema private to authenticated;   -- el schema sigue sin exponerse en la API
grant execute on function private.mis_eventos() to authenticated;

create policy "sala: solo mi evento" on public.attendees for select to authenticated
  using (event_id in (select private.mis_eventos()));
```

(La función `SECURITY DEFINER` evita la recursión infinita de una política que consulta su propia tabla.)

---

### 2. Alta: `referrals` permite suplantación y su lectura es pública

**Evidencia**
- La política `referrals alta` (`INSERT`, `WITH CHECK (estado = 'enviado')`) solo revisa `estado`. Como `anon` se insertó una fila con `referidor_id` de un asistente ajeno, `comision_pct = 999` y `creado_en = '2020-01-01'`, y la base la aceptó.
- La política `referrals lectura` es `USING (true)`: cualquiera lee todos los `recomendado_nombre` y todas las `nota` (hasta 500 caracteres, con nombres de terceros).
- El módulo está oculto ("próximamente"), pero la API está viva.

**Arreglo.** Cerrar la tabla hasta la fase 2. Cuando el módulo se active, hacer las altas por RPC con el token del referidor.

```sql
drop policy "referrals alta" on public.referrals;
drop policy "referrals lectura" on public.referrals;
revoke all on public.referrals from anon, authenticated;

-- Fase 2 (esbozo): alta solo por RPC; referidor, comisión y fecha los pone el servidor
create or replace function public.referido_crear(p_id uuid, p_token uuid, p_empresa uuid, p_nombre text, p_nota text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if not exists (select 1 from private.attendee_tokens t where t.attendee_id = p_id and t.token_hash = private.hash_token(p_token))
    then raise exception 'No autorizado'; end if;
  insert into public.referrals (referidor_id, empresa_id, recomendado_nombre, nota)   -- comision_pct, estado y creado_en por defecto
  values (p_id, p_empresa, trim(p_nombre), nullif(trim(p_nota), '')) returning id into v;
  return v;
end $$;
alter table public.referrals add constraint referrals_comision_chk check (comision_pct between 0 and 30);
```

Nota: `components/recomienda/Recomienda.tsx` hoy lee e inserta directo en `referrals`. Con este cambio esa página deja de funcionar, lo cual es aceptable mientras siga oculta.

---

### 3. Media: el código del evento no es secreto

**Evidencia.** `events` tiene la política `USING (true)` sobre todas sus columnas. Como `anon`, `select codigo, activo, spark_activo from events` devolvió `BUILDERDAY:true:true`. Cualquiera puede listar todos los eventos (nombre, sede, ciudad, fecha y **código**) y unirse con `evento_unirse` sin haber visto el QR. El `id` del evento también es público, y es lo único que pide `spark_unirse` (hallazgo 5).

**Arreglo.** Ocultar `codigo` y resolver la entrada por QR con una RPC.

```sql
revoke select on public.events from anon, authenticated;
grant select (id, nombre, sede, ciudad, inicia_en, activo, spark_activo) on public.events to anon, authenticated;

create or replace function public.evento_por_codigo(p_codigo text)
returns table (id uuid, codigo text, nombre text, activo boolean)
language sql stable security definer set search_path = '' as $$
  select e.id, e.codigo, e.nombre, e.activo from public.events e where e.codigo = upper(trim(p_codigo))
$$;
grant execute on function public.evento_por_codigo(text) to anon;
```

Hay que cambiar `app/e/[codigo]/page.tsx` para que use la RPC (en Postgres, un `WHERE` sobre una columna también requiere permiso de `SELECT` sobre ella) y dejar de pedir `codigo` en `SalaCliente.tsx` y `Organizador.tsx` (el organizador ya lo tiene guardado). Además conviene subir el código de 6 a 8 caracteres para que adivinarlo no sea práctico.

---

### 4. Media: abuso por volumen (altas masivas y bloqueo de organizadores)

**Evidencia, todo como `anon` y revertido**
- `evento_unirse`: **200 altas en una sola llamada**, sin error. El único freno es `max_asistentes` (500 por defecto), así que un bot puede llenar la sala ("La sala está llena") y meter perfiles basura al ranking de todos, que además se transmiten en vivo.
- `evento_crear`: el tope es **global**, 30 por hora entre todos los usuarios. Bastan 30 llamadas para que ningún organizador legítimo pueda crear eventos durante una hora. En la prueba el tope saltó a mitad del ciclo, lo que confirma que se agota rápido.
- `spark_unirse`: **sin ningún límite**. Se crearon 200 perfiles Spark de golpe en el evento demo.

**Arreglo**

```sql
-- a) Ritmo por evento en evento_unirse (antes del insert)
if (select count(*) from public.attendees a
    where a.event_id = e.id and a.creado_en > now() - interval '1 minute') >= 60 then
  raise exception 'Demasiadas altas en este momento, intenta en un minuto';
end if;

-- b) Límite por IP para evento_crear (y opcionalmente para unirse/spark), en lugar del tope global
create table private.limites (ip text, accion text, en timestamptz default now());
create index on private.limites (ip, accion, en);
-- dentro de la función:
--   v_ip := split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', 'desconocida'), ',', 1);
--   if (select count(*) from private.limites where ip = v_ip and accion = 'crear' and en > now() - interval '1 hour') >= 5
--     then raise exception 'Límite alcanzado'; end if;
--   insert into private.limites (ip, accion) values (v_ip, 'crear');

-- c) Tope en spark_unirse: nunca más perfiles Spark que el cupo del evento, y ritmo por minuto
if (select count(*) from public.spark_profiles s where s.event_id = p_event and s.expira_en > now())
   >= (select e.max_asistentes from public.events e where e.id = p_event) then
  raise exception 'Spark está lleno en este evento';
end if;
```

Hay que confirmar qué encabezado de IP llega a PostgREST en este proyecto antes de confiar en él. Para `evento_crear`, lo más sólido es poner un captcha (Cloudflare Turnstile) validado en una Edge Function y que solo esa función, con `service_role`, pueda ejecutar `evento_crear`.

---

### 5. Media: Spark

**Evidencia**
- `spark_unirse(p_event, …)` solo pide el `id` del evento, que es público (hallazgo 3). Alguien que **no está en la sala** puede entrar al Spark de cualquier evento que lo tenga activo y ver los alias, qué busca cada quien y sus intereses.
- `spark_me_interesa` no tiene límite. La prueba "dar me interesa a todos" (210 perfiles en la sala) consiguió 3 matches mutuos con los perfiles demo y reveló su `nombre_pila`. Con personas reales, esa táctica de escopeta obtiene el nombre de pila de cualquiera que te haya elegido.
- La limpieza de vencidos solo ocurre "de pasada" dentro de `spark_unirse`. Si nadie más entra, los perfiles vencidos (con `nombre_pila`) se quedan en la base. Esto contradice la promesa de la interfaz ("nada queda guardado después del evento"). Cerrar la sala o apagar Spark tampoco borra nada. Los perfiles demo vencen el 10 de enero de 2027.
- `intereses` no se valida contra el catálogo (se aceptó `{'a','b',…}`). El CHECK solo limita la cantidad (≤ 8), aunque la interfaz dice "hasta 5".

**Arreglo**

```sql
-- a) Exigir estar en la sala: validar el token del asistente y NO guardar el vínculo
--    (así Spark sigue sin cruzarse con el perfil de negocio)
--    firma nueva: spark_unirse(p_attendee uuid, p_attendee_token uuid, p_alias text, ...)
--    if not exists (select 1 from private.attendee_tokens t where t.attendee_id = p_attendee
--                   and t.token_hash = private.hash_token(p_attendee_token)) then raise exception 'No autorizado'; end if;
--    select a.event_id into v_event from public.attendees a where a.id = p_attendee;

-- b) Límite de "me interesa" (dentro de spark_me_interesa, antes del insert)
if (select count(*) from public.spark_likes l where l.de = yo.id and l.creado_en > now() - interval '1 hour') >= 20 then
  raise exception 'Tómatelo con calma: intenta en un rato';
end if;

-- c) Borrado real y programado
create extension if not exists pg_cron;
select cron.schedule('spark-limpieza', '*/10 * * * *',
  $$delete from public.spark_profiles where expira_en <= now()$$);
-- y en evento_configurar, si se cierra la sala o se apaga Spark:
--   delete from public.spark_profiles where event_id = p_event and not demo;

-- d) Catálogo de intereses
alter table public.spark_profiles add constraint spark_intereses_catalogo check (
  cardinality(intereses) <= 5 and intereses <@ array['café','música en vivo','viajes','cine','deporte','senderismo',
  'gastronomía','arte','tecnología','lectura','baile','mascotas']) not valid;
```

---

### 6. Media: validación de entrada incompleta

**Evidencia.** `private.validar_perfil` revisa largo de `nombre` y `empresa`, valores de `presupuesto` y `ciclo_compra` y cantidad de opciones, pero:
- `industria` y `ciudad` solo deben no estar vacías. Se aceptaron **200 KB** en cada una y también `<img src=x onerror=alert(1)>`. React escapa el texto, así que hoy no hay XSS, pero ese contenido se manda a cada cliente de la sala.
- Los elementos de `servicios`, `necesidades`, `asociaciones` e `intereses` no tienen largo máximo ni se validan contra el catálogo. Se aceptó un arreglo con 3 cadenas de 200 KB.
- La tabla no tiene CHECK para estos campos, así que cualquier escritura futura que no pase por la RPC también entra.

**Arreglo**

```sql
alter table public.attendees
  add constraint attendees_industria_chk check (char_length(industria) between 1 and 40) not valid,
  add constraint attendees_ciudad_chk    check (char_length(ciudad) between 1 and 60) not valid,
  add constraint attendees_presupuesto_chk check (presupuesto in ('<100k','100k-500k','500k-2M','>2M')) not valid,
  add constraint attendees_ciclo_chk     check (ciclo_compra in ('inmediato','3m','6m','12m')) not valid,
  add constraint attendees_arreglos_chk  check (
    cardinality(servicios) <= 14 and cardinality(necesidades) <= 14
    and cardinality(asociaciones) <= 10 and cardinality(intereses) <= 10
    and char_length(array_to_string(servicios || necesidades || asociaciones || intereses, '|')) <= 1500) not valid;
-- revisar los datos existentes y luego: alter table public.attendees validate constraint ...;
```

Y en `private.validar_perfil` se agrega la validación contra catálogo, con las mismas listas de `lib/types.ts`:

```sql
if exists (select 1 from jsonb_array_elements_text(coalesce(p->'servicios','[]')) x
           where x not in ('desarrollo web','apps móviles','datos y analítica','IA aplicada','consultoría',
                           'marketing digital','logística última milla','financiamiento','capacitación','diseño',
                           'ciberseguridad','nube','ventas B2B','reclutamiento')) then
  raise exception 'Servicio inválido';
end if;
-- igual para necesidades, asociaciones, industria y ciudad
```

---

### 7. Baja: permisos demasiado amplios (defensa en profundidad)

**Evidencia**
- `anon` y `authenticated` tienen `SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER` sobre **todas** las tablas de `public`. Esos son los permisos por defecto de Supabase, así que RLS es la única barrera. `TRUNCATE` **no** pasa por RLS. PostgREST no lo expone, pero cualquier otra vía de SQL como `anon` borraría tablas completas.
- `private.attendee_tokens` y `private.event_admins` tienen RLS apagado. `list_tables` lo marca como "critical". En la práctica no se pueden alcanzar porque el schema no tiene `USAGE` para `anon`/`authenticated`, pero un `grant usage` futuro (como el del hallazgo 1b) las dejaría abiertas.
- `spark_profiles.token_hash` vive en `public`. Si alguien agrega una política `SELECT` (por ejemplo, para Realtime), los hashes quedan a la vista. No se pueden revertir a un token, pero no tienen por qué estar ahí.

**Arreglo**

```sql
revoke all on all tables in schema public from anon, authenticated;
grant select on public.app_status, public.companies to anon, authenticated;
grant select (id, nombre, sede, ciudad, inicia_en, activo, spark_activo) on public.events to anon, authenticated;
-- (attendees y referrals según los hallazgos 1 y 2; spark_* sin permisos: todo va por RPC)
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public;

alter table private.attendee_tokens enable row level security;
alter table private.event_admins   enable row level security;

-- Mover el hash de Spark a private
create table private.spark_tokens (profile_id uuid primary key references public.spark_profiles(id) on delete cascade,
                                   token_hash bytea not null);
insert into private.spark_tokens select id, token_hash from public.spark_profiles;
-- ajustar private.spark_yo y spark_unirse, y luego:
alter table public.spark_profiles drop column token_hash;
```

---

### 8. Baja: los topes se pueden rebasar con altas simultáneas

`evento_unirse` cuenta y luego inserta. Dos transacciones al mismo tiempo pueden pasar el `count(*)` y rebasar `max_asistentes`. Lo mismo ocurre con el tope de `evento_crear`.

```sql
-- al inicio del bloque, después de encontrar el evento
perform pg_advisory_xact_lock(hashtextextended(e.id::text, 0));
-- en evento_crear
perform pg_advisory_xact_lock(hashtextextended('evento_crear', 0));
```

---

### 9. Baja: retención, borrado y secretos en el navegador

- `public.perfil_borrar` existe, pero **la interfaz no la usa**. El asistente no tiene cómo borrar su perfil de negocio (derecho de cancelación ARCO). Hay que agregar un botón "Borrar mi perfil" en `/sala` o en el formulario.
- Los perfiles de negocio no vencen. Conviene una retención, por ejemplo 30 días después de `inicia_en`, con `pg_cron`.
- El token del asistente, el de Spark y la llave del organizador viven en `localStorage`. Un XSS los robaría todos. El riesgo hoy es bajo porque React escapa y el único `dangerouslySetInnerHTML` es el SVG del QR, que se genera localmente a partir de un código `[A-Z0-9]`. Aun así se recomienda una Content-Security-Policy en `next.config` (`script-src 'self'`, `connect-src` limitado a la URL de Supabase).

---

### 10. Info: advisors

**Seguridad**
- `0028 anon_security_definer_function_executable` y `0029 authenticated_security_definer_function_executable` aparecen en 11 funciones (`evento_*`, `perfil_*`, `spark_*`). **Es así a propósito:** son la API del MVP y cada una valida su token. La app no usa el rol `authenticated`, así que se puede revocar sin romper nada:
  ```sql
  revoke execute on function public.evento_configurar(uuid,uuid,boolean,boolean), public.evento_crear(text,text,text,timestamptz,boolean),
    public.evento_metricas(uuid,uuid), public.evento_unirse(text,jsonb), public.perfil_actualizar(uuid,uuid,jsonb),
    public.perfil_borrar(uuid,uuid), public.spark_matches(uuid,uuid), public.spark_me_interesa(uuid,uuid,uuid),
    public.spark_sala(uuid,uuid), public.spark_salir(uuid,uuid),
    public.spark_unirse(uuid,text,text,text,text,text[]) from authenticated;
  ```
- `0008 rls_enabled_no_policy` en `spark_profiles` y `spark_likes`: también es intencional (todo pasa por RPC).
- `rls_disabled` en `private.attendee_tokens` y `private.event_admins`: ver hallazgo 7.

**Rendimiento**
- `unused_index` en `referrals_empresa_idx`. Conviene conservarlo, porque indexa una llave foránea y el módulo aún no está activo.
- Sugerencias que no vienen del advisor: `create index on public.events (creado_en);` para el conteo de `evento_crear`, y `create index on public.spark_profiles (expira_en);` para la limpieza programada.

## Prioridad sugerida antes del escenario

1. Hallazgo 2 (cerrar `referrals`): son tres líneas y no rompe nada visible.
2. Hallazgo 4c y 5b (límites en Spark) y hallazgo 6 (CHECKs `not valid`): bajo riesgo.
3. Hallazgos 1 y 3: requieren cambios en el cliente (sala por RPC y Realtime por broadcast). Conviene hacerlos justo después del demo, no 10 minutos antes.
