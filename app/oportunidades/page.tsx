import type { Metadata } from "next";
import Oportunidades from "@/components/oportunidades/Oportunidades";

export const metadata: Metadata = {
  title: "Oportunidades · WarmMatch",
  description: "Dónde están tus oportunidades comerciales: mapa, radar de factores y ruta cálida para vincularte.",
};

export default function Page() {
  return <Oportunidades />;
}
