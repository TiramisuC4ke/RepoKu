import { recordActivity } from '@/lib/activity';
import { handle, ok } from '@/lib/api';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/** POST /api/auth/logout — hanya mencabut token yang sedang dipakai */
export const POST = handle(async (req) => {
  const { user, tokenId } = await requireAuth(req);

  await prisma.accessToken.delete({ where: { id: tokenId } });
  await recordActivity(req, 'LOGOUT', { userId: user.id });

  return ok(null, 'Logout berhasil.');
});
