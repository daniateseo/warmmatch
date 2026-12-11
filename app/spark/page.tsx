import type { Metadata } from "next";
import SparkCliente from "@/components/spark/SparkCliente";

export const metadata: Metadata = {
  title: "WarmMatch Spark",
  description: "Tu lado B en el evento: afinidad personal con privacidad total y doble opt-in.",
};

export default function SparkPage() {
  return <SparkCliente />;
}
