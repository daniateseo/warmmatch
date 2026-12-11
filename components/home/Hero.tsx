import Link from "next/link";
import { PESOS } from "@/lib/scoring";
import AtajoPerfil from "./AtajoPerfil";
import s from "./home.module.css";

const RESUELVE = [
  {
    titulo: "Sabes cómo abordar",
    texto: "Cada match trae un rompehielo concreto basado en lo que la otra persona busca. No necesitas ser bueno para el networking.",
  },
  {
    titulo: "Priorizas por ajuste comercial",
    texto: "No con quién quieres hablar, sino con quién tienes más probabilidad de hacer negocio: lo que ofreces contra lo que necesita, presupuesto y tiempos.",
  },
  {
    titulo: "Sigues recibiendo oportunidades",
    texto: "Después del evento, el agente aprende de una base histórica de empresas, cámaras, asociaciones y fundaciones, y te sigue recomendando con quién vender.",
  },
];

const PASOS = [
  { n: "1", titulo: "Responde 7 preguntas", texto: "Industria, qué ofreces, qué buscas, presupuesto, tiempos, ciudad y tu red. Todo con un toque." },
  { n: "2", titulo: "El agente lee la sala", texto: "Compara tu perfil con cada asistente en tiempo real y le asigna un score de 0 a 100, con sus razones." },
  { n: "3", titulo: "Ve directo a quien importa", texto: "Abre tu lista priorizada, usa el rompehielo y aprovecha el evento. Después, sigue en Oportunidades." },
];

const MODULOS = [
  { href: "#perfil", nombre: "Inicio", texto: "Crea tu perfil comercial con 7 preguntas." },
  { href: "/sala", nombre: "WarmMatch", texto: "Quién está en la sala y con quién te conviene sentarte, en vivo." },
  { href: "/oportunidades", nombre: "Oportunidades", texto: "Mapa y radar de empresas con probabilidad comercial fuera del evento." },
  { href: "/recomienda", nombre: "Recomienda y gana", texto: "Conecta a alguien de tu red con una empresa y gana comisión si se cierra." },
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
          WarmMatch analiza quién está en la sala y te dice con quién tienes mayor potencial comercial, y por qué.
          Sin adivinar y sin gastar la noche en conversaciones que no llevan a nada.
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

      <section aria-labelledby="modulos-titulo" className={s.seccion}>
        <h2 id="modulos-titulo" className={s.h2}>Los 4 módulos</h2>
        <div className={s.grid4}>
          {MODULOS.map((m) => {
            const contenido = (
              <>
                <span className={s.moduloNombre}>{m.nombre}</span>
                <span className={s.moduloTexto}>{m.texto}</span>
                <span className={s.moduloIr} aria-hidden="true">→</span>
              </>
            );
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
