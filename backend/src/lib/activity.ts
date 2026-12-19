import { clientIp } from './api';
import { prisma } from './prisma';

/** Catat ke activity_logs (audit trail). Kegagalan mencatat tidak menggagalkan request. */
export async function recordActivity(
  req: Request,
  action: string,
  opts: { userId?: number | null; entity?: string; entityId?: number; description?: string } = {},
): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        action,
        userId: opts.userId ?? null,
        entity: opts.entity ?? null,
        entityId: opts.entityId ?? null,
        description: opts.description?.slice(0, 255) ?? null,
        ipAddress: clientIp(req),
        userAgent: req.headers.get('user-agent')?.slice(0, 255) ?? null,
      },
    });
  } catch (e) {
    console.error('[activity] gagal mencatat aktivitas:', e);
  }
}
