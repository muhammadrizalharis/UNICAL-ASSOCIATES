import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { User } from '../../../shared/base.ts'
import { addJournalTo, draftOf, PASSWORD, start } from '../help.ts'

const account = { username: 'ani', name: 'Ani Lestari', password: PASSWORD }

test('daftar, masuk, dan keluar', async (t) => {
  const app = await start(t)
  const ani = app.guest()
  const created = await ani.post<User>('/auth/register', account)
  assert.equal(created.status, 201)
  assert.equal(created.body.role, 'user')
  assert.ok(!JSON.stringify(created.body).includes('hash'))
  assert.match(created.headers['set-cookie']![0]!, /^unical_session=[\w-]{43}; Path=\/; HttpOnly; SameSite=Strict; Max-Age=43200$/)

  assert.equal((await ani.get('/auth/me')).body.username, 'ani')
  const old = ani.cookie
  assert.equal((await ani.post('/auth/logout')).status, 200)
  ani.cookie = old
  assert.equal((await ani.get('/auth/me')).status, 401)
  assert.equal((await ani.post('/auth/login', { username: 'ani', password: PASSWORD })).status, 200)
})

test('cookie memakai Secure bila diatur', async (t) => {
  const app = await start(t, { cookieSecure: true })
  const answer = await app.guest().post('/auth/register', account)
  assert.match(answer.headers['set-cookie']![0]!, /; Secure$/)
})

test('peran tidak bisa dipilih saat mendaftar', async (t) => {
  const app = await start(t)
  const answer = await app.guest().post('/auth/register', { ...account, role: 'admin' })
  assert.equal(answer.status, 422)
  assert.match(answer.body.detail, /tidak dikenal: role/)
})

test('isian akun diperiksa', async (t) => {
  const app = await start(t)
  const wrong = [
    { ...account, username: 'A' }, { ...account, username: 'ani lestari' }, { ...account, username: '-ani' },
    { ...account, name: '=1+1' }, { ...account, name: '' }, { ...account, password: 'pendek' },
    { ...account, password: 'x'.repeat(129) }, { ...account, username: 5 }, [], 'teks',
  ]
  for (const body of wrong) assert.equal((await app.guest().post('/auth/register', body)).status, 422, JSON.stringify(body))
})

test('nama pengguna tidak bisa dipakai dua kali, termasuk saat mendaftar bersamaan', async (t) => {
  const app = await start(t)
  const answers = await Promise.all([1, 2, 3].map(() => app.guest().post('/auth/register', account)))
  assert.deepEqual(answers.map(({ status }) => status).sort(), [201, 409, 409])
})

test('pendaftaran bisa ditutup dan dibatasi', async (t) => {
  const closed = await start(t, { allowRegistration: false })
  assert.equal((await closed.guest().get('/auth/config')).body.allow_registration, false)
  assert.equal((await closed.guest().post('/auth/register', account)).status, 403)

  const open = await start(t)
  const answers = await Promise.all(
    Array.from({ length: 12 }, (_, i) => open.guest().post('/auth/register', { ...account, username: `akun-${i}` })),
  )
  assert.equal(answers.filter(({ status }) => status === 201).length, 10)
  assert.equal(answers.filter(({ status }) => status === 429).length, 2)
})

test('salah sandi dan akun yang tidak ada dijawab sama', async (t) => {
  const app = await start(t)
  await app.signIn('ani')
  const wrong = await app.guest().post('/auth/login', { username: 'ani', password: 'salah-sekali' })
  const missing = await app.guest().post('/auth/login', { username: 'tidak-ada', password: 'salah-sekali' })
  assert.equal(wrong.status, 401)
  assert.deepEqual([wrong.status, wrong.body], [missing.status, missing.body])
})

test('percobaan per akun dibatasi walau dikirim serentak', async (t) => {
  const app = await start(t)
  await app.signIn('ani')
  const answers = await Promise.all(
    Array.from({ length: 20 }, () => app.guest().post('/auth/login', { username: 'ani', password: 'salah-sekali' })),
  )
  assert.equal(answers.filter(({ status }) => status === 401).length, 5)
  assert.equal(answers.filter(({ status }) => status === 429).length, 15)
  // Sandi yang benar pun ditolak sampai waktunya lewat.
  assert.equal((await app.guest().post('/auth/login', { username: 'ani', password: PASSWORD })).status, 429)
})

