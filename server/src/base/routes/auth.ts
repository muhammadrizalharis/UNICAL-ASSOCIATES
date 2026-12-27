/** Daftar, masuk, keluar, dan pengelolaan akun sendiri. */
import {
  authenticate, checkPassword, closeSession, closeSessions, createUser, findByUsername, openSession, removeUser, setPassword,
} from '../accounts.ts'
import { record } from '../audit.ts'
import type { Database } from '../database.ts'
import { secret, text } from '../fields.ts'
import { route, type Route } from '../http.ts'
import { Limiter } from '../limiter.ts'
import { HttpError, json } from '../reply.ts'
import type { BaseSettings } from '../settings.ts'

export const username = text('Nama pengguna', {
  min: 3,
  max: 32,
  pattern: /^[a-z0-9][a-z0-9.-]*$/,
  rule: 'Nama pengguna harus 3–32 huruf kecil, angka, titik, atau tanda hubung.',
})
export const fullName = text('Nama lengkap', { max: 60, pattern: /^\p{L}/u, rule: 'Nama lengkap harus diawali huruf.' })
export const newPassword = secret('Kata sandi', 10)

export function authRoutes(db: Database, settings: BaseSettings): Route[] {
  const byAccount = new Limiter(5, 15)
  const byAddress = new Limiter(50, 15)
  const registrations = new Limiter(10, 60)

  function cookie(token: string, seconds: number): Record<string, string> {
    const secure = settings.cookieSecure ? '; Secure' : ''
    return { 'Set-Cookie': `${settings.cookie}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure}` }
  }

  const signIn = (userId: number) =>
    cookie(openSession(db, userId, settings.sessionHours), settings.sessionHours * 3600)

  /** Tindakan yang meminta kata sandi lagi ikut dibatasi, supaya sesi yang tertinggal tidak bisa dipakai menebak. */
  async function confirm(userId: number, password: string): Promise<void> {
    const key = `ulang:${userId}`
    if (!byAccount.take(key)) throw new HttpError(429, 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.')
    await checkPassword(db, userId, password)
    byAccount.reset(key)
  }

  return [
    route({
      method: 'GET',
      path: '/api/auth/config',
      access: 'public',
      summary: 'Apakah pendaftaran dibuka.',
      handle: () => ({ allow_registration: settings.allowRegistration }),
    }),
    route({
      method: 'POST',
      path: '/api/auth/register',
      access: 'public',
      summary: 'Buat akun dan langsung masuk. Perannya selalu penulis.',
      body: { username, name: fullName, password: newPassword },
      async handle({ body, address }) {
        if (!settings.allowRegistration) throw new HttpError(403, 'Pendaftaran ditutup. Hubungi admin.')
        if (!registrations.take(address)) throw new HttpError(429, 'Terlalu banyak pendaftaran. Coba lagi nanti.')
        const user = await createUser(db, body.username, body.name, body.password)
        record(db, user.username, 'daftar')
        return json(user, 201, signIn(user.id))
      },
    }),
    route({
      method: 'POST',
      path: '/api/auth/login',
      access: 'public',
      summary: 'Masuk. Sesinya disimpan di cookie.',
      body: { username, password: secret('Kata sandi', 1) },
      async handle({ body, address }) {
        const account = `masuk:${body.username}`
        // Alamat diperiksa lebih dulu, supaya satu alamat tidak bisa mengunci akun orang tanpa batas.
        if (!byAddress.take(address) || !byAccount.take(account)) {
          throw new HttpError(429, 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.')
        }
        const user = await authenticate(db, body.username, body.password)
        if (!user) {
          // Nama yang tidak terdaftar tidak dicatat: orang kadang mengetik kata sandi di kolom nama.
          record(db, findByUsername(db, body.username)?.username ?? '(tidak dikenal)', 'gagal masuk')
          throw new HttpError(401, 'Nama pengguna atau kata sandi salah.')
        }
        byAccount.reset(account)
        byAddress.refund(address)
        record(db, user.username, 'masuk')
        return json(user, 200, signIn(user.id))
      },
    }),
    route({
      method: 'POST',
      path: '/api/auth/logout',
      access: 'user',
      summary: 'Akhiri sesi ini.',
      handle({ token }) {
        closeSession(db, token)
        return json({ ok: true }, 200, cookie('', 0))
      },
    }),
    route({
      method: 'POST',
      path: '/api/auth/logout-others',
      access: 'user',
      summary: 'Akhiri semua sesi lain milik akun ini.',
      handle: ({ user, token }) => ({ closed: closeSessions(db, user.id, token) }),
    }),
    route({
      method: 'GET',
      path: '/api/auth/me',
      access: 'user',
      summary: 'Akun yang sedang masuk.',
      handle: ({ user }) => user,
    }),
    route({
      method: 'POST',
      path: '/api/auth/password',
      access: 'user',
      summary: 'Ganti kata sandi. Sesi di perangkat lain berakhir.',
      body: { old: secret('Kata sandi sekarang', 1), new: secret('Kata sandi baru', 10) },
      async handle({ user, token, body }) {
        await confirm(user.id, body.old)
        await setPassword(db, user.id, body.new, token)
        record(db, user.username, 'ganti kata sandi')
      },
    }),
    route({
      method: 'POST',
      path: '/api/auth/remove',
      access: 'user',
      summary: 'Hapus akun sendiri beserta naskahnya yang belum terbit.',
      body: { password: secret('Kata sandi', 1) },
      async handle({ user, body }) {
        await confirm(user.id, body.password)
        removeUser(db, user.id)
        record(db, user.username, 'hapus akun')
        return json({ ok: true }, 200, cookie('', 0))
      },
    }),
  ]
}
