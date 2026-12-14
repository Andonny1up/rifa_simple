import { z } from "zod";
import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { setSessionCookie } from "@/presentation/http/authSession";

const loginSchema = z.object({
  email: z.string().email("Correo inválido"),
  password: z.string().min(1, "Ingresa tu contraseña"),
});

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const { useCases } = getContainer();
    const result = await useCases.login.execute(body);
    await setSessionCookie(result.token);
    return ok({ user: result.user });
  } catch (error) {
    return handleApiError(error);
  }
}
