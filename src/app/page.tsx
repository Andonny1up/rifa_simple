import { redirect } from "next/navigation";
import { getSessionUser } from "@/presentation/http/authSession";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/dashboard");
  }
  redirect("/login");
}
