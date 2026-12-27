/** Pemeriksa isian. Satu definisi dipakai untuk memeriksa, untuk tipe TypeScript, dan untuk docs/API.md. */

export class FieldError extends Error {}

export interface Field<T> {
  /** Bentuk isian untuk dokumentasi. */
  readonly shape: string
  readonly required: boolean
  parse(value: unknown): T
}

export type Fields = Record<string, Field<unknown>>
export type Values<F extends Fields> = { [K in keyof F]: F[K] extends Field<infer T> ? T : never }

function fail(message: string): never {
  throw new FieldError(message)
}

interface TextOptions {
  min?: number
  max: number
  pattern?: RegExp
  /** Dipakai sebagai pesan kesalahan bila polanya tidak cocok. */
  rule?: string
}

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/

function string(label: string, value: unknown, { min = 1, max, pattern, rule }: TextOptions): string {
  if (value === undefined || (value === '' && min > 0)) fail(`${label} wajib diisi.`)
  if (typeof value !== 'string' || CONTROL.test(value)) fail(`${label} harus berupa teks.`)
  if (value.length < min || value.length > max) fail(`${label} harus ${min}–${max} huruf.`)
  if (pattern && !pattern.test(value)) fail(rule ?? `${label} belum benar.`)
  return value
}

const clean = (value: unknown) => (typeof value === 'string' ? value.toWellFormed().normalize('NFC').trim() : value)

/** Teks satu baris. Spasi berurutan dijadikan satu. */
export function text(label: string, options: TextOptions): Field<string> {
  return {
    shape: `teks (${options.min ?? 1}–${options.max} huruf)`,
    required: true,
    parse(value) {
      const line = clean(value)
      return string(label, typeof line === 'string' ? line.replace(/\s+/g, ' ') : line, options)
    },
  }
}

/** Teks panjang yang boleh berisi baris baru. */
export function prose(label: string, options: TextOptions): Field<string> {
  return {
    shape: `teks panjang (${options.min ?? 1}–${options.max} huruf)`,
    required: true,
    parse(value) {
      const body = clean(value)
      return string(label, typeof body === 'string' ? body.replace(/\r\n?/g, '\n') : body, options)
    },
  }
}

/** Kata sandi: diterima persis seperti diketik. */
export function secret(label: string, min: number): Field<string> {
  return {
    shape: `teks (${min}–128 huruf)`,
    required: true,
    parse: (value) => string(label, value, { min, max: 128 }),
  }
}

export function integer(label: string, min: number, max: number): Field<number> {
  return {
    shape: `bilangan (${min}–${max})`,
    required: true,
    parse(value) {
      const number = typeof value === 'string' && /^\d{1,15}$/.test(value) ? Number(value) : value
      if (typeof number !== 'number' || !Number.isInteger(number) || number < min || number > max) {
        fail(`${label} harus bilangan ${min}–${max}.`)
      }
      return number
    },
  }
}

export function toggle(label: string): Field<boolean> {
  return {
    shape: 'ya/tidak',
    required: true,
    parse: (value) =>
      value === true || value === 'true' ? true : value === false || value === 'false' ? false : fail(`${label} harus true atau false.`),
  }
}

export function choice<const T extends string>(label: string, options: readonly T[]): Field<T> {
  return {
    shape: options.map((option) => `\`${option}\``).join(' atau '),
    required: true,
    parse: (value) => options.find((option) => option === value) ?? fail(`${label} harus salah satu dari: ${options.join(', ')}.`),
  }
}

export function items<T>(label: string, item: Field<T>, min: number, max: number): Field<T[]> {
  return {
    shape: `daftar (${min}–${max}) berisi ${item.shape}`,
    required: true,
    parse(value) {
      if (!Array.isArray(value)) fail(`${label} harus berupa daftar.`)
      if (value.length < min || value.length > max) fail(`${label} harus ${min}–${max} buah.`)
      return value.map((one) => item.parse(one))
    },
  }
}

export function group<F extends Fields>(fields: F): Field<Values<F>> {
  return {
    shape: `{ ${Object.entries(fields).map(([key, field]) => `${key}: ${field.shape}`).join('; ')} }`,
    required: true,
    parse: (value) => parseFields(fields, value),
  }
}

export function optional<T>(field: Field<T>): Field<T | undefined> {
  return { shape: field.shape, required: false, parse: (value) => (value === undefined ? undefined : field.parse(value)) }
}

export function nullable<T>(field: Field<T>): Field<T | null> {
  return { shape: `${field.shape} atau null`, required: true, parse: (value) => (value === null ? null : field.parse(value)) }
}

/** Isian yang tidak dikenal ditolak, jadi orang tidak bisa menyelipkan `role` saat mendaftar. */
export function parseFields<F extends Fields>(fields: F, value: unknown): Values<F> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail('Isian harus berupa objek JSON.')
  const unknown = Object.keys(value).find((key) => !Object.hasOwn(fields, key))
  if (unknown !== undefined) fail(`Isian tidak dikenal: ${unknown.slice(0, 40)}.`)
  return Object.fromEntries(
    Object.entries(fields).map(([key, field]) => [
      key,
      field.parse(Object.hasOwn(value, key) ? (value as Record<string, unknown>)[key] : undefined),
    ]),
  ) as Values<F>
}
