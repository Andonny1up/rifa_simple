import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import type { ITicketRepository } from "@/domain/repositories/ITicketRepository";
import type { UserRole } from "@/domain/entities/User";
import { ForbiddenError, NotFoundError } from "@/domain/errors/DomainError";

export class ReleaseTicketUseCase {
  constructor(
    private readonly raffleRepo: IRaffleRepository,
    private readonly ticketRepo: ITicketRepository
  ) {}

  async execute(
    raffleId: string,
    ticketNumber: number,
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
      throw new ForbiddenError("No tienes permiso para liberar tickets en esta rifa");
    }

    await this.ticketRepo.deleteByRaffleAndNumber(raffle.id, ticketNumber);
  }
}
