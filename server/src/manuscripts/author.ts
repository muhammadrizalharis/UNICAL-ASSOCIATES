/** Naskah dari sisi penulis. Kueri di berkas ini tidak pernah menyebut akun peninjau. */
import type { AuthorManuscript, Draft, Finding, ManuscriptSummary } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'
import { checkManuscript, type Known } from './check.ts'
import {
  articleOf, countReviews, decisionsOf, insertVersion, loadManuscript, missing, submittedVersions, type Manuscript,
} from './store.ts'
import { allowed, move, type Situation } from './workflow.ts'

export const MAX_OPEN = 20

function openOwn(db: Database, userId: number, id: number): Manuscript {
  const manuscript = loadManuscript(db, id)
  if (manuscript.author_id !== userId) throw missing()
  return manuscript
}

const situation = (db: Database, { id, status }: Manuscript): Situation => ({ status, reviews: countReviews(db, id), conflict: null })

export function ownManuscripts(db: Database, userId: number): ManuscriptSummary[] {
  return db.all(
    `SELECT m.id, v.title, j.name AS journal, m.status, v.number AS version, m.updated_at
     FROM manuscripts m
     JOIN journals j ON j.id = m.journal_id
     JOIN versions v ON v.manuscript_id = m.id AND v.number = (SELECT max(number) FROM versions WHERE manuscript_id = m.id)
     WHERE m.author_id = ? ORDER BY m.updated_at DESC, m.id DESC`, userId,
  )
}

export function authorView(db: Database, userId: number, id: number): AuthorManuscript {
  const manuscript = openOwn(db, userId, id)
  const decisions = decisionsOf(db, id).map(({ editor: _, ...decision }) => decision)
  // Catatan untuk penulis baru terlihat setelah editor memutuskan. Yang diambil hanya isinya, tanpa siapa dan kapan.
  const reviews = db.all<{ version: number; comments: string }>(
    `SELECT v.number AS version, r.comments FROM reviews r JOIN versions v ON v.id = r.version_id
     WHERE v.manuscript_id = ? AND r.status = 'done' AND EXISTS (SELECT 1 FROM decisions d WHERE d.version_id = v.id)
     ORDER BY v.number, r.id`, id,
  )
  const { title, number } = manuscript.versions.at(-1)!
  return {
    id,
    title,
    journal: manuscript.journal,
    journal_id: manuscript.journal_id,
    status: manuscript.status,
    version: number,
    updated_at: manuscript.updated_at,
    authors: manuscript.authors,
    versions: manuscript.versions.map(({ id: _, ...version }) => version),
    decisions,
    reviews: reviews.map((review, i) => ({
      ...review,
      label: `Peninjau ${reviews.slice(0, i).filter(({ version }) => version === review.version).length + 1}`,
    })),
    actions: allowed('author', situation(db, manuscript)),
    article_id: articleOf(db, id),
  }
}

function replaceAuthors(db: Database, id: number, { authors }: Draft): void {
  db.run('DELETE FROM manuscript_authors WHERE manuscript_id = ?', id)
  for (const [position, { name, affiliation, orcid }] of authors.entries()) {
    db.run('INSERT INTO manuscript_authors VALUES (?, ?, ?, ?, ?)', id, position, name, affiliation, orcid)
  }
}

function requireJournal(db: Database, id: number): void {
  if (!db.get('SELECT 1 FROM journals WHERE id = ?', id)) throw new HttpError(422, 'Jurnal itu tidak ada.')
}

export function createDraft(db: Database, userId: number, draft: Draft): number {
  requireJournal(db, draft.journal_id)
  return db.transaction(() => {
    const { total } = db.get<{ total: number }>(
      `SELECT count(*) AS total FROM manuscripts
       WHERE author_id = ? AND status NOT IN ('published', 'rejected', 'withdrawn')`, userId,
    )!
    if (total >= MAX_OPEN) throw new HttpError(409, `Paling banyak ${MAX_OPEN} naskah yang belum selesai.`)
    const id = db.insert(
      "INSERT INTO manuscripts (author_id, journal_id, status, updated_at) VALUES (?, ?, 'draft', ?)",
      userId, draft.journal_id, Date.now(),
    )
    insertVersion(db, id, 1, { ...draft, reply: '' })
    replaceAuthors(db, id, draft)
    return id
  })
}

