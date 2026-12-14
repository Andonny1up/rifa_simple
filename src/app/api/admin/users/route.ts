import { z } from "zod";
import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

export const dynamic = "force-dynamic";

const createUserSchema = z.object({
  name: z.string().min(2, "El nombre es obligatorio"),
  email: z.string().email("Correo inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  role: z.enum(["ADMIN", "ORGANIZER"]).default("ORGANIZER"),
});

export async function GET() {
  try {
    const user = await requireSessionUser();
    const { useCases } = getContainer();
    const users = await useCases.listUsers.execute(user.role);
    return ok({ users });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireSessionUser();
    const body = createUserSchema.parse(await request.json());
    const { useCases } = getContainer();
    const created = await useCases.createUser.execute({
      actorRole: actor.role,
      ...body,
    });
    return ok({ user: created }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
