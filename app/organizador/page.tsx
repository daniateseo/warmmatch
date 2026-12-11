import type { Metadata } from "next";
import Organizador from "@/components/organizador/Organizador";

export const metadata: Metadata = {
  title: "Organizador · WarmMatch",
  description: "Crea tu evento, imprime el QR y mira tu sala en vivo.",
  robots: { index: false },
};

export default function OrganizadorPage() {
  return <Organizador />;
}
