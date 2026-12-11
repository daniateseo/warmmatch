"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { guardarPerfil, leerPerfil, type MiPerfil } from "@/lib/perfil-local";
import { OPCIONES, type CicloCompra, type Presupuesto } from "@/lib/types";
import { eventoActual, type EventoActual } from "@/lib/evento-actual";
import Chips from "./Chips";
import { ETIQUETA_CICLO, ETIQUETA_PRESUPUESTO } from "./etiquetas";
import s from "./home.module.css";

type Borrador = {
  nombre: string;
  empresa: string;
  cargo: string;
  industria: string;
  servicios: string[];
  necesidades: string[];
  presupuesto: Presupuesto | "";
  ciclo_compra: CicloCompra | "";
  ciudad: string;
  asociaciones: string[];
  intereses: string[];
};

const VACIO: Borrador = {
  nombre: "", empresa: "", cargo: "", industria: "", servicios: [], necesidades: [],
  presupuesto: "", ciclo_compra: "", ciudad: "", asociaciones: [], intereses: [],
};

type Errores = Partial<Record<keyof Borrador, string>>;

const PASOS = [
  { titulo: "Sobre ti", desc: "Así te verán los demás en la sala." },
  { titulo: "Tu negocio", desc: "Preguntas 1 y 6: industria y ciudad." },
  { titulo: "Qué ofreces", desc: "Pregunta 2: lo que vendes o haces." },
  { titulo: "Qué buscas", desc: "Pregunta 3: lo que necesitas comprar o resolver." },
  { titulo: "Tu momento de compra", desc: "Preguntas 4 y 5: presupuesto y tiempos." },
  { titulo: "Tu red", desc: "Pregunta 7 e intereses (opcional)." },
] as const;

function validarPaso(paso: number, b: Borrador): Errores {
  const e: Errores = {};
  if (paso === 0) {
    const n = b.nombre.trim();
    if (n.length < 2) e.nombre = "Escribe tu nombre (mínimo 2 letras).";
    else if (n.length > 80) e.nombre = "Máximo 80 caracteres.";
    if (!b.empresa.trim()) e.empresa = "¿En qué empresa trabajas? Puedes poner “Independiente”.";
  }
  if (paso === 1) {
    if (!b.industria) e.industria = "Elige tu industria.";
    if (!b.ciudad) e.ciudad = "Elige tu ciudad.";
  }
  if (paso === 2 && b.servicios.length === 0) e.servicios = "Elige al menos un servicio que ofreces.";
  if (paso === 3 && b.necesidades.length === 0) e.necesidades = "Elige al menos una cosa que buscas.";
  if (paso === 4) {
    if (!b.presupuesto) e.presupuesto = "Elige un rango de presupuesto.";
    if (!b.ciclo_compra) e.ciclo_compra = "Elige tu ciclo de compra.";
  }
  return e;
}

const azar = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
const variosAzar = <T,>(xs: readonly T[], n: number): T[] => [...xs].sort(() => Math.random() - 0.5).slice(0, n);
const CARGOS_DEMO = ["Directora comercial", "Fundador", "Gerente de operaciones", "Head of Growth", "Director de TI", "Socia"];

/** Perfil ficticio y verosímil para probar la app sin llenar el formulario (Builder Day). */
function perfilEjemplo(): Borrador {
  const servicios = variosAzar(OPCIONES.servicios, 2);
  const necesidades = variosAzar(OPCIONES.servicios.filter((x) => !servicios.includes(x)), 2);
  return {
    nombre: `Invitado ${1000 + Math.floor(Math.random() * 9000)}`,
    empresa: "Demo Builder Day",
    cargo: azar(CARGOS_DEMO),
    industria: azar(OPCIONES.industrias),
    servicios,
    necesidades,
    presupuesto: azar(OPCIONES.presupuestos),
    ciclo_compra: azar(OPCIONES.ciclos),
    ciudad: azar(OPCIONES.ciudades),
    asociaciones: variosAzar(OPCIONES.asociaciones, 1),
    intereses: variosAzar(OPCIONES.intereses, 2),
  };
}

