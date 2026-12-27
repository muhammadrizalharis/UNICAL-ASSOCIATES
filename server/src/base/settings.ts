/** Pembaca variabel lingkungan. Nilai yang salah menghentikan aplikasi saat dinyalakan, bukan saat dipakai. */
import { fileURLToPath } from 'node:url'

export type Env = Record<string, string | undefined>

// Compose meneruskan variabel yang tidak diisi sebagai teks kosong.
const read = (env: Env, name: string) => env[name]?.trim() || undefined

export function number(env: Env, name: string, fallback: number, min: number, max: number): number {
  const text = read(env, name)
  if (text === undefined) return fallback
  const value = Number(text)
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} harus bilangan bulat ${min} sampai ${max}`)
  }
  return value
}

export function flag(env: Env, name: string, fallback: boolean): boolean {
  const text = read(env, name)?.toLowerCase()
  if (text === undefined) return fallback
  if (text !== 'true' && text !== 'false') throw new Error(`${name} harus true atau false`)
  return text === 'true'
}

export function list(env: Env, name: string, fallback: string[]): string[] {
  return read(env, name)?.split(',').map((item) => item.trim().toLowerCase()).filter(Boolean) ?? fallback
}

export function address(env: Env, name: string): string | null {
  const text = read(env, name)
  if (text === undefined) return null
  const url = URL.canParse(text) ? new URL(text) : null
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.search) {
    throw new Error(`${name} harus alamat http:// atau https:// tanpa kata sandi`)
  }
  return url.href.replace(/\/+$/, '')
}

export interface BaseSettings {
  /** Nilai header X-Requested-With yang wajib ada pada permintaan yang mengubah data. */
  product: string
  cookie: string
  /** Alamat yang didengarkan. Bawaannya hanya komputer ini. */
  host: string
  port: number
  databasePath: string
  assetsPath: string
  sessionHours: number
  cookieSecure: boolean
  allowRegistration: boolean
  allowedHosts: string[]
  trustedProxies: string[]
}

export function baseSettings(product: string, env: Env): BaseSettings {
  return {
    product,
    cookie: `${product}_session`,
    host: read(env, 'LISTEN_ADDRESS') ?? '127.0.0.1',
    port: number(env, 'PORT', 8000, 1, 65535),
    databasePath: read(env, 'DATABASE_PATH') ?? `${product}.db`,
    assetsPath: fileURLToPath(new URL('../../../web/dist', import.meta.url)),
    sessionHours: number(env, 'SESSION_HOURS', 12, 1, 168),
    cookieSecure: flag(env, 'COOKIE_SECURE', false),
    allowRegistration: flag(env, 'ALLOW_REGISTRATION', true),
    allowedHosts: list(env, 'ALLOWED_HOSTS', ['localhost', '127.0.0.1']),
    trustedProxies: list(env, 'TRUSTED_PROXIES', []),
  }
}
