import { describe, expect, it } from 'vitest';
import { GET as notFound } from '@/app/api/[...slug]/route';
import { GET as adminDashboard } from '@/app/api/admin/dashboard/route';
import { GET as listUsers } from '@/app/api/admin/users/route';
import { GET as mahasiswaDashboard } from '@/app/api/mahasiswa/dashboard/route';
import { prisma } from '@/lib/prisma';
import { call, createAdmin, createMahasiswa, createSubmission, tokenFor } from './helpers';

describe('pembatasan akses per role', () => {
  it('mahasiswa tidak bisa membuka route admin', async () => {
    const token = await tokenFor((await createMahasiswa()).id);

    const dash = await call(adminDashboard, { token });
    expect(dash.status).toBe(403);
    expect(dash.json.success).toBe(false);
    expect((await call(listUsers, { token, url: '/api/admin/users' })).status).toBe(403);
  });

  it('admin tidak bisa membuka route mahasiswa', async () => {
    const token = await tokenFor((await createAdmin()).id);
    expect((await call(mahasiswaDashboard, { token })).status).toBe(403);
  });

  it('akun yang dinonaktifkan langsung diblokir walau token masih ada', async () => {
    const user = await createMahasiswa();
    const token = await tokenFor(user.id);
    await prisma.user.update({ where: { id: user.id }, data: { isActive: false } });

    expect((await call(mahasiswaDashboard, { token })).status).toBe(403);
  });

  it('dashboard mahasiswa hanya menghitung pengajuan miliknya', async () => {
    const me = await createMahasiswa();
    await createSubmission(me.id, 'diajukan');
    await createSubmission(me.id, 'diajukan');
    await createSubmission(me.id, 'revisi');
    const other = await createMahasiswa();
    for (let i = 0; i < 4; i++) await createSubmission(other.id, 'diajukan');

    const { status, json } = await call(mahasiswaDashboard, { token: await tokenFor(me.id) });

    expect(status).toBe(200);
    expect(json.data.pengajuan.total).toBe(3);
    const per = Object.fromEntries(json.data.pengajuan.per_status.map((s: { value: string; jumlah: number }) => [s.value, s.jumlah]));
    expect(per).toMatchObject({ diajukan: 2, revisi: 1, disetujui: 0 });
    expect(json.data.pengajuan_terbaru).toHaveLength(3);
    expect(json.data.pengajuan_terbaru[0]).not.toHaveProperty('mahasiswa');
  });

  it('ringkasan dashboard admin', async () => {
    for (let i = 0; i < 3; i++) await createSubmission((await createMahasiswa()).id, 'diajukan');
    await createSubmission((await createMahasiswa()).id, 'dipublikasikan');

    const { status, json } = await call(adminDashboard, { token: await tokenFor((await createAdmin()).id) });

    expect(status).toBe(200);
    expect(json.data.mahasiswa.total).toBe(4);
    expect(json.data.pengajuan.total).toBe(4);
    expect(json.data.antrean_pemeriksaan).toHaveLength(3);
    expect(json.data.antrean_pemeriksaan[0]).toMatchObject({
      status: { value: 'diajukan' },
      mahasiswa: { name: expect.any(String), nim: expect.any(String) },
    });
  });

  it('route API yang tidak dikenal dijawab 404 JSON', async () => {
    const { status, json } = await call(notFound, { url: '/api/tidak-ada' });
    expect(status).toBe(404);
    expect(json.success).toBe(false);
  });
});
