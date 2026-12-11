# WarmMatch

**NO MORE COLD NETWORKING.**
Llegas a un evento, respondes 7 preguntas y WarmMatch te dice, en vivo, con quién de la sala te conviene sentarte y por qué.
O haces negocios, o encuentras pareja, o quizás ambas. Tú eliges, WarmMatch conecta.

Demo en vivo: **https://warmmatch-two.vercel.app** · Hecho para el Supabase Builder Day.

## La diferencia

**No es una lista de leads para que tú filtres, persigas, agendes y esperes semanas a ver si había fit. WarmMatch lo hace por ti**, ahí mismo: lee quién está en la sala, calcula la probabilidad comercial real con cada persona y te la ordena, con las razones y una frase para romper el hielo. El fit ya está medido; solo falta la conversación.

| Networking de siempre | Con WarmMatch |
|---|---|
| Recibes una lista de posibles clientes | Llenas 7 preguntas al llegar |
| Tú eliges a quién buscar | El agente lee la sala y calcula el score |
| Das seguimiento y agendas cita | Te dice con quién sentarte y por qué |
| Esperas días o semanas para saber si hay fit | Hablas hoy, con el fit ya medido |

## Cómo funciona

1. **Entras a la sala.** Abres la app (o escaneas el QR del evento en `/e/CODIGO`) y respondes 7 preguntas: industria, qué ofreces, qué buscas, presupuesto, tiempos de compra, ciudad y cámaras o asociaciones.
2. **El agente lee la sala.** `lib/scoring.ts` compara tu perfil con cada asistente y le da un score de 0 a 100. El modelo es explicable y cada factor muestra su razón:

   | Factor | Puntos |
   |---|---|
   | Complementariedad (lo que ofreces ↔ lo que necesita, y al revés) | 35 |
   | Presupuesto compatible | 15 |
   | Urgencia / ciclo de compra | 15 |
   | Industria | 10 |
   | Ciudad | 10 |
   | Cámaras y asociaciones en común | 10 |
   | Intereses en común | 5 |

3. **Te sientas con quien importa.** `/sala` ordena a toda la sala, marca en vivo a quien va llegando (Supabase Realtime) y te da un rompehielo para cada match.
4. **Spark (opcional, por evento).** Si el organizador lo activa, `/spark` agrega una capa de afinidad personal: solo alias e intereses en común, "me interesa" a ciegas y el nombre de pila se revela únicamente cuando el interés es mutuo. En cámaras y eventos corporativos se queda apagado.

## Arquitectura

```mermaid
flowchart LR
  subgraph Tel["Navegador (teléfono del asistente)"]
    UI["Next.js 16 · React 19<br/>componentes cliente"]
    SC["lib/scoring.ts<br/>score 0–100 en el cliente"]
    LS[("localStorage<br/>perfil + token secreto")]
  end

  subgraph Vercel["Vercel"]
    NX["Next.js App Router<br/>/ · /sala · /spark · /organizador · /e/CODIGO"]
  end

  subgraph SB["Supabase"]
    REST["PostgREST<br/>/rest/v1 (anon key)"]
    RPC["RPC SECURITY DEFINER<br/>evento_unirse · perfil_actualizar/borrar<br/>evento_crear/configurar/metricas<br/>spark_unirse/sala/me_interesa/matches/salir"]
    subgraph PG["Postgres + RLS"]
      PUB[("public<br/>events · attendees · companies<br/>spark_profiles · spark_likes")]
      PRIV[("private (no expuesto)<br/>hashes de tokens y llaves")]
    end
    RT["Realtime<br/>postgres_changes en attendees"]
  end

  UI -- "HTML/JS" --> NX
  UI -- "select con RLS" --> REST
  UI -- "rpc()" --> REST
  REST --> RPC
  REST --> PUB
  RPC --> PUB
  RPC --> PRIV
  PUB -- "WAL" --> RT
  RT -- "websocket: nuevos en la sala" --> UI
  UI --- SC
  UI --- LS
```

