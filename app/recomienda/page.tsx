import type { Metadata } from "next";
import { Suspense } from "react";
import Recomienda from "@/components/recomienda/Recomienda";
import s from "@/components/recomienda/recomienda.module.css";

export const metadata: Metadata = {
  title: "Recomienda y gana · WarmMatch",
  description: "Este match no es para ti… no importa: recomiéndalo y aun así ganas dinero.",
};

export default function RecomiendaPage() {
  return (
    <Suspense fallback={<main className={s.main}><p className={s.muted} role="status">Cargando…</p></main>}>
      <Recomienda />
    </Suspense>
  );
}
