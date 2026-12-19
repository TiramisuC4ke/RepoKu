import { ApiError } from './api';

/*
 * Pembatas percobaan sederhana di memori proses.
 * Cukup untuk satu server development. Jika nanti dijalankan di beberapa
 * instance, pindahkan ke Redis atau tabel database.
 */

type Bucket = { count: number; resetAt: number };

const store: Map<string, Bucket> =
  ((globalThis as Record<string, unknown>).__repokuRateLimit as Map<string, Bucket>) ?? new Map();
(globalThis as Record<string, unknown>).__repokuRateLimit = store;

export function hit(key: string, maxAttempts: number, windowSeconds: number): void {
  const now = Date.now();
  let bucket = store.get(key);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowSeconds * 1000 };
    store.set(key, bucket);
  }

  if (bucket.count >= maxAttempts) {
    throw ApiError.tooManyRequests(Math.ceil((bucket.resetAt - now) / 1000));
  }

  bucket.count++;
}

/** Untuk tes. */
export function resetRateLimits(): void {
  store.clear();
}
