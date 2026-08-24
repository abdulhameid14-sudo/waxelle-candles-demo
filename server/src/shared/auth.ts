import argon2 from "argon2";
import { nanoid } from "nanoid";
import { prisma } from "./prisma.js";

const SESSION_COOKIE = "waxelle_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export const SESSION_COOKIE_NAME = SESSION_COOKIE;

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  return argon2.verify(hash, password);
}

export async function attemptLogin(email: string, password: string) {
  const user = await prisma.adminUser.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return { ok: false as const, reason: "invalid_credentials" as const };

  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    return { ok: false as const, reason: "locked" as const };
  }

  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    const lockedUntil = attempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS) : null;
    await prisma.adminUser.update({
      where: { id: user.id },
      data: { failedLoginAttempts: attempts, lockedUntil },
    });
    return { ok: false as const, reason: lockedUntil ? ("locked" as const) : ("invalid_credentials" as const) };
  }

  await prisma.adminUser.update({ where: { id: user.id }, data: { failedLoginAttempts: 0, lockedUntil: null } });

  const token = nanoid(48);
  await prisma.session.create({
    data: { token, adminUserId: user.id, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });

  return { ok: true as const, token, user };
}

export async function verifySessionToken(token: string | undefined) {
  if (!token) return null;
  const session = await prisma.session.findUnique({ where: { token }, include: { adminUser: true } });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  return session.adminUser;
}

export async function destroySessionToken(token: string | undefined) {
  if (!token) return;
  await prisma.session.deleteMany({ where: { token } });
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
    secure: process.env.NODE_ENV === "production",
  };
}
