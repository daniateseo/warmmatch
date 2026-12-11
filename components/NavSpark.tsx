"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { sparkActivo } from "@/lib/spark";
import { useT } from "@/lib/i18n";

/** Spark nav link: only exists when the event has Spark on (off for chambers). */
export default function NavSpark({ variante = "nav" }: { variante?: "nav" | "teaser" }) {
  const t = useT("common");
  const [on, setOn] = useState(false);
  useEffect(() => { sparkActivo().then(setOn).catch(() => setOn(false)); }, []);
  if (!on || variante !== "nav") return null;
  return <Link href="/room?tab=spark" className="nav-spark">{t("nav.spark")}</Link>;
}
