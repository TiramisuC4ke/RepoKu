import { NextRequest } from 'next/server';
import type { SubmissionStatus } from '@/generated/prisma/enums';
import { hashPassword, issueToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type Handler = (req: Request, ctx: never) => Promise<Response>;

type CallOptions = {
  method?: string;
  url?: string;
  body?: unknown;
  token?: string;
  params?: Record<string, string>;
};

/** Panggil route handler langsung, kembalikan { status, json }. */
export async function call(handler: Handler, opts: CallOptions = {}) {
  const headers = new Headers({ accept: 'application/json', 'user-agent': 'vitest' });
  if (opts.body !== undefined) headers.set('content-type', 'application/json');
  if (opts.token) headers.set('authorization', `Bearer ${opts.token}`);

  const req = new NextRequest(`http://localhost${opts.url ?? '/api/test'}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const res = await handler(req, { params: Promise.resolve(opts.params ?? {}) } as never);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const json: any = await res.json();
  return { status: res.status, json };
}

let seq = 0;

export async function createMahasiswa(overrides: { email?: string; password?: string; name?: string; isActive?: boolean } = {}) {
  seq++;
  const role = await prisma.role.findUniqueOrThrow({ where: { name: 'mahasiswa' } });
  return prisma.user.create({
    data: {
      roleId: role.id,
      name: overrides.name ?? `Mahasiswa ${seq}`,
      email: overrides.email ?? `mhs${seq}@repoku.test`,
      password: await hashPassword(overrides.password ?? 'password'),
      isActive: overrides.isActive ?? true,
      mahasiswaProfile: {
        create: { nim: `2099${String(seq).padStart(6, '0')}`, programStudi: 'Teknik Informatika', fakultas: 'Fakultas Teknik', angkatan: 2022 },
      },
    },
    include: { mahasiswaProfile: true },
  });
}

export async function createAdmin(overrides: { email?: string; password?: string } = {}) {
  seq++;
  const role = await prisma.role.findUniqueOrThrow({ where: { name: 'admin' } });
  return prisma.user.create({
    data: {
      roleId: role.id,
      name: `Admin ${seq}`,
      email: overrides.email ?? `admin${seq}@repoku.test`,
      password: await hashPassword(overrides.password ?? 'password'),
      adminProfile: { create: { jabatan: 'Pengelola Repositori' } },
    },
  });
}

export async function tokenFor(userId: number) {
  return (await issueToken(userId, 'test')).plainText;
}

export async function createSubmission(mahasiswaId: number, status: SubmissionStatus) {
  return prisma.submission.create({
    data: {
      mahasiswaId,
      judul: `Judul ${++seq}`,
      tahun: 2025,
      status,
      submittedAt: status === 'draft' ? null : new Date(Date.now() - seq * 60_000),
    },
  });
}
