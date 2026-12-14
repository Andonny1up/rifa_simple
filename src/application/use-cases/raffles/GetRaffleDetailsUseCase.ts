import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import type { ITicketRepository } from "@/domain/repositories/ITicketRepository";
import type { Raffle, RaffleOrganizer } from "@/domain/entities/Raffle";
import type { Ticket } from "@/domain/entities/Ticket";
import type { DrawWinner } from "@/domain/entities/DrawWinner";
import type { UserRole } from "@/domain/entities/User";
import { ForbiddenError, NotFoundError } from "@/domain/errors/DomainError";

export interface RaffleDetailsResult {
  raffle: Raffle;
  organizers: RaffleOrganizer[];
  tickets: Ticket[];
  winners: DrawWinner[];
  canManageSettings: boolean;
}

export class GetRaffleDetailsUseCase {
  constructor(
    private readonly raffleRepo: IRaffleRepository,
    private readonly ticketRepo: ITicketRepository
  ) {}

  async execute(raffleId: string, actorId: string, actorRole: UserRole): Promise<RaffleDetailsResult> {
    const raffle = await this.raffleRepo.findById(raffleId);
    if (!raffle) {
      throw new NotFoundError("Rifa no encontrada");
    }

    const isAllowed =
      actorRole === "ADMIN" ||
      raffle.ownerId === actorId ||
      (await this.raffleRepo.isOrganizer(raffle.id, actorId));

    if (!isAllowed) {
      throw new ForbiddenError("No tienes acceso a esta rifa");
    }

    const [organizers, tickets, winners] = await Promise.all([
      this.raffleRepo.listOrganizers(raffle.id),
      this.ticketRepo.findByRaffleId(raffle.id),
      this.ticketRepo.listWinners(raffle.id),
    ]);

    return {
      raffle: {
        ...raffle,
        soldCount: tickets.length,
      },
      organizers,
      tickets,
      winners,
      canManageSettings: actorRole === "ADMIN" || raffle.ownerId === actorId,
    };
  }
}
