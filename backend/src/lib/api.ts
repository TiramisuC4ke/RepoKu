import { NextResponse } from 'next/server';

/**
 * Format respons seragam untuk seluruh API (sama dengan docs/API.md).
 *
 * Sukses : { "success": true,  "message": "...", "data": ..., "meta": {...}? }
 * Gagal  : { "success": false, "message": "...", "errors": {...}? }
 */

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly errors?: FieldErrors,
  ) {
    super(message);
  }

  static validation(errors: FieldErrors): ApiError {
    return new ApiError(422, 'Data yang dikirim tidak valid.', errors);
  }

  static unauthenticated(): ApiError {
    return new ApiError(401, 'Anda belum login atau sesi telah berakhir.');
  }

  static forbidden(message = 'Anda tidak memiliki akses ke fitur ini.'): ApiError {
    return new ApiError(403, message);
  }

  static notFound(message = 'Data tidak ditemukan.'): ApiError {
    return new ApiError(404, message);
  }

  static tooManyRequests(retryAfterSeconds: number): ApiError {
    return new ApiError(429, `Terlalu banyak percobaan. Coba lagi dalam ${retryAfterSeconds} detik.`);
  }
}

export function ok(data: unknown = null, message = 'OK', status = 200): NextResponse {
  return NextResponse.json({ success: true, message, data }, { status });
}

export type PageMeta = { current_page: number; per_page: number; total: number; last_page: number };

export function paginated(data: unknown[], meta: PageMeta, message = 'OK'): NextResponse {
  return NextResponse.json({ success: true, message, data, meta });
}

export function fail(message: string, status: number, errors?: FieldErrors): NextResponse {
  return NextResponse.json(
    errors ? { success: false, message, errors } : { success: false, message },
    { status },
  );
}

/**
 * Membungkus route handler: semua error diubah menjadi format gagal standar.
 * Error yang tidak terduga dicatat ke console dan dijawab 500.
 */
export function handle<C = unknown>(
  fn: (req: Request, ctx: C) => Promise<Response>,
): (req: Request, ctx: C) => Promise<Response> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) {
        return fail(e.message, e.status, e.errors);
      }
      console.error('[api] error tak terduga:', e);
      const message =
        process.env.NODE_ENV !== 'production' && e instanceof Error
          ? e.message
          : 'Terjadi kesalahan pada server.';
      return fail(message, 500);
    }
  };
}

/** Membaca body JSON. Body kosong dianggap objek kosong. */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.trim() === '') return {};
  try {
    const body = JSON.parse(text);
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {
    // jatuh ke error di bawah
  }
  throw new ApiError(400, 'Body permintaan harus berupa objek JSON yang valid.');
}

export function clientIp(req: Request): string | null {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip');
}

/** Ambil id numerik dari parameter route; id tidak valid -> 404. */
export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) throw ApiError.notFound();
  return id;
}
