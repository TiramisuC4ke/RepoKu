import type { Prisma } from '@/generated/prisma/client';
import { jenisKaryaLabel, ROLE_LABELS, SUBMISSION_STATUS_LABELS, SWORD_STATUS_LABELS } from './enums';

/* Bentuk JSON keluaran (lihat docs/API.md). Tanggal dalam ISO 8601 UTC. */

export const userInclude = {
  role: true,
  mahasiswaProfile: true,
  adminProfile: true,
} satisfies Prisma.UserInclude;

export type UserWithProfile = Prisma.UserGetPayload<{ include: typeof userInclude }>;

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

export function userResource(u: UserWithProfile) {
  const role = u.role.name;

  let profile = null;
  if (role === 'mahasiswa' && u.mahasiswaProfile) {
    const p = u.mahasiswaProfile;
    profile = {
      nim: p.nim,
      program_studi: p.programStudi,
      fakultas: p.fakultas,
      angkatan: p.angkatan,
      no_hp: p.noHp,
    };
  } else if (role === 'admin' && u.adminProfile) {
    profile = { nip: u.adminProfile.nip, jabatan: u.adminProfile.jabatan };
  }

  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: { name: role, label: ROLE_LABELS[role] },
    is_active: u.isActive,
    profile,
    last_login_at: iso(u.lastLoginAt),
    created_at: iso(u.createdAt),
  };
}

export const submissionWithMahasiswa = {
  mahasiswa: { include: { mahasiswaProfile: true } },
} satisfies Prisma.SubmissionInclude;

type SubmissionMaybeMahasiswa = Prisma.SubmissionGetPayload<object> & {
  mahasiswa?: Prisma.UserGetPayload<{ include: { mahasiswaProfile: true } }>;
};

export function submissionResource(s: SubmissionMaybeMahasiswa) {
  return {
    id: s.id,
    judul: s.judul,
    abstrak: s.abstrak,
    kata_kunci: s.kataKunci,
    jenis_karya: { value: s.jenisKarya, label: jenisKaryaLabel(s.jenisKarya) },
    pembimbing: s.pembimbing,
    tahun: s.tahun,
    status: { value: s.status, label: SUBMISSION_STATUS_LABELS[s.status] },
    catatan_admin: s.catatanAdmin,
    eprints: {
      eprint_id: s.eprintId,
      eprint_status: s.eprintStatus,
      sword_status: { value: s.swordStatus, label: SWORD_STATUS_LABELS[s.swordStatus] },
    },
    // hanya ada jika relasi mahasiswa ikut dimuat (respons untuk admin)
    ...(s.mahasiswa
      ? {
          mahasiswa: {
            id: s.mahasiswa.id,
            name: s.mahasiswa.name,
            nim: s.mahasiswa.mahasiswaProfile?.nim ?? null,
          },
        }
      : {}),
    submitted_at: iso(s.submittedAt),
    reviewed_at: iso(s.reviewedAt),
    created_at: iso(s.createdAt),
    updated_at: iso(s.updatedAt),
  };
}
