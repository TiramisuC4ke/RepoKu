import { handle, ok } from '@/lib/api';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { submissionResource } from '@/lib/resources';
import { statusSummary } from '@/lib/status-summary';

/** GET /api/mahasiswa/dashboard */
export const GET = handle(async (req) => {
  const { user } = await requireAuth(req, 'mahasiswa');

  const terbaru = await prisma.submission.findMany({
    where: { mahasiswaId: user.id, deletedAt: null },
    orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    take: 5,
  });

  return ok({
    mahasiswa: {
      name: user.name,
      nim: user.mahasiswaProfile?.nim ?? null,
      program_studi: user.mahasiswaProfile?.programStudi ?? null,
    },
    pengajuan: await statusSummary({ mahasiswaId: user.id }),
    pengajuan_terbaru: terbaru.map((s) => submissionResource(s)),
  });
});
