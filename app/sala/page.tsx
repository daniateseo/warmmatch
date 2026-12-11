import type { Metadata } from "next";
import SalaCliente from "@/components/sala/SalaCliente";

export const metadata: Metadata = {
  title: "WarmMatch · Siéntate aquí",
  description: "Quién en esta sala tiene más potencial comercial contigo, en tiempo real.",
};

export default function SalaPage() {
  return <SalaCliente />;
}
