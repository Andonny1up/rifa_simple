import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import type { UserRole } from "@/domain/entities/User";
import { ForbiddenError, NotFoundError } from "@/domain/errors/DomainError";

export class DeleteRaffleUseCase {
  constructor(private readonly raffleRepo: IRaffleRepository) {}

  async execute(raffleId: string, actorId: string, actorRole: UserRole): Promise<void> {
    const raffle = await this.raffleRepo.findById(raffleId);
    if (!raffle) {
      throw new NotFoundError("Rifa no encontrada");
    }

    if (actorRole !== "ADMIN" && raffle.ownerId !== actorId) {
      throw new ForbiddenError("Solo el creador de la rifa o un administrador puede eliminarla");
    }

    await this.raffleRepo.delete(raffle.id);
  }
}
