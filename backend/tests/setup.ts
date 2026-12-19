import { afterAll, beforeEach } from 'vitest';
import { ROLE_LABELS } from '@/lib/enums';
import { prisma } from '@/lib/prisma';
import { resetRateLimits } from '@/lib/rate-limit';

beforeEach(async () => {
  // Kosongkan tabel dari anak ke induk agar foreign key tidak menghalangi.
  await prisma.$transaction([
    prisma.activityLog.deleteMany(),
    prisma.swordLog.deleteMany(),
    prisma.submissionStatusLog.deleteMany(),
    prisma.submissionFile.deleteMany(),
    prisma.submission.deleteMany(),
    prisma.accessToken.deleteMany(),
    prisma.adminProfile.deleteMany(),
    prisma.mahasiswaProfile.deleteMany(),
    prisma.user.deleteMany(),
    prisma.role.deleteMany(),
  ]);

  await prisma.role.createMany({
    data: (['admin', 'mahasiswa'] as const).map((name) => ({ name, label: ROLE_LABELS[name] })),
  });

  resetRateLimits();
});

afterAll(async () => {
  await prisma.$disconnect();
});
