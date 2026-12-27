/** Perintah pengelolaan yang dijalankan dari terminal server. */
import { randomUUID } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync, renameSync, rmSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { backup, DatabaseSync } from 'node:sqlite'
import { Writable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL } from 'node:url'
import { createUser, findByUsername, setPassword, updateUser } from './accounts.ts'
import { record } from './audit.ts'
import type { Database } from './database.ts'
import { fullName, newPassword, username } from './routes/auth.ts'

const HELP = `Perintah:
  buat-admin NAMA_PENGGUNA ["Nama Lengkap"]   buat admin; kata sandi ditanyakan
  ganti-sandi NAMA_PENGGUNA                   ganti kata sandi dan akhiri semua sesinya
  cadangkan > BERKAS                          tulis salinan basis data ke keluaran
  pulihkan < BERKAS                           ganti basis data; hentikan aplikasinya lebih dulu`

async function askPassword(): Promise<string> {
  const hidden = new Writable({ write: (_chunk, _encoding, done) => done() })
  if (process.stdin.isTTY) process.stderr.write('Kata sandi (minimal 10 huruf): ')
  const terminal = createInterface({ input: process.stdin, output: hidden, terminal: process.stdin.isTTY })
  for await (const line of terminal) {
    terminal.close()
    if (process.stdin.isTTY) process.stderr.write('\n')
    return newPassword.parse(line)
  }
  throw new Error('Kata sandi tidak diisi.')
}

function checkIntact(path: string): void {
  const file = pathToFileURL(path)
  // Dibuka sebagai berkas yang tidak berubah, supaya tidak meninggalkan berkas -wal dan -shm.
  file.searchParams.set('immutable', '1')
  const copy = new DatabaseSync(file, { readOnly: true })
  try {
    const { integrity_check: result } = copy.prepare('PRAGMA integrity_check').get() as { integrity_check: string }
    if (result !== 'ok') throw new Error('Salinan basis data rusak.')
    copy.prepare('SELECT count(*) FROM users').get()
  } finally {
    copy.close()
  }
}

async function dump(path: string): Promise<void> {
  const copy = `${path}.${randomUUID()}`
  const source = new DatabaseSync(path)
  try {
    // Fitur backup SQLite menghasilkan salinan yang utuh walau aplikasi sedang menulis.
    await backup(source, copy)
    checkIntact(copy)
    await pipeline(createReadStream(copy), process.stdout, { end: false })
  } finally {
    source.close()
    rmSync(copy, { force: true })
  }
}

async function restore(path: string): Promise<void> {
  const incoming = `${path}.${randomUUID()}`
  try {
    await pipeline(process.stdin, createWriteStream(incoming, { mode: 0o600 }))
    checkIntact(incoming)
    for (const suffix of ['-wal', '-shm']) rmSync(path + suffix, { force: true })
    renameSync(incoming, path)
  } finally {
    rmSync(incoming, { force: true })
  }
}

async function run(path: string, open: () => Database, [command, name, ...rest]: string[]): Promise<void> {
  if (command === 'cadangkan' && existsSync(path)) return dump(path)
  if (command === 'pulihkan') return restore(path)
  if ((command !== 'buat-admin' && command !== 'ganti-sandi') || !name) throw new Error(HELP)

  const db = open()
  try {
    if (command === 'buat-admin') {
      const login = username.parse(name)
      if (findByUsername(db, login)) throw new Error(`Akun ${login} sudah ada.`)
      const user = await createUser(db, login, fullName.parse(rest.join(' ') || login), await askPassword())
      updateUser(db, user.id, 'admin', true)
      record(db, '(terminal)', 'buat admin', login)
      console.error(`Admin ${login} dibuat.`)
    } else {
      const user = findByUsername(db, username.parse(name))
      if (!user) throw new Error('Akun tidak ditemukan.')
      await setPassword(db, user.id, await askPassword())
      record(db, '(terminal)', 'ganti kata sandi', user.username)
      console.error(`Kata sandi ${user.username} diganti.`)
    }
  } finally {
    db.close()
  }
}

export async function runCli(path: string, open: () => Database): Promise<void> {
  await run(path, open, process.argv.slice(2)).catch((error: Error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
