import { z } from "zod";
import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

export const dynamic = "force-dynamic";

const updateRaffleSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().max(1000).nullable().optional(),
  prize: z.string().max(240).nullable().optional(),
  ticketPrice: z.coerce.number().min(0).optional(),
  currency: z.string().max(12).optional(),
  totalTickets: z.coerce.number().int().min(10).max(10000).optional(),
  drawDate: z.string().max(60).nullable().optional(),
  imageData: z.string().max(600000).nullable().optional(),
  status: z.enum(["ACTIVE", "DRAWN", "CLOSED"]).optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id } = await params;
    const { useCases } = getContainer();
    const details = await useCases.getRaffleDetails.execute(id, user.id, user.role);
    return ok(details);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id } = await params;
    const body = updateRaffleSchema.parse(await request.json());
    const { useCases } = getContainer();
    const raffle = await useCases.updateRaffle.execute({
      actorId: user.id,
      actorRole: user.role,
      raffleId: id,
      ...body,
    });
    return ok({ raffle });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id } = await params;
    const { useCases } = getContainer();
    await useCases.deleteRaffle.execute(id, user.id, user.role);
    return ok({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
