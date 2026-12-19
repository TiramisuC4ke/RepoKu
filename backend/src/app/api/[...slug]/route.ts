import { fail } from '@/lib/api';

/** Semua /api/* yang tidak dikenal dijawab 404 berformat JSON. */
const notFound = async () => fail('Data atau endpoint tidak ditemukan.', 404);

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
