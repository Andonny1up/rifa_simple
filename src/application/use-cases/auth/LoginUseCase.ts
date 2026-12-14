import type { IUserRepository } from "@/domain/repositories/IUserRepository";
import type { IPasswordHasher } from "@/application/ports/IPasswordHasher";
import type { ITokenService } from "@/application/ports/ITokenService";
import { toPublicUser, type PublicUser } from "@/domain/entities/User";
import { UnauthorizedError, ValidationError } from "@/domain/errors/DomainError";

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  user: PublicUser;
  token: string;
}

export class LoginUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService
  ) {}

  async execute(input: LoginInput): Promise<LoginResult> {
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (!email || !password) {
      throw new ValidationError("Ingresa tu correo electrónico y contraseña");
    }

    const user = await this.userRepo.findByEmail(email);
    if (!user || !user.isActive) {
      throw new UnauthorizedError("Credenciales inválidas o cuenta desactivada");
    }

    const valid = await this.passwordHasher.verify(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Credenciales inválidas o cuenta desactivada");
    }

    const token = await this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    return {
      user: toPublicUser(user),
      token,
    };
  }
}
