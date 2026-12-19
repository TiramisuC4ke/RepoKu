import { z } from 'zod';
import { recordActivity } from '@/lib/activity';
import { handle, ok, readJson } from '@/lib/api';
import { hashPassword, requireAuth, verifyPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ErrorBag, str, validate } from '@/lib/validation';

const schema = z
  .object({
    current_password: str('password saat ini'),
    password: str('password', { min: 8 }),
    password_confirmation: z.unknown().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.password !== v.password_confirmation) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'Konfirmasi password tidak cocok.' });
    }
    if (v.password === v.current_password) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'password harus berbeda dengan password saat ini.' });
    }
  });

/** PUT /api/auth/password — token lain dicabut, token saat ini tetap berlaku */
export const PUT = handle(async (req) => {
  const { user, tokenId } = await requireAuth(req);
  const input = validate(schema, await readJson(req));

  const errors = new ErrorBag();
  if (!(await verifyPassword(input.current_password, user.password))) {
    errors.add('current_password', 'Password saat ini salah.');
  }
  errors.throwIfAny();

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { password: await hashPassword(input.password) } }),
    prisma.accessToken.deleteMany({ where: { userId: user.id, id: { not: tokenId } } }),
  ]);
  await recordActivity(req, 'PASSWORD_CHANGED', { userId: user.id, entity: 'users', entityId: user.id });

  return ok(null, 'Password berhasil diubah.');
});
