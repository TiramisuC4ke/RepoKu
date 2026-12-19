import { z } from 'zod';
import { recordActivity } from '@/lib/activity';
import { ApiError, handle, ok, parseId, readJson } from '@/lib/api';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { userInclude, userResource } from '@/lib/resources';
import { bool, validate } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({ is_active: bool('status aktif') });

/** PATCH /api/admin/users/{id}/status   body: { "is_active": false } */
export const PATCH = handle<Ctx>(async (req, { params }) => {
  const { user: admin } = await requireAuth(req, 'admin');
  const id = parseId((await params).id);
  const { is_active: active } = validate(schema, await readJson(req));

  const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!user) throw ApiError.notFound();

  if (!active && user.id === admin.id) {
    throw ApiError.validation({ is_active: ['Anda tidak bisa menonaktifkan akun sendiri.'] });
  }

  const [updated] = await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { isActive: active }, include: userInclude }),
    // Nonaktif -> keluarkan dari semua perangkat
    ...(active ? [] : [prisma.accessToken.deleteMany({ where: { userId: id } })]),
  ]);

  await recordActivity(req, active ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', {
    userId: admin.id,
    entity: 'users',
    entityId: id,
    description: user.email,
  });

  return ok(userResource(updated), active ? 'Akun diaktifkan.' : 'Akun dinonaktifkan.');
});
