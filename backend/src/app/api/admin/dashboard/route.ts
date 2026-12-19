import { handle, ok } from '@/lib/api';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { submissionResource, submissionWithMahasiswa } from '@/lib/resources';
import { statusSummary } from '@/lib/status-summary';

/** GET /api/admin/dashboard */
export const GET = handle(async (req) => {
  await requireAuth(req, 'admin');

  const mahasiswaWhere = { deletedAt: null, role: { name: 'mahasiswa' as const } };

  const [total, aktif, pengajuan, gagal, antrean] = await Promise.all([
    prisma.user.count({ where: mahasiswaWhere }),
    prisma.user.count({ where: { ...mahasiswaWhere, isActive: true } }),
    statusSummary(),
    prisma.submission.count({ where: { deletedAt: null, swordStatus: 'gagal' } }),
    prisma.submission.findMany({
      where: { deletedAt: null, status: 'diajukan' },
      include: submissionWithMahasiswa,
      orderBy: [{ submittedAt: 'asc' }, { id: 'asc' }],
      take: 5,
    }),
  ]);

  return ok({
    mahasiswa: { total, aktif },
    pengajuan,
    gagal_kirim_eprints: gagal,
    antrean_pemeriksaan: antrean.map((s) => submissionResource(s)),
  });
});