export function saveDraft(db: Database, userId: number, id: number, draft: Draft): void {
  const { status, versions, authors, journal_id: journal } = openOwn(db, userId, id)
  const working = versions.at(-1)!
  if (working.submitted_at !== null) throw new HttpError(409, 'Naskah yang sudah dikirim tidak bisa diubah.')
  if (status !== 'draft' && (draft.journal_id !== journal || JSON.stringify(draft.authors) !== JSON.stringify(authors))) {
    throw new HttpError(409, 'Jurnal dan daftar penulis tidak bisa diubah setelah naskah dikirim.')
  }
  requireJournal(db, draft.journal_id)
  db.transaction(() => {
    db.run(
      'UPDATE versions SET title = ?, abstract = ?, keywords = ?, body = ?, reply = ? WHERE id = ?',
      draft.title, draft.abstract, JSON.stringify(draft.keywords), draft.body, status === 'draft' ? '' : draft.reply, working.id,
    )
    db.run('UPDATE manuscripts SET journal_id = ?, updated_at = ? WHERE id = ?', draft.journal_id, Date.now(), id)
    if (status === 'draft') replaceAuthors(db, id, draft)
  })
}

export function deleteDraft(db: Database, userId: number, id: number): void {
  if (openOwn(db, userId, id).status !== 'draft') throw new HttpError(409, 'Hanya konsep yang bisa dihapus. Naskah yang sudah dikirim bisa ditarik.')
  db.run('DELETE FROM manuscripts WHERE id = ?', id)
}

/** Judul pembanding hanya dari artikel terbit dan naskah sendiri. Naskah orang lain tidak boleh ketahuan dari sini. */
function knownTitles(db: Database, userId: number, id: number): Known[] {
  return db.all(
    `SELECT title, 'sudah terbit' AS source FROM articles
     UNION SELECT v.title, 'naskah Anda yang lain' FROM versions v JOIN manuscripts m ON m.id = v.manuscript_id
     WHERE m.author_id = ? AND m.id <> ? AND m.status NOT IN ('draft', 'published', 'rejected', 'withdrawn')`, userId, id,
  )
}

function check(db: Database, { id, author_id: userId, versions, authors }: Manuscript): Finding[] {
  const working = versions.at(-1)!
  return checkManuscript(working, authors, working.number, knownTitles(db, userId, id))
}

export const checkDraft = (db: Database, userId: number, id: number): Finding[] => check(db, openOwn(db, userId, id))

export function submit(db: Database, userId: number, id: number): number {
  return db.transaction(() => {
    const manuscript = openOwn(db, userId, id)
    move(db, id, 'submit', 'author', situation(db, manuscript))
    const problem = check(db, manuscript).find(({ level }) => level === 'error')
    if (problem) throw new HttpError(409, problem.message)
    const working = manuscript.versions.at(-1)!
    db.run('UPDATE versions SET submitted_at = ? WHERE id = ?', Date.now(), working.id)
    return working.number
  })
}

export function withdraw(db: Database, userId: number, id: number): void {
  db.transaction(() => {
    const manuscript = openOwn(db, userId, id)
    move(db, id, 'withdraw', 'author', situation(db, manuscript))
    // Salinan kerja yang belum sempat dikirim dibuang, supaya yang tersisa hanya yang pernah dibaca editor.
    if (submittedVersions(manuscript).length < manuscript.versions.length) {
      db.run('DELETE FROM versions WHERE manuscript_id = ? AND submitted_at IS NULL', id)
    }
  })
}
