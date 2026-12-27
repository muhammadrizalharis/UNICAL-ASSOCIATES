/** Aturan perpindahan status, langsung ke fungsinya lalu lewat API. */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { STATUS, type Action, type AuthorManuscript, type EditorManuscript, type Status } from '../../shared/api.ts'
import { allowed, next, RULES, type Actor } from '../src/manuscripts/workflow.ts'
import { ANSWER, draftOf, LETTER, workshop } from './help.ts'

const statuses = Object.keys(STATUS) as Status[]
const actions = Object.keys(RULES) as Action[]
const enough = { reviews: 2, conflict: null }

test('hanya perpindahan di tabel ini yang diperbolehkan', () => {
  const possible = statuses.flatMap((status) => actions.flatMap((action) => {
    try {
      return [`${status} ${action} ${next(action, RULES[action].by, { status, ...enough })}`]
    } catch {
      return []
    }
  }))
  assert.deepEqual(possible.sort(), [
    'accepted publish published', 'accepted withdraw withdrawn', 'draft submit submitted',
    'in_review accept accepted', 'in_review assign in_review', 'in_review cancel_review in_review', 'in_review decline in_review',
    'in_review reject rejected', 'in_review review in_review', 'in_review revise revision', 'in_review withdraw withdrawn',
    'revision submit submitted', 'revision withdraw withdrawn',
    'submitted accept accepted', 'submitted assign in_review', 'submitted reject rejected', 'submitted revise revision', 'submitted withdraw withdrawn',
  ])
})

test('status akhir tidak punya jalan keluar', () => {
  for (const status of ['published', 'rejected', 'withdrawn'] as const) {
    for (const actor of ['author', 'editor', 'reviewer'] as const) assert.deepEqual(allowed(actor, { status, ...enough }), [])
  }
})

test('tindakan orang lain, konflik kepentingan, dan tinjauan yang kurang ditolak', () => {
  for (const action of actions) {
    const { by, from, reviews = 0 } = RULES[action]
    const now = { status: from[0]!, ...enough }
    for (const actor of (['author', 'editor', 'reviewer'] as Actor[]).filter((one) => one !== by)) {
      assert.throws(() => next(action, actor, now), { status: 403 }, `${actor} ${action}`)
    }
    if (by !== 'author') {
      assert.throws(() => next(action, by, { ...now, conflict: 'ia penulisnya' }), /konflik kepentingan: ia penulisnya/)
      assert.ok(!allowed(by, { ...now, conflict: 'ia penulisnya' }).includes(action))
    }
    if (reviews) assert.throws(() => next(action, by, { ...now, reviews: reviews - 1 }), /tinjauan selesai/)
  }
})

test('kolom status hanya diubah di workflow.ts, dan dokumentasinya sesuai', () => {
  const folder = new URL('../src/', import.meta.url)
  const writers = readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.ts') && /UPDATE manuscripts SET[^']*status/.test(readFileSync(new URL(name, folder), 'utf8')))
  assert.deepEqual(writers, ['manuscripts/workflow.ts'])

  const guide = readFileSync(new URL('../../docs/ALUR-NASKAH.md', import.meta.url), 'utf8')
  for (const action of actions) {
    for (const from of RULES[action].from) {
      const arrow = new RegExp(`${from} --> ${RULES[action].to}: ${action}\\b`)
      if (from !== RULES[action].to) assert.match(guide, arrow)
    }
  }
})

test('dari konsep sampai terbit, dengan satu kali revisi', async (t) => {
  const { app, issue, author, editor, reviewers: [kirana, bayu], submit, review, decide } = await workshop(t)
  const id = await submit()
  assert.equal((await decide(id, 'accept')).status, 409)
  assert.equal((await decide(id, 'revise')).status, 409)
  await review(id, kirana)
  assert.match((await decide(id, 'accept')).body.detail, /2 tinjauan selesai. Sekarang ada 1/)
  await review(id, bayu, { recommendation: 'revise' })
  const decided = await decide(id, 'revise')
  assert.equal(decided.body.status, 'revision')
  assert.equal(decided.body.versions.length, 1, 'editor belum melihat salinan kerja revisi')

  const { body: open } = await author.get<AuthorManuscript>(`/manuscripts/${id}`)
  assert.deepEqual([open.status, open.version, open.versions[1]!.submitted_at], ['revision', 2, null])
  assert.deepEqual(open.actions, ['submit', 'withdraw'])
  assert.deepEqual(open.reviews.map(({ label }) => label), ['Peninjau 1', 'Peninjau 2'])

  const revised = draftOf(open.journal_id, { title: 'Penyiraman kebun atap menurut kelembapan di dua kedalaman' })
  assert.equal((await author.put(`/manuscripts/${id}`, revised)).status, 200)
  assert.match((await author.post(`/manuscripts/${id}/submit`)).body.detail, /tanggapan/)
  await author.put(`/manuscripts/${id}`, { ...revised, reply: 'Cara memilih kedalaman sensor sudah dijelaskan.' })
  assert.equal((await author.post(`/manuscripts/${id}/submit`)).body.status, 'submitted')

  // Dua tinjauan dari versi pertama sudah cukup, jadi editor boleh langsung menerima revisinya.
  const accepted = await decide(id, 'accept')
  assert.deepEqual([accepted.body.status, accepted.body.versions.length, accepted.body.actions], ['accepted', 2, ['publish']])

  const place = { issue_id: issue, first_page: 1, last_page: 9 }
  assert.equal((await editor.post(`/editor/manuscripts/${id}/publish`, { ...place, last_page: 0 })).status, 422)
  assert.equal((await editor.post(`/editor/manuscripts/${id}/publish`, { ...place, first_page: 12 })).status, 422)
  assert.equal((await editor.post(`/editor/manuscripts/${id}/publish`, { ...place, issue_id: 99 })).status, 422)
  const published = await editor.post(`/editor/manuscripts/${id}/publish`, place)
  assert.equal(published.status, 200)
  const { body: article } = await app.guest().get(`/articles/${published.body.article_id}`)
  assert.deepEqual([article.title, article.local_id], [revised.title, 'unical:juk.2025.0001'])
  assert.equal((await author.get(`/manuscripts/${id}`)).body.article_id, article.id)
  assert.equal((await editor.post(`/editor/manuscripts/${id}/publish`, place)).status, 409)
})

