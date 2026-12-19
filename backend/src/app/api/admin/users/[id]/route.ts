import { z } from 'zod';
import type { Prisma } from '@/generated/prisma/client';
import { recordActivity } from '@/lib/activity';
import { ApiError, handle, ok, parseId, readJson } from '@/lib/api';
import { hashPassword, requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { userInclude, userResource } from '@/lib/resources';
import { email, ErrorBag, int, optStr, str, validate } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

async function findUser(rawId: string) {
  const user = await prisma.user.findFirst({
    where: { id: parseId(rawId), deletedAt: null },
    include: userInclude,
  });
  if (!user) throw ApiError.notFound();
  return user;
}

/** GET /api/admin/users/{id} */
export const GET = handle<Ctx>(async (req, { params }) => {
  await requireAuth(req, 'admin');
  return ok(userResource(await findUser((await params).id)));
});

// Semua field opsional (PATCH). Role tidak bisa diubah.
const updateSchema = z.object({
  name: str('nama', { max: 100 }).optional(),
  email: email().optional(),
  password: optStr('password', { min: 8 }).optional(),
  nim: str('NIM', { max: 20 }).optional(),
  program_studi: str('program studi', { max: 100 }).optional(),
  fakultas: str('fakultas', { max: 100 }).optional(),
  angkatan: int('angkatan', 1990, new Date().getFullYear() + 1).optional(),
  no_hp: optStr('nomor HP', { max: 20 }).optional(),
  nip: optStr('NIP', { max: 30 }).optional(),
  jabatan: optStr('jabatan', { max: 100 }).optional(),
});

/**
 * Hanya field yang benar-benar dikirim yang diproses
 * (field yang tidak ada di body tidak menimpa data).
 */
function sent<T extends object>(body: Record<string, unknown>, input: T): Partial<T> {
  return Object.fromEntries(Object.entries(input).filter(([k]) => k in body)) as Partial<T>;
}

/** PATCH /api/admin/users/{id} */
export const PATCH = handle<Ctx>(async (req, { params }) => {
  const { user: admin } = await requireAuth(req, 'admin');
  const user = await findUser((await params).id);
  const body = await readJson(req);
  const input = sent(body, validate(updateSchema, body));

  const errors = new ErrorBag();
  if (input.email && input.email !== user.email) {
    if (await prisma.user.findUnique({ where: { email: input.email } })) errors.add('email', 'email sudah digunakan.');
  }
  if (input.nim && (await prisma.mahasiswaProfile.findFirst({ where: { nim: input.nim, userId: { not: user.id } } }))) {
    errors.add('nim', 'NIM sudah digunakan.');
  }
  if (input.nip && (await prisma.adminProfile.findFirst({ where: { nip: input.nip, userId: { not: user.id } } }))) {
    errors.add('nip', 'NIP sudah digunakan.');
  }
  errors.throwIfAny();

  const account: Prisma.UserUpdateInput = {};
  if (input.name !== undefined) account.name = input.name;
  if (input.email !== undefined) account.email = input.email;
  if (input.password) account.password = await hashPassword(input.password);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: account });

    if (user.role.name === 'mahasiswa') {
      const p: Prisma.MahasiswaProfileUpdateInput = {};
      if (input.nim !== undefined) p.nim = input.nim;
      if (input.program_studi !== undefined) p.programStudi = input.program_studi;
      if (input.fakultas !== undefined) p.fakultas = input.fakultas;
      if (input.angkatan !== undefined) p.angkatan = input.angkatan;
      if (input.no_hp !== undefined) p.noHp = input.no_hp;
      if (Object.keys(p).length > 0) {
        await tx.mahasiswaProfile.update({ where: { userId: user.id }, data: p });
      }
    } else {
      const p: Prisma.AdminProfileUncheckedCreateInput = { userId: user.id };
      if (input.nip !== undefined) p.nip = input.nip;
      if (input.jabatan !== undefined) p.jabatan = input.jabatan;
      if (Object.keys(p).length > 1) {
        const { userId, ...data } = p;
        await tx.adminProfile.upsert({ where: { userId }, create: p, update: data });
      }
    }

    // Password diganti admin -> user wajib login ulang di semua perangkat
    if (input.password) {
      await tx.accessToken.deleteMany({ where: { userId: user.id } });
    }
  });

  await recordActivity(req, 'USER_UPDATED', {
    userId: admin.id,
    entity: 'users',
    entityId: user.id,
    description: `Mengubah akun: ${user.email}`,
  });

  return ok(userResource(await findUser(String(user.id))), 'Akun berhasil diperbarui.');
});
