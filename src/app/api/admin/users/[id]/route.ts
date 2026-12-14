import { z } from "zod";
import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  role: z.enum(["ADMIN", "ORGANIZER"]).optional(),
  isActive: z.boolean().optional(),
  newPassword: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireSessionUser();
    const { id } = await params;
    const body = updateUserSchema.parse(await request.json());
    const { useCases } = getContainer();
    const updated = await useCases.updateUser.execute({
      actorId: actor.id,
      actorRole: actor.role,
      targetUserId: id,
      ...body,
    });
    return ok({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
