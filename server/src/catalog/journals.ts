/** Jurnal dan nomor terbitannya. */
import type { Issue, IssueDetail, Journal } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'
import { articlesOf } from './articles.ts'

const JOURNAL = `
  SELECT j.id, j.code, j.name, j.abbreviation, j.issn, j.scope,
    (SELECT count(*) FROM articles a JOIN issues i ON i.id = a.issue_id WHERE i.journal_id = j.id) AS articles
  FROM journals j`

const ISSUE = `
  SELECT i.id, i.journal_id, i.volume, i.number, i.year, i.title,
    (SELECT count(*) FROM articles a WHERE a.issue_id = i.id) AS articles
  FROM issues i`

export const listJournals = (db: Database): Journal[] => db.all(`${JOURNAL} ORDER BY j.name`)

export function findJournal(db: Database, id: number): Journal {
  const journal = db.get<Journal>(`${JOURNAL} WHERE j.id = ?`, id)
  if (!journal) throw new HttpError(404, 'Jurnal tidak ditemukan.')
  return journal
}

export const issuesOf = (db: Database, journalId: number): Issue[] =>
  db.all(`${ISSUE} WHERE i.journal_id = ? ORDER BY i.volume DESC, i.number DESC`, journalId)

export function findIssue(db: Database, id: number): IssueDetail {
  const issue = db.get<Issue & { journal: string }>(
    `SELECT x.*, j.name AS journal FROM (${ISSUE}) x JOIN journals j ON j.id = x.journal_id WHERE x.id = ?`, id,
  )
  if (!issue) throw new HttpError(404, 'Nomor terbitan tidak ditemukan.')
  const ids = db.all<{ id: number }>('SELECT id FROM articles WHERE issue_id = ? ORDER BY first_page', id)
  return { ...issue, contents: articlesOf(db, ids.map((row) => row.id)) }
}

export interface JournalInput {
  name: string
  abbreviation: string
  issn: string | null
  scope: string
}

function requireUnique(db: Database, { name, issn }: JournalInput, except = 0): void {
  if (db.get('SELECT 1 FROM journals WHERE name = ? AND id <> ?', name, except)) throw new HttpError(409, 'Nama jurnal itu sudah dipakai.')
  if (issn && db.get('SELECT 1 FROM journals WHERE issn = ? AND id <> ?', issn, except)) throw new HttpError(409, 'ISSN itu sudah dipakai jurnal lain.')
}

export function addJournal(db: Database, code: string, input: JournalInput): Journal {
  if (db.get('SELECT 1 FROM journals WHERE code = ?', code)) throw new HttpError(409, 'Kode jurnal itu sudah dipakai.')
  requireUnique(db, input)
  const id = db.insert(
    'INSERT INTO journals (code, name, abbreviation, issn, scope) VALUES (?, ?, ?, ?, ?)',
    code, input.name, input.abbreviation, input.issn, input.scope,
  )
  return findJournal(db, id)
}

/** Kodenya tidak ikut berubah, karena sudah tertulis di ID lokal artikel yang terbit. */
export function updateJournal(db: Database, id: number, input: JournalInput): Journal {
  findJournal(db, id)
  requireUnique(db, input, id)
  db.run('UPDATE journals SET name = ?, abbreviation = ?, issn = ?, scope = ? WHERE id = ?',
    input.name, input.abbreviation, input.issn, input.scope, id)
  return findJournal(db, id)
}

export function removeJournal(db: Database, id: number): Journal {
  const journal = findJournal(db, id)
  if (db.get('SELECT 1 FROM issues WHERE journal_id = ? UNION SELECT 1 FROM manuscripts WHERE journal_id = ?', id, id)) {
    throw new HttpError(409, 'Jurnal yang sudah punya nomor terbitan atau naskah tidak bisa dihapus.')
  }
  db.run('DELETE FROM journals WHERE id = ?', id)
  return journal
}

export function addIssue(db: Database, input: Omit<Issue, 'id' | 'articles'>): Issue {
  findJournal(db, input.journal_id)
  if (db.get('SELECT 1 FROM issues WHERE journal_id = ? AND volume = ? AND number = ?', input.journal_id, input.volume, input.number)) {
    throw new HttpError(409, 'Volume dan nomor itu sudah ada di jurnal ini.')
  }
  const id = db.insert(
    'INSERT INTO issues (journal_id, volume, number, year, title) VALUES (?, ?, ?, ?, ?)',
    input.journal_id, input.volume, input.number, input.year, input.title,
  )
  return { ...input, id, articles: 0 }
}
