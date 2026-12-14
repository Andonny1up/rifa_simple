import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { getSessionUser } from "@/presentation/http/authSession";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    return ok({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
