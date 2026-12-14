import type { IUserRepository } from "@/domain/repositories/IUserRepository";
import { toPublicUser, type PublicUser } from "@/domain/entities/User";

export class GetCurrentUserUseCase {
  constructor(private readonly userRepo: IUserRepository) {}

  async execute(userId: string): Promise<PublicUser | null> {
    const user = await this.userRepo.findById(userId);
    if (!user || !user.isActive) {
      return null;
    }
    return toPublicUser(user);
  }
}
