# Guion del demo: Supabase Builder Day (3 minutos)

> **NO MORE COLD NETWORKING — o haces negocios, o encuentras pareja, o quizás ambas. Tú eliges, WarmMatch conecta.**

**Formato: acceso abierto.** Nadie instala nada ni escanea un QR de organizador. Cualquiera en el público abre **https://warmmatch-two.vercel.app** en su teléfono, toca **"Probar con un perfil de ejemplo"** (o llena las 7 preguntas) y cae en la misma sala demo: **Supabase Builder Day**, con 16 asistentes ficticios más todos los que se vayan uniendo, y todos se ven entre sí en vivo. Spark está encendido en esa sala.

La gracia del demo: **la sala crece en el proyector mientras el público se une.**

---

## Quién tiene qué

| Persona | Dispositivo | Qué muestra |
|---|---|---|
| **Presentador(a)**, la voz | **Teléfono A**, reflejado al proyector por **cable** (iPhone: QuickTime/Lightning-HDMI; Android: scrcpy por USB). Si no hay cable, la laptop con el navegador en vista móvil (DevTools → modo dispositivo) hace de Teléfono A. | `/sala` con su perfil ya creado y, después, `/spark` |
| **Co-presentador(a)**, entre el público o a un lado del escenario | **Teléfono B** en una pestaña nueva de incógnito | Entra en vivo con un perfil complementario al de A, para que el "acaba de llegar" caiga en el #1 aunque el público tarde |
| **Laptop** | Proyector | Diapositiva con la URL en grande (y un QR que apunte a esa misma URL, sin código de evento) y, como respaldo, el video del ensayo |
| **Teléfono C** (de quien sea) | Solo hotspot | Plan B de red para A, B y la laptop |

### Perfiles preparados

**Teléfono A** (se crea antes de subir, en el ensayo):
- Industria: **Software**
- Ofreces: **datos y analítica, apps móviles, IA aplicada**
- Buscas: **ventas B2B, financiamiento**
- Presupuesto: **100k–500k** · Ciclo: **3m** · Ciudad: **Ciudad de México** · Asociación: **AMPI**

Con los 16 ficticios, arriba deberían quedar **Pablo Treviño (~73)**, **Ana Ruiz (~68)** y **Valeria Cruz (~68)**. Los números son aproximados: confírmalos en el ensayo, porque los testers reales también entran a la sala.

**Teléfono B** (se llena a mano en vivo; son unos 40 segundos y la idea es que lo vean llenarse):
- Nombre: el de pila del co-presentador · Empresa: inventada
- Industria: **Retail**
- Ofreces: **ventas B2B, financiamiento**
- Buscas: **datos y analítica, apps móviles**
- Presupuesto: **100k–500k** · Ciclo: **inmediato** · Ciudad: **Ciudad de México** · Asociación: **AMPI**

Desde A, B debería entrar con **~89, en el #1**, con la etiqueta "acaba de llegar".

**Spark en Teléfono A:**
- Alias: el que quieras (por ejemplo, "Bruma")
- Nombre de pila: el del presentador
- Busca: **cita** · Plan: **un café** · Intereses: **café, viajes, lectura**

Resultado esperado: **"Café de olla" con 100 %**. "Lector nocturno" y "Ritmo" quedan en 50 %. Los perfiles demo corresponden solos cuando la afinidad es ≥ 50.

---

## Checklist 10 minutos antes

- [ ] A, B y la laptop conectados a la red, con el hotspot del Teléfono C ya guardado y probado en los tres.
- [ ] Teléfono A: abre `/sala`, debe decir **"En vivo"**; el contador "N personas en la sala" carga.
- [ ] Teléfono A: en `/spark`, si quedó un perfil del ensayo, toca **"Desactivar Spark y borrar mis datos"** para empezar limpio.
- [ ] Teléfono B: pestaña de **incógnito** en https://warmmatch-two.vercel.app (sin perfil previo).
- [ ] Brillo al máximo, No molestar activado, zoom del navegador cómodo para el proyector.
- [ ] Abre todas las pestañas una vez para que Vercel y Supabase estén "calientes".
- [ ] La sala demo tiene cupo de **500**. Si los ensayos y los testers la acercan a ese número, súbelo desde el dashboard de Supabase **antes** de subir al escenario.
- [ ] Ensaya Spark una vez después de los últimos cambios de base de datos.
- [ ] Video del ensayo (unos 90 s) descargado **en local** en la laptop.

---

## El guion, tiempo por tiempo

### 0:00–0:20 · El problema (proyector: diapositiva con la URL)

> "Levanten la mano si alguna vez salieron de un evento de networking con 30 tarjetas… y cero negocios.
> Tenemos dos horas y cien personas. Terminamos hablando con quien ya conocíamos.
> **NO MORE COLD NETWORKING.**"

### 0:20–0:50 · Que el público entre (proyector: URL grande + QR de la URL)

