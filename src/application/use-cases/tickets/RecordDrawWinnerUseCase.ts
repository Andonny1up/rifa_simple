import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import type { ITicketRepository } from "@/domain/repositories/ITicketRepository";
import type { DrawWinner } from "@/domain/entities/DrawWinner";
import type { UserRole } from "@/domain/entities/User";
import { ForbiddenError, NotFoundError } from "@/domain/errors/DomainError";

export class RecordDrawWinnerUseCase {
  constructor(
    private readonly raffleRepo: IRaffleRepository,
    private readonly ticketRepo: ITicketRepository
  ) {}

  async execute(input: {
    raffleId: string;
    ticketNumber: number;
    prizeLabel?: string | null;
    actorId: string;
    actorRole: UserRole;
  }): Promise<DrawWinner> {
    const raffle = await this.raffleRepo.findById(input.raffleId);
    if (!raffle) {
      throw new NotFoundError("Rifa no encontrada");
    }

    const isAllowed =
      input.actorRole === "ADMIN" ||
      raffle.ownerId === input.actorId ||
      (await this.raffleRepo.isOrganizer(raffle.id, input.actorId));

    if (!isAllowed) {
      throw new ForbiddenError("No tienes permiso para registrar ganadores en esta rifa");
    }

    const ticket = await this.ticketRepo.findByRaffleAndNumber(raffle.id, input.ticketNumber);
    if (!ticket) {
      throw new NotFoundError(`El ticket #${input.ticketNumber} no está vendido`);
    }

    return this.ticketRepo.recordWinner({
      raffleId: raffle.id,
      ticketNumber: ticket.ticketNumber,
      buyerName: ticket.buyerName,
      buyerPhone: ticket.buyerPhone,
      buyerCi: ticket.buyerCi,
      prizeLabel: input.prizeLabel?.trim() || raffle.prize || "Premio Principal",
      drawnByUserId: input.actorId,
    });
  }

  async deleteWinner(
    raffleId: string,
    winnerId: string,
    actorId: string,
    actorRole: UserRole
  ): Promise<void> {
    const raffle = await this.raffleRepo.findById(raffleId);
    if (!raffle) {
      throw new NotFoundError("Rifa no encontrada");
    }

    const isAllowed =
      actorRole === "ADMIN" ||
      raffle.ownerId === actorId ||
      (await this.raffleRepo.isOrganizer(raffle.id, actorId));

    if (!isAllowed) {
      throw new ForbiddenError("No tienes permiso para modificar ganadores");
    }

    await this.ticketRepo.deleteWinner(raffle.id, winnerId);
  }
}