test('versi yang sudah dikirim tidak bisa diubah, dan penulisnya terkunci', async (t) => {
  const { author, reviewers: [kirana], journal, submit, review, decide } = await workshop(t)
  const id = await submit()
  assert.equal((await author.put(`/manuscripts/${id}`, draftOf(journal))).status, 409)
  assert.equal((await author.post(`/manuscripts/${id}/submit`)).status, 409)
  assert.equal((await author.remove(`/manuscripts/${id}`)).status, 409)
  await review(id, kirana)
  await decide(id, 'revise')
  const extra = [...draftOf(journal).authors, { name: 'Kirana Penaloka', affiliation: 'Institut Karangan', orcid: null }]
  assert.match((await author.put(`/manuscripts/${id}`, draftOf(journal, { authors: extra }))).body.detail, /daftar penulis/)
})

test('menarik naskah membatalkan tugas tinjauan dan membuang salinan kerja', async (t) => {
  const { author, editor, reviewers: [kirana, bayu], submit, assign, review, decide } = await workshop(t)
  const id = await submit()
  const task = await assign(id, kirana)
  assert.equal((await author.post(`/manuscripts/${id}/withdraw`)).body.status, 'withdrawn')
  assert.equal((await kirana.get(`/reviews/${task}`)).status, 404)
  assert.equal((await kirana.post(`/reviews/${task}`, ANSWER)).status, 404)
  assert.equal((await kirana.get('/reviews')).body[0].status, 'cancelled')
  assert.equal((await decide(id, 'reject')).status, 409)

  const second = await submit({ title: 'Penyiraman kebun samping memakai air tampungan' })
  await review(second, bayu)
  await decide(second, 'revise')
  assert.equal((await author.post(`/manuscripts/${second}/withdraw`)).body.versions.length, 1)
  assert.equal((await editor.get(`/editor/manuscripts/${second}`)).body.status, 'withdrawn')
})

test('keputusan menutup tugas yang masih menunggu', async (t) => {
  const { reviewers: [kirana, bayu], submit, assign, review, decide } = await workshop(t)
  const id = await submit()
  await review(id, kirana)
  const waiting = await assign(id, bayu)
  const { body } = await decide(id, 'reject')
  assert.deepEqual(body.assignments.map(({ status }: { status: string }) => status), ['done', 'cancelled'])
  assert.equal((await bayu.get(`/reviews/${waiting}`)).status, 404)
})

test('peninjau tidak bisa ditugaskan dua kali untuk versi yang sama, tetapi bisa dibatalkan', async (t) => {
  const { app, author, editor, reviewers: [kirana, bayu], submit, assign, review } = await workshop(t)
  const id = await submit()
  const task = await assign(id, kirana)
  const again = (reviewer: number) => editor.post(`/editor/manuscripts/${id}/reviews`, { reviewer_id: reviewer, days: 14 })
  assert.equal((await again(kirana.user.id)).status, 409)
  for (const stranger of [author.user.id, editor.user.id, 999]) assert.equal((await again(stranger)).status, 404)
  const { body } = await editor.remove<EditorManuscript>(`/editor/reviews/${task}`)
  assert.equal(body.assignments[0]!.status, 'cancelled')
  assert.equal((await editor.remove(`/editor/reviews/${task}`)).status, 409)
  assert.equal((await kirana.get(`/reviews/${task}`)).status, 404)

  const done = await review(id, bayu)
  assert.equal((await bayu.post(`/reviews/${done}`, ANSWER)).status, 409)
  assert.equal((await editor.remove(`/editor/reviews/${done}`)).status, 409)
  assert.equal((await editor.remove('/editor/reviews/999')).status, 404)
  app.db.run('UPDATE users SET active = 0 WHERE id = ?', kirana.user.id)
  assert.equal((await again(kirana.user.id)).status, 404)
})

test('konsep hanya terlihat oleh penulisnya, dan jumlahnya dibatasi', async (t) => {
  const { author, editor, journal } = await workshop(t)
  const { body } = await author.post('/manuscripts', draftOf(journal))
  assert.equal((await editor.get(`/editor/manuscripts/${body.id}`)).status, 404)
  assert.deepEqual((await editor.get('/editor/manuscripts')).body, [])
  assert.equal((await editor.post(`/editor/manuscripts/${body.id}/decision`, { decision: 'reject', letter: LETTER })).status, 404)
  assert.equal((await author.remove(`/manuscripts/${body.id}`)).status, 204)
  assert.equal((await author.get(`/manuscripts/${body.id}`)).status, 404)
  assert.equal((await author.post('/manuscripts', draftOf(99))).status, 422)
  const answers = []
  for (let i = 0; i < 21; i++) answers.push((await author.post('/manuscripts', draftOf(journal))).status)
  assert.deepEqual([answers.slice(0, 20).every((status) => status === 201), answers[20]], [true, 409])
})
