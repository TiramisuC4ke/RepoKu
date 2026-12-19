import type { JenisKarya, RoleName, SubmissionStatus, SwordStatus } from '@/generated/prisma/enums';

export const ROLE_NAMES = ['admin', 'mahasiswa'] as const satisfies readonly RoleName[];

export const ROLE_LABELS: Record<RoleName, string> = {
  admin: 'Administrator',
  mahasiswa: 'Mahasiswa',
};

/**
 * Alur status pengajuan:
 * draft -> diajukan -> (revisi -> diajukan)* -> disetujui -> dipublikasikan
 *                   \-> ditolak
 */
export const SUBMISSION_STATUSES = [
  'draft',
  'diajukan',
  'revisi',
  'disetujui',
  'ditolak',
  'dipublikasikan',
] as const satisfies readonly SubmissionStatus[];

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  draft: 'Draft',
  diajukan: 'Menunggu Pemeriksaan',
  revisi: 'Perlu Revisi',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  dipublikasikan: 'Dipublikasikan',
};

export const ALLOWED_TRANSITIONS: Record<SubmissionStatus, SubmissionStatus[]> = {
  draft: ['diajukan'],
  diajukan: ['revisi', 'disetujui', 'ditolak'],
  revisi: ['diajukan'],
  disetujui: ['dipublikasikan'],
  ditolak: [],
  dipublikasikan: [],
};

export function canTransition(from: SubmissionStatus, to: SubmissionStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export const SWORD_STATUS_LABELS: Record<SwordStatus, string> = {
  belum_dikirim: 'Belum Dikirim',
  mengirim: 'Sedang Dikirim',
  terkirim: 'Terkirim ke EPrints',
  gagal: 'Gagal Dikirim',
};

export function jenisKaryaLabel(j: JenisKarya): string {
  return j.charAt(0).toUpperCase() + j.slice(1);
}
