/** Bagian dasar yang bisa diuji tanpa server. */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { toCsv } from '../../src/base/csv.ts'
import { Database } from '../../src/base/database.ts'
import { choice, FieldError, integer, nullable, optional, parseFields, prose, secret, text, toggle } from '../../src/base/fields.ts'
import { Limiter } from '../../src/base/limiter.ts'
import { hashPassword, verifyPassword } from '../../src/base/passwords.ts'
import { address, baseSettings } from '../../src/base/settings.ts'

test('kata sandi: garam berbeda tiap kali, dan hanya yang benar yang lolos', async () => {
  const [first, second] = await Promise.all([hashPassword('rahasia-sekali'), hashPassword('rahasia-sekali')])
  assert.notEqual(first, second)
  assert.ok(await verifyPassword('rahasia-sekali', first))
  assert.ok(!(await verifyPassword('rahasia-sekalI', first)))
  assert.ok(!(await verifyPassword('rahasia-sekali', undefined)))
})

test('pembatas: jatah habis, dikembalikan, dan pulih setelah waktunya', (t) => {
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  const limiter = new Limiter(2, 1)
  assert.deepEqual([limiter.take('a'), limiter.take('a'), limiter.take('a'), limiter.take('b')], [true, true, false, true])
  limiter.refund('a')
  assert.deepEqual([limiter.take('a'), limiter.take('a')], [true, false])
  now += 60_001
  assert.ok(limiter.take('a'))
  limiter.reset('a')
  assert.deepEqual([limiter.take('a'), limiter.take('a')], [true, true])
})

test('pembatas: jumlah kunci di memori tidak tumbuh tanpa batas', () => {
  const limiter = new Limiter(1, 1, 3)
  for (const key of ['a', 'b', 'c', 'd']) assert.ok(limiter.take(key))
  assert.ok(!limiter.take('d'))
  assert.ok(limiter.take('a'))
})

test('isian: dibersihkan, dibatasi, dan yang tidak dikenal ditolak', () => {
  const fields = {
    title: text('Judul', { max: 10 }),
    body: prose('Isi', { max: 20 }),
    size: optional(integer('Ukuran', 1, 5)),
    kind: choice('Jenis', ['a', 'b']),
    pinned: toggle('Sematkan'),
    limit: nullable(integer('Batas', 0, 9)),
  }
  const good = { title: '  dua \n kata ', body: ' satu\r\ndua ', kind: 'b', pinned: false, limit: null }
  assert.deepEqual(parseFields(fields, good), { title: 'dua kata', body: 'satu\ndua', size: undefined, kind: 'b', pinned: false, limit: null })
  const wrong: Record<string, unknown>[] = [
    { title: '' }, { title: 'x'.repeat(11) }, { title: 'a\u0000b' }, { title: ['a'] }, { title: undefined }, { size: 6 },
    { size: 1.5 }, { size: '1e1' }, { size: null }, { kind: 'c' }, { kind: 'constructor' }, { pinned: 1 }, { limit: -1 }, { lain: 1 },
  ]
  for (const change of wrong) assert.throws(() => parseFields(fields, { ...good, ...change }), FieldError, JSON.stringify(change))
  assert.equal(parseFields({ sandi: secret('Sandi', 3) }, { sandi: '  a ' }).sandi, '  a ')
})

test('CSV: rumus dinetralkan dan tanda baca dibungkus', () => {
  const rows = [['=1+1', 2], ['@SUM(A1)', -3], ['+62', 0], ['-x', 1], ['biasa, "saja"', 4], ['\tx', 5]]
  assert.equal(
    toCsv(['nama', 'nilai'], rows),
    'nama,nilai\r\n\'=1+1,2\r\n\'@SUM(A1),-3\r\n\'+62,0\r\n\'-x,1\r\n"biasa, ""saja""",4\r\n\'\tx,5\r\n',
  )
})

test('pengaturan: nilai yang salah menghentikan aplikasi', () => {
  const settings = baseSettings('contoh', { PORT: '', ALLOWED_HOSTS: 'Jurnal.Example, localhost', COOKIE_SECURE: 'TRUE' })
  assert.deepEqual([settings.port, settings.allowedHosts, settings.cookieSecure, settings.cookie], [8000, ['jurnal.example', 'localhost'], true, 'contoh_session'])
  assert.equal(settings.host, '127.0.0.1')
  for (const env of [{ PORT: 'x' }, { PORT: '70000' }, { COOKIE_SECURE: 'ya' }, { SESSION_HOURS: '1.5' }]) {
    assert.throws(() => baseSettings('contoh', env), /harus/)
  }
  assert.equal(address({ A: 'http://jurnal.example:8443/' }, 'A'), 'http://jurnal.example:8443')
  assert.equal(address({}, 'A'), null)
  for (const A of ['file:///x', 'jurnal.example:8443', 'http://a:b@c', 'http://c/?x=1']) assert.throws(() => address({ A }, 'A'), /harus alamat/)
})

test('basis data: transaksi yang gagal dibatalkan seluruhnya', () => {
  const db = new Database(':memory:', 'CREATE TABLE angka (n INTEGER) STRICT')
  assert.throws(() => db.transaction(() => {
    db.run('INSERT INTO angka VALUES (?)', 1)
    throw new Error('batal')
  }), /batal/)
  assert.equal(db.transaction(() => db.run('INSERT INTO angka VALUES (?)', 2)), 1)
  assert.deepEqual(db.all<{ n: number }>('SELECT n FROM angka').map(({ n }) => n), [2])
  db.close()
})

test('bagian dasar tidak mengimpor fitur, supaya bisa dipakai aplikasi lain', () => {
  const root = fileURLToPath(new URL('../../..', import.meta.url))
  for (const base of ['server/src/base', 'web/src/base']) {
    for (const name of readdirSync(join(root, base), { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file))) {
      const file = join(root, base, name)
      for (const [, target] of readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)'/g)) {
        const imported = relative(root, resolve(dirname(file), target!))
        assert.ok(imported.startsWith(`${base}/`) || imported === 'shared/base.ts', `${base}/${name} mengimpor ${imported}`)
      }
    }
  }
})
