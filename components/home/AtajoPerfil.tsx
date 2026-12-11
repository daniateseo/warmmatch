"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { leerPerfil, type MiPerfil } from "@/lib/perfil-local";
import { useT } from "@/lib/i18n";
import s from "./home.module.css";

/** If this device already has a profile, offer a shortcut to the room. */
export default function AtajoPerfil() {
  const t = useT("form");
  const [perfil, setPerfil] = useState<MiPerfil | null>(null);
  useEffect(() => { setPerfil(leerPerfil()); }, []);
  if (!perfil) return null;
  return (
    <div className={s.atajo} role="status">
      <p>
        <strong>{t("shortcut.title", { name: perfil.nombre.split(" ")[0] })}</strong>{" "}
        <span>{t("shortcut.sub")}</span>
      </p>
      <div className={s.atajoAcciones}>
        <Link href="/room" className={s.btnPrimario}>{t("shortcut.go")}</Link>
        <a href="#perfil" className={s.btnSecundario}>{t("shortcut.edit")}</a>
      </div>
    </div>
  );
}
