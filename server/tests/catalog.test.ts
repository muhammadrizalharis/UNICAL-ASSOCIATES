/** Halaman umum: arsip, pencarian, statistik, unduhan, dan HTML-nya. */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { test, type TestContext } from 'node:test'
import { fileURLToPath } from 'node:url'
import type { Author, SearchResult } from '../../shared/api.ts'
import { ISSUES, sampleContent } from '../src/demo/articles.ts'
import { PEOPLE } from '../src/demo/people.ts'
import { addArticle } from '../src/manuscripts/publish.ts'
import type { Settings } from '../src/settings.ts'
import { addJournalTo, send, start, workshop, type TestApp } from './help.ts'

/** Aplikasi berisi semua artikel contoh. */
async function archive(t: TestContext, changes: Partial<Settings> = {}) {
  const app = await start(t, changes)
  const journals = new Map(['jki', 'jkp', 'jkl'].map((code) => [code, addJournalTo(app, code, `Jurnal ${code}`).journal]))
  app.db.run('DELETE FROM issues')
  for (const { journal, volume, number, year, title, articles } of ISSUES) {
    const issue = app.db.insert('INSERT INTO issues (journal_id, volume, number, year, title) VALUES (?, ?, ?, ?, ?)', journals.get(journal)!, volume, number, year, title)
    for (const [i, sample] of articles.entries()) {
      const work = { manuscript_id: null, ...sampleContent(sample), authors: sample.authors.map((key) => PEOPLE[key]) }
      addArticle(app.db, work, { issue_id: issue, first_page: i * 10 + 1, last_page: i * 10 + 8 }, Date.UTC(year, 0, i + 1))
    }
  }
  return app
}

const find = async (app: TestApp, query: Record<string, string>) =>
  (await app.guest().get<SearchResult>(`/search?${new URLSearchParams(query)}`)).body

function addPaper(app: TestApp, title: string, authors: Author[], page = 1): number {
  const { issue } = addJournalTo(app)
  return addArticle(app.db, { manuscript_id: null, title, abstract: 'Abstrak contoh.', keywords: ['uji'], body: 'Isi.', authors },
    { issue_id: issue, first_page: page, last_page: page + 4 }, Date.UTC(2025, 0, 2))
}

test('mutu pencarian: artikel yang dimaksud muncul paling atas', async (t) => {
  const app = await archive(t)
  const questions: [query: string, title: RegExp][] = [
    ['perpustakaan keliling', /Rute Perpustakaan/], ['memetakan rute', /Rute Perpustakaan/], ['salah ketik catatan rapat', /Ejaan Keliru/],
    ['pembobotan judul', /Peringkat Pencarian/], ['mencadangkan basis data', /Pencadangan/], ['kunjungan museum', /Museum/],
    ['sampah pasar', /Sampah Pasar/], ['suhu trotoar', /Bayangan Pohon/], ['pantai abrasi', /Abrasi Pantai/], ['rubrik', /Rubrik/],
    ['air hujan', /Air Hujan/], ['pengganti kata sandi', /Kunci Akses/], ['pecahan kebun', /Kebun Sekolah/], ['bm25', /Peringkat Pencarian/],
    ['membaca di sekolah dasar', /Membaca Nyaring/], ['jadwal laboratorium', /Penjadwalan Laboratorium/],
  ]
  const missed: string[] = []
  for (const [q, title] of questions) if (!title.test((await find(app, { q })).articles[0]?.title ?? '')) missed.push(q)
  assert.deepEqual(missed, [])
  assert.match((await find(app, { q: 'kirana penaloka' })).articles[0]!.authors.map(({ name }) => name).join(), /Kirana/)
  assert.match((await find(app, { q: 'perpustakaan kel' })).articles[0]!.title, /Keliling/, 'kata terakhir boleh belum selesai')
})