test('percobaan per alamat dibatasi lebih longgar', async (t) => {
  const app = await start(t)
  await app.signIn('ani')
  let refused = 0
  for (let i = 0; i < 52; i++) {
    const answer = await app.guest().post('/auth/login', { username: `akun-${i}`, password: 'salah-sekali' })
    if (answer.status === 429) refused++
  }
  assert.equal(refused, 2)
  assert.equal((await app.guest().post('/auth/login', { username: 'ani', password: PASSWORD })).status, 429)
})

test('X-Forwarded-For hanya dipercaya dari proksi yang didaftarkan', async (t) => {
  const attempt = async (trustedProxies: string[]) => {
    const app = await start(t, { trustedProxies })
    let refused = 0
    for (let i = 0; i < 55; i++) {
      const headers = { 'X-Forwarded-For': `palsu, 198-51-100-${i}` }
      const answer = await app.guest().call('POST', '/auth/login', { username: `akun-${i}`, password: 'salah' }, headers)
      if (answer.status === 429) refused++
    }
    return refused
  }
  assert.equal(await attempt([]), 5)
  assert.equal(await attempt(['127.0.0.1']), 0)
})

test('ganti kata sandi mengakhiri sesi lain', async (t) => {
  const app = await start(t)
  const laptop = await app.signIn('ani')
  const phone = app.guest()
  await phone.post('/auth/login', { username: 'ani', password: PASSWORD })

  assert.equal((await laptop.post('/auth/password', { old: 'salah-sekali', new: 'sandi-baru-ani' })).status, 400)
  assert.equal((await laptop.post('/auth/password', { old: PASSWORD, new: 'pendek' })).status, 422)
  assert.equal((await laptop.post('/auth/password', { old: PASSWORD, new: 'sandi-baru-ani' })).status, 204)
  assert.equal((await laptop.get('/auth/me')).status, 200)
  assert.equal((await phone.get('/auth/me')).status, 401)
  assert.equal((await phone.post('/auth/login', { username: 'ani', password: 'sandi-baru-ani' })).status, 200)

  assert.deepEqual((await laptop.post('/auth/logout-others')).body, { closed: 1 })
  assert.equal((await phone.get('/auth/me')).status, 401)
})

test('sesi yang tertinggal tidak bisa dipakai menebak kata sandi', async (t) => {
  const app = await start(t)
  const ani = await app.signIn('ani')
  for (let i = 0; i < 5; i++) await ani.post('/auth/password', { old: `tebakan-${i}`, new: 'sandi-baru-ani' })
  assert.equal((await ani.post('/auth/password', { old: PASSWORD, new: 'sandi-baru-ani' })).status, 429)
  assert.equal((await ani.post('/auth/remove', { password: PASSWORD })).status, 429)
})

test('hapus akun menghapus datanya, kecuali admin terakhir', async (t) => {
  const app = await start(t)
  const admin = await app.signIn('kepala', 'admin')
  const ani = await app.signIn('ani')
  await ani.post('/manuscripts', draftOf(addJournalTo(app).journal))
  await ani.put('/profile', { affiliation: 'Universitas Contoh', orcid: null })

  assert.equal((await ani.post('/auth/remove', { password: 'salah-sekali' })).status, 400)
  assert.equal((await ani.post('/auth/remove', { password: PASSWORD })).status, 200)
  assert.equal((await ani.get('/auth/me')).status, 401)
  for (const table of ['manuscripts', 'manuscript_authors', 'versions', 'profiles', 'sessions']) {
    const { total } = app.db.get<{ total: number }>(`SELECT count(*) AS total FROM ${table}`)!
    assert.equal(total, table === 'sessions' ? 1 : 0, table)
  }
  assert.equal((await admin.post('/auth/remove', { password: PASSWORD })).status, 409)
})

test('sesi berakhir setelah waktunya', async (t) => {
  const app = await start(t)
  const ani = await app.signIn('ani')
  app.db.run('UPDATE sessions SET expires_at = ?', Date.now() - 1)
  assert.equal((await ani.get('/auth/me')).status, 401)
})

test('basis data tidak menyimpan kata sandi atau token', async (t) => {
  const app = await start(t)
  const ani = await app.signIn('ani')
  const stored = JSON.stringify([app.db.all('SELECT * FROM users'), app.db.all('SELECT * FROM sessions'), app.db.all('SELECT * FROM audit')])
  assert.ok(!stored.includes(PASSWORD))
  assert.ok(!stored.includes(ani.cookie.split('=')[1]!))
})