function desdePerfil(p: MiPerfil): Borrador {
  return {
    nombre: p.nombre ?? "", empresa: p.empresa ?? "", cargo: p.cargo ?? "",
    industria: p.industria ?? "", servicios: p.servicios ?? [], necesidades: p.necesidades ?? [],
    presupuesto: p.presupuesto ?? "", ciclo_compra: p.ciclo_compra ?? "", ciudad: p.ciudad ?? "",
    asociaciones: p.asociaciones ?? [], intereses: p.intereses ?? [],
  };
}

export default function FormularioPerfil() {
  const router = useRouter();
  const [b, setB] = useState<Borrador>(VACIO);
  const [paso, setPaso] = useState(0);
  const [maxVisto, setMaxVisto] = useState(0);
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [existente, setExistente] = useState<MiPerfil | null>(null);
  const [evento, setEvento] = useState<EventoActual | null>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const primerRender = useRef(true);

  // Prellenar con el perfil guardado (solo en cliente, evita desajuste de hidratación).
  useEffect(() => {
    setEvento(eventoActual());
    const p = leerPerfil();
    if (p) {
      setExistente(p);
      setB(desdePerfil(p));
      setMaxVisto(PASOS.length - 1);
    }
  }, []);

  // Al cambiar de paso, mover el foco al título (lectores de pantalla + scroll en móvil).
  useEffect(() => {
    if (primerRender.current) { primerRender.current = false; return; }
    tituloRef.current?.focus();
  }, [paso]);

  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => {
    setB((prev) => ({ ...prev, [k]: v }));
    setErrores((prev) => (prev[k] ? { ...prev, [k]: undefined } : prev));
  };

  const esUltimo = paso === PASOS.length - 1;

  const irA = (n: number) => {
    setErrorEnvio(null);
    setPaso(n);
    setMaxVisto((m) => Math.max(m, n));
  };

  const siguiente = () => {
    const e = validarPaso(paso, b);
    setErrores(e);
    if (Object.keys(e).length) return false;
    irA(Math.min(paso + 1, PASOS.length - 1));
    return true;
  };

  const enviar = async () => {
    // Validar todo antes de enviar; si algo falta, saltar a ese paso.
    for (let i = 0; i < PASOS.length; i++) {
      const e = validarPaso(i, b);
      if (Object.keys(e).length) { setErrores(e); irA(i); return; }
    }
    if (!supabase) {
      setErrorEnvio("La app no tiene configurada la conexión con Supabase (faltan variables de entorno). Avísale al equipo organizador.");
      return;
    }
    setEnviando(true);
    setErrorEnvio(null);
    const ev = eventoActual();
    const fila = {
      nombre: b.nombre.trim(),
      empresa: b.empresa.trim(),
      cargo: b.cargo.trim() || null,
      industria: b.industria,
      servicios: b.servicios,
      necesidades: b.necesidades,
      presupuesto: b.presupuesto as Presupuesto,
      ciclo_compra: b.ciclo_compra as CicloCompra,
      ciudad: b.ciudad,
      asociaciones: b.asociaciones,
      intereses: b.intereses,
    };
    try {
      const previo = leerPerfil();
      let id: string; let token: string;
      if (previo?.id && previo.token && previo.event_id === ev.id) {
        // Ya estás en esta sala: se actualiza tu registro (sin duplicados).
        const { error } = await supabase.rpc("perfil_actualizar", { p_id: previo.id, p_token: previo.token, p_perfil: fila });
        if (error) throw new Error(error.message);
        id = previo.id; token = previo.token;
      } else {
        const { data, error } = await supabase.rpc("evento_unirse", { p_codigo: ev.codigo, p_perfil: fila });
        if (error) throw new Error(error.message);
        const r = (data as { id: string; token: string }[])[0];
        id = r.id; token = r.token;
      }
      const perfil: MiPerfil = {
        id, token, event_id: ev.id,
        nombre: fila.nombre,
        empresa: fila.empresa,
        cargo: fila.cargo ?? undefined,
        industria: fila.industria,
        servicios: fila.servicios,
        necesidades: fila.necesidades,
        presupuesto: fila.presupuesto,
        ciclo_compra: fila.ciclo_compra,
        ciudad: fila.ciudad,
        asociaciones: fila.asociaciones,
        intereses: fila.intereses,
      };
      guardarPerfil(perfil);
      router.push("/sala");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorEnvio(`No pudimos registrarte en la sala: ${msg}. Revisa tu conexión e intenta de nuevo.`);
      setEnviando(false);
    }
  };

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    if (enviando) return;
    if (esUltimo) void enviar();
    else siguiente();
  };

  const usarEjemplo = () => {
    setB(perfilEjemplo());
    setErrores({});
    setErrorEnvio(null);
    setMaxVisto(PASOS.length - 1);
    setPaso(PASOS.length - 1); // último paso: solo falta tocar el botón final
  };

  const progreso = Math.round(((paso + 1) / PASOS.length) * 100);

  return (
    <section id="perfil" className={s.formSeccion} aria-labelledby="perfil-titulo">
      <div className={s.formIntro}>
        <p className={s.eyebrow}>Tu perfil comercial{evento ? ` · ${evento.nombre}` : ""}</p>
        <h2 id="perfil-titulo" className={s.h2}>
          {existente ? "Edita tu perfil" : "7 preguntas, menos de un minuto"}
        </h2>
        <p className={s.lead}>
          {existente
            ? (existente.event_id === evento?.id ? "Cambia lo que necesites. Al guardar, tu tarjeta en la sala se actualiza al instante." : `Revisa tus datos y entra a la sala de ${evento?.nombre ?? "este evento"}.`)
            : "Con esto el agente calcula tu score contra cada persona en la sala. Solo toca las opciones que apliquen."}
        </p>
        {existente && (
          <div className={s.yaTienes} role="status">
            <div>
              <strong>Ya tienes perfil</strong>
              <span>{existente.nombre} · {existente.empresa}</span>
            </div>
            <Link href="/sala" className={s.btnPrimario}>Ir a tu sala</Link>
          </div>
        )}
      </div>

      <form className={s.form} onSubmit={onSubmit} noValidate>
        <div className={s.ejemplo}>
          <span>¿Solo quieres probar?</span>
          <button type="button" className={s.btnEjemplo} onClick={usarEjemplo} disabled={enviando}>
            Probar con un perfil de ejemplo
          </button>
        </div>
        <div className={s.progresoCabecera}>
          <span>Paso {paso + 1} de {PASOS.length}</span>
          <span>{progreso}%</span>
        </div>
        <div
          className={s.progreso}
          role="progressbar"
          aria-label="Avance del formulario"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progreso}
        >
          <div className={s.progresoBarra} style={{ width: `${progreso}%` }} />
        </div>
        <div className={s.pasos} aria-label="Pasos del formulario">
          {PASOS.map((p, i) => (
            <button
              key={p.titulo}
              type="button"
              className={s.pasoPunto}
              data-estado={i === paso ? "actual" : i <= maxVisto ? "visto" : "pendiente"}
              aria-current={i === paso ? "step" : undefined}
              aria-label={`Paso ${i + 1}: ${p.titulo}`}
              disabled={i > maxVisto || enviando}
              onClick={() => irA(i)}
            />
          ))}
        </div>

        <h3 ref={tituloRef} tabIndex={-1} className={s.pasoTitulo}>{PASOS[paso].titulo}</h3>
        <p className={s.pasoDesc}>{PASOS[paso].desc}</p>

        <div className={s.pasoCuerpo}>
          {paso === 0 && (
            <>
              <Campo id="f-nombre" label="Nombre" error={errores.nombre}>
                <input
                  id="f-nombre" className={s.input} value={b.nombre} maxLength={80} autoComplete="name"
                  placeholder="Ej. Ana López" onChange={(e) => set("nombre", e.target.value)}
                  aria-invalid={errores.nombre ? true : undefined}
                  aria-describedby={errores.nombre ? "f-nombre-error" : undefined}
                />
              </Campo>
              <Campo id="f-empresa" label="Empresa" error={errores.empresa}>
                <input
                  id="f-empresa" className={s.input} value={b.empresa} maxLength={120} autoComplete="organization"
                  placeholder="Ej. Datalab MX" onChange={(e) => set("empresa", e.target.value)}
                  aria-invalid={errores.empresa ? true : undefined}
                  aria-describedby={errores.empresa ? "f-empresa-error" : undefined}
                />
              </Campo>
              <Campo id="f-cargo" label="Cargo" opcional>
                <input
                  id="f-cargo" className={s.input} value={b.cargo} maxLength={120} autoComplete="organization-title"
                  placeholder="Ej. Directora comercial" onChange={(e) => set("cargo", e.target.value)}
                />
              </Campo>
            </>
          )}

          {paso === 1 && (
            <>
              <Chips
                tag="P1" legend="¿En qué industria estás?" opciones={OPCIONES.industrias}
                valor={b.industria} onChange={(v) => set("industria", v)} error={errores.industria}
              />
              <Chips
                tag="P6" legend="¿En qué ciudad operas?" opciones={OPCIONES.ciudades}
                valor={b.ciudad} onChange={(v) => set("ciudad", v)} error={errores.ciudad}
              />
            </>
          )}

          {paso === 2 && (
            <Chips
              multiple tag="P2" legend="¿Qué servicios ofreces?" ayuda="Elige todos los que vendes. Es la mitad de tu match."
              opciones={OPCIONES.servicios} valor={b.servicios} onChange={(v) => set("servicios", v)} error={errores.servicios}
            />
          )}

          {paso === 3 && (
            <Chips
              multiple tag="P3" legend="¿Qué estás buscando?" ayuda="Lo que necesitas comprar, contratar o resolver este año."
              opciones={OPCIONES.servicios} valor={b.necesidades} onChange={(v) => set("necesidades", v)} error={errores.necesidades}
            />
          )}

          {paso === 4 && (
            <>
              <Chips
                tag="P4" legend="¿Cuál es tu presupuesto para proyectos? (MXN)" opciones={OPCIONES.presupuestos}
                etiqueta={(v) => ETIQUETA_PRESUPUESTO[v as Presupuesto] ?? v}
                valor={b.presupuesto} onChange={(v) => set("presupuesto", v as Presupuesto)} error={errores.presupuesto}
              />
              <Chips
                tag="P5" legend="¿Cuándo planeas comprar o contratar?" opciones={OPCIONES.ciclos}
                etiqueta={(v) => ETIQUETA_CICLO[v as CicloCompra] ?? v}
                valor={b.ciclo_compra} onChange={(v) => set("ciclo_compra", v as CicloCompra)} error={errores.ciclo_compra}
              />
            </>
          )}

          {paso === 5 && (
            <>
              <Chips
                multiple tag="P7" legend="¿A qué cámaras o asociaciones perteneces?" ayuda="Si no perteneces a ninguna, déjalo vacío."
                opciones={OPCIONES.asociaciones} valor={b.asociaciones} onChange={(v) => set("asociaciones", v)}
              />
              <Chips
                multiple legend="Intereses (opcional)" ayuda="Temas para romper el hielo."
                opciones={OPCIONES.intereses} valor={b.intereses} onChange={(v) => set("intereses", v)}
              />
            </>
          )}
        </div>

        {errorEnvio && (
          <div className={s.errorEnvio} role="alert">
            <strong>Algo salió mal.</strong> {errorEnvio}
          </div>
        )}

        <div className={s.acciones}>
          {paso > 0 ? (
            <button type="button" className={s.btnSecundario} onClick={() => irA(paso - 1)} disabled={enviando}>
              Atrás
            </button>
          ) : <span />}
          <button type="submit" className={s.btnPrimario} disabled={enviando} aria-busy={enviando}>
            {esUltimo ? (enviando ? "Entrando a la sala…" : existente ? "Guardar y ver mi sala" : "Ver con quién hablar") : "Siguiente"}
          </button>
        </div>
      </form>
    </section>
  );
}

function Campo(props: { id: string; label: string; error?: string; opcional?: boolean; children: React.ReactNode }) {
  return (
    <div className={s.campo}>
      <label htmlFor={props.id} className={s.label}>
        {props.label}
        {props.opcional && <span className={s.opcional}> (opcional)</span>}
      </label>
      {props.children}
      {props.error && <p id={`${props.id}-error`} className={s.errorCampo} role="alert">{props.error}</p>}
    </div>
  );
}
