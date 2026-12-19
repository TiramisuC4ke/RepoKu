import { z } from 'zod';
import { ApiError, type FieldErrors } from './api';

/*
 * Pembuat aturan validasi dengan pesan Bahasa Indonesia.
 * String kosong / spasi saja dianggap "tidak diisi" (seperti Laravel).
 */

const blankToUndefined = (v: unknown) => {
  if (typeof v === 'string') {
    const t = v.trim();
    return t === '' ? undefined : t;
  }
  return v;
};

const isMissing = (input: unknown) => input === undefined || input === null;

type StrOpts = { min?: number; max?: number };

/** Teks wajib. */
export function str(label: string, { min, max }: StrOpts = {}) {
  let s = z.string({
    error: (iss) => (isMissing(iss.input) ? `${label} wajib diisi.` : `${label} harus berupa teks.`),
  });
  if (min !== undefined) s = s.min(min, `${label} minimal ${min} karakter.`);
  if (max !== undefined) s = s.max(max, `${label} tidak boleh lebih dari ${max} karakter.`);
  return z.preprocess(blankToUndefined, s);
}

/** Teks opsional; kosong/null disimpan sebagai null. */
export function optStr(label: string, opts: StrOpts = {}) {
  return z.preprocess(blankToUndefined, unwrapStr(label, opts).nullish().transform((v) => v ?? null));
}

function unwrapStr(label: string, { min, max }: StrOpts) {
  let s = z.string({ error: `${label} harus berupa teks.` });
  if (min !== undefined) s = s.min(min, `${label} minimal ${min} karakter.`);
  if (max !== undefined) s = s.max(max, `${label} tidak boleh lebih dari ${max} karakter.`);
  return s;
}

export function email(label = 'email', max = 150) {
  return z.preprocess(
    blankToUndefined,
    z
      .string({ error: (iss) => (isMissing(iss.input) ? `${label} wajib diisi.` : `${label} harus berupa teks.`) })
      .max(max, `${label} tidak boleh lebih dari ${max} karakter.`)
      .pipe(z.email({ error: `${label} harus berupa alamat email yang valid.` }))
      .transform((v) => v.toLowerCase()),
  );
}

/** Angka bulat (menerima juga string angka dari query string). */
export function int(label: string, min: number, max: number) {
  return z.preprocess(
    (v) => {
      const b = blankToUndefined(v);
      return typeof b === 'string' && /^-?\d+$/.test(b) ? Number(b) : b;
    },
    z
      .number({ error: (iss) => (isMissing(iss.input) ? `${label} wajib diisi.` : `${label} harus berupa angka bulat.`) })
      .int(`${label} harus berupa angka bulat.`)
      .min(min, `${label} harus antara ${min} dan ${max}.`)
      .max(max, `${label} harus antara ${min} dan ${max}.`),
  );
}

/** Boolean: menerima true/false, 1/0, "1"/"0", "true"/"false". */
export function bool(label: string) {
  return z.preprocess(
    (v) => {
      if (v === 1 || v === '1' || v === 'true') return true;
      if (v === 0 || v === '0' || v === 'false') return false;
      return blankToUndefined(v);
    },
    z.boolean({
      error: (iss) => (isMissing(iss.input) ? `${label} wajib diisi.` : `${label} harus bernilai true atau false.`),
    }),
  );
}

export function oneOf<const T extends readonly [string, ...string[]]>(label: string, values: T) {
  return z.preprocess(
    blankToUndefined,
    z.enum(values, {
      error: (iss) => (isMissing(iss.input) ? `${label} wajib diisi.` : `${label} yang dipilih tidak valid.`),
    }),
  );
}

/** Validasi data; gagal -> ApiError 422 dengan errors per field. */
export function validate<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw ApiError.validation(toFieldErrors(result.error));
}

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

/** Kumpulkan pesan error tambahan (mis. cek unik ke database). */
export class ErrorBag {
  private errors: FieldErrors = {};

  add(field: string, message: string): void {
    (this.errors[field] ??= []).push(message);
  }

  throwIfAny(): void {
    if (Object.keys(this.errors).length > 0) throw ApiError.validation(this.errors);
  }
}
