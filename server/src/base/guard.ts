/** Pemeriksaan yang berlaku untuk semua permintaan, sebelum jalur mana pun dijalankan. */
import type { IncomingMessage } from 'node:http'
import { HttpError } from './reply.ts'
import type { BaseSettings } from './settings.ts'

export const MAX_BODY = 128 * 1024
const MAX_DISCARD = 10 * 1024 * 1024

export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; " +
    "frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}

const hostname = (host: string) => host.toLowerCase().replace(/:\d+$/, '')

export function checkRequest(request: IncomingMessage, settings: BaseSettings): URL {
  // Mencegah DNS rebinding: situs lain yang mengarahkan domainnya ke komputer ini ditolak.
  if (!settings.allowedHosts.includes(hostname(request.headers.host ?? ''))) {
    throw new HttpError(400, 'Alamat ini tidak dilayani. Periksa ALLOWED_HOSTS.')
  }
  const target = request.url ?? ''
  // "//nama" akan dibaca URL sebagai nama host, jadi ikut ditolak.
  if (!/^\/(?!\/)/.test(target) || !URL.canParse(target, 'http://server')) throw new HttpError(400, 'Alamat tidak sah.')
  // Situs lain tidak bisa menambahkan header ini tanpa izin CORS, dan CORS tidak dibuka.
  const changes = request.method !== 'GET' && request.method !== 'HEAD'
  if (changes && request.headers['x-requested-with'] !== settings.product) throw new HttpError(403, 'Permintaan ditolak.')
  return new URL(target, 'http://server')
}

/** Berhenti membaca di tengah tidak memutus sambungannya, supaya penolakan masih bisa dikirim. */
const chunksOf = (request: IncomingMessage): AsyncIterable<Buffer> => request.iterator({ destroyOnReturn: false })

export async function readJson(request: IncomingMessage): Promise<unknown> {
  const tooLarge = () => new HttpError(413, 'Permintaan terlalu besar.')
  if (Number(request.headers['content-length'] ?? 0) > MAX_BODY) throw tooLarge()
  const chunks: Buffer[] = []
  let size = 0
  // Dihitung lagi saat dibaca, karena ukuran di header bisa tidak ada.
  for await (const chunk of chunksOf(request)) {
    size += chunk.length
    if (size > MAX_BODY) throw tooLarge()
    chunks.push(chunk)
  }
  if (!size) return {}
  if (request.headers['content-type']?.split(';')[0]?.trim() !== 'application/json') {
    throw new HttpError(415, 'Isi permintaan harus JSON.')
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
  } catch {
    throw new HttpError(400, 'JSON tidak bisa dibaca.')
  }
}

/**
 * Buang sisa isi permintaan yang ditolak. Tanpa ini sambungannya bisa putus sebelum pengirim membaca
 * alasannya. Yang terlalu panjang tidak dihabiskan.
 */
export async function discardBody(request: IncomingMessage): Promise<void> {
  let size = 0
  for await (const chunk of chunksOf(request)) {
    size += chunk.length
    if (size > MAX_DISCARD) return
  }
}

export function readCookie(request: IncomingMessage, name: string): string {
  const pairs = (request.headers.cookie ?? '').split(';').map((pair) => pair.trim())
  return pairs.find((pair) => pair.startsWith(`${name}=`))?.slice(name.length + 1) ?? ''
}

/** X-Forwarded-For hanya dipercaya bila sambungannya datang dari proksi yang didaftarkan. */
export function clientAddress(request: IncomingMessage, trustedProxies: string[]): string {
  const plain = (address: string) => address.trim().replace(/^::ffff:/, '')
  const direct = plain(request.socket.remoteAddress ?? '')
  if (!trustedProxies.includes(direct)) return direct
  const forwarded = String(request.headers['x-forwarded-for'] ?? '').split(',').map(plain).filter(Boolean)
  // Dibaca dari belakang: hanya bagian yang ditambahkan proksi sendiri yang bisa dipercaya.
  return forwarded.findLast((address) => !trustedProxies.includes(address)) ?? direct
}
