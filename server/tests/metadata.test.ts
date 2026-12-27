/** Pemeriksa nomor, kelengkapan, judul ganda, profil, dan data jurnal. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Finding } from '../../shared/api.ts'
import { isIssn, isOrcid, issnCheck, orcidCheck, tidyOrcid } from '../../shared/identifiers.ts'
import { checkManuscript, similarTitles } from '../src/manuscripts/check.ts'
import { oneTypoApart } from '../src/search/spelling.ts'
import { stem } from '../src/search/terms.ts'
import { personKey, similarity } from '../src/text.ts'
import { draftOf, start, workshop } from './help.ts'

test('ORCID: angka periksa', () => {
  // Contoh dari dokumentasi ORCID, milik tokoh karangan.
  assert.ok(isOrcid('0000-0002-1825-0097'))
  assert.ok(isOrcid('0000-0000-0000-108X'))
  for (const wrong of ['0000-0002-1825-0098', '0000-0002-1852-0097', '0000-0000-0000-1080', '0000000218250097', '0000-0002-1825-009x', '', 'x']) {
    assert.ok(!isOrcid(wrong), wrong)
  }
  // Angka periksanya menangkap setiap salah satu angka.
  const digits = '000000021825009'
  for (let i = 0; i < digits.length; i++) {
    const other = digits.slice(0, i) + String((Number(digits[i]) + 1) % 10) + digits.slice(i + 1)
    assert.notEqual(orcidCheck(other), orcidCheck(digits))
  }
  assert.equal(tidyOrcid(' https://orcid.org/0000-0002-1825-0097 '), '0000-0002-1825-0097')
  assert.equal(tidyOrcid('000000000000108x'), '0000-0000-0000-108X')
  assert.equal(tidyOrcid('bukan nomor'), 'bukan nomor')
})

test('ISSN: angka periksa', () => {
  // 9 × (8+7+6+5+4+3+2) = 315, sisa 7 bila dibagi 11, jadi angka periksanya 4.
  assert.equal(issnCheck('9999999'), '4')
  assert.ok(isIssn('9999-9994'))
  assert.ok(isIssn('9999-108X'))
  for (const wrong of ['9999-9993', '9999-1080', '99999994', '9999-108x', '']) assert.ok(!isIssn(wrong), wrong)
})

const messages = (findings: Finding[], level: Finding['level']) => findings.filter((one) => one.level === level).map(({ message }) => message).join('\n')

test('naskah lengkap lolos, dan yang kurang disebutkan', () => {
  const good = draftOf(1)
  assert.deepEqual(checkManuscript(good, good.authors, 1, []), [])
  const empty = checkManuscript({ title: 'Pendek', abstract: '', keywords: [], body: '', reply: '' }, [], 1, [])
  for (const about of [/Judul terlalu pendek/, /Abstrak baru 0 kata/, /3 kata kunci/, /terlalu pendek \(paling sedikit 80/, /satu penulis/]) {
    assert.match(messages(empty, 'error'), about)
  }
  const [author] = good.authors
  const problems = checkManuscript(good, [
    { ...author!, orcid: '0000-0000-0000-1013' }, { ...author!, orcid: null }, { name: '', affiliation: '', orcid: null },
  ], 1, [])
  for (const about of [/angka periksanya tidak cocok/, /tercantum dua kali/, /Penulis ke-3 belum bernama/, /Lembaga Penulis ke-3/]) assert.match(messages(problems, 'error'), about)
  assert.match(messages(problems, 'warning'), /belum mencantumkan ORCID/)
  const loud = checkManuscript({ ...good, title: good.title.toUpperCase(), body: good.body.replace('## Daftar Pustaka', ''), keywords: ['a', 'A', 'b'] }, good.authors, 1, [])
  assert.deepEqual([messages(loud, 'error'), loud.length], ['', 3])
})

test('nama satu kata hanya dicocokkan bila huruf besarnya sama', () => {
  const good = draftOf(1)
  const named = (name: string) => messages(checkManuscript({ ...good, title: 'Merawat bunga di kebun atap' }, [{ name, affiliation: 'x', orcid: null }], 1, []), 'error')
  assert.equal(named('Bunga'), '')
  const mentioned = checkManuscript({ ...good, title: 'Catatan Bunga tentang kebun atap' }, [{ name: 'Bunga', affiliation: 'x', orcid: null }], 1, [])
  assert.match(messages(mentioned, 'error'), /Bunga tertulis/)
})

test('judul ganda dan mirip', () => {
  const known = [{ title: 'Penyiraman Kebun Atap menurut Kelembapan Tanah!', source: 'sudah terbit' }, { title: 'Hal lain sama sekali', source: 'sudah terbit' }]
  const good = draftOf(1)
  assert.match(messages(checkManuscript(good, good.authors, 1, known), 'error'), /sama dengan "Penyiraman Kebun Atap/)
  const near = checkManuscript({ ...good, title: 'Penyiraman kebun atap menurut kelembapan udara' }, good.authors, 1, known)
  assert.match(messages(near, 'warning'), /mirip dengan/)
  assert.equal(similarTitles('Museum dan tiket digital', known).length, 0)
  assert.equal(similarity('Air Hujan', 'air  hujan?'), 1)
})

test('judul naskah orang lain tidak ketahuan dari pemeriksa penulis, tetapi editor melihatnya', async (t) => {
  const { app, author, editor, journal, submit } = await workshop(t)
  const secret = await submit()
  const other = await app.signIn('wening', 'user', 'Wening Lembaran')
  const authors = [{ name: 'Wening Lembaran', affiliation: 'Institut', orcid: null }]
  const { body: { id } } = await other.post('/manuscripts', draftOf(journal, { authors }))
  assert.doesNotMatch(JSON.stringify((await other.get(`/manuscripts/${id}/check`)).body), /Judulnya/)
  assert.equal((await author.get(`/manuscripts/${id}/check`)).status, 404)
  await other.post(`/manuscripts/${id}/submit`)
  assert.deepEqual((await editor.get(`/editor/manuscripts/${id}`)).body.similar.map(({ source }: { source: string }) => source), [`naskah #${secret}`])
  const again = await author.post('/manuscripts', draftOf(journal))
  assert.match((await author.post(`/manuscripts/${again.body.id}/submit`)).body.detail, /naskah Anda yang lain/)
})

test('profil: ORCID dirapikan dan diperiksa', async (t) => {
  const app = await start(t)
  const ani = await app.signIn('ani')
  assert.deepEqual((await ani.get('/profile')).body, { affiliation: '', orcid: null })
  assert.equal((await ani.put('/profile', { affiliation: 'x', orcid: '0000-0000-0000-1013' })).status, 422)
  assert.equal((await ani.put('/profile', { affiliation: ' Kampus  A ', orcid: 'https://orcid.org/0000000000001012' })).status, 200)
  assert.deepEqual((await ani.get('/profile')).body, { affiliation: 'Kampus A', orcid: '0000-0000-0000-1012' })
  await ani.put('/profile', { affiliation: '', orcid: '' })
  assert.deepEqual((await ani.get('/profile')).body, { affiliation: '', orcid: null })
})

test('jurnal dan nomor terbitan: dibuat, diubah, dan dijaga keunikannya', async (t) => {
  const app = await start(t)
  const admin = await app.signIn('kepala', 'admin')
  const editor = await app.signIn('redaktur', 'editor')
  const input = { name: 'Jurnal Uji Air', abbreviation: 'J. Uji Air', issn: '9999-9994', scope: 'Air dan sungai karangan.' }
  const { status, body: journal } = await admin.post('/manage/journals', { code: 'jua', ...input })
  assert.equal(status, 201)
  assert.equal((await admin.post('/manage/journals', { code: 'jub', ...input, name: 'Jurnal Lain' })).status, 409)
  assert.equal((await admin.post('/manage/journals', { code: 'jua', ...input, name: 'Jurnal Lain', issn: null })).status, 409)
  for (const change of [{ issn: '9999-9993' }, { code: 'J U' }, { name: 'x' }]) {
    assert.equal((await admin.post('/manage/journals', { code: 'juc', ...input, ...change })).status, 422, JSON.stringify(change))
  }
  assert.equal((await admin.put(`/manage/journals/${journal.id}`, { ...input, name: 'Jurnal Uji Sungai' })).body.name, 'Jurnal Uji Sungai')

  const issue = { journal_id: journal.id, volume: 1, number: 2, year: 2025, title: '' }
  assert.equal((await editor.post('/editor/issues', issue)).status, 201)
  assert.equal((await editor.post('/editor/issues', issue)).status, 409)
  assert.equal((await editor.post('/editor/issues', { ...issue, journal_id: 99 })).status, 404)
  assert.equal((await admin.remove(`/manage/journals/${journal.id}`)).status, 409)
  const { body: empty } = await admin.post('/manage/journals', { code: 'jud', ...input, name: 'Jurnal Kosong', issn: null })
  assert.equal((await admin.remove(`/manage/journals/${empty.id}`)).status, 204)
  assert.equal((await app.guest().get('/journals')).body.length, 1)
})

test('kata dasar, gelar, dan salah ketik satu huruf', () => {
  for (const [a, b] of [['pemetaan', 'memetakan'], ['menulis', 'tulisan'], ['pencadangan', 'mencadangkan'], ['penyaring', 'menyaring'], ['kunjungan', 'kunjungi']]) {
    assert.equal(stem(a!), stem(b!), `${a} dan ${b}`)
  }
  assert.equal(personKey('Prof. Dr. Kirana Penaloka, M.Contoh'), 'kirana penaloka')
  assert.equal(personKey('Dr'), 'dr')
  for (const [a, b, near] of [['graf', 'graff', true], ['graf', 'gra', true], ['graf', 'garf', true], ['graf', 'gref', true], ['graf', 'graf', false], ['graf', 'grup', false], ['ab', 'ba', true]] as const) {
    assert.equal(oneTypoApart(a, b), near, `${a} ${b}`)
  }
})

test('isian yang sangat panjang tidak memperlambat pemeriksa', () => {
  const good = draftOf(1)
  for (const body of ['a'.repeat(60_000), 'a@'.repeat(30_000), '#'.repeat(60_000), ' '.repeat(60_000), 'rimba '.repeat(10_000)]) {
    const started = performance.now()
    checkManuscript({ ...good, body }, good.authors, 1, [])
    assert.ok(performance.now() - started < 500, body.slice(0, 5))
  }
})
