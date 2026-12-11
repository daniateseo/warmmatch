"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { leerPerfil, type MiPerfil } from "@/lib/perfil-local";
import { supabase } from "@/lib/supabase";
import type { Empresa, Referido } from "@/lib/types";
import ComoFunciona from "./ComoFunciona";
import FormRecomendar from "./FormRecomendar";
import MatchesAjenos from "./MatchesAjenos";
import MisRecomendaciones from "./MisRecomendaciones";
import { esParaMi, esUuid, guardarMiId, leerMisIds, matchesAjenos } from "./comision";
import s from "./recomienda.module.css";

const SIN_SUPABASE = "Falta configurar Supabase (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).";

export default function Recomienda() {
  const router = useRouter();
  const params = useSearchParams();
  const empresaParam = params.get("empresa") ?? "";

  const [perfil, setPerfil] = useState<MiPerfil | null | undefined>(undefined); // undefined = aún leyendo
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [cargandoEmp, setCargandoEmp] = useState(true);
  const [errorEmp, setErrorEmp] = useState<string | null>(null);
  const [empresaId, setEmpresaId] = useState(empresaParam);
  const [referidos, setReferidos] = useState<Referido[]>([]);
  const [cargandoRef, setCargandoRef] = useState(true);
  const [errorRef, setErrorRef] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const yaEnfocado = useRef(false);

  useEffect(() => { setPerfil(leerPerfil()); }, []);
  useEffect(() => { if (empresaParam) setEmpresaId(empresaParam); }, [empresaParam]);

  // Empresas
  useEffect(() => {
    if (!supabase) { setErrorEmp(SIN_SUPABASE); setCargandoEmp(false); return; }
    let vivo = true;
    supabase
      .from("companies")
      .select("id, nombre, tipo, industria, servicios, necesidades, presupuesto, ciclo_compra, ciudad, lat, lng, asociaciones, eventos_previos")
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error) setErrorEmp(error.message);
        else setEmpresas((data ?? []) as Empresa[]);
        setCargandoEmp(false);
      });
    return () => { vivo = false; };
  }, []);

  const perfilId = esUuid(perfil?.id) ? perfil!.id! : null;

  // Mis recomendaciones: por referidor_id del perfil y/o ids guardados en este navegador
  useEffect(() => {
    if (perfil === undefined) return;
    if (!supabase) { setErrorRef(SIN_SUPABASE); setCargandoRef(false); return; }
    const ids = leerMisIds();
    const filtros = [
      ...(perfilId ? [`referidor_id.eq.${perfilId}`] : []),
      ...(ids.length ? [`id.in.(${ids.join(",")})`] : []),
    ];
    if (!filtros.length) { setReferidos([]); setCargandoRef(false); return; }
    let vivo = true;
    supabase
      .from("referrals")
      .select("id, referidor_id, empresa_id, recomendado_nombre, nota, comision_pct, estado, creado_en")
      .or(filtros.join(","))
      .order("creado_en", { ascending: false })
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error) setErrorRef(error.message);
        else setReferidos((data ?? []) as Referido[]);
        setCargandoRef(false);
      });
    return () => { vivo = false; };
  }, [perfil, perfilId]);

  const porId = useMemo(() => new Map(empresas.map((e) => [e.id, e])), [empresas]);
  const matches = useMemo(() => (perfil ? matchesAjenos(perfil, empresas, 8) : []), [perfil, empresas]);
  const empresaSel = porId.get(empresaId);

  const irAlForm = useCallback(() => {
    const f = formRef.current;
    if (!f) return;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    f.scrollIntoView({ behavior: reducir ? "auto" : "smooth", block: "start" });
    f.querySelector<HTMLInputElement>("#rec-nombre")?.focus({ preventScroll: true });
  }, []);

  // Si llega con ?empresa=<id> (desde Oportunidades), llevar al formulario una vez cargadas las empresas
  useEffect(() => {
    if (yaEnfocado.current || !empresaParam || cargandoEmp || !porId.has(empresaParam)) return;
    yaEnfocado.current = true;
    irAlForm();
  }, [empresaParam, cargandoEmp, porId, irAlForm]);

  const elegirEmpresa = useCallback((id: string, enfocar = false) => {
    setEmpresaId(id);
    router.replace(id ? `/recomienda?empresa=${encodeURIComponent(id)}` : "/recomienda", { scroll: false });
    if (enfocar) requestAnimationFrame(irAlForm);
  }, [router, irAlForm]);

  const enviar = useCallback(async (d: { empresa_id: string; recomendado_nombre: string; nota: string | null }) => {
    if (!supabase) return SIN_SUPABASE;
    const sb = supabase;
    const insertar = (referidor_id: string | null) => sb
      .from("referrals")
      .insert({ referidor_id, ...d })
      .select("id, referidor_id, empresa_id, recomendado_nombre, nota, comision_pct, estado, creado_en")
      .single();
    let { data, error } = await insertar(perfilId);
    // referidor_id apunta a attendees: si el id local ya no existe (FK 23503), guardamos sin referidor.
    if (error?.code === "23503" && perfilId) ({ data, error } = await insertar(null));
    if (error) return error.message;
    const r = data as Referido;
    guardarMiId(r.id);
    setReferidos((prev) => [r, ...prev.filter((x) => x.id !== r.id)]);
    setErrorRef(null);
    return null;
  }, [perfilId]);

  const paramInvalido = !!empresaParam && !cargandoEmp && !errorEmp && !porId.has(empresaParam);

  return (
    <main className={s.main}>
      <header className={s.hero}>
        <p className={s.kicker}>Recomienda y gana</p>
        <h1 className={s.h1}>Este match no es para ti… <span className={s.acento}>no importa.</span></h1>
        <p className={s.lead}>
          Recomiéndalo a alguien de tu red que sí encaje y aun así ganas dinero si el trato se cierra.
        </p>
      </header>

      <ComoFunciona />

      <section className={s.seccion} aria-labelledby="matches-ajenos">
        <h2 id="matches-ajenos" className={s.h2}>Matches que no son para ti</h2>
        {perfil === undefined ? (
          <p className={s.muted} role="status">Cargando tu perfil…</p>
        ) : perfil === null ? (
          <div className={s.cta}>
            <p>
              Para encontrar empresas con alto potencial que buscan algo <strong>distinto a lo que tú ofreces</strong>,
              primero cuéntanos qué haces.
            </p>
            <Link href="/" className={s.btn}>Llenar mi perfil</Link>
          </div>
        ) : (
          <>
            <p className={s.sub2}>
              Empresas atractivas (presupuesto, urgencia, actividad en eventos) que necesitan algo que{" "}
              {perfil.servicios?.length ? <>no está en tus servicios ({perfil.servicios.join(", ")})</> : "tú no ofreces"}.
            </p>
            {cargandoEmp ? (
              <p className={s.muted} role="status">Buscando oportunidades…</p>
            ) : errorEmp ? (
              <p className={s.error} role="alert">No pudimos cargar las empresas: {errorEmp}</p>
            ) : (
              <MatchesAjenos matches={matches} seleccionada={empresaId} onRecomendar={(id) => elegirEmpresa(id, true)} />
            )}
          </>
        )}
      </section>

      <section className={s.seccion} aria-labelledby="recomendar">
        <h2 id="recomendar" className={s.h2}>Recomienda a alguien</h2>
        {paramInvalido && <p className={s.aviso}>No encontramos la empresa del enlace; elige una de la lista.</p>}
        {!perfil && perfil !== undefined && (
          <p className={s.sub2}>Puedes recomendar sin perfil; la guardaremos en este navegador.</p>
        )}
        <FormRecomendar
          ref={formRef}
          empresas={empresas}
          destacadas={matches.map((m) => m.empresa.id)}
          empresaId={porId.has(empresaId) ? empresaId : ""}
          onEmpresa={(id) => elegirEmpresa(id)}
          avisoEsParaTi={!!(perfil && empresaSel && esParaMi(empresaSel, perfil.servicios))}
          enviar={enviar}
          deshabilitado={!supabase ? SIN_SUPABASE : cargandoEmp ? null : errorEmp ? "No hay empresas disponibles por ahora." : null}
        />
      </section>

      <section className={s.seccion} aria-labelledby="mis-recomendaciones">
        <h2 id="mis-recomendaciones" className={s.h2}>Mis recomendaciones</h2>
        <MisRecomendaciones referidos={referidos} empresas={porId} cargando={cargandoRef} error={errorRef} />
      </section>
    </main>
  );
}
