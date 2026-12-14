import type { IRaffleRepository } from "@/domain/repositories/IRaffleRepository";
import type { Raffle } from "@/domain/entities/Raffle";
import type { UserRole } from "@/domain/entities/User";

export class ListUserRafflesUseCase {
  constructor(private readonly raffleRepo: IRaffleRepository) {}

  async execute(userId: string, role: UserRole): Promise<Raffle[]> {
    if (role === "ADMIN") {
      return this.raffleRepo.findAll();
    }
    return this.raffleRepo.findByUserId(userId);
  }
}
