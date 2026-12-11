import type { Metadata } from "next";
import LiveScreen from "@/components/live/LiveScreen";

export const metadata: Metadata = {
  title: "Live — WarmMatch",
  description: "Room temperature in real time, and a QR to join.",
  robots: { index: false },
};

export default function LivePage() {
  return <LiveScreen />;
}
