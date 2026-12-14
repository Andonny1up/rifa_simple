import { cookies } from "next/headers";
import type { PublicUser } from "@/domain/entities/User";
import { UnauthorizedError } from "@/domain/errors/DomainError";
import { getContainer } from "@/infrastructure/container";

export const SESSION_COOKIE_NAME = "rifa_session";

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 días
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const container = getContainer();
  const payload = await container.tokenService.verify(token);
  if (!payload) return null;

  return container.useCases.getCurrentUser.execute(payload.userId);
}

export async function requireSessionUser(): Promise<PublicUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new UnauthorizedError("Debes iniciar sesión para continuar");
  }
  return user;
}
