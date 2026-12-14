import { SignJWT, jwtVerify } from "jose";
import type { AuthTokenPayload, ITokenService } from "@/application/ports/ITokenService";
import type { UserRole } from "@/domain/entities/User";

export class JwtTokenService implements ITokenService {
  private getSecretKey(): Uint8Array {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 16) {
      throw new Error("JWT_SECRET debe estar definida y tener al menos 16 caracteres");
    }
    return new TextEncoder().encode(secret);
  }

  async sign(payload: AuthTokenPayload): Promise<string> {
    return new SignJWT({
      email: payload.email,
      role: payload.role,
      name: payload.name,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(payload.userId)
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(this.getSecretKey());
  }

  async verify(token: string): Promise<AuthTokenPayload | null> {
    try {
      const { payload } = await jwtVerify(token, this.getSecretKey());
      if (!payload.sub || typeof payload.email !== "string" || typeof payload.role !== "string") {
        return null;
      }
      return {
        userId: payload.sub,
        email: payload.email,
        role: payload.role as UserRole,
        name: typeof payload.name === "string" ? payload.name : "",
      };
    } catch {
      return null;
    }
  }
}
