import { ok } from "@/presentation/http/apiResponse";
import { clearSessionCookie } from "@/presentation/http/authSession";

export async function POST() {
  await clearSessionCookie();
  return ok({ success: true });
}
