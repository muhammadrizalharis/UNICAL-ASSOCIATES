/**
 * Tinjauan buta ganda. Penulis tidak boleh mengetahui peninjaunya, peninjau tidak boleh mengetahui penulisnya, dan itu
 * juga berlaku untuk editor atau admin yang menulis naskah.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { EditorManuscript } from '../../shared/api.ts'
import { ANSWER, draftOf, LETTER, workshop, type Client, type SignedIn, type TestApp } from './help.ts'

/** Kunci isian yang menunjuk ke seseorang atau ke waktu tindakannya. */
const TELLING = /reviewer|private|user|editor|assignment|finished|username|recommendation|orcid|affiliation|author|people/

function keysOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(keysOf)
  if (typeof value !== 'object' || value === null) return []
  return Object.entries(value).flatMap(([key, inner]) => [key, ...keysOf(inner)])
}

/** Isi semua jalur GET yang bisa dibuka orang ini, dengan nomor 1 sampai 12 di tempat `:id`. */
async function everythingFor(app: TestApp, person: Client): Promise<string> {
  let seen = ''
  for (const { path } of app.routes.filter(({ method }) => method === 'GET')) {
    const paths = path.includes(':id') ? Array.from({ length: 12 }, (_, i) => path.replace(':id', String(i + 1))) : [path]
    for (const one of paths) {
      const { status, body } = await person.get(one.slice('/api'.length))
      if (status === 200) seen += JSON.stringify(body)
    }
  }
  return seen
}

async function profile(person: SignedIn, affiliation: string, orcid: string | null) {
  assert.equal((await person.put('/profile', { affiliation, orcid })).status, 200)
}

/** Naskah dengan dua tinjauan selesai dan satu yang masih menunggu, sudah dimintakan revisi. */
async function reviewed(t: Parameters<typeof workshop>[0]) {
  const shop = await workshop(t)
  const { app, author, reviewers: [kirana, bayu], submit, review, assign } = shop
  const sekar = await app.signIn('sekar', 'reviewer', 'Sekar Halamanis')
  await profile(author, 'Universitas Contoh', '0000-0000-0000-1012')
  await profile(kirana, 'Institut Peninjau Satu', '0000-0000-0000-1071')
  await profile(bayu, 'Institut Peninjau Dua', '0000-0000-0000-108X')
  const id = await submit()
  const tasks = [await review(id, kirana), await review(id, bayu, { comments: 'Pisahkan hasil hari hujan dan hari cerah.' })]
  await assign(id, sekar)
  return { ...shop, id, tasks, sekar }
}

const REVIEWER_TRACES = ['kirana', 'penaloka', 'bayu', 'tintamas', 'sekar', 'halamanis', 'institut peninjau', '1071', '108x', 'rahasia untuk editor']
const AUTHOR_TRACES = ['rimba', 'kertasari', 'universitas contoh', '0000-0000-0000-1012']

const hidden = (seen: string, traces: string[]) => assert.deepEqual(traces.filter((trace) => seen.toLowerCase().includes(trace)), [])

test('penulis tidak melihat jejak peninjau di jalur mana pun, sebelum dan sesudah keputusan', async (t) => {
  const { app, author, id, decide } = await reviewed(t)
  const before = await author.get(`/manuscripts/${id}`)
  assert.equal(before.body.status, 'in_review')
  assert.deepEqual([before.body.reviews, before.body.decisions], [[], []], 'catatan peninjau baru terlihat setelah keputusan')
  hidden(await everythingFor(app, author), REVIEWER_TRACES)

  await decide(id, 'revise')
  const { body } = await author.get(`/manuscripts/${id}`)
  assert.deepEqual(body.reviews, [
    { version: 1, label: 'Peninjau 1', comments: ANSWER.comments },
    { version: 1, label: 'Peninjau 2', comments: 'Pisahkan hasil hari hujan dan hari cerah.' },
  ])
  assert.deepEqual(Object.keys(body.decisions[0]).sort(), ['created_at', 'decision', 'letter', 'version'])
  hidden(await everythingFor(app, author), REVIEWER_TRACES)
  const { authors: _own, ...rest } = body
  assert.deepEqual(keysOf(rest).filter((key) => TELLING.test(key)), [])
})

