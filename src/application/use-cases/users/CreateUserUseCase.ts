import type { IUserRepository } from "@/domain/repositories/IUserRepository";
import type { IPasswordHasher } from "@/application/ports/IPasswordHasher";
import { toPublicUser, type PublicUser, type UserRole } from "@/domain/entities/User";
import { ConflictError, ForbiddenError, ValidationError } from "@/domain/errors/DomainError";

export interface AdminCreateUserInput {
  actorRole: UserRole;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export class CreateUserUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly passwordHasher: IPasswordHasher
  ) {}

  async execute(input: AdminCreateUserInput): Promise<PublicUser> {
    if (input.actorRole !== "ADMIN") {
      throw new ForbiddenError("Solo el administrador puede crear usuarios");
    }

    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (name.length < 2) {
      throw new ValidationError("El nombre debe tener al menos 2 caracteres");
    }
    if (!email.includes("@")) {
      throw new ValidationError("Ingresa un correo electrónico válido");
    }
    if (password.length < 6) {
      throw new ValidationError("La contraseña debe tener al menos 6 caracteres");
    }

    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictError("Ya existe un usuario registrado con ese correo");
    }

    const passwordHash = await this.passwordHasher.hash(password);
    const created = await this.userRepo.create({
      name,
      email,
      passwordHash,
      role: input.role,
    });

    return toPublicUser(created);
  }
}
