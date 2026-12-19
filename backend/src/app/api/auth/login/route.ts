import { z } from 'zod';
import { recordActivity } from '@/lib/activity';
import { ApiError, clientIp, handle, ok, readJson } from '@/lib/api';
import { issueToken, verifyPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hit } from '@/lib/rate-limit';
import { userInclude, userResource } from '@/lib/resources';
import { email, optStr, str, validate } from '@/lib/validation';

const schema = z.object({
  email: email(),
  password: str('password'),
  device_name: optStr('nama perangkat', { max: 100 }),
});

/** POST /api/auth/login */
export const POST = handle(async (req) => {
  const body = await readJson(req);

  // Maks. 5 percobaan per menit untuk kombinasi email + IP
  const emailKey = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  hit(`login:${emailKey}|${clientIp(req) ?? 'unknown'}`, 5, 60);

  const input = validate(schema, body);

  const user = await prisma.user.findFirst({
    where: { email: input.email, deletedAt: null },
    include: userInclude,
  });

  if (!user || !(await verifyPassword(input.password, user.password))) {
    await recordActivity(req, 'LOGIN_FAILED', { userId: user?.id, description: `Email: ${input.email}` });
    throw ApiError.validation({ email: ['Email atau password salah.'] });
  }

  if (!user.isActive) {
    await recordActivity(req, 'LOGIN_BLOCKED', { userId: user.id, description: 'Akun nonaktif' });
    throw ApiError.forbidden('Akun Anda dinonaktifkan. Hubungi administrator.');
  }

  const token = await issueToken(user.id, input.device_name ?? 'web');
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    include: userInclude,
  });
  await recordActivity(req, 'LOGIN', { userId: user.id });

  return ok(
    {
      token: token.plainText,
      token_type: 'Bearer',
      expires_at: token.expiresAt?.toISOString() ?? null,
      user: userResource(updated),
    },
    'Login berhasil.',
  );
});
