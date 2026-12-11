"use client";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { fijarEvento } from "@/lib/evento-actual";

/** Entrada por QR: /e/CODIGO fija el evento y lleva al formulario. */
export default function EntradaEvento({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!supabase) { setError("La app no tiene conexión configurada."); return; }
      const { data, error } = await supabase.from("events").select("id, codigo, nombre, activo")
        .eq("codigo", codigo.toUpperCase()).maybeSingle();
      if (error) { setError(error.message); return; }
      if (!data) { setError(`No encontramos el evento con código ${codigo.toUpperCase()}.`); return; }
      if (!data.activo) { setError(`El evento “${data.nombre}” ya cerró su sala.`); return; }
      fijarEvento({ id: data.id, codigo: data.codigo, nombre: data.nombre });
      router.replace("/#perfil");
    })();
  }, [codigo, router]);

  return (
    <main style={{ maxWidth: 560, margin: "15vh auto", padding: "0 24px", textAlign: "center" }}>
      {error ? (
        <>
          <h1 style={{ fontSize: "1.6rem" }}>{error}</h1>
          <p><Link href="/">Ir al inicio</Link></p>
        </>
      ) : (
        <p style={{ color: "var(--muted)" }}>Entrando a la sala…</p>
      )}
    </main>
  );
}
