import { z } from "zod";
import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

const recordWinnerSchema = z.object({
  ticketNumber: z.coerce.number().int().min(1),
  prizeLabel: z.string().max(200).nullable().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id } = await params;
    const body = recordWinnerSchema.parse(await request.json());
    const { useCases } = getContainer();
    const winner = await useCases.recordDrawWinner.execute({
      raffleId: id,
      ticketNumber: body.ticketNumber,
      prizeLabel: body.prizeLabel ?? null,
      actorId: user.id,
      actorRole: user.role,
    });
    return ok({ winner }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
