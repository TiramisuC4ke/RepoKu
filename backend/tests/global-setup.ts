import { execSync } from 'node:child_process';

/**
 * Terapkan migration ke database tes sebelum semua tes berjalan.
 * Database dibuat otomatis jika belum ada. Isi tabel dikosongkan di tests/setup.ts.
 */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'mysql://root:@127.0.0.1:3306/repoku_test';
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url },
  });
}
