import Link from "next/link";
import { PESOS } from "@/lib/scoring";
import AtajoPerfil from "./AtajoPerfil";
import NavSpark from "@/components/NavSpark";
import s from "./home.module.css";

const RESUELVE = [
  {
    titulo: "No es una lista de leads",
    texto: "No te damos nombres para que tú filtres, persigas y des seguimiento. WarmMatch ya calculó con quién existe una probabilidad comercial real.",
  },
  {
    titulo: "Lo hace por ti, ahí mismo",
    texto: "Nada de agendar una cita, esperar semanas y descubrir después si había fit. El fit se evalúa en la sala, mientras la persona está a unos metros.",
  },
  {
    titulo: "No dependes de tu labia",
    texto: "Cada match llega con las razones y una frase para abrir la conversación. No necesitas ser bueno para el networking: WarmMatch hace esa parte.",
  },
];

/** El proceso tradicional contra WarmMatch. */
const ANTES = ["Recibes una lista de posibles clientes", "Tú eliges a quién buscar", "Das seguimiento y agendas cita", "Esperas días o semanas", "Recién ahí evalúas si hay fit"];
const AHORA = ["Llenas 7 preguntas al llegar", "El agente lee la sala y calcula el score", "Te dice con quién sentarte y por qué", "Hablas hoy, con el fit ya medido"];

const PASOS = [
  { n: "1", titulo: "Responde 7 preguntas", texto: "Industria, qué ofreces, qué buscas, presupuesto, tiempos, ciudad y tu red. Todo con un toque." },
  { n: "2", titulo: "El agente lee la sala", texto: "Compara tu perfil con cada asistente en tiempo real y le asigna un score de 0 a 100, con sus razones." },
  { n: "3", titulo: "Siéntate con quien importa", texto: "Ve directo a tu mejor match con el rompehielo en la mano. El fit ya está medido: solo falta la conversación." },
];

const MODULOS = [
  { href: "#perfil", nombre: "Tu perfil", texto: "Crea tu perfil comercial con 7 preguntas.", pronto: false },
  { href: "/sala", nombre: "WarmMatch", texto: "Quién está en la sala y con quién te conviene sentarte, en vivo.", pronto: false },
  { href: "", nombre: "Después del evento", texto: "El agente sigue encontrando clientes potenciales con el mismo modelo de score.", pronto: true },
  { href: "", nombre: "Recomienda y gana", texto: "Si el match no es para ti, recomiéndalo a tu red y gana comisión.", pronto: true },
];

const FACTORES: { clave: keyof typeof PESOS; nombre: string }[] = [
  { clave: "complementariedad", nombre: "Lo que ofreces ↔ lo que necesita" },
  { clave: "presupuesto", nombre: "Presupuesto compatible" },
  { clave: "ciclo", nombre: "Urgencia de compra" },
  { clave: "industria", nombre: "Industria" },
  { clave: "ubicacion", nombre: "Ciudad" },
  { clave: "asociacion", nombre: "Cámaras y asociaciones" },
  { clave: "intereses", nombre: "Intereses en común" },
];

export default function Hero() {
  return (
    <>
      <section className={s.hero} aria-labelledby="hero-titulo">
        <AtajoPerfil />
        <p className={s.eyebrow}>Networking con datos, en tiempo real</p>
        <h1 id="hero-titulo" className={s.h1}>
          Llega al evento sabiendo <span className={s.acento}>con quién sentarte</span>.
        </h1>
        <p className={s.lead}>
          No es una lista de leads para que tú persigas. WarmMatch analiza quién está en la sala, mide la probabilidad
          comercial real con cada persona y te dice con quién sentarte, y por qué. Lo hace por ti, ahí mismo.
        </p>
        <div className={s.ctas}>
          <a href="#perfil" className={s.btnPrimario}>Crear mi perfil</a>
          <Link href="/sala" className={s.btnSecundario}>Ver la sala</Link>
        </div>
      </section>

      <section className={s.problema} aria-labelledby="problema-titulo">
        <h2 id="problema-titulo" className={s.h2}>El problema</h2>
        <p>
          Llegas a un evento con cientos de personas y un par de horas. Terminas saludando a quien ya conoces o a quien
          se ve interesante. La mayoría no tiene tiempo ni técnica para hacer networking, y las mejores oportunidades
          se van sin una sola conversación.
        </p>
      </section>

      <section aria-labelledby="resuelve-titulo" className={s.seccion}>
        <h2 id="resuelve-titulo" className={s.h2}>Qué resuelve</h2>
        <div className={s.grid3}>
          {RESUELVE.map((r, i) => (
            <article key={r.titulo} className={s.tarjeta}>
              <span className={s.num} aria-hidden="true">0{i + 1}</span>
              <h3 className={s.h3}>{r.titulo}</h3>
              <p>{r.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="diferencia-titulo" className={s.seccion}>
        <h2 id="diferencia-titulo" className={s.h2}>La diferencia</h2>
        <div className={s.comparativa}>
          <div className={s.columnaAntes}>
            <h3 className={s.h3}>Networking de siempre</h3>
            <ol>{ANTES.map((t) => <li key={t}>{t}</li>)}</ol>
          </div>
          <div className={s.columnaAhora}>
            <h3 className={s.h3}>Con WarmMatch</h3>
            <ol>{AHORA.map((t) => <li key={t}>{t}</li>)}</ol>
          </div>
        </div>
      </section>

      <section aria-labelledby="como-titulo" className={s.seccion}>
        <h2 id="como-titulo" className={s.h2}>Cómo funciona</h2>
        <ol className={s.pasosLista}>
          {PASOS.map((p) => (
            <li key={p.n} className={s.pasoItem}>
              <span className={s.pasoNum} aria-hidden="true">{p.n}</span>
              <div>
                <h3 className={s.h3}>{p.titulo}</h3>
                <p>{p.texto}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className={s.modelo}>
          <h3 className={s.h3}>El modelo de score, a la vista</h3>
          <p className={s.ayuda}>Cada match suma estos factores hasta 100 puntos. Nada de cajas negras.</p>
          <dl className={s.factores}>
            {FACTORES.map((f) => (
              <div key={f.clave} className={s.factor}>
                <dt>{f.nombre}</dt>
                <dd>
                  <span className={s.barra} aria-hidden="true">
                    <span style={{ width: `${(PESOS[f.clave] / PESOS.complementariedad) * 100}%` }} />
                  </span>
                  <span className={s.puntos}>{PESOS[f.clave]} pts</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <NavSpark variante="teaser" />

      <section aria-labelledby="modulos-titulo" className={s.seccion}>
        <h2 id="modulos-titulo" className={s.h2}>Hoy y lo que viene</h2>
        <div className={s.grid4}>
          {MODULOS.map((m) => {
            const contenido = (
              <>
                <span className={s.moduloNombre}>{m.nombre}</span>
                <span className={s.moduloTexto}>{m.texto}</span>
                {m.pronto ? <span className={s.pronto}>Próximamente</span> : <span className={s.moduloIr} aria-hidden="true">→</span>}
              </>
            );
            if (m.pronto) return <div key={m.nombre} className={`${s.modulo} ${s.moduloPronto}`}>{contenido}</div>;
            return m.href.startsWith("#") ? (
              <a key={m.href} href={m.href} className={s.modulo}>{contenido}</a>
            ) : (
              <Link key={m.href} href={m.href} className={s.modulo}>{contenido}</Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
