import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Estado = { ok: boolean; detalle: string };

async function revisarSupabase(): Promise<Estado> {
  if (!supabase) return { ok: false, detalle: "Faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY" };
  const { data, error } = await supabase.from("app_status").select("mensaje, creado_en").limit(1).maybeSingle();
  if (error) return { ok: false, detalle: error.message };
  return { ok: true, detalle: data?.mensaje ?? "Conectado (sin filas)" };
}

export default async function Home() {
  const sb = await revisarSupabase();
  const filas: [string, Estado][] = [
    ["GitHub", { ok: true, detalle: "Código en github.com/daniateseo/warmmatch" }],
    ["Vercel", { ok: true, detalle: "Esta página se sirve desde Vercel" }],
    ["Supabase", sb],
  ];
  return (
    <main className="estado">
      <h1>WarmMatch</h1>
      <p className="sub">Supabase Builder Day · estado de las conexiones</p>
      <ul>
        {filas.map(([nombre, e]) => (
          <li key={nombre}>
            <span className={e.ok ? "dot ok" : "dot bad"} aria-hidden />
            <strong>{nombre}</strong>
            <span className="det">{e.ok ? "OK" : "Error"} — {e.detalle}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