test('pencarian menyarankan ejaan, dan pencarian kosong menampilkan yang terbaru', async (t) => {
  const app = await archive(t)
  const typo = await find(app, { q: 'perpustakan keliling' })
  assert.equal(typo.suggestion, 'perpustakaan keliling')
  assert.equal((await find(app, { q: 'perpustakaan keliling' })).suggestion, null)
  assert.deepEqual([(await find(app, { q: 'zzzzzz' })).total, (await find(app, { q: 'yang dan di' })).total], [0, 0])
  const all = await find(app, {})
  assert.deepEqual([all.total, all.pages, all.articles.length], [17, 2, 10])
  const years = all.articles.map(({ year }) => year)
  assert.deepEqual(years, years.toSorted((a, b) => b - a))
  assert.equal((await find(app, { page: '2' })).articles.length, 7)
})

test('pencarian bisa disaring menurut penulis, kata kunci, jurnal, dan tahun', async (t) => {
  const app = await archive(t)
  const author = await find(app, { author: 'tirta' })
  assert.ok(author.total > 0 && author.articles.every(({ authors }) => authors.some(({ name }) => name === 'Tirta')))
  assert.equal((await find(app, { keyword: 'Sekolah Dasar' })).total, 2)
  const recent = await find(app, { from: '2025', to: '2025' })
  assert.deepEqual(recent.facets.year.map(({ value }) => value), ['2025'])
  const [journal] = (await find(app, {})).facets.journal
  assert.equal((await find(app, { journal: journal!.value })).total, journal!.count)
  for (const query of ['from=abc', 'page=0', 'lain=1', `q=${'x'.repeat(201)}`]) assert.equal((await app.guest().get(`/search?${query}`)).status, 422, query)
})

test('artikel, nomor, jurnal, dan penulis saling terhubung', async (t) => {
  const app = await archive(t)
  const guest = app.guest()
  const { body: article } = await guest.get('/articles/1')
  assert.deepEqual([article.local_id, article.authors.length, article.citations.apa.length], ['unical:jki.2024.0001', 2, 3])
  assert.ok((await guest.get(`/issues/${article.issue_id}`)).body.contents.some(({ id }: { id: number }) => id === 1))
  assert.ok((await guest.get(`/journals/${article.journal_id}`)).body.issues.some(({ id }: { id: number }) => id === article.issue_id))
  const { body: person } = await guest.get(`/people/${article.authors[0].id}`)
  assert.ok(person.articles.length > 1 && person.coauthors[0].articles >= 1)
  for (const path of ['articles', 'issues', 'journals', 'people']) assert.equal((await guest.get(`/${path}/999`)).status, 404)
})

test('penulis disatukan menurut ORCID, bukan hanya karena namanya sama', async (t) => {
  const app = await start(t)
  const author = (affiliation: string, orcid: string | null = null) => [{ name: 'Rimba Kertasari', affiliation, orcid }]
  addJournalTo(app)
  const add = (authors: Author[], page: number) => {
    const id = addArticle(app.db, { manuscript_id: null, title: `Artikel ${page}`, abstract: 'x', keywords: [], body: 'x', authors }, { issue_id: 1, first_page: page, last_page: page }, 0)
    return app.db.get<{ person: number }>('SELECT person_id AS person FROM article_authors WHERE article_id = ?', id)!.person
  }
  const known = add(author('Kampus A', '0000-0000-0000-1012'), 1)
  assert.equal(add(author('Kampus B', '0000-0000-0000-1012'), 2), known)
  const plain = add(author('Kampus A'), 3)
  assert.notEqual(plain, known)
  assert.equal(add(author('Kampus A'), 4), plain)
  assert.notEqual(add(author('Kampus B'), 5), plain)
  assert.throws(() => add(author('Kampus A'), 5), /bertabrakan/)
})

