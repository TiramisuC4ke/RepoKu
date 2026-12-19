import { handle, ok } from '@/lib/api';

/** GET /api — cek API berjalan */
export const GET = handle(async () => ok({ app: 'RepoKu', version: 'v1' }, 'RepoKu API berjalan.'));
