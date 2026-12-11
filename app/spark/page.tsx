import { redirect } from "next/navigation";

export default function SparkRedirect() {
  redirect("/room?tab=spark");
}
