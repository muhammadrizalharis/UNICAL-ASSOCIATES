/** Akun dan sesi. */
import type { Role, User } from '../../../shared/base.ts'
import type { Database } from './database.ts'
import { hashPassword, newToken, tokenDigest, verifyPassword } from './passwords.ts'
import { HttpError } from './reply.ts'

type UserRow = Omit<User, 'active'> & { active: number }

const COLUMNS = 'u.id, u.username, u.name, u.role, u.active, u.created_at'
const toUser = (row: UserRow | undefined): User | null => (row ? { ...row, active: row.active === 1 } : null)

export async function createUser(
  db: Database, username: string, name: string, password: string, role: Role = 'user',
): Promise<User> {
  const hash = await hashPassword(password)
  // Diperiksa setelah hash selesai, supaya dua pendaftaran serentak tidak sama-sama lolos.
  if (findByUsername(db, username)) throw new HttpError(409, 'Nama pengguna sudah dipakai.')
  const id = db.insert(
    'INSERT INTO users (username, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
    username, name, hash, role, Date.now(),
  )
  return findUser(db, id)!
}

export function findUser(db: Database, id: number): User | null {
  return toUser(db.get<UserRow>(`SELECT ${COLUMNS} FROM users u WHERE u.id = ?`, id))
}

export function findByUsername(db: Database, username: string): User | null {
  return toUser(db.get<UserRow>(`SELECT ${COLUMNS} FROM users u WHERE u.username = ?`, username))
}

export function listUsers(db: Database): User[] {
  return db.all<UserRow>(`SELECT ${COLUMNS} FROM users u ORDER BY u.username`).map((row) => toUser(row)!)
}

export async function authenticate(db: Database, username: string, password: string): Promise<User | null> {
  const row = db.get<{ password_hash: string }>('SELECT password_hash FROM users WHERE username = ?', username)
  const valid = await verifyPassword(password, row?.password_hash)
  const user = valid ? findByUsername(db, username) : null
  return user?.active ? user : null
}

/** Mengembalikan token untuk cookie. Basis data hanya menyimpan sidiknya. */
export function openSession(db: Database, userId: number, hours: number): string {
  const token = newToken()
  db.run('DELETE FROM sessions WHERE expires_at < ?', Date.now())
  db.run('INSERT INTO sessions (digest, user_id, expires_at) VALUES (?, ?, ?)',
    tokenDigest(token), userId, Date.now() + hours * 3_600_000)
  return token
}

export function sessionUser(db: Database, token: string): User | null {
  return toUser(db.get<UserRow>(
    `SELECT ${COLUMNS} FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.digest = ? AND s.expires_at > ? AND u.active = 1`,
    tokenDigest(token), Date.now(),
  ))
}

export function closeSession(db: Database, token: string): void {
  db.run('DELETE FROM sessions WHERE digest = ?', tokenDigest(token))
}

/** Tutup semua sesi seseorang, kecuali sesi `keep` bila diisi. */
export function closeSessions(db: Database, userId: number, keep = ''): number {
  return db.run('DELETE FROM sessions WHERE user_id = ? AND digest <> ?', userId, tokenDigest(keep))
}

export async function checkPassword(db: Database, userId: number, password: string): Promise<void> {
  const row = db.get<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = ?', userId)
  if (!(await verifyPassword(password, row?.password_hash))) throw new HttpError(400, 'Kata sandi sekarang salah.')
}

export async function setPassword(db: Database, userId: number, password: string, keepToken = ''): Promise<void> {
  const hash = await hashPassword(password)
  db.transaction(() => {
    db.run('UPDATE users SET password_hash = ? WHERE id = ?', hash, userId)
    closeSessions(db, userId, keepToken)
  })
}

function requireAnotherAdmin(db: Database, userId: number): void {
  const admins = db.all<{ id: number }>("SELECT id FROM users WHERE role = 'admin' AND active = 1")
  if (admins.length === 1 && admins[0]!.id === userId) {
    throw new HttpError(409, 'Harus ada paling sedikit satu admin yang aktif.')
  }
}

export function updateUser(db: Database, userId: number, role: Role, active: boolean): User {
  return db.transaction(() => {
    if (role !== 'admin' || !active) requireAnotherAdmin(db, userId)
    db.run('UPDATE users SET role = ?, active = ? WHERE id = ?', role, active ? 1 : 0, userId)
    if (!active) closeSessions(db, userId)
    return findUser(db, userId)!
  })
}

/** Hapus akun. Nasib datanya di tabel lain ditentukan ON DELETE di skema masing-masing. */
export function removeUser(db: Database, userId: number): void {
  db.transaction(() => {
    requireAnotherAdmin(db, userId)
    db.run('DELETE FROM users WHERE id = ?', userId)
  })
}
