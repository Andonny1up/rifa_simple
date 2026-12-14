import { z } from "zod";
import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

export const dynamic = "force-dynamic";

const createRaffleSchema = z.object({
  title: z.string().min(3, "El título debe tener al menos 3 caracteres"),
  description: z.string().max(1000).nullable().optional(),
  prize: z.string().max(240).nullable().optional(),
  ticketPrice: z.coerce.number().min(0).default(0),
  currency: z.string().max(12).default("Bs"),
  totalTickets: z.coerce.number().int().min(10).max(10000).default(500),
  drawDate: z.string().max(60).nullable().optional(),
  imageData: z.string().max(600000).nullable().optional(),
});

export async function GET() {
  try {
    const user = await requireSessionUser();
    const { useCases } = getContainer();
    const raffles = await useCases.listUserRaffles.execute(user.id, user.role);
    return ok({ raffles });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser();
    const body = createRaffleSchema.parse(await request.json());
    const { useCases } = getContainer();
    const raffle = await useCases.createRaffle.execute({
      ownerId: user.id,
      ...body,
    });
    return ok({ raffle }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
