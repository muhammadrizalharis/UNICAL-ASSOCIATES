import assert from 'node:assert/strict'
import { connect } from 'node:net'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { MAX_BODY } from '../../src/base/guard.ts'
import { matchPath } from '../../src/base/http.ts'
import { send, start } from '../help.ts'

/** Semua jalur yang boleh dibuka tanpa masuk. Menambah jalur di sini harus disengaja. */
const OPEN = [
  'GET /api/health', 'GET /api/auth/config', 'POST /api/auth/register', 'POST /api/auth/login',
  'GET /api/journals', 'GET /api/journals/:id', 'GET /api/issues/:id', 'GET /api/articles/:id', 'GET /api/articles/:id/citation',
  'GET /api/people/:id', 'GET /api/search', 'GET /api/statistics', 'GET /api/statistics/csv',
]

const JSON_HEADERS = { 'X-Requested-With': 'unical', 'Content-Type': 'application/json' }

test('setiap jalur API butuh masuk kecuali yang terdaftar terbuka', async (t) => {
  const app = await start(t)
  assert.ok(app.routes.length > 40)
  assert.ok(OPEN.every((name) => name.startsWith('GET ') || name.startsWith('POST /api/auth/')))
  for (const { method, path } of app.routes) {
    const answer = await app.guest().call(method, path.slice('/api'.length).replace(':id', '1'))
    const open = OPEN.includes(`${method} ${path}`)
    assert.equal(answer.status === 401, !open, `${method} ${path} menjawab ${answer.status}`)
  }
})

test('cookie palsu tidak dianggap masuk', async (t) => {
  const app = await start(t)
  for (const cookie of ['', 'palsu', "' OR 1=1 --", 'a'.repeat(5000)]) {
    const guest = app.guest()
    guest.cookie = `unical_session=${cookie}`
    assert.equal((await guest.get('/auth/me')).status, 401)
  }
})

test('permintaan yang mengubah data wajib menyertakan header', async (t) => {
  const app = await start(t)
  for (const headers of [{}, { 'X-Requested-With': 'XMLHttpRequest' }]) {
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
      const answer = await send(app.port, { method, path: '/api/auth/login', headers })
      assert.equal(answer.status, 403, method)
      assert.equal(answer.headers['access-control-allow-origin'], undefined)
    }
  }
})

test('host yang tidak terdaftar ditolak', async (t) => {
  const app = await start(t)
  const status = async (Host: string) => (await send(app.port, { path: '/api/health', headers: { Host } })).status
  assert.equal(await status(`localhost:${app.port}`), 200)
  assert.equal(await status('LOCALHOST'), 200)
  for (const host of ['jahat.example', 'localhost.jahat.example', 'localhost@jahat.example', '127.0.0.1.jahat.example']) {
    assert.equal(await status(host), 400, host)
  }
})

test('isi yang terlalu besar ditolak, dan pengirimnya selalu menerima alasannya', async (t) => {
  const app = await start(t)
  const ani = await app.signIn('ani')
  const body = JSON.stringify({ title: 'Besar', body: 'x'.repeat(MAX_BODY * 20) })
  const post = (headers: Record<string, string | number>) => send(app.port, { method: 'POST', path: '/api/manuscripts', headers }, body)
  const length = { 'Content-Length': body.length }
  const chunked = { 'Transfer-Encoding': 'chunked' }
  for (let i = 0; i < 10; i++) {
    for (const size of [length, chunked]) {
      assert.equal((await post({ ...JSON_HEADERS, Cookie: ani.cookie, ...size })).status, 413)
      assert.equal((await post({ ...JSON_HEADERS, ...size })).status, 401)
      assert.equal((await post(size)).status, 403)
    }
  }
  assert.equal((await ani.get('/manuscripts')).body.length, 0)
})

test('isi yang bukan JSON ditolak', async (t) => {
  const app = await start(t)
  const post = (body: string | Buffer, headers = {}) =>
    send(app.port, { method: 'POST', path: '/api/auth/login', headers: { ...JSON_HEADERS, ...headers } }, body)
  assert.equal((await post('username=ani', { 'Content-Type': 'application/x-www-form-urlencoded' })).status, 415)
  assert.equal((await post('{"username":')).status, 400)
  assert.equal((await post(Buffer.from([0x22, 0xff, 0x22]))).status, 400)
  assert.equal((await post('')).status, 422)
  assert.equal((await post('{"__proto__":{"username":"ani"}}')).status, 422)
})