test('peninjau tidak melihat jejak penulis di jalur mana pun', async (t) => {
  const { app, author, reviewers: [kirana], sekar, tasks, id, journal, decide } = await reviewed(t)
  for (const person of [kirana, sekar]) hidden(await everythingFor(app, person), AUTHOR_TRACES)
  const { body } = await kirana.get(`/reviews/${tasks[0]}`)
  assert.deepEqual(Object.keys(body).sort(), [
    'abstract', 'answer', 'body', 'due_at', 'id', 'journal', 'keywords', 'reply', 'status', 'title', 'version',
  ])
  assert.deepEqual(body.answer, ANSWER, 'peninjau masih bisa membaca tinjauannya sendiri')

  // Setelah revisi, yang dibaca peninjau tetap versi yang ditugaskan kepadanya.
  await decide(id, 'revise')
  const reply = 'Kedalaman sensor sudah dijelaskan di bagian metode.'
  await author.put(`/manuscripts/${id}`, draftOf(journal, { title: 'Judul baru yang belum boleh terlihat', reply }))
  await author.post(`/manuscripts/${id}/submit`)
  const seen = await everythingFor(app, kirana)
  hidden(seen, [...AUTHOR_TRACES, 'judul baru', 'kedalaman sensor sudah'])
})

test('peninjau tidak bisa membuka tugas orang lain atau naskahnya langsung', async (t) => {
  const { reviewers: [kirana, bayu], sekar, tasks, id } = await reviewed(t)
  assert.equal((await bayu.get(`/reviews/${tasks[0]}`)).status, 404)
  assert.equal((await sekar.post(`/reviews/${tasks[0]}`, ANSWER)).status, 404)
  assert.equal((await sekar.post(`/reviews/${tasks[0]}/decline`, { reason: 'sibuk' })).status, 404)
  assert.equal((await kirana.get(`/manuscripts/${id}`)).status, 404)
  assert.equal((await kirana.get(`/editor/manuscripts/${id}`)).status, 403)
})

test('editor yang menulis naskah tidak bisa mengetahui peninjaunya', async (t) => {
  const { app, editor, reviewers: [kirana, bayu], submit, assign, journal } = await workshop(t)
  const jagat = await app.signIn('jagat', 'editor', 'Jagat Pustakala')
  const own = await submit({ authors: [{ name: 'Jagat Pustakala', affiliation: 'Universitas Contoh', orcid: null }] }, jagat)
  const task = await assign(own, kirana)
  await kirana.post(`/reviews/${task}`, ANSWER)
  await assign(own, bayu)

  assert.deepEqual((await jagat.get('/editor/manuscripts')).body, [])
  for (const [method, path, body] of [
    ['GET', `/editor/manuscripts/${own}`], ['GET', `/editor/manuscripts/${own}/reviewers`],
    ['POST', `/editor/manuscripts/${own}/reviews`, { reviewer_id: kirana.user.id, days: 5 }],
    ['POST', `/editor/manuscripts/${own}/decision`, { decision: 'accept', letter: LETTER }],
    ['POST', `/editor/manuscripts/${own}/publish`, { issue_id: 1, first_page: 1, last_page: 2 }],
    ['DELETE', `/editor/reviews/${task}`],
  ] as const) assert.equal((await jagat.call(method, path, body)).status, 404, `${method} ${path}`)

  // Beban kerja pun tidak boleh membocorkannya: Bayu punya satu tugas, tetapi itu naskah Jagat sendiri.
  const other = await submit({ title: 'Papan tinggi air sungai yang dibaca warga' })
  const load = async (person: Client) => (await person.get(`/editor/manuscripts/${other}/reviewers`)).body.map(
    ({ name, active }: { name: string; active: number }) => [name, active])
  assert.deepEqual(await load(jagat), [['Bayu Tintamas', 0], ['Kirana Penaloka', 0]])
  assert.deepEqual(await load(editor), [['Bayu Tintamas', 1], ['Kirana Penaloka', 0]])
  assert.equal((await jagat.get(`/editor/manuscripts/${other}`)).status, 200)

  // Rekan penulis yang menjadi editor juga tidak boleh menanganinya, walau bukan ia yang mengirim.
  const shared = await submit({ title: 'Bayangan pohon di trotoar kota karangan', authors: [...draftOf(journal).authors, { name: 'Prof. Dr. Jagat Pustakala, M.Contoh', affiliation: 'x', orcid: null }] })
  assert.equal((await jagat.get(`/editor/manuscripts/${shared}`)).status, 404)
  assert.equal((await editor.get(`/editor/manuscripts/${shared}`)).status, 200)
})

