import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; winnerId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id, winnerId } = await params;
    const { useCases } = getContainer();
    await useCases.recordDrawWinner.deleteWinner(id, winnerId, user.id, user.role);
    return ok({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
