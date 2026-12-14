import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import type { ITicketRepository } from "@/domain/repositories/ITicketRepository";
import type { Ticket } from "@/domain/entities/Ticket";
import type { UserRole } from "@/domain/entities/User";
import { ForbiddenError, NotFoundError, ValidationError } from "@/domain/errors/DomainError";

export interface SellOrUpdateTicketInput {
  raffleId: string;
  ticketNumber: number;
  buyerName: string;
  buyerPhone: string;
  buyerCi?: string | null;
  notes?: string | null;
  actorId: string;
  actorRole: UserRole;
}

export class SellOrUpdateTicketUseCase {
  constructor(
    private readonly raffleRepo: IRaffleRepository,
    private readonly ticketRepo: ITicketRepository
  ) {}

  async execute(input: SellOrUpdateTicketInput): Promise<Ticket> {
    const raffle = await this.raffleRepo.findById(input.raffleId);
    if (!raffle) {
      throw new NotFoundError("Rifa no encontrada");
    }

    const isAllowed =
      input.actorRole === "ADMIN" ||
      raffle.ownerId === input.actorId ||
      (await this.raffleRepo.isOrganizer(raffle.id, input.actorId));

    if (!isAllowed) {
      throw new ForbiddenError("No tienes permiso para vender tickets en esta rifa");
    }

    const ticketNumber = Math.floor(Number(input.ticketNumber));
    if (!Number.isFinite(ticketNumber) || ticketNumber < 1 || ticketNumber > raffle.totalTickets) {
      throw new ValidationError(`El número de ticket debe estar entre 1 y ${raffle.totalTickets}`);
    }

    const buyerName = input.buyerName.trim();
    const buyerPhone = input.buyerPhone.trim();
    const buyerCi = input.buyerCi?.trim() || null;
    const notes = input.notes?.trim() || null;

    if (buyerName.length < 2) {
      throw new ValidationError("Ingresa el nombre completo de la persona");
    }

    if (buyerPhone.length < 5) {
      throw new ValidationError("Ingresa un número de teléfono válido");
    }

    return this.ticketRepo.upsert({
      raffleId: raffle.id,
      ticketNumber,
      buyerName,
      buyerPhone,
      buyerCi,
      notes,
      soldByUserId: input.actorId,
    });
  }
}
