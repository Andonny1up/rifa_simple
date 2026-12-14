import { z } from "zod";
import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

const addOrganizerSchema = z.object({
  email: z.string().email("Ingresa un correo electrónico válido"),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id } = await params;
    const body = addOrganizerSchema.parse(await request.json());
    const { useCases } = getContainer();
    const organizers = await useCases.manageOrganizers.addByEmail(
      id,
      user.id,
      user.role,
      body.email
    );
    return ok({ organizers }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
