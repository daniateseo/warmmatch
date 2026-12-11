import type { Metadata } from "next";
import { Suspense } from "react";
import RoomClient from "@/components/room/RoomClient";

export const metadata: Metadata = {
  title: "The Room — WarmMatch",
  description: "Who to meet tonight, live, and why.",
};

export default function RoomPage() {
  return (
    <Suspense fallback={null}>
      <RoomClient />
    </Suspense>
  );
}
