/** Memindahkan naskah yang diterima ke arsip umum. */
import type { Author } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'
import { personKey } from '../text.ts'
import { openAsEditor } from './editor.ts'
import { submittedVersions } from './store.ts'
import { move } from './workflow.ts'

export interface Work {
  manuscript_id: number | null
  title: string
  abstract: string
  keywords: string[]
  body: string
  authors: Author[]
}

export interface Place {
  issue_id: number
  first_page: number
  last_page: number
}

/**
 * Halaman penulis disatukan menurut ORCID. Tanpa ORCID, nama dan lembaganya harus sama persis, supaya dua orang
 * yang kebetulan bernama sama tidak tercampur.
 */
function findOrAddPerson(db: Database, { name, affiliation, orcid }: Author): number {
  const known = orcid
    ? db.get<{ id: number }>('SELECT id FROM people WHERE orcid = ?', orcid)
    : db.get<{ id: number }>('SELECT id FROM people WHERE orcid IS NULL AND key = ? AND affiliation = ?', personKey(name), affiliation)
  return known?.id ?? db.insert(
    'INSERT INTO people (key, name, affiliation, orcid) VALUES (?, ?, ?, ?)', personKey(name), name, affiliation, orcid,
  )
}

/** Dipanggil di dalam transaksi. */
export function addArticle(db: Database, work: Work, place: Place, publishedAt: number): number {
  if (place.last_page < place.first_page) throw new HttpError(422, 'Halaman akhir harus sesudah halaman awal.')
  const issue = db.get<{ year: number; code: string; journal_id: number }>(
    'SELECT i.year, j.code, i.journal_id FROM issues i JOIN journals j ON j.id = i.journal_id WHERE i.id = ?', place.issue_id,
  )!
  const clash = db.get<{ title: string }>(
    'SELECT title FROM articles WHERE issue_id = ? AND first_page <= ? AND last_page >= ?', place.issue_id, place.last_page, place.first_page,
  )
  if (clash) throw new HttpError(409, `Halamannya bertabrakan dengan "${clash.title}".`)
  const { total } = db.get<{ total: number }>(
    'SELECT count(*) AS total FROM articles a JOIN issues i ON i.id = a.issue_id WHERE i.journal_id = ? AND i.year = ?', issue.journal_id, issue.year,
  )!
  const id = db.insert(
    `INSERT INTO articles (manuscript_id, issue_id, local_id, title, abstract, keywords, body, first_page, last_page, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    work.manuscript_id, place.issue_id, `unical:${issue.code}.${issue.year}.${String(total + 1).padStart(4, '0')}`,
    work.title, work.abstract, JSON.stringify(work.keywords), work.body, place.first_page, place.last_page, publishedAt,
  )
  for (const [position, author] of work.authors.entries()) {
    db.run('INSERT INTO article_authors VALUES (?, ?, ?, ?, ?)', id, position, findOrAddPerson(db, author), author.name, author.affiliation)
  }
  return id
}

export function publish(db: Database, editorId: number, id: number, place: Place): number {
  return db.transaction(() => {
    const { manuscript, now } = openAsEditor(db, editorId, id)
    move(db, id, 'publish', 'editor', now)
    if (!db.get('SELECT 1 FROM issues WHERE id = ? AND journal_id = ?', place.issue_id, manuscript.journal_id)) {
      throw new HttpError(422, 'Nomor itu bukan milik jurnal yang dituju naskah ini.')
    }
    const { title, abstract, keywords, body } = submittedVersions(manuscript).at(-1)!
    return addArticle(db, { manuscript_id: id, title, abstract, keywords, body, authors: manuscript.authors }, place, Date.now())
  })
}