> "Saquen su teléfono. Entren a **warmmatch-two.vercel.app**. Sin app, sin cuenta.
> Si les da flojera, toquen **'Probar con un perfil de ejemplo'** y luego **'Ver con quién hablar'**. Si quieren el de verdad, son 7 preguntas."

*Acción:* el presentador cambia el proyector al Teléfono A en `/sala`. Mientras tanto, el co-presentador empieza a llenar el Teléfono B **a mano**.

### 0:50–1:45 · La sala crece en vivo (proyector: Teléfono A en `/sala`)

*Qué se ve:* el contador "N personas en la sala" sube, y van llegando tarjetas "Invitado 1234 · Demo Builder Day" marcadas como **"acaba de llegar"**.

> "Esto es Supabase Realtime: cada uno de ustedes que entra aparece aquí en el momento, y la sala se **reordena** para mí."

*Acción:* el co-presentador toca **"Ver con quién hablar"** en B. B aparece en A en el **#1 (~89)**.

> "Y miren: acaba de llegar alguien que **necesita justo lo que yo vendo**, con el mismo presupuesto y comprando ya.
> Esto **no es una lista de leads** para que yo filtre, persiga, agende cita y espere tres semanas a ver si había fit.
> **WarmMatch lo hace por ti**, aquí, mientras la persona está a diez metros. Hasta me da la frase para abrir la conversación."

*Acción:* toca la tarjeta del #1 y señala las **razones** y el **rompehielo**.

> "Siete factores, cien puntos, nada de cajas negras. Por debajo: Postgres de Supabase con RLS, RPCs con token y Realtime."

### 1:45–2:35 · Spark (proyector: Teléfono A en `/spark`)

> "Pero no todo en la vida es negocio…"

*Acción:* toca **Spark** en la barra, llena el formulario (alias, nombre de pila, cita, un café, café/viajes/lectura) y toca **"Activar Spark"**.

> "Spark es opcional y lo enciende el organizador, solo si el evento lo amerita. En una cámara empresarial ni aparece.
> Aquí solo hay **alias** e intereses en común. Nadie ve mi nombre ni mi empresa."

*Acción:* toca **"Me interesa"** en una tarjeta de baja afinidad (por ejemplo, "Montañista"). Aparece: *"Si Montañista también te elige, se revelan los nombres."*

> "Doble ciego: si no es mutuo, nadie se entera. Ni el organizador."

*Acción:* toca **"Me interesa"** en **"Café de olla" (100 %)**. Aparece: *"¡Match con Café de olla!"* y, arriba, **"Los dos dijeron que sí · Se llama…"**.

> "Ahora sí: los dos dijimos que sí y se revela el nombre de pila. El resto pasa en persona, en esta sala. Y al irte, un botón borra todo."

> Toca **solo** tarjetas de perfiles demo. Si alguien del público le diera "me interesa" a tu alias y tú le correspondieras, su nombre de pila saldría en el proyector.

### 2:35–3:00 · Cierre (proyector: Teléfono A de vuelta en `/sala`, o la diapositiva final)

> "Hoy ya entraron **N** personas a esta sala desde sus teléfonos.
> También existe el panel de organizador: cada evento con su QR, abrir y cerrar sala, Spark sí o no, y métricas solo agregadas.
>
> **NO MORE COLD NETWORKING — o haces negocios, o encuentras pareja, o quizás ambas. Tú eliges, WarmMatch conecta.**"

---

## Si algo falla

| Qué falla | Qué hacer, sin detener la narración |
|---|---|
| **El wifi del venue se cae para el público** | "Usen sus datos móviles: es una página web ligera." La sala funciona igual. |
| **El wifi se cae en el escenario** | A, B y la laptop pasan al hotspot del Teléfono C (ya guardado). En A, recarga `/sala`: el perfil vive en el teléfono y no se pierde. |
| **Hay red, pero no llega el tiempo real** (el indicador dice "Sin tiempo real") | Recarga `/sala`. Los recién llegados ya están en la base y aparecen al recargar. "Ahí están." |
| **El público tarda en entrar** | El Teléfono B garantiza el momento "acaba de llegar". Sigue el guion. |
| **"La sala está llena"** | Se llegó al cupo de 500. Sigue con lo que ya se ve en A. Antes de subir, revisa el cupo (checklist). |
| **Sin red de ningún tipo** | Pon en la laptop el **video del ensayo** (local, no streaming) y narra los mismos beats encima. Cierra con: "Pruébenlo al bajar: warmmatch-two.vercel.app". |
| **Spark no corresponde** (por cambios recientes en la base) | "El doble ciego funciona: no hubo match, nadie se entera." Cierra el beat y pasa al cierre. |

## Qué nunca va en pantalla ni en este documento

- La liga privada ni la llave de organizador de ningún evento.
- Tokens de asistente o de Spark (viven en `localStorage`; no abras DevTools en el proyector).
- Las llaves de Supabase y el dashboard de Supabase con datos de asistentes reales.
