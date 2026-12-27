/** Isi basis data dengan jurnal, artikel, dan naskah karangan. Kata sandi akunnya acak dan ditampilkan sekali. */
import { randomBytes } from 'node:crypto'
import { openDatabase } from './app.ts'
import { createUser, findByUsername, updateUser } from './base/accounts.ts'
import { addIssue, addJournal } from './catalog/journals.ts'
import { ISSUES, MANUSCRIPTS, sampleContent, type Sample } from './demo/articles.ts'
import { ACCOUNTS, JOURNALS, PEOPLE, type PersonKey } from './demo/people.ts'
import * as author from './manuscripts/author.ts'
import { assign, decide } from './manuscripts/editor.ts'
import { addArticle, publish } from './manuscripts/publish.ts'
import { sendReview } from './manuscripts/reviewer.ts'
import { loadSettings } from './settings.ts'

const DAY = 86_400_000

const db = openDatabase(loadSettings().databasePath)
if (db.get('SELECT 1 FROM journals') || ACCOUNTS.some(({ username }) => findByUsername(db, username))) {
  console.error('Data contoh hanya bisa diisikan ke basis data yang belum punya jurnal.')
  process.exit(1)
}

const users = {} as Record<PersonKey, number>
const passwords: [string, string, string][] = []
for (const { username, person, role } of ACCOUNTS) {
  const { name, affiliation, orcid } = PEOPLE[person]
  const password = randomBytes(12).toString('base64url')
  const { id } = await createUser(db, username, name, password)
  updateUser(db, id, role, true)
  db.run('INSERT INTO profiles VALUES (?, ?, ?)', id, affiliation, orcid)
  users[person] = id
  passwords.push([username, password, role])
}

const journals = new Map(JOURNALS.map(({ code, ...input }) => [code, addJournal(db, code, input).id]))
for (const { journal, volume, number, year, month, title, articles } of ISSUES) {
  const issue = addIssue(db, { journal_id: journals.get(journal)!, volume, number, year, title })
  for (const [i, sample] of articles.entries()) {
    const work = { manuscript_id: null, ...sampleContent(sample), authors: sample.authors.map((key) => PEOPLE[key]) }
    addArticle(db, work, { issue_id: issue.id, first_page: i * 10 + 1, last_page: i * 10 + 7 + (i % 3) }, Date.UTC(year, month - 1, 5 + i))
  }
}

/** Naskah dijalankan lewat fungsi yang sama dengan aplikasinya, jadi aturan alurnya ikut berlaku di sini. */
function draft(sample: Sample, journal: string): { id: number; owner: number } {
  const owner = users[sample.authors[0]!]
  const authors = sample.authors.map((key) => PEOPLE[key])
  return { id: author.createDraft(db, owner, { ...sampleContent(sample), journal_id: journals.get(journal)!, authors }), owner }
}

function sent(sample: Sample, journal: string): { id: number; owner: number } {
  const created = draft(sample, journal)
  author.submit(db, created.owner, created.id)
  return created
}

function review(id: number, reviewer: PersonKey, recommendation: 'accept' | 'revise', comments: string): void {
  assign(db, users.lintang, id, users[reviewer], 21)
  const { task } = db.get<{ task: number }>('SELECT max(id) AS task FROM reviews WHERE reviewer_id = ?', users[reviewer])!
  sendReview(db, users[reviewer], task, {
    recommendation, comments, originality: 4, method: recommendation === 'accept' ? 4 : 3, clarity: 4,
    private_comments: 'Tidak ada kekhawatiran lain.',
  })
}

draft(MANUSCRIPTS.garden, 'jkl')
sent(MANUSCRIPTS.archive, 'jki')
sent(MANUSCRIPTS.quiz, 'jkp')

const river = sent(MANUSCRIPTS.river, 'jkl')
review(river.id, 'sekar', 'revise', 'Jelaskan cara warga bergiliran membaca papan pada malam hari, dan siapa yang menggantikan bila ada yang berhalangan.')
assign(db, users.lintang, river.id, users.kirana, 14)
db.run("UPDATE reviews SET due_at = ? WHERE status = 'waiting'", Date.now() - 2 * DAY)

const bus = sent(MANUSCRIPTS.bus, 'jki')
review(bus.id, 'bayu', 'accept', 'Cara mencatatnya sederhana dan mudah ditiru. Tambahkan contoh hari ketika perkiraannya paling meleset.')
review(bus.id, 'kirana', 'revise', 'Bagian hasil perlu memisahkan hari hujan dan hari cerah, karena simpulannya bergantung pada keduanya.')
decide(db, users.lintang, bus.id, 'revise', 'Naskah ini menarik dan hampir siap. Mohon pisahkan hasil menurut cuaca dan tambahkan satu contoh kegagalan perkiraan.')

const novel = sent(MANUSCRIPTS.novel, 'jkp')
review(novel.id, 'kirana', 'accept', 'Rancangan kelasnya jelas. Judul bab novelnya sebaiknya disebutkan supaya guru lain bisa mengulangi.')
review(novel.id, 'bayu', 'accept', 'Ukuran pertanyaan sumber dijelaskan dengan baik. Tidak ada perbaikan besar.')
decide(db, users.lintang, novel.id, 'accept', 'Selamat, naskah ini diterima. Kedua tinjauan menyarankan penerbitan tanpa perbaikan besar.')
const next = addIssue(db, { journal_id: journals.get('jkp')!, volume: 3, number: 1, year: 2026, title: '' })
publish(db, users.lintang, novel.id, { issue_id: next.id, first_page: 1, last_page: 8 })
db.close()

console.log('Akun contoh. Kata sandinya hanya ditampilkan sekali:\n')
for (const [username, password, role] of passwords) console.log(username.padEnd(14), password, '', role)
