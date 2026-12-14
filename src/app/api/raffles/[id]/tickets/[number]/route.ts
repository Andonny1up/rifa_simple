import { z } from "zod";
import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";
import { requireSessionUser } from "@/presentation/http/authSession";

const sellTicketSchema = z.object({
  buyerName: z.string().min(2, "Ingresa el nombre completo"),
  buyerPhone: z.string().min(5, "Ingresa el número de teléfono"),
  buyerCi: z.string().max(50).nullable().optional(),
  notes: z.string().max(300).nullable().optional(),
});

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; number: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id, number } = await params;
    const body = sellTicketSchema.parse(await request.json());
    const { useCases } = getContainer();
    const ticket = await useCases.sellOrUpdateTicket.execute({
      raffleId: id,
      ticketNumber: Number(number),
      buyerName: body.buyerName,
      buyerPhone: body.buyerPhone,
      buyerCi: body.buyerCi ?? null,
      notes: body.notes ?? null,
      actorId: user.id,
      actorRole: user.role,
    });
    return ok({ ticket });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; number: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id, number } = await params;
    const { useCases } = getContainer();
    await useCases.releaseTicket.execute(id, Number(number), user.id, user.role);
    return ok({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
