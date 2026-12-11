"use client";
import { useMode } from "@/lib/mode";
import { useT } from "@/lib/i18n";
import { HeartNodes } from "./Brand";

/** Business | Spark switch. Changes the skin of the whole app (colors, radius, pulse). */
export default function ModeToggle({ big = false }: { big?: boolean }) {
  const [mode, setMode] = useMode();
  const t = useT("common");
  return (
    <div className={`mode-toggle${big ? " big" : ""}`} role="group" aria-label={t("mode.label")}>
      <button type="button" aria-pressed={mode === "business"} onClick={() => setMode("business")}>{t("mode.business")}</button>
      <button type="button" aria-pressed={mode === "spark"} onClick={() => setMode("spark")}>
        <HeartNodes size={big ? 18 : 14} /> {t("mode.spark")}
      </button>
    </div>
  );
}
