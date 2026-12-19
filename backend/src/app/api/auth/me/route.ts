import { handle, ok } from '@/lib/api';
import { requireAuth } from '@/lib/auth';
import { userResource } from '@/lib/resources';

/** GET /api/auth/me */
export const GET = handle(async (req) => {
  const { user } = await requireAuth(req);
  return ok(userResource(user));
});