test('catatan audit tidak menyebut siapa yang meninjau', async (t) => {
  const { app, id, reviewers: [kirana], tasks, decide } = await reviewed(t)
  await decide(id, 'reject')
  const admin = await app.signIn('kepala', 'admin')
  const { body } = await admin.get('/manage/audit?limit=500')
  assert.ok(body.some(({ action }: { action: string }) => action === 'tugaskan peninjau'))
  const about = body.filter(({ action }: { action: string }) => !['masuk', 'daftar'].includes(action))
  hidden(JSON.stringify(about), REVIEWER_TRACES)
  assert.equal((await admin.get(`/reviews/${tasks[0]}`)).status, 403)
  assert.ok(kirana.user.id)
})

test('tidak ada yang bisa meninjau naskahnya sendiri', async (t) => {
  const { app, editor, submit, journal } = await workshop(t)
  const { authors } = draftOf(journal)
  const sekar = await app.signIn('sekar', 'reviewer', 'Sekar Halamanis')
  const namesake = await app.signIn('sama', 'reviewer', 'dr. RIMBA   Kertasari, M.Contoh')
  const byNumber = await app.signIn('nomor', 'reviewer', 'Nama Lain')
  await profile(byNumber, 'Universitas  contoh', '0000-0000-0000-1012')

  const conflicts = async (id: number) => {
    const { body } = await editor.get(`/editor/manuscripts/${id}/reviewers`)
    for (const { id: reviewer, conflict } of body) {
      const answer = await editor.post(`/editor/manuscripts/${id}/reviews`, { reviewer_id: reviewer, days: 7 })
      assert.equal(answer.status, conflict ? 409 : 200)
      if (conflict) assert.match(answer.body.detail, /konflik kepentingan/)
    }
    return Object.fromEntries(body.map(({ name, conflict }: { name: string; conflict: string | null }) => [name, conflict]))
  }

  const mine = await conflicts(await submit({}, sekar))
  assert.match(mine['Sekar Halamanis'], /mengirim naskahnya/)
  assert.match(mine[namesake.user.name], /namanya sama/)
  assert.match(mine['Nama Lain'], /ORCID/)
  assert.equal(mine['Kirana Penaloka'], null)

  const listed = await conflicts(await submit({ title: 'Suhu trotoar yang teduh pada siang hari', authors: [...authors, { name: 'Sekar Halamanis', affiliation: 'x', orcid: null }] }))
  assert.match(listed['Sekar Halamanis'], /namanya sama/)
})

test('konflik yang baru ketahuan setelah ditugaskan menutup naskahnya', async (t) => {
  const { reviewers: [kirana], submit, assign } = await workshop(t)
  const task = await assign(await submit(), kirana)
  assert.equal((await kirana.get(`/reviews/${task}`)).status, 200)
  await profile(kirana, 'Institut', '0000-0000-0000-1012')
  assert.equal((await kirana.get(`/reviews/${task}`)).status, 404)
  assert.equal((await kirana.post(`/reviews/${task}`, ANSWER)).status, 404)
})

