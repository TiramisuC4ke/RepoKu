import { z } from 'zod';
import type { Prisma } from '@/generated/prisma/client';
import { recordActivity } from '@/lib/activity';
import { handle, ok, paginated, readJson } from '@/lib/api';
import { hashPassword, requireAuth } from '@/lib/auth';
import { ROLE_NAMES } from '@/lib/enums';
import { prisma } from '@/lib/prisma';
import { userInclude, userResource } from '@/lib/resources';
import { bool, email, ErrorBag, int, oneOf, optStr, str, validate } from '@/lib/validation';

const maxAngkatan = () => new Date().getFullYear() + 1;

const listQuery = z.object({
  role: oneOf('role', ROLE_NAMES).optional(),
  q: optStr('kata kunci', { max: 100 }),
  is_active: bool('status aktif').optional(),
  per_page: int('per_page', 1, 100).optional(),
  page: int('page', 1, 1_000_000).optional(),
});

/** GET /api/admin/users?role=mahasiswa&q=bayu&is_active=1&per_page=15&page=1 */
export const GET = handle(async (req) => {
  await requireAuth(req, 'admin');

  const params = Object.fromEntries(new URL(req.url).searchParams);
  const f = validate(listQuery, params);
  const perPage = f.per_page ?? 15;
  const page = f.page ?? 1;

  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(f.role ? { role: { name: f.role } } : {}),
    ...(f.is_active !== undefined ? { isActive: f.is_active } : {}),
    ...(f.q
      ? {
          OR: [
            { name: { contains: f.q } },
            { email: { contains: f.q } },
            { mahasiswaProfile: { is: { nim: { contains: f.q } } } },
          ],
        }
      : {}),
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      include: userInclude,
      orderBy: { id: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  return paginated(users.map(userResource), {
    current_page: page,
    per_page: perPage,
    total,
    last_page: Math.max(1, Math.ceil(total / perPage)),
  });
});

const createSchema = z
  .object({
    role: oneOf('role', ROLE_NAMES),
    name: str('nama', { max: 100 }),
    email: email(),
    password: str('password', { min: 8 }),
    is_active: bool('status aktif').optional(),
    // profil mahasiswa
    nim: optStr('NIM', { max: 20 }),
    program_studi: optStr('program studi', { max: 100 }),
    fakultas: optStr('fakultas', { max: 100 }),
    angkatan: int('angkatan', 1990, maxAngkatan()).nullish(),
    no_hp: optStr('nomor HP', { max: 20 }),
    // profil admin
    nip: optStr('NIP', { max: 30 }),
    jabatan: optStr('jabatan', { max: 100 }),
  })
  .superRefine((v, ctx) => {
    if (v.role !== 'mahasiswa') return;
    const wajib: [keyof typeof v, string][] = [
      ['nim', 'NIM'],
      ['program_studi', 'program studi'],
      ['fakultas', 'fakultas'],
      ['angkatan', 'angkatan'],
    ];
    for (const [field, label] of wajib) {
      if (v[field] === null || v[field] === undefined) {
        ctx.addIssue({ code: 'custom', path: [field], message: `${label} wajib diisi jika role adalah mahasiswa.` });
      }
    }
  });

/** POST /api/admin/users */
export const POST = handle(async (req) => {
  const { user: admin } = await requireAuth(req, 'admin');
  const input = validate(createSchema, await readJson(req));

  const errors = new ErrorBag();
  if (await prisma.user.findUnique({ where: { email: input.email } })) {
    errors.add('email', 'email sudah digunakan.');
  }
  if (input.role === 'mahasiswa' && input.nim && (await prisma.mahasiswaProfile.findUnique({ where: { nim: input.nim } }))) {
    errors.add('nim', 'NIM sudah digunakan.');
  }
  if (input.role === 'admin' && input.nip && (await prisma.adminProfile.findUnique({ where: { nip: input.nip } }))) {
    errors.add('nip', 'NIP sudah digunakan.');
  }
  errors.throwIfAny();

  const role = await prisma.role.findUniqueOrThrow({ where: { name: input.role } });

  const created = await prisma.user.create({
    data: {
      roleId: role.id,
      name: input.name,
      email: input.email,
      password: await hashPassword(input.password),
      isActive: input.is_active ?? true,
      ...(input.role === 'mahasiswa'
        ? {
            mahasiswaProfile: {
              create: {
                nim: input.nim!,
                programStudi: input.program_studi!,
                fakultas: input.fakultas!,
                angkatan: input.angkatan!,
                noHp: input.no_hp,
              },
            },
          }
        : { adminProfile: { create: { nip: input.nip, jabatan: input.jabatan } } }),
    },
    include: userInclude,
  });

  await recordActivity(req, 'USER_CREATED', {
    userId: admin.id,
    entity: 'users',
    entityId: created.id,
    description: `Membuat akun ${input.role}: ${created.email}`,
  });

  return ok(userResource(created), 'Akun berhasil dibuat.', 201);
});
