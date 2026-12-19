import type { Prisma } from '@/generated/prisma/client';
import { SUBMISSION_STATUS_LABELS, SUBMISSION_STATUSES } from './enums';
import { prisma } from './prisma';

/** Jumlah pengajuan per status; semua status selalu muncul (0 jika kosong). */
export async function statusSummary(where: Prisma.SubmissionWhereInput = {}) {
  const rows = await prisma.submission.groupBy({
    by: ['status'],
    where: { deletedAt: null, ...where },
    _count: { _all: true },
  });

  const counts = new Map(rows.map((r) => [r.status, r._count._all]));

  const perStatus = SUBMISSION_STATUSES.map((s) => ({
    value: s,
    label: SUBMISSION_STATUS_LABELS[s],
    jumlah: counts.get(s) ?? 0,
  }));

  return {
    total: perStatus.reduce((sum, s) => sum + s.jumlah, 0),
    per_status: perStatus,
  };
}
