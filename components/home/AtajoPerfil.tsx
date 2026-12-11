"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { leerPerfil, type MiPerfil } from "@/lib/perfil-local";
import s from "./home.module.css";

/** Si ya hay perfil en este dispositivo, ofrece ir directo a la sala. */
export default function AtajoPerfil() {
  const [perfil, setPerfil] = useState<MiPerfil | null>(null);
  useEffect(() => { setPerfil(leerPerfil()); }, []);
  if (!perfil) return null;
  return (
    <div className={s.atajo} role="status">
      <p>
        <strong>Ya tienes perfil, {perfil.nombre.split(" ")[0]}.</strong>{" "}
        <span>Tu sala te está esperando.</span>
      </p>
      <div className={s.atajoAcciones}>
        <Link href="/sala" className={s.btnPrimario}>Ir a tu sala</Link>
        <a href="#perfil" className={s.btnSecundario}>Editar perfil</a>
      </div>
    </div>
  );
}
