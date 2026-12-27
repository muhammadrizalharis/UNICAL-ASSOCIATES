/** Percobaan serangan sederhana terhadap container yang sedang berjalan. Semuanya harus ditolak. */
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { before, test } from 'node:test'
import { ADDRESS, ADMIN, ADMIN_PASSWORD, PASSWORD } from './bantu.ts'

const { port } = new URL(ADDRESS)
const HEADERS = { 'X-Requested-With': 'unical', 'Content-Type': 'application/json' }

/** Permintaan mentah, karena `fetch` merapikan alamat dan menolak header Host palsu. */
function send(options, body = '') {
  return new Promise((resolve, reject) => {
    const headers = { 'Content-Length': Buffer.byteLength(body), ...options.headers }
    const outgoing = request({ host: '127.0.0.1', port, ...options, headers }, (incoming) => {
      let text = ''
      incoming.setEncoding('utf8').on('data', (chunk) => (text += chunk))
      incoming.on('end', () => resolve({
        status: incoming.statusCode, body: text, cookie: incoming.headers['set-cookie']?.[0]?.split(';')[0] ?? '',
      }))
    })
    outgoing.on('error', reject)
    outgoing.end(body)
  })
}

const post = (path, body, cookie = '', headers = HEADERS) =>
  send({ method: 'POST', path, headers: { ...headers, Cookie: cookie } }, JSON.stringify(body))

const call = (method, path, cookie = '', body = undefined) =>
  send({ method, path, headers: { ...HEADERS, Cookie: cookie } }, method === 'GET' ? '' : JSON.stringify(body ?? {}))

const draft = () => ({
  journal_id: journal, title: 'Kode brankas kenari', abstract: '', keywords: [], body: '', reply: '', authors: [],
})

let journal = 0
let victim = ''
let attacker = ''
let admin = ''
before(async () => {
  const account = (username) => post('/api/auth/register', { username, name: 'Pengguna Uji', password: PASSWORD })
  victim = (await account('uji-korban')).cookie
  attacker = (await account('uji-penyerang')).cookie
  admin = (await post('/api/auth/login', { username: ADMIN, password: ADMIN_PASSWORD })).cookie
  assert.ok(victim && attacker && admin)
  const input = { code: 'serang', name: 'Jurnal Uji Serangan', abbreviation: 'J. Serang', issn: null, scope: 'Jurnal untuk uji serangan.' }
  journal = JSON.parse((await post('/api/manage/journals', input, admin)).body).id
})

test('keluar dari folder tampilan', async () => {
  for (const path of ['/../../data/unical.db', '/..%2f..%2fdata%2funical.db', '/%2e%2e/server/src/main.ts', '/assets/../../package.json', '//data/unical.db', '/server/src/main.ts']) {
    const answer = await send({ path })
    assert.ok([400, 404].includes(answer.status), `${path}: ${answer.status}`)
    assert.doesNotMatch(answer.body, /SQLite|import/)
  }
})

test('host palsu', async () => {
  assert.equal((await send({ path: '/api/health', headers: { Host: 'jahat.example' } })).status, 400)
})

test('permintaan dari situs lain, tanpa header wajib', async () => {
  const answer = await post('/api/manuscripts', draft(), victim, { 'Content-Type': 'text/plain', Origin: 'https://jahat.example' })
  assert.equal(answer.status, 403)
})

test('isi terlalu besar', async () => {
  // Diulang, karena sambungan yang diputus terlalu cepat hanya kadang-kadang menghilangkan jawabannya.
  for (let i = 0; i < 20; i++) {
    assert.equal((await post('/api/manuscripts', { ...draft(), body: 'x'.repeat(3_000_000) }, attacker)).status, 413)
  }
})

test('naskah orang lain', async () => {
  const { id } = JSON.parse((await post('/api/manuscripts', draft(), victim)).body)
  const attempts = [
    ['GET', `/api/manuscripts/${id}`], ['GET', `/api/manuscripts/${id}/check`], ['PUT', `/api/manuscripts/${id}`, draft()],
    ['DELETE', `/api/manuscripts/${id}`], ['POST', `/api/manuscripts/${id}/submit`], ['POST', `/api/manuscripts/${id}/withdraw`],
  ]
  for (const [method, path, body] of attempts) {
    const answer = await call(method, path, attacker, body)
    assert.equal(answer.status, 404, `${method} ${path}`)
    assert.doesNotMatch(answer.body, /kenari/)
  }
  assert.match((await call('GET', `/api/manuscripts/${id}`, victim)).body, /kenari/)
  // Konsep juga tidak terlihat dari halaman umum dan tidak bisa ditebak dari alamat halamannya.
  assert.doesNotMatch((await call('GET', '/api/search?q=kenari')).body, /Kode brankas/)
  assert.doesNotMatch((await call('GET', `/naskah/${id}`)).body, /kenari/)
})

test('jalur admin, editor, dan peninjau oleh pengguna biasa', async () => {
  const closed = [
    ['GET', '/api/manage/users'], ['GET', '/api/manage/audit'], ['POST', '/api/manage/journals'], ['PUT', '/api/manage/users/1'],
    ['GET', '/api/editor/manuscripts'], ['GET', '/api/editor/manuscripts/1'], ['POST', '/api/editor/manuscripts/1/decision'],
    ['POST', '/api/editor/manuscripts/1/publish'], ['GET', '/api/reviews'], ['GET', '/api/reviews/1'], ['POST', '/api/reviews/1'],
  ]
  for (const [method, path] of closed) {
    assert.equal((await call(method, path, attacker)).status, 403, `${method} ${path}`)
    assert.equal((await call(method, path)).status, 401, `${method} ${path}`)
  }
  assert.equal((await call('GET', '/api/manage/users', admin)).status, 200)
  assert.equal((await call('GET', '/api/editor/manuscripts', admin)).status, 403, 'admin pun tidak membaca naskah')
})

test('mengangkat diri menjadi admin', async () => {
  assert.equal((await post('/api/auth/register', { username: 'uji-naik', name: 'X', password: PASSWORD, role: 'admin' })).status, 422)
  assert.equal((await call('PUT', '/api/profile', attacker, { affiliation: '', orcid: null, role: 'admin' })).status, 422)
  assert.equal((await call('PUT', '/api/manage/users/1', attacker, { role: 'admin', active: true })).status, 403)
  assert.equal(JSON.parse((await call('GET', '/api/auth/me', attacker)).body).role, 'user')
})

test('SQL dan HTML di isian diperlakukan sebagai teks', async () => {
  const search = await call('GET', `/api/search?q=${encodeURIComponent("' OR 1=1; DROP TABLE users; --")}`)
  assert.equal(search.status, 200)
  const title = `<script>alert(1)</script>'); DROP TABLE manuscripts; --`
  const saved = JSON.parse((await post('/api/manuscripts', { ...draft(), title }, attacker)).body)
  assert.equal(saved.title, title)
  const page = await call('GET', '/cari?q=%3Cscript%3Ealert(1)%3C/script%3E')
  assert.doesNotMatch(page.body, /alert\(1\)/)
  assert.equal((await call('GET', '/api/health')).status, 200)
})

test('menebak kata sandi', async () => {
  const guesses = await Promise.all(Array.from({ length: 12 }, (_, i) => post('/api/auth/login', { username: 'uji-korban', password: `tebakan-${i}` })))
  assert.equal(guesses.filter(({ status }) => status === 401).length, 5)
  assert.equal(guesses.filter(({ status }) => status === 429).length, 7)
})