test('identitas yang tertulis di teks ditolak', async (t) => {
  const { app, author, editor, reviewers: [kirana], journal, submit, assign, decide } = await workshop(t)
  const { body: text } = draftOf(journal)
  const attempts = [
    { title: 'Kebun atap milik Rimba Kertasari di kota' }, { body: `${text}\n\nTerima kasih kepada rimba-kertasari.` },
    { abstract: `${draftOf(journal).abstract} Kontak: rimba@contoh.example.` }, { keywords: ['kebun', 'atap', 'Rimba Kertasari'] },
    { body: `${text} https://orcid.org/0000-0000-0000-1012` },
  ]
  const { body: { id } } = await author.post('/manuscripts', draftOf(journal))
  for (const change of attempts) {
    await author.put(`/manuscripts/${id}`, draftOf(journal, change))
    const answer = await author.post(`/manuscripts/${id}/submit`)
    assert.equal(answer.status, 409, JSON.stringify(change))
    assert.match(answer.body.detail, /supaya peninjau tidak mengenali/)
  }

  await profile(kirana, '', '0000-0000-0000-1071')
  const sent = await submit()
  const task = await assign(sent, kirana)
  for (const comments of ['Salam hangat dari Kirana Penaloka, peninjau Anda.', 'Lihat 0000-0000-0000-1071 untuk karya saya.', 'Hubungi saya di aku@contoh.example ya.']) {
    assert.equal((await kirana.post(`/reviews/${task}`, { ...ANSWER, comments })).status, 409, comments)
  }
  assert.equal((await kirana.post(`/reviews/${task}`, ANSWER)).status, 204)
  assert.equal((await decide(sent, 'reject', 'Menurut kirana penaloka, naskah ini belum siap.')).status, 409)
  assert.equal((await editor.get<EditorManuscript>(`/editor/manuscripts/${sent}`)).body.status, 'in_review')

  // Tanggapan atas tinjauan juga dibaca peninjau.
  await decide(sent, 'revise')
  await author.put(`/manuscripts/${sent}`, draftOf(journal, { reply: 'Hormat saya, Rimba Kertasari dan kawan-kawan.' }))
  assert.equal((await author.post(`/manuscripts/${sent}/submit`)).status, 409)
  assert.ok(app)
})

test('peninjau yang menolak tidak bisa membuka naskahnya lagi, dan alasannya hanya untuk editor', async (t) => {
  const { author, editor, reviewers: [kirana], submit, assign } = await workshop(t)
  const id = await submit()
  const task = await assign(id, kirana)
  assert.equal((await kirana.post(`/reviews/${task}/decline`, { reason: 'Saya mengenal kelompok ini.' })).status, 204)
  assert.equal((await kirana.get(`/reviews/${task}`)).status, 404)
  const { body } = await editor.get<EditorManuscript>(`/editor/manuscripts/${id}`)
  assert.deepEqual([body.assignments[0]!.status, body.assignments[0]!.reason], ['declined', 'Saya mengenal kelompok ini.'])
  assert.ok(!JSON.stringify((await author.get(`/manuscripts/${id}`)).body).includes('mengenal'))
})

test('waktu perubahan yang dilihat penulis tidak bergerak saat tinjauan masuk', async (t) => {
  const { app, author, reviewers: [kirana, bayu], submit, assign, review } = await workshop(t)
  const id = await submit()
  await assign(id, kirana)
  app.db.run('UPDATE manuscripts SET updated_at = 1000 WHERE id = ?', id)
  const { body: before } = await author.get(`/manuscripts/${id}`)
  await review(id, bayu)
  assert.deepEqual((await author.get(`/manuscripts/${id}`)).body, before)
})

test('akun yang dihapus: naskahnya ikut hilang, tetapi tinjauan yang selesai tetap ada tanpa nama', async (t) => {
  const { author, editor, reviewers: [kirana], submit, review } = await workshop(t)
  const id = await submit()
  await review(id, kirana)
  await kirana.post('/auth/remove', { password: 'kata-sandi-uji' })
  const { body } = await editor.get<EditorManuscript>(`/editor/manuscripts/${id}`)
  assert.deepEqual([body.assignments[0]!.reviewer, body.assignments[0]!.answer?.comments], [null, ANSWER.comments])
  await author.post('/auth/remove', { password: 'kata-sandi-uji' })
  assert.equal((await editor.get(`/editor/manuscripts/${id}`)).status, 404)
})
