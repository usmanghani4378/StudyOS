import { redirect } from "next/navigation";

/** The product's home is Today — the "what now" surface. */
export default function RootPage() {
  redirect("/today");
}
