"use client";
import { useMode } from "@/lib/mode";
import { HeartNodes } from "./Brand";

/** Business | Spark switch. Changes the skin of the whole app (colors, radius, pulse). */
export default function ModeToggle({ big = false }: { big?: boolean }) {
  const [mode, setMode] = useMode();
  return (
    <div className={`mode-toggle${big ? " big" : ""}`} role="group" aria-label="Mode">
      <button type="button" aria-pressed={mode === "business"} onClick={() => setMode("business")}>Business</button>
      <button type="button" aria-pressed={mode === "spark"} onClick={() => setMode("spark")}>
        <HeartNodes size={big ? 18 : 14} /> Spark
      </button>
    </div>
  );
}
