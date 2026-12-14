import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import type { IUserRepository } from "@/domain/repositories/IUserRepository";
import type { RaffleOrganizer } from "@/domain/entities/Raffle";
import type { UserRole } from "@/domain/entities/User";
import { ForbiddenError, NotFoundError, ValidationError } from "@/domain/errors/DomainError";

export class ManageOrganizersUseCase {
  constructor(
    private readonly raffleRepo: IRaffleRepository,
    private readonly userRepo: IUserRepository
  ) {}

  async addByEmail(
    raffleId: string,
    actorId: string,
    actorRole: UserRole,
    email: string
  ): Promise<RaffleOrganizer[]> {
    const raffle = await this.raffleRepo.findById(raffleId);
    if (!raffle) {
      throw new NotFoundError("Rifa no encontrada");
    }

    if (actorRole !== "ADMIN" && raffle.ownerId !== actorId) {
      throw new ForbiddenError("Solo el creador de la rifa o el administrador puede agregar organizadores");
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new ValidationError("Ingresa el correo del organizador");
    }

    const user = await this.userRepo.findByEmail(normalizedEmail);
    if (!user || !user.isActive) {
      throw new NotFoundError(
        "No se encontró un usuario activo con ese correo. Pide al administrador que cree su cuenta primero."
      );
    }

    await this.raffleRepo.addOrganizer(raffle.id, user.id);
    return this.raffleRepo.listOrganizers(raffle.id);
  }

  async remove(
    raffleId: string,
    actorId: string,
    actorRole: UserRole,
    targetUserId: string
  ): Promise<RaffleOrganizer[]> {
    const raffle = await this.raffleRepo.findById(raffleId);
    if (!raffle) {
      throw new NotFoundError("Rifa no encontrada");
    }

    if (actorRole !== "ADMIN" && raffle.ownerId !== actorId) {
      throw new ForbiddenError("Solo el creador de la rifa o el administrador puede quitar organizadores");
    }

    if (raffle.ownerId === targetUserId) {
      throw new ValidationError("No puedes quitar al creador principal de la rifa");
    }

    await this.raffleRepo.removeOrganizer(raffle.id, targetUserId);
    return this.raffleRepo.listOrganizers(raffle.id);
  }
}
