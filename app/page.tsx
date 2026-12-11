import Hero from "@/components/home/Hero";
import FormularioPerfil from "@/components/home/FormularioPerfil";
import { How, Modes, Network, Problem, RoomLive, Why } from "@/components/landing/Sections";
import s from "@/components/landing/landing.module.css";

export default function Inicio() {
  return (
    <main className={s.root}>
      <Hero />
      <Problem />
      <How />
      <Modes />
      <RoomLive />
      <Network />
      <Why />
      <div className={s.formWrap}>
        <FormularioPerfil />
      </div>
    </main>
  );
}
