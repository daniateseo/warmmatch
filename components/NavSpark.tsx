"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { sparkActivo } from "@/lib/spark";

/** El enlace a Spark solo existe si el evento lo tiene activo (en eventos de cámara no aparece). */
export default function NavSpark({ variante = "nav" }: { variante?: "nav" | "teaser" }) {
  const [on, setOn] = useState(false);
  useEffect(() => { sparkActivo().then(setOn).catch(() => setOn(false)); }, []);
  if (!on) return null;
  if (variante === "nav") return <Link href="/spark" className="nav-spark">Spark</Link>;
  return (
    <aside className="spark-teaser" aria-label="WarmMatch Spark">
      <p className="spark-teaser-eyebrow">¿Y si no todo es negocio?</p>
      <p className="spark-teaser-titulo">O haces negocios. O encuentras pareja. <span>O quizás ambas.</span></p>
      <p className="spark-teaser-texto">
        Este evento tiene Spark: tu lado B, opcional e invisible. Solo un alias, doble opt-in a ciegas y nada queda
        guardado después del evento. Tú eliges. WarmMatch conecta.
      </p>
      <Link href="/spark" className="spark-teaser-btn">Conocer Spark</Link>
    </aside>
  );
}
