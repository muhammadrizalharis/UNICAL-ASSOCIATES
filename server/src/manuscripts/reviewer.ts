/** Naskah dari sisi peninjau. Kueri di berkas ini tidak pernah mengirim nama penulis atau nomor naskahnya. */
import type { ReviewAnswer, ReviewPaper, ReviewTask } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'
import { hasEmail, mentioned } from './blinding.ts'
import { conflictOf } from './conflicts.ts'
import { handler, loadManuscript } from './store.ts'
import { move } from './workflow.ts'

const TASK = `
  SELECT r.id, v.title, j.name AS journal, v.number AS version, r.status, r.due_at
  FROM reviews r
  JOIN versions v ON v.id = r.version_id
  JOIN manuscripts m ON m.id = v.manuscript_id
  JOIN journals j ON j.id = m.journal_id
  WHERE r.reviewer_id = ?`

const ANSWER = 'recommendation, originality, method, clarity, comments, private_comments'

export function ownTasks(db: Database, userId: number): ReviewTask[] {
  return db.all(`${TASK} ORDER BY r.status <> 'waiting', r.due_at, r.id`, userId)
}

interface OpenTask {
  task: ReviewTask
  manuscriptId: number
}

/** Tugas yang isinya boleh dibaca. Yang ditolak atau dibatalkan tidak bisa dibuka lagi. */
function openTask(db: Database, userId: number, id: number): OpenTask {
  const task = db.get<ReviewTask>(`${TASK} AND r.id = ? AND r.status IN ('waiting', 'done')`, userId, id)
  const manuscriptId = task && db.get<{ id: number }>(
    'SELECT v.manuscript_id AS id FROM reviews r JOIN versions v ON v.id = r.version_id WHERE r.id = ?', id,
  )!.id
  // Konfliknya diperiksa lagi, karena ORCID peninjau bisa baru diisi setelah ia ditugaskan.
  if (!task || !manuscriptId || conflictOf(handler(db, userId), loadManuscript(db, manuscriptId))) {
    throw new HttpError(404, 'Tugas tinjauan tidak ditemukan.')
  }
  return { task, manuscriptId }
}

export function reviewPaper(db: Database, userId: number, id: number): ReviewPaper {
  const { task } = openTask(db, userId, id)
  const content = db.get<{ abstract: string; keywords: string; body: string; reply: string }>(
    'SELECT v.abstract, v.keywords, v.body, v.reply FROM reviews r JOIN versions v ON v.id = r.version_id WHERE r.id = ?', id,
  )!
  const answer = task.status === 'done' ? db.get<ReviewAnswer>(`SELECT ${ANSWER} FROM reviews WHERE id = ?`, id)! : null
  return { ...task, ...content, keywords: JSON.parse(content.keywords), answer }
}

function act(db: Database, userId: number, id: number, action: 'review' | 'decline', save: () => void): void {
  db.transaction(() => {
    const { task, manuscriptId } = openTask(db, userId, id)
    if (task.status !== 'waiting') throw new HttpError(409, 'Tinjauan ini sudah dikirim.')
    move(db, manuscriptId, action, 'reviewer', { status: loadManuscript(db, manuscriptId).status, reviews: 0, conflict: null })
    save()
  })
}

export function sendReview(db: Database, userId: number, id: number, answer: ReviewAnswer): void {
  const { comments } = answer
  if (mentioned([comments], [handler(db, userId)]) || hasEmail([comments])) {
    throw new HttpError(409, 'Nama, ORCID, atau alamat email tertulis di catatan untuk penulis. Hapus supaya Anda tetap tidak dikenali.')
  }
  act(db, userId, id, 'review', () => db.run(
    `UPDATE reviews SET status = 'done', recommendation = ?, originality = ?, method = ?, clarity = ?, comments = ?, private_comments = ?
     WHERE id = ?`,
    answer.recommendation, answer.originality, answer.method, answer.clarity, comments, answer.private_comments, id,
  ))
}

export function declineReview(db: Database, userId: number, id: number, reason: string): void {
  act(db, userId, id, 'decline', () => db.run("UPDATE reviews SET status = 'declined', private_comments = ? WHERE id = ?", reason, id))
}
