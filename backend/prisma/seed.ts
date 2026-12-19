/*
 * Seeder RepoKu:  npm run db:seed
 *
 * Akun default (development):
 *   admin@repoku.test      / admin      (admin)
 *   mahasiswa@repoku.test  / mahasiswa  (mahasiswa, Bayu Ajie Prakoso)
 * GANTI password sebelum dipasang di server yang bisa diakses orang lain.
 *
 * SEED_DUMMY=true menambah mahasiswa & pengajuan contoh untuk dashboard.
 */
import 'dotenv/config';
import type { SubmissionStatus } from '../src/generated/prisma/enums';
import { hashPassword } from '../src/lib/auth';
import { ROLE_LABELS, SUBMISSION_STATUSES } from '../src/lib/enums';
import { prisma } from '../src/lib/prisma';

const ROLE_DESCRIPTIONS = {
  admin: 'Mengelola pengguna, memeriksa pengajuan, memberi persetujuan atau revisi',
  mahasiswa: 'Mengisi metadata, mengunggah PDF, dan memantau status pengajuan',
} as const;

async function seedRoles() {
  for (const name of ['admin', 'mahasiswa'] as const) {
    await prisma.role.upsert({
      where: { name },
      update: { label: ROLE_LABELS[name], description: ROLE_DESCRIPTIONS[name] },
      create: { name, label: ROLE_LABELS[name], description: ROLE_DESCRIPTIONS[name] },
    });
  }
}

async function roleId(name: 'admin' | 'mahasiswa') {
  return (await prisma.role.findUniqueOrThrow({ where: { name } })).id;
}

async function seedUsers() {
  const adminPassword = await hashPassword('admin');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@repoku.test' },
    update: { name: 'Administrator', password: adminPassword, isActive: true, deletedAt: null },
    create: {
      roleId: await roleId('admin'),
      name: 'Administrator',
      email: 'admin@repoku.test',
      password: adminPassword,
      adminProfile: { create: { jabatan: 'Pengelola Repositori' } },
    },
  });

  const mhsPassword = await hashPassword('mahasiswa');
  const bayu = await prisma.user.upsert({
    where: { email: 'mahasiswa@repoku.test' },
    update: { name: 'Bayu Ajie Prakoso', password: mhsPassword, isActive: true, deletedAt: null },
    create: {
      roleId: await roleId('mahasiswa'),
      name: 'Bayu Ajie Prakoso',
      email: 'mahasiswa@repoku.test',
      password: mhsPassword,
      mahasiswaProfile: {
        create: { nim: '2021000001', programStudi: 'Teknik Informatika', fakultas: 'Fakultas Teknik', angkatan: 2021 },
      },
    },
  });

  return { admin, bayu };
}

// ---------------------------------------------------------------- data dummy

const NAMA = ['Siti Rahmawati', 'Dimas Saputra', 'Ayu Lestari', 'Rizky Pratama', 'Nadia Putri', 'Fajar Nugroho', 'Intan Permata', 'Yoga Firmansyah'];
const PRODI: [string, string][] = [
  ['Teknik Informatika', 'Fakultas Teknik'],
  ['Sistem Informasi', 'Fakultas Teknik'],
  ['Manajemen', 'Fakultas Ekonomi dan Bisnis'],
  ['Akuntansi', 'Fakultas Ekonomi dan Bisnis'],
];
const JUDUL = [
  'Sistem Pendukung Keputusan Pemilihan Beasiswa Menggunakan Metode SAW',
  'Analisis Sentimen Ulasan Aplikasi Transportasi Daring',
  'Pengaruh Literasi Keuangan terhadap Minat Investasi Mahasiswa',
  'Perancangan Sistem Informasi Inventaris Laboratorium',
  'Implementasi Algoritma K-Means untuk Segmentasi Pelanggan',
  'Evaluasi Kualitas Layanan Website Perpustakaan Menggunakan WebQual',
  'Analisis Kinerja Keuangan Perusahaan Sektor Perbankan',
  'Rancang Bangun Aplikasi Presensi Berbasis QR Code',
];

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

async function createSubmission(
  mahasiswaId: number,
  adminId: number,
  judul: string,
  status: SubmissionStatus,
  i: number,
) {
  const submitted = status !== 'draft';
  const reviewed = !['draft', 'diajukan'].includes(status);
  const published = status === 'dipublikasikan';

  const s = await prisma.submission.create({
    data: {
      mahasiswaId,
      judul,
      abstrak: 'Abstrak contoh untuk keperluan pengembangan antarmuka.',
      kataKunci: 'repositori, karya ilmiah',
      jenisKarya: 'skripsi',
      pembimbing: 'Dosen Pembimbing',
      tahun: 2025,
      status,
      submittedAt: submitted ? daysAgo(10 + i) : null,
      reviewedBy: reviewed ? adminId : null,
      reviewedAt: reviewed ? daysAgo(i % 5) : null,
      catatanAdmin: status === 'revisi' ? 'Lengkapi abstrak dan lampirkan surat pernyataan.' : null,
      ...(published
        ? { eprintId: 1000 + i, eprintStatus: 'archive', swordStatus: 'terkirim', swordAttempts: 1, swordDepositedAt: daysAgo(1) }
        : {}),
    },
  });

  if (submitted) {
    await prisma.submissionStatusLog.create({
      data: { submissionId: s.id, changedBy: mahasiswaId, fromStatus: 'draft', toStatus: 'diajukan', note: 'Pengajuan pertama' },
    });
  }
  if (reviewed) {
    await prisma.submissionStatusLog.create({
      data: { submissionId: s.id, changedBy: adminId, fromStatus: 'diajukan', toStatus: status },
    });
  }
}

async function seedDummy(adminId: number, bayuId: number) {
  if ((await prisma.submission.count()) > 0) {
    console.log('  data dummy dilewati (tabel pengajuan sudah berisi data)');
    return;
  }

  const contohBayu: [SubmissionStatus, string][] = [
    ['draft', 'Rancang Bangun Aplikasi Pengajuan Karya Ilmiah Berbasis Web'],
    ['diajukan', 'Integrasi Repositori EPrints Menggunakan Protokol SWORD'],
    ['revisi', 'Analisis Usability Sistem Informasi Akademik'],
  ];
  for (const [i, [status, judul]] of contohBayu.entries()) {
    await createSubmission(bayuId, adminId, judul, status, i);
  }

  const password = await hashPassword('password');
  const mhsRole = await roleId('mahasiswa');

  for (const [i, nama] of NAMA.entries()) {
    const [programStudi, fakultas] = PRODI[i % PRODI.length];
    const email = nama.toLowerCase().replace(/\s+/g, '.') + '@repoku.test';
    const m = await prisma.user.create({
      data: {
        roleId: mhsRole,
        name: nama,
        email,
        password,
        mahasiswaProfile: {
          create: { nim: `20220000${String(i + 10).padStart(2, '0')}`, programStudi, fakultas, angkatan: 2022 },
        },
      },
    });
    await createSubmission(m.id, adminId, JUDUL[i], SUBMISSION_STATUSES[i % SUBMISSION_STATUSES.length], i + 3);
  }

  console.log(`  data dummy: ${NAMA.length} mahasiswa, ${NAMA.length + contohBayu.length} pengajuan`);
}

async function main() {
  await seedRoles();
  const { admin, bayu } = await seedUsers();
  console.log('  role & akun default siap');

  if (process.env.SEED_DUMMY === 'true') {
    await seedDummy(admin.id, bayu.id);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
