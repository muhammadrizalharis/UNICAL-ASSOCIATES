/** Naskah dari sisi editor. Naskah yang berkonflik dengan editornya dijawab "tidak ditemukan", termasuk di hitungan. */
import type {
  Candidate, DecisionKind, EditorManuscript, EditorReview, EditorSummary, ReviewAnswer, ReviewStatus,
} from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'
import { hasEmail, mentioned } from './blinding.ts'
import { similarTitles, type Known } from './check.ts'
import { conflictOf, sameAffiliation, type Handler } from './conflicts.ts'
import {
  articleOf, countReviews, decisionsOf, handler, insertVersion, loadManuscript, missing, submittedVersions, type Manuscript,
} from './store.ts'
import { allowed, move, type Situation } from './workflow.ts'

export interface Handled {
  manuscript: Manuscript
  now: Situation
}

export function openAsEditor(db: Database, editorId: number, id: number): Handled {
  const manuscript = loadManuscript(db, id)
  if (!submittedVersions(manuscript).length || conflictOf(handler(db, editorId), manuscript)) throw missing()
  return { manuscript, now: { status: manuscript.status, reviews: countReviews(db, id), conflict: null } }
}

/** Nomor semua naskah yang boleh ditangani editor ini. */
function visibleIds(db: Database, editorId: number): Set<number> {
  const editor = handler(db, editorId)
  const authors = Map.groupBy(
    db.all<{ manuscript_id: number; name: string; affiliation: string; orcid: string | null }>('SELECT * FROM manuscript_authors'),
    (author) => author.manuscript_id,
  )
  const sent = db.all<{ id: number; author_id: number }>(
    `SELECT id, author_id FROM manuscripts m
     WHERE EXISTS (SELECT 1 FROM versions v WHERE v.manuscript_id = m.id AND v.submitted_at IS NOT NULL)`,
  )
  return new Set(sent
    .filter(({ id, author_id }) => !conflictOf(editor, { author_id, authors: authors.get(id) ?? [] }))
    .map(({ id }) => id))
}

export function editorQueue(db: Database, editorId: number): EditorSummary[] {
  const visible = visibleIds(db, editorId)
  const rows = db.all<Omit<EditorSummary, 'authors' | 'reviews'> & { authors: string; done: number; waiting: number; overdue: number }>(
    `SELECT m.id, v.title, j.name AS journal, m.status, v.number AS version, m.updated_at,
       (SELECT json_group_array(name ORDER BY position) FROM manuscript_authors WHERE manuscript_id = m.id) AS authors,
       (SELECT count(*) FROM reviews WHERE version_id = v.id AND status = 'done') AS done,
       (SELECT count(*) FROM reviews WHERE version_id = v.id AND status = 'waiting') AS waiting,
       (SELECT count(*) FROM reviews WHERE version_id = v.id AND status = 'waiting' AND due_at < ?) AS overdue
     FROM manuscripts m
     JOIN journals j ON j.id = m.journal_id
     JOIN versions v ON v.manuscript_id = m.id AND v.number =
       (SELECT max(number) FROM versions WHERE manuscript_id = m.id AND submitted_at IS NOT NULL)
     ORDER BY m.updated_at, m.id`, Date.now(),
  )
  return rows.filter(({ id }) => visible.has(id)).map(({ authors, done, waiting, overdue, ...rest }) => ({
    ...rest, authors: JSON.parse(authors), reviews: { done, waiting, overdue },
  }))
}

type ReviewRow = Omit<EditorReview, 'answer' | 'reason'> & { [K in keyof ReviewAnswer]: ReviewAnswer[K] | null }

function assignmentsOf(db: Database, id: number): EditorReview[] {
  const rows = db.all<ReviewRow>(
    `SELECT r.id, v.number AS version, u.name AS reviewer, r.status, r.due_at,
       r.recommendation, r.originality, r.method, r.clarity, r.comments, r.private_comments
     FROM reviews r JOIN versions v ON v.id = r.version_id LEFT JOIN users u ON u.id = r.reviewer_id
     WHERE v.manuscript_id = ? ORDER BY v.number, r.id`, id,
  )
  return rows.map(({ id, version, reviewer, status, due_at, ...answer }) => ({
    id, version, reviewer, status, due_at,
    answer: status === 'done' ? (answer as ReviewAnswer) : null,
    reason: status === 'declined' ? answer.private_comments : null,
  }))
}

function similarFor(db: Database, editorId: number, { id }: Manuscript, title: string) {
  const visible = visibleIds(db, editorId)
  const others = db.all<Known & { id: number | null }>(
    `SELECT manuscript_id AS id, title, 'terbit' AS source FROM articles
     UNION SELECT m.id, v.title, 'naskah #' || m.id FROM versions v JOIN manuscripts m ON m.id = v.manuscript_id
     WHERE v.submitted_at IS NOT NULL AND m.status <> 'published'`,
  )
  const known = others.filter((other) => other.id !== id && (other.source === 'terbit' || visible.has(other.id!)))
  return similarTitles(title, known).map(({ title, source, score }) => ({ title, source, score }))
}

