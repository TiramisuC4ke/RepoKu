import { beforeEach, describe, expect, it } from 'vitest';
import { POST as login } from '@/app/api/auth/login/route';
import { GET as showUser, PATCH as updateUser } from '@/app/api/admin/users/[id]/route';
import { PATCH as updateStatus } from '@/app/api/admin/users/[id]/status/route';
import { GET as listUsers, POST as createUser } from '@/app/api/admin/users/route';
import { prisma } from '@/lib/prisma';
import { call, createAdmin, createMahasiswa, tokenFor } from './helpers';

let adminId: number;
let token: string;

beforeEach(async () => {
  adminId = (await createAdmin()).id;
  token = await tokenFor(adminId);
});

const mahasiswaBaru = {
  role: 'mahasiswa',
  name: 'Siti Aminah',
  email: 'Siti@Kampus.ac.id',
  password: 'rahasia123',
  nim: '2022000002',
  program_studi: 'Sistem Informasi',
  fakultas: 'Fakultas Teknik',
  angkatan: 2022,
};

describe('admin: kelola akun', () => {
  it('membuat mahasiswa beserta profil', async () => {
    const { status, json } = await call(createUser, { method: 'POST', token, body: mahasiswaBaru });

    expect(status).toBe(201);
    expect(json.data.email).toBe('siti@kampus.ac.id');
    expect(json.data.role.name).toBe('mahasiswa');
    expect(json.data.profile.nim).toBe('2022000002');

    const masuk = await call(login, { method: 'POST', body: { email: 'siti@kampus.ac.id', password: 'rahasia123' } });
    expect(masuk.status).toBe(200);
  });

  it('mahasiswa wajib punya NIM dkk, pesan dalam Bahasa Indonesia', async () => {
    const { status, json } = await call(createUser, {
      method: 'POST',
      token,
      body: { role: 'mahasiswa', name: 'Tanpa NIM', email: 'tanpa@kampus.ac.id', password: 'rahasia123' },
    });

    expect(status).toBe(422);
    expect(Object.keys(json.errors)).toEqual(expect.arrayContaining(['nim', 'program_studi', 'fakultas', 'angkatan']));
    expect(json.errors.nim[0]).toBe('NIM wajib diisi jika role adalah mahasiswa.');
  });

  it('email dan NIM harus unik', async () => {
    await call(createUser, { method: 'POST', token, body: mahasiswaBaru });
    const { status, json } = await call(createUser, { method: 'POST', token, body: mahasiswaBaru });

    expect(status).toBe(422);
    expect(json.errors.email[0]).toBe('email sudah digunakan.');
    expect(json.errors.nim[0]).toBe('NIM sudah digunakan.');
  });

  it('hanya dua role yang diterima', async () => {
    const { status, json } = await call(createUser, {
      method: 'POST',
      token,
      body: { role: 'dosen', name: 'X', email: 'x@kampus.ac.id', password: 'rahasia123' },
    });

    expect(status).toBe(422);
    expect(json.errors).toHaveProperty('role');
  });

  it('daftar dan pencarian user', async () => {
    await createMahasiswa({ name: 'Bayu Ajie Prakoso' });
    for (let i = 0; i < 3; i++) await createMahasiswa();

    const semua = await call(listUsers, { token, url: '/api/admin/users?role=mahasiswa' });
    expect(semua.status).toBe(200);
    expect(semua.json.meta.total).toBe(4);

    const cari = await call(listUsers, { token, url: '/api/admin/users?q=bayu' });
    expect(cari.json.meta.total).toBe(1);
    expect(cari.json.data[0].name).toBe('Bayu Ajie Prakoso');

    const halaman = await call(listUsers, { token, url: '/api/admin/users?per_page=2&page=2' });
    expect(halaman.json.meta).toMatchObject({ current_page: 2, per_page: 2, total: 5, last_page: 3 });
    expect(halaman.json.data).toHaveLength(2);
  });

  it('detail user dan 404 untuk id yang tidak ada', async () => {
    const m = await createMahasiswa();

    expect((await call(showUser, { token, params: { id: String(m.id) } })).json.data.id).toBe(m.id);
    expect((await call(showUser, { token, params: { id: '999999' } })).status).toBe(404);
    expect((await call(showUser, { token, params: { id: 'abc' } })).status).toBe(404);
  });

  it('mengubah profil hanya pada field yang dikirim', async () => {
    const m = await createMahasiswa();

    const { status, json } = await call(updateUser, {
      method: 'PATCH',
      token,
      params: { id: String(m.id) },
      body: { name: 'Nama Baru', program_studi: 'Manajemen' },
    });

    expect(status).toBe(200);
    expect(json.data.name).toBe('Nama Baru');
    expect(json.data.profile.program_studi).toBe('Manajemen');
    expect(json.data.profile.nim).toBe(m.mahasiswaProfile!.nim);
    expect(json.data.email).toBe(m.email);
  });

  it('menonaktifkan akun mencabut token dan memblokir login', async () => {
    const m = await createMahasiswa({ email: 'm@kampus.ac.id', password: 'rahasia123' });
    await tokenFor(m.id);

    const { status, json } = await call(updateStatus, {
      method: 'PATCH',
      token,
      params: { id: String(m.id) },
      body: { is_active: false },
    });

    expect(status).toBe(200);
    expect(json.data.is_active).toBe(false);
    expect(await prisma.accessToken.count({ where: { userId: m.id } })).toBe(0);

    const masuk = await call(login, { method: 'POST', body: { email: 'm@kampus.ac.id', password: 'rahasia123' } });
    expect(masuk.status).toBe(403);
  });

  it('admin tidak bisa menonaktifkan akunnya sendiri', async () => {
    const { status } = await call(updateStatus, {
      method: 'PATCH',
      token,
      params: { id: String(adminId) },
      body: { is_active: false },
    });
    expect(status).toBe(422);
  });
});