test('jalur dan metode yang tidak ada', async (t) => {
  const app = await start(t)
  assert.equal((await app.guest().get('/tidak-ada')).status, 404)
  assert.equal((await app.guest().call('PUT', '/health')).status, 405)
  assert.equal((await send(app.port, { method: 'POST', path: '/', headers: JSON_HEADERS })).status, 405)
})

test('header keamanan ada di semua jawaban', async (t) => {
  const app = await start(t)
  for (const path of ['/', '/api/health', '/api/tidak-ada', '/tidak-ada.js']) {
    const { headers } = await send(app.port, { path })
    assert.match(String(headers['content-security-policy']), /default-src 'none'; script-src 'self'; style-src 'self'/)
    assert.doesNotMatch(String(headers['content-security-policy']), /unsafe/)
    assert.equal(headers['x-frame-options'], 'DENY')
    assert.equal(headers['x-content-type-options'], 'nosniff')
    if (path.startsWith('/api/')) assert.equal(headers['cache-control'], 'no-store')
  }
})

test('berkas tampilan hanya dari daftar, tanpa bisa keluar folder', async (t) => {
  const app = await start(t, { assetsPath: fileURLToPath(new URL('../../../web/public', import.meta.url)) })
  const script = await send(app.port, { path: '/logo.svg' })
  assert.equal(script.status, 200)
  assert.match(String(script.headers['content-type']), /^image\/svg/)
  const head = await send(app.port, { path: '/logo.svg', method: 'HEAD' })
  assert.deepEqual([head.status, head.body], [200, ''])
  const attempts = [
    '/../package.json', '/..%2fpackage.json', '/%2e%2e/package.json', '/....//package.json', '/..\\package.json',
    '//package.json', '/logo.svg/../../package.json', '/logo.svg%00.png', '/%', '/unical.db',
  ]
  for (const path of attempts) {
    const answer = await send(app.port, { path })
    assert.ok([400, 404].includes(answer.status), `${path} menjawab ${answer.status}`)
  }
})

test('alamat bentuk penuh ditolak', async (t) => {
  const app = await start(t)
  const reply = await new Promise<string>((resolve, reject) => {
    const socket = connect(app.port, '127.0.0.1', () => socket.write('GET http://jahat.example/ HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n'))
    let text = ''
    socket.setEncoding('utf8').on('data', (chunk) => (text += chunk)).on('end', () => resolve(text)).on('error', reject)
  })
  assert.match(reply, /^HTTP\/1\.1 400 /)
})

test('peramban yang pergi saat mengirim isi tidak mengganggu', async (t) => {
  const app = await start(t)
  const log = t.mock.method(console, 'error', () => {})
  await new Promise<void>((resolve) => {
    const socket = connect(app.port, '127.0.0.1', () => {
      socket.write('POST /api/auth/login HTTP/1.1\r\nHost: localhost\r\nX-Requested-With: unical\r\nContent-Length: 100\r\n\r\n{"user')
      setTimeout(() => socket.destroy(), 30)
    })
    socket.on('close', () => setTimeout(resolve, 30))
  })
  assert.equal(log.mock.callCount(), 0)
  assert.equal((await app.guest().get('/health')).status, 200)
})

test('kesalahan tak terduga tidak membocorkan rincian', async (t) => {
  const app = await start(t)
  const ani = await app.signIn('ani')
  const log = t.mock.method(console, 'error', () => {})
  app.db.run('DROP TABLE profiles')
  const answer = await ani.get('/profile')
  assert.deepEqual([answer.status, answer.body], [500, { detail: 'Terjadi kesalahan di server.' }])
  assert.equal(log.mock.callCount(), 1)
})

test('pencocokan jalur', () => {
  assert.deepEqual(matchPath('/api/articles/:id/citation', '/api/articles/12/citation'), { id: 12 })
  for (const path of ['/api/issues/0', '/api/issues/-1', '/api/issues/1.5', '/api/issues/abc', '/api/issues/', '/api/issues/9999999999999999', '/api/issues/1/']) {
    assert.equal(matchPath('/api/issues/:id', path), null, path)
  }
})
