import { describe, expect, it } from 'vitest';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as logout } from '@/app/api/auth/logout/route';
import { GET as me } from '@/app/api/auth/me/route';
import { PUT as changePassword } from '@/app/api/auth/password/route';
import { verifyPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { call, createAdmin, createMahasiswa } from './helpers';

const doLogin = (email: string, password: string) => call(login, { method: 'POST', body: { email, password } });

describe('autentikasi', () => {
  it('mahasiswa bisa login dan mendapat token serta role', async () => {
    const user = await createMahasiswa({ email: 'bayu@repoku.test', password: 'rahasia123' });

    const { status, json } = await doLogin('BAYU@repoku.test', 'rahasia123');

    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.token_type).toBe('Bearer');
    expect(json.data.token).toMatch(/^\d+\|.{40}$/);
    expect(json.data.user.role.name).toBe('mahasiswa');
    expect(json.data.user.profile.nim).toBe(user.mahasiswaProfile!.nim);
    expect(json.data.user).not.toHaveProperty('password');

    const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(fresh.lastLoginAt).not.toBeNull();
    expect(await prisma.activityLog.count({ where: { userId: user.id, action: 'LOGIN' } })).toBe(1);
  });

  it('password salah ditolak dengan error validasi', async () => {
    await createAdmin({ email: 'admin@repoku.test', password: 'benar123' });

    const { status, json } = await doLogin('admin@repoku.test', 'salah');

    expect(status).toBe(422);
    expect(json.success).toBe(false);
    expect(json.errors.email[0]).toBe('Email atau password salah.');
  });

  it('field kosong dijawab 422 dengan pesan Bahasa Indonesia', async () => {
    const { status, json } = await call(login, { method: 'POST', body: { email: '', password: '' } });

    expect(status).toBe(422);
    expect(json.errors.email[0]).toBe('email wajib diisi.');
    expect(json.errors.password[0]).toBe('password wajib diisi.');
  });

  it('akun nonaktif tidak bisa login', async () => {
    await createMahasiswa({ email: 'off@repoku.test', password: 'rahasia123', isActive: false });

    const { status, json } = await doLogin('off@repoku.test', 'rahasia123');

    expect(status).toBe(403);
    expect(json.success).toBe(false);
  });

  it('login dibatasi 5 percobaan per menit', async () => {
    await createMahasiswa({ email: 'x@repoku.test' });

    for (let i = 0; i < 5; i++) {
      expect((await doLogin('x@repoku.test', 'salah')).status).toBe(422);
    }
    expect((await doLogin('x@repoku.test', 'salah')).status).toBe(429);
  });

  it('/me butuh token', async () => {
    const { status, json } = await call(me);
    expect(status).toBe(401);
    expect(json.success).toBe(false);

    expect((await call(me, { token: '1|token-palsu-yang-tidak-ada' })).status).toBe(401);
  });

  it('/me mengembalikan user yang sedang login', async () => {
    await createAdmin({ email: 'admin@repoku.test', password: 'benar123' });
    const token = (await doLogin('admin@repoku.test', 'benar123')).json.data.token;

    const { status, json } = await call(me, { token });

    expect(status).toBe(200);
    expect(json.data.email).toBe('admin@repoku.test');
    expect(json.data.role.name).toBe('admin');
  });

  it('token kedaluwarsa ditolak', async () => {
    await createMahasiswa({ email: 'm@repoku.test', password: 'rahasia123' });
    const token = (await doLogin('m@repoku.test', 'rahasia123')).json.data.token;
    await prisma.accessToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });

    expect((await call(me, { token })).status).toBe(401);
  });

  it('logout mencabut token', async () => {
    await createMahasiswa({ email: 'm@repoku.test', password: 'rahasia123' });
    const token = (await doLogin('m@repoku.test', 'rahasia123')).json.data.token;

    expect((await call(logout, { method: 'POST', token })).status).toBe(200);
    expect(await prisma.accessToken.count()).toBe(0);
    expect((await call(me, { token })).status).toBe(401);
  });

  it('ganti password', async () => {
    const user = await createMahasiswa({ email: 'm@repoku.test', password: 'lama12345' });
    const token = (await doLogin('m@repoku.test', 'lama12345')).json.data.token;
    const tokenLain = (await doLogin('m@repoku.test', 'lama12345')).json.data.token;

    const salah = await call(changePassword, {
      method: 'PUT',
      token,
      body: { current_password: 'salah', password: 'baru12345', password_confirmation: 'baru12345' },
    });
    expect(salah.status).toBe(422);
    expect(salah.json.errors).toHaveProperty('current_password');

    const benar = await call(changePassword, {
      method: 'PUT',
      token,
      body: { current_password: 'lama12345', password: 'baru12345', password_confirmation: 'baru12345' },
    });
    expect(benar.status).toBe(200);

    const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(await verifyPassword('baru12345', fresh.password)).toBe(true);
    expect((await call(me, { token })).status).toBe(200); // token saat ini tetap berlaku
    expect((await call(me, { token: tokenLain })).status).toBe(401); // token lain dicabut
  });
});
