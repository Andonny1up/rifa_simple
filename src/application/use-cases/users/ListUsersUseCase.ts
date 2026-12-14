import type { IUserRepository } from "@/domain/repositories/IUserRepository";
import { toPublicUser, type PublicUser, type UserRole } from "@/domain/entities/User";
import { ForbiddenError } from "@/domain/errors/DomainError";

export class ListUsersUseCase {
  constructor(private readonly userRepo: IUserRepository) {}

  async execute(actorRole: UserRole): Promise<PublicUser[]> {
    if (actorRole !== "ADMIN") {
      throw new ForbiddenError("Solo el administrador puede ver todos los usuarios");
    }
    const users = await this.userRepo.findAll();
    return users.map(toPublicUser);
  }

  async searchActive(query: string): Promise<PublicUser[]> {
    const users = await this.userRepo.searchActiveByQuery(query.trim(), 15);
    return users.map(toPublicUser);
  }
}
