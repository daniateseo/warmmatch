"use client";
import { useCallback, useEffect, useState } from "react";
import {
  SPARK, leerSesion, matches as cargarMatches, meInteresa, sala as cargarSala, salir, sparkActivo, unirse,
  type SparkCandidato, type SparkMatch, type SparkSesion,
} from "@/lib/spark";
import s from "./spark.module.css";

const PROMESAS = [
  ["Invisible por defecto", "Nadie sabe que activaste Spark. No aparece en tu perfil de negocio."],
  ["Solo un alias", "Aquí no hay cargo, empresa ni foto. Solo tu alias y lo que te gusta."],
  ["Doble opt-in a ciegas", "Tu nombre de pila solo se revela si los dos dicen “me interesa”."],
  ["Sin rastro", "Tus datos de Spark expiran al terminar el evento. Y puedes borrarlos ya."],
];

export default function SparkCliente() {
  const [activo, setActivo] = useState<boolean | null>(null);
  const [sesion, setSesion] = useState<SparkSesion | null>(null);
  const [candidatos, setCandidatos] = useState<SparkCandidato[]>([]);
  const [mis, setMis] = useState<SparkMatch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    setSesion(leerSesion());
    sparkActivo().then(setActivo).catch(() => setActivo(false));
  }, []);

  const refrescar = useCallback(async (ses: SparkSesion) => {
    try {
      const [c, m] = await Promise.all([cargarSala(ses), cargarMatches(ses)]);
      setCandidatos(c); setMis(m); setError(null);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes("inválida o expirada")) { setSesion(null); localStorage.removeItem("warmmatch:spark"); }
      setError(msg);
    }
  }, []);

  useEffect(() => {
    if (!sesion) return;
    refrescar(sesion);
    const t = setInterval(() => refrescar(sesion), 15000);
    return () => clearInterval(t);
  }, [sesion, refrescar]);

  if (activo === null) return <main className={s.main}><p className={s.muted}>Cargando…</p></main>;

  if (!activo) {
    return (
      <main className={s.main}>
        <h1 className={s.h1}>Spark no está activo en este evento</h1>
        <p className={s.muted}>El organizador decide si el evento incluye Spark. Aquí WarmMatch es 100% negocio.</p>
      </main>
    );
  }

  return (
    <main className={s.main}>
      <header className={s.hero}>
        <p className={s.eyebrow}>WarmMatch Spark</p>
        <h1 className={s.h1}>Mira alrededor. <span className={s.acento}>Puede que esté aquí.</span></h1>
        <p className={s.lead}>
          No more cold networking. Viniste por negocio y quizás te vas con algo más. Spark es tu lado B:
          invisible para todos hasta que alguien también te elija.
        </p>
      </header>

      {error && <p role="alert" className={s.error}>{error}</p>}
      {aviso && <p role="status" className={s.aviso}>{aviso}</p>}

      {!sesion ? (
        <>
          <ul className={s.promesas}>
            {PROMESAS.map(([t, d]) => <li key={t}><strong>{t}</strong><span>{d}</span></li>)}
          </ul>
          <Alta onListo={(ses) => { setSesion(ses); setAviso("Listo. Ya estás en Spark, y nadie lo sabe."); }} onError={setError} />
        </>
      ) : (
        <>
          {mis.length > 0 && (
            <section className={s.seccion} aria-labelledby="mutuos">
              <h2 id="mutuos" className={s.h2}>Los dos dijeron que sí</h2>
              <div className={s.grid}>
                {mis.map((m) => (
                  <article key={m.id} className={`${s.card} ${s.match}`}>
                    <p className={s.alias}>{m.alias}</p>
                    <p className={s.nombre}>Se llama <strong>{m.nombre_pila}</strong></p>
                    {m.intereses_comunes.length > 0 && <p className={s.muted}>Les gusta: {m.intereses_comunes.join(", ")}</p>}
                    <p className={s.rompe}>Abre con: “Hola {m.nombre_pila}, soy {sesion.alias} de Spark. ¿Vamos por {m.plan}?”</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section className={s.seccion} aria-labelledby="sala-spark">
            <h2 id="sala-spark" className={s.h2}>
              {chispas(candidatos)} {chispas(candidatos) === 1 ? "persona" : "personas"} con chispa posible en esta sala
            </h2>
            <p className={s.muted}>Tarjetas anónimas: solo alias e intereses en común. Toca “Me interesa”; nadie se entera a menos que sea mutuo.</p>
            {candidatos.length === 0 ? (
              <p className={s.muted}>Hoy toca negocio. La chispa también sabe esperar.</p>
            ) : (
              <div className={s.grid}>
                {candidatos.map((c) => (
                  <article key={c.id} className={s.card}>
                    <div className={s.fila}>
                      <p className={s.alias}>{c.alias}</p>
                      <span className={c.afinidad >= 50 ? s.badgeAlta : s.badge}>{c.afinidad}%</span>
                    </div>
                    <p className={s.muted}>Busca: {c.busca}{c.plan_comun ? " · mismo plan ideal" : ""}</p>
                    {c.intereses_comunes.length > 0 && (
                      <ul className={s.chips}>{c.intereses_comunes.map((i) => <li key={i}>{i}</li>)}</ul>
                    )}
                    <button
                      type="button"
                      className={c.ya_te_interesa ? s.btnHecho : s.btn}
                      disabled={c.ya_te_interesa}
                      onClick={async () => {
                        try {
                          const mutuo = await meInteresa(sesion, c.id);
                          setAviso(mutuo ? `¡Match con ${c.alias}! Mira arriba.` : `Listo. Si ${c.alias} también te elige, se revelan los nombres.`);
                          refrescar(sesion);
                        } catch (e) { setError((e as Error).message); }
                      }}
                    >
                      {c.ya_te_interesa ? "Te interesa" : "Me interesa"}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          <footer className={s.salida}>
            <p className={s.muted}>Estás en Spark como <strong>{sesion.alias}</strong>.</p>
            <button
              type="button"
              className={s.btnSalir}
              onClick={async () => {
                await salir(sesion).catch(() => {});
                setSesion(null); setCandidatos([]); setMis([]);
                setAviso("Saliste de Spark. Tus datos se borraron.");
              }}
            >
              Desactivar Spark y borrar mis datos
            </button>
          </footer>
        </>
      )}
    </main>
  );
}

function chispas(c: SparkCandidato[]) { return c.filter((x) => x.afinidad >= 50).length; }

function Alta({ onListo, onError }: { onListo: (s: SparkSesion) => void; onError: (e: string) => void }) {
  const [alias, setAlias] = useState("");
  const [nombre, setNombre] = useState("");
  const [busca, setBusca] = useState<string>("lo que surja");
  const [plan, setPlan] = useState<string>("un café");
  const [intereses, setIntereses] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const valido = alias.trim().length >= 2 && nombre.trim().length >= 2 && intereses.length > 0;

  return (
    <form
      className={s.form}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valido) return;
        setEnviando(true);
        try { onListo(await unirse({ alias: alias.trim(), nombre_pila: nombre.trim(), busca, plan, intereses })); }
        catch (err) { onError((err as Error).message); }
        finally { setEnviando(false); }
      }}
    >
      <h2 className={s.h2}>Activa tu lado B</h2>
      <label className={s.campo}>
        <span>Alias (lo que verán los demás)</span>
        <input value={alias} onChange={(e) => setAlias(e.target.value)} maxLength={30} placeholder="Ej. Café de olla" required />
      </label>
      <label className={s.campo}>
        <span>Nombre de pila (solo se revela con match mutuo)</span>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={30} placeholder="Ej. Ana" required />
      </label>
      <fieldset className={s.campo}>
        <legend>¿Qué buscas?</legend>
        <div className={s.opciones}>
          {SPARK.busca.map((b) => (
            <label key={b} className={busca === b ? s.chipOn : s.chipOff}>
              <input type="radio" name="busca" value={b} checked={busca === b} onChange={() => setBusca(b)} />{b}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className={s.campo}>
        <legend>Tu plan ideal</legend>
        <div className={s.opciones}>
          {SPARK.planes.map((p) => (
            <label key={p} className={plan === p ? s.chipOn : s.chipOff}>
              <input type="radio" name="plan" value={p} checked={plan === p} onChange={() => setPlan(p)} />{p}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className={s.campo}>
        <legend>Lo que te gusta (hasta 5)</legend>
        <div className={s.opciones}>
          {SPARK.intereses.map((i) => {
            const on = intereses.includes(i);
            return (
              <label key={i} className={on ? s.chipOn : s.chipOff}>
                <input
                  type="checkbox" checked={on}
                  onChange={() => setIntereses((xs) => (on ? xs.filter((x) => x !== i) : xs.length < 5 ? [...xs, i] : xs))}
                />{i}
              </label>
            );
          })}
        </div>
      </fieldset>
      <button type="submit" className={s.btn} disabled={!valido || enviando}>
        {enviando ? "Activando…" : "Activar Spark"}
      </button>
      <p className={s.muted}>Spark es solo para mayores de edad. No compartas datos de contacto aquí: el match se da en persona, en la sala.</p>
    </form>
  );
}
