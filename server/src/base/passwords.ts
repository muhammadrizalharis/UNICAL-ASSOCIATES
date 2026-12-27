/** Kata sandi dan token sesi. */
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

const COST: ScryptOptions = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, COST, (error, key) => (error ? reject(error) : resolve(key)))
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`
}

// Dipakai saat akun tidak ada, supaya lama jawabannya sama dan nama akun tidak bisa ditebak.
const DUMMY = await hashPassword(randomBytes(16).toString('hex'))

export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  const [salt = '', digest = ''] = (stored ?? DUMMY).split(':')
  const candidate = await derive(password, Buffer.from(salt, 'hex'))
  return timingSafeEqual(candidate, Buffer.from(digest, 'hex')) && stored !== undefined
}

export const newToken = () => randomBytes(32).toString('base64url')

/** Yang disimpan hanya sidiknya, sehingga isi basis data tidak bisa dipakai untuk masuk. */
export const tokenDigest = (token: string) => createHash('sha256').update(token).digest('hex')
