import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; userId: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id, userId } = await params;
    const { useCases } = getContainer();
    const organizers = await useCases.manageOrganizers.remove(
      id,
      user.id,
      user.role,
      userId
    );
    return ok({ organizers });
  } catch (error) {
    return handleApiError(error);
  }
}
