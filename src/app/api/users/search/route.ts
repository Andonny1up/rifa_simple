import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireSessionUser();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";
    const { useCases } = getContainer();
    const users = await useCases.listUsers.searchActive(q);
    return ok({ users });
  } catch (error) {
    return handleApiError(error);
  }
}