test('unduhan sitasi dan CSV memakai nama berkas dari server', async (t) => {
  const app = await start(t)
  addPaper(app, '=HYPERLINK("http://jahat.example")', [{ name: 'Rimba Kertasari', affiliation: 'x', orcid: null }])
  const guest = app.guest()
  const bib = await guest.get('/articles/1/citation?format=bib')
  assert.equal(bib.headers['content-disposition'], 'attachment; filename="artikel-1.bib"')
  assert.match(bib.body, /^@article\{kertasari2025hyperlink/)
  assert.match((await guest.get('/articles/1/citation?format=ris')).body, /^TY {2}- JOUR\r\n/)
  assert.equal((await guest.get('/articles/1/citation?format=exe')).status, 422)
  const csv = await guest.get('/statistics/csv')
  assert.match(String(csv.headers['content-type']), /^text\/csv/)
  assert.match(csv.body, /unical:juk.2025.0001,"'=HYPERLINK\(""http/)
})

test('statistik hanya menghitung yang sudah terbit', async (t) => {
  const { app, submit } = await workshop(t)
  await submit()
  assert.deepEqual((await app.guest().get('/statistics')).body.totals, { journals: 1, issues: 1, articles: 0, authors: 0 })
  const { body } = await (await archive(t)).guest().get('/statistics')
  assert.deepEqual([body.totals.articles, body.totals.issues], [17, 7])
  assert.equal(body.years.reduce((sum: number, { count }: { count: number }) => sum + count, 0), 17)
})

test('naskah yang belum terbit tidak muncul di halaman umum, dan peninjaunya tidak muncul sesudahnya', async (t) => {
  const { app, issue, editor, reviewers: [kirana, bayu], submit, review, decide } = await workshop(t)
  const id = await submit({ title: 'Kelembapan rahasia di kebun atap sekolah' })
  await review(id, kirana)
  await review(id, bayu)
  await decide(id, 'accept')
  assert.equal((await find(app, { q: 'kelembapan rahasia' })).total, 0)
  assert.equal((await send(app.port, { path: `/artikel/${id}` })).status, 404)
  await editor.post(`/editor/manuscripts/${id}/publish`, { issue_id: issue, first_page: 1, last_page: 5 })
  assert.equal((await find(app, { q: 'kelembapan rahasia' })).total, 1)
  assert.doesNotMatch(JSON.stringify((await app.guest().get('/articles/1')).body), /kirana|bayu|lintang|manuscript/i)
})

const TEMPLATE = '<html><head><title>x</title><!--metadata--></head><body><noscript><!--isi--></noscript></body></html>'

test('halaman artikel memuat metadata, dan judul jahat tetap menjadi teks', async (t) => {
  const assetsPath = mkdtempSync(fileURLToPath(new URL('../../node_modules/.uji-', import.meta.url)))
  t.after(() => rmSync(assetsPath, { recursive: true }))
  writeFileSync(`${assetsPath}/index.html`, TEMPLATE)
  const app = await start(t, { assetsPath, publicUrl: 'https://arsip.example' })
  addPaper(app, `$& $' </title></script><script>alert("1")</script>`, [{ name: 'Rimba "R" <Kertasari>', affiliation: 'x', orcid: null }])
  const page = await send(app.port, { path: '/artikel/1' })
  assert.equal(page.status, 200)
  assert.match(String(page.headers['content-type']), /^text\/html/)
  assert.deepEqual(page.body.match(/<script[^>]*>/g), ['<script type="application/ld+json">'])
  assert.ok(page.body.includes('<title>$&amp; $&#39; &lt;/title&gt;'))
  assert.ok(page.body.includes('<link rel="canonical" href="https://arsip.example/artikel/1">'))
  assert.ok(page.body.includes('<meta name="citation_author" content="Rimba &quot;R&quot; &lt;Kertasari&gt;">'))
  assert.match(String(page.headers['content-security-policy']), /script-src 'self'/)

  const status = async (path: string) => (await send(app.port, { path })).status
  for (const path of ['/', '/jurnal', '/jurnal/1', '/nomor/1', '/penulis/1', '/cari', '/masuk', '/naskah/baru', '/redaksi/5']) assert.equal(await status(path), 200, path)
  for (const path of ['/artikel/2', '/jurnal/9', '/tidak-ada', '/artikel/abc', '/constructor', '/index.html']) assert.equal(await status(path), 404, path)
})

test('halaman naskah tidak membedakan nomor yang ada dan yang tidak', async (t) => {
  const { app, submit } = await workshop(t)
  const id = await submit()
  for (const place of ['naskah', 'redaksi', 'tinjauan']) {
    const [real, empty] = [await send(app.port, { path: `/${place}/${id}` }), await send(app.port, { path: `/${place}/999` })]
    assert.deepEqual([real.status, real.body], [empty.status, empty.body])
  }
})