- **Frontend:** Next.js 16 (App Router) en Vercel. Las páginas que tocan datos son componentes cliente que hablan con Supabase usando la anon key. El score se calcula en el navegador, así que el modelo es transparente y no hace falta backend propio.
- **Base de datos:** Postgres de Supabase con RLS en todas las tablas de `public`. Las escrituras **solo** pasan por funciones RPC `SECURITY DEFINER` (con `search_path` vacío y nombres calificados) que validan un token.
- **Tiempo real:** Supabase Realtime publica `public.attendees`. La sala se reordena sola cuando alguien entra o actualiza su perfil.

## Modelo de privacidad

- **Sin login en el MVP.** Al unirse, cada asistente, organizador y participante de Spark recibe un **token secreto** (UUID v4) que solo vive en su navegador. En la base se guarda **solo su hash** (`sha256`), en el schema `private`, que no está expuesto en la API.
- **Perfil de negocio:** nombre, empresa, cargo y respuestas son visibles para la sala, porque de eso se trata. Nadie puede crear, editar ni borrar el perfil de otra persona: hace falta su token.
- **Spark:** las tablas `spark_*` no se pueden leer directo (RLS sin políticas). Todo pasa por RPC con el token de Spark. Nunca se cruza con el perfil de negocio, solo muestra alias e intereses en común, y el nombre de pila se revela con interés mutuo. Los perfiles vencen a las 12 h y se pueden borrar en cualquier momento ("Desactivar Spark y borrar mis datos").
- **Organizador:** su llave privada solo permite abrir o cerrar la sala, activar Spark y ver **métricas agregadas** (asistentes, perfiles Spark, matches). Nunca ve quién le dio "me interesa" a quién.
- Hallazgos abiertos y su plan de arreglo: [`docs/SEGURIDAD.md`](docs/SEGURIDAD.md). Por ejemplo, hoy la lectura de asistentes no está limitada por evento.

## Módulos

| Módulo | Ruta | Estado |
|---|---|---|
| Perfil comercial (7 preguntas) | `/` | **MVP** |
| Sala en vivo: con quién sentarte | `/sala` | **MVP** |
| Spark: capa opcional de afinidad, doble opt-in a ciegas | `/spark` | **MVP** (por evento, apagado por defecto) |
| Panel de organizador: crear evento, QR, abrir/cerrar sala, Spark, métricas | `/organizador` | **MVP** |
| Entrada por QR | `/e/CODIGO` | **MVP** |
| Oportunidades: el agente sigue encontrando clientes después del evento | `/oportunidades` | Próximamente (fase 2) |
| Recomienda y gana: si el match no es para ti, recomiéndalo y gana comisión | `/recomienda` | Próximamente (fase 2) |

## Correr en local

Requisitos: Node.js 20.9 o superior y un proyecto de Supabase.

```bash
npm install
```

Crea `.env.local` en la raíz:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<tu-proyecto>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<tu anon / publishable key>
```

```bash
npm run dev      # http://localhost:3000
```

**Base de datos.** El esquema completo está en el historial de migraciones del proyecto Supabase (`app_status`, `warmmatch_core`, `seed_demo`, `spark_mode`, `spark_demo_profiles`, `eventos_codigo_y_tokens`, `evento_crear_fix_codigo`). En `supabase/migrations/` de este repo solo hay `app_status` y una referencia a `warmmatch_core`. Para tener el SQL completo en local:

```bash
supabase link --project-ref <ref-del-proyecto>
supabase db pull
```

`/estado` muestra si la app se puede conectar a Supabase (lee `public.app_status`).

**Datos demo.** El evento demo es **Supabase Builder Day** (código `BUILDERDAY`). Trae 16 asistentes ficticios y 8 perfiles Spark ficticios que corresponden cuando la afinidad es alta. Si entras sin QR, la app te pone en ese evento.

## Deploy

1. Importa el repo en Vercel (framework: Next.js; sin cambios de build).
2. En **Settings → Environment Variables** define `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` para Production y Preview.
3. Cada push a `main` despliega. Producción: https://warmmatch-two.vercel.app.
4. En Supabase, revisa que `public.attendees` esté en la publicación `supabase_realtime` (la sala en vivo depende de eso).

> Nunca pongas la `service_role` key en variables `NEXT_PUBLIC_*`: esas se incluyen en el bundle del navegador.

## Guion del demo

[`docs/DEMO.md`](docs/DEMO.md): 3 minutos en el escenario del Builder Day.
