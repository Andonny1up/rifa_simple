import type { IUserRepository } from "@/domain/repositories/IUserRepository";
import type { IPasswordHasher } from "@/application/ports/IPasswordHasher";
import { toPublicUser, type PublicUser, type UserRole } from "@/domain/entities/User";
import { ForbiddenError, NotFoundError, ValidationError } from "@/domain/errors/DomainError";

export interface AdminUpdateUserInput {
  actorId: string;
  actorRole: UserRole;
  targetUserId: string;
  name?: string;
  role?: UserRole;
  isActive?: boolean;
  newPassword?: string;
}

export class UpdateUserUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly passwordHasher: IPasswordHasher
  ) {}

  async execute(input: AdminUpdateUserInput): Promise<PublicUser> {
    if (input.actorRole !== "ADMIN") {
      throw new ForbiddenError("Solo el administrador puede editar usuarios");
    }

    if (input.actorId === input.targetUserId && input.isActive === false) {
      throw new ValidationError("No puedes desactivar tu propia cuenta de administrador");
    }

    if (input.newPassword !== undefined && input.newPassword.length > 0 && input.newPassword.length < 6) {
      throw new ValidationError("La nueva contraseña debe tener al menos 6 caracteres");
    }

    const passwordHash =
      input.newPassword && input.newPassword.length >= 6
        ? await this.passwordHasher.hash(input.newPassword)
        : undefined;

    const updated = await this.userRepo.update(input.targetUserId, {
      name: input.name?.trim(),
      role: input.role,
      isActive: input.isActive,
      passwordHash,
    });

    if (!updated) {
      throw new NotFoundError("Usuario no encontrado");
    }

    return toPublicUser(updated);
  }
}