export function editorView(db: Database, editorId: number, id: number): EditorManuscript {
  const { manuscript, now } = openAsEditor(db, editorId, id)
  const versions = submittedVersions(manuscript).map(({ id: _, ...version }) => version)
  const summary = editorQueue(db, editorId).find((row) => row.id === id)!
  return {
    ...summary,
    journal_id: manuscript.journal_id,
    people: manuscript.authors,
    versions,
    decisions: decisionsOf(db, id),
    assignments: assignmentsOf(db, id),
    similar: similarFor(db, editorId, manuscript, summary.title),
    actions: allowed('editor', now),
    article_id: articleOf(db, id),
  }
}

const latest = (manuscript: Manuscript) => submittedVersions(manuscript).at(-1)!

export function candidates(db: Database, editorId: number, id: number): Candidate[] {
  const { manuscript } = openAsEditor(db, editorId, id)
  const visible = visibleIds(db, editorId)
  const tasks = db.all<{ reviewer_id: number; manuscript_id: number; version_id: number; status: ReviewStatus }>(
    'SELECT r.reviewer_id, v.manuscript_id, r.version_id, r.status FROM reviews r JOIN versions v ON v.id = r.version_id WHERE r.reviewer_id IS NOT NULL',
  )
  const reviewers = db.all<Handler>(
    `SELECT u.id, u.name, coalesce(p.affiliation, '') AS affiliation, p.orcid
     FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.role = 'reviewer' AND u.active = 1 ORDER BY u.name`,
  )
  return reviewers.map((person) => {
    const mine = tasks.filter((task) => task.reviewer_id === person.id)
    return {
      ...person,
      // Hanya dari naskah yang boleh dibuka editor ini. Kalau tidak, selisihnya membocorkan siapa peninjau naskahnya sendiri.
      active: mine.filter(({ status, manuscript_id: about }) => status === 'waiting' && visible.has(about)).length,
      assigned: mine.some(({ version_id: version }) => version === latest(manuscript).id),
      conflict: conflictOf(person, manuscript),
      same_affiliation: sameAffiliation(person, manuscript),
    }
  })
}

export function assign(db: Database, editorId: number, id: number, reviewerId: number, days: number): void {
  db.transaction(() => {
    const { manuscript, now } = openAsEditor(db, editorId, id)
    const reviewer = candidates(db, editorId, id).find((candidate) => candidate.id === reviewerId)
    if (!reviewer) throw new HttpError(404, 'Peninjau tidak ditemukan.')
    if (reviewer.assigned) throw new HttpError(409, 'Orang ini sudah pernah ditugaskan untuk versi ini.')
    move(db, id, 'assign', 'editor', { ...now, conflict: reviewer.conflict })
    db.run(
      "INSERT INTO reviews (version_id, reviewer_id, status, due_at) VALUES (?, ?, 'waiting', ?)",
      latest(manuscript).id, reviewerId, Date.now() + days * 86_400_000,
    )
  })
}

/** Mengembalikan nomor naskahnya. */
export function cancelReview(db: Database, editorId: number, reviewId: number): number {
  return db.transaction(() => {
    const review = db.get<{ id: number; status: ReviewStatus }>(
      'SELECT v.manuscript_id AS id, r.status FROM reviews r JOIN versions v ON v.id = r.version_id WHERE r.id = ?', reviewId,
    )
    if (!review) throw missing()
    const { now } = openAsEditor(db, editorId, review.id)
    if (review.status !== 'waiting') throw new HttpError(409, 'Hanya tugas yang masih menunggu yang bisa dibatalkan.')
    move(db, review.id, 'cancel_review', 'editor', now)
    db.run("UPDATE reviews SET status = 'cancelled' WHERE id = ?", reviewId)
    return review.id
  })
}

export function decide(db: Database, editorId: number, id: number, decision: DecisionKind, letter: string): void {
  db.transaction(() => {
    const { manuscript, now } = openAsEditor(db, editorId, id)
    const reviewers = db.all<Handler>(
      `SELECT DISTINCT u.id, u.name, '' AS affiliation, p.orcid
       FROM reviews r JOIN versions v ON v.id = r.version_id JOIN users u ON u.id = r.reviewer_id
       LEFT JOIN profiles p ON p.user_id = u.id WHERE v.manuscript_id = ?`, id,
    )
    if (mentioned([letter], reviewers) || hasEmail([letter])) {
      throw new HttpError(409, 'Surat ini menyebut nama, ORCID, atau alamat email. Hapus supaya penulis tidak mengenali peninjaunya.')
    }
    move(db, id, decision, 'editor', now)
    const version = latest(manuscript)
    db.run(
      'INSERT INTO decisions (version_id, editor_id, decision, letter, created_at) VALUES (?, ?, ?, ?, ?)',
      version.id, editorId, decision, letter, Date.now(),
    )
    if (decision === 'revise') insertVersion(db, id, version.number + 1, { ...version, reply: '' })
  })
}
