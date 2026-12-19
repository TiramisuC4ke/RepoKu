import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { RoleName } from '@/generated/prisma/enums';
import { ApiError } from './api';
import { prisma } from './prisma';
import { userInclude, type UserWithProfile } from './resources';

/*
 * Token login berbentuk "<id>|<rahasia>" (format sama seperti Laravel Sanctum).
 * Database hanya menyimpan SHA-256 dari bagian rahasia.
 */

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

export function bcryptRounds(): number {
  return Number(process.env.BCRYPT_ROUNDS ?? 12) || 12;
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, bcryptRounds());
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function tokenExpirationMinutes(): number | null {
  const v = Number(process.env.TOKEN_EXPIRATION_MINUTES ?? 480);
  return Number.isFinite(v) && v > 0 ? v : null;
}

export async function issueToken(userId: number, name: string) {
  const secret = randomBytes(30).toString('base64url'); // 40 karakter
  const minutes = tokenExpirationMinutes();
  const expiresAt = minutes ? new Date(Date.now() + minutes * 60_000) : null;

  const token = await prisma.accessToken.create({
    data: { userId, name, tokenHash: sha256(secret), expiresAt },
  });

  return { plainText: `${token.id}|${secret}`, expiresAt, id: token.id };
}

export type AuthContext = { user: UserWithProfile; tokenId: number };

/** Mengembalikan user dari header Authorization, atau null jika token tidak sah. */
export async function authenticate(req: Request): Promise<AuthContext | null> {
  const header = req.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(\d+)\|(.+)$/i.exec(header.trim());
  if (!match) return null;

  const [, idPart, secret] = match;
  const token = await prisma.accessToken.findUnique({
    where: { id: Number(idPart) },
    include: { user: { include: userInclude } },
  });
  if (!token) return null;

  const expected = Buffer.from(token.tokenHash, 'hex');
  const given = Buffer.from(sha256(secret), 'hex');
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  if (token.expiresAt && token.expiresAt <= new Date()) return null;
  if (token.user.deletedAt) return null;

  await prisma.accessToken.update({ where: { id: token.id }, data: { lastUsedAt: new Date() } });

  return { user: token.user, tokenId: token.id };
}

/**
 * Wajib login (+ opsional role tertentu).
 * 401 jika token tidak sah, 403 jika akun nonaktif atau role tidak sesuai.
 */
export async function requireAuth(req: Request, ...roles: RoleName[]): Promise<AuthContext> {
  const ctx = await authenticate(req);
  if (!ctx) throw ApiError.unauthenticated();

  if (!ctx.user.isActive) {
    throw ApiError.forbidden('Akun Anda dinonaktifkan. Hubungi administrator.');
  }

  if (roles.length > 0 && !roles.includes(ctx.user.role.name)) {
    throw ApiError.forbidden();
  }

  return ctx;
}
