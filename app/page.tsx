import Hero from "@/components/home/Hero";
import FormularioPerfil from "@/components/home/FormularioPerfil";
import s from "@/components/home/home.module.css";

export default function Inicio() {
  return (
    <main className={s.main}>
      <Hero />
      <FormularioPerfil />
      <footer className={s.pie}>
        WarmMatch · Hecho para Supabase Builder Day. Tus respuestas solo se usan para calcular matches en el evento.
      </footer>
    </main>
  );
}
