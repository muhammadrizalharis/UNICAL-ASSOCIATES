/** Membaca naskah dari basis data. Isinya lengkap, jadi hasilnya tidak boleh dikirim langsung ke siapa pun. */
import type { Author, Content, Decision, Status, Version } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'
import type { Handler } from './conflicts.ts'

export interface Manuscript {
  id: number
  author_id: number
  journal_id: number
  journal: string
  status: Status
  updated_at: number
  authors: Author[]
  /** Urut dari yang pertama. Yang terakhir bisa berupa salinan kerja yang belum dikirim. */
  versions: (Version & { id: number })[]
}

type VersionRow = Omit<Version, 'keywords'> & { id: number; keywords: string }

/** "Tidak ada" dan "bukan hak Anda" dijawab sama. */
export const missing = () => new HttpError(404, 'Naskah tidak ditemukan.')

export function loadManuscript(db: Database, id: number): Manuscript {
  const row = db.get<Omit<Manuscript, 'authors' | 'versions'>>(
    `SELECT m.id, m.author_id, m.journal_id, j.name AS journal, m.status, m.updated_at
     FROM manuscripts m JOIN journals j ON j.id = m.journal_id WHERE m.id = ?`, id,
  )
  if (!row) throw missing()
  const versions = db.all<VersionRow>(
    `SELECT id, number, title, abstract, keywords, body, reply, submitted_at FROM versions
     WHERE manuscript_id = ? ORDER BY number`, id,
  )
  return {
    ...row,
    authors: db.all('SELECT name, affiliation, orcid FROM manuscript_authors WHERE manuscript_id = ? ORDER BY position', id),
    versions: versions.map((version) => ({ ...version, keywords: JSON.parse(version.keywords) })),
  }
}

export const submittedVersions = ({ versions }: Manuscript) => versions.filter(({ submitted_at: at }) => at !== null)

export function insertVersion(db: Database, manuscriptId: number, number: number, content: Content): number {
  return db.insert(
    `INSERT INTO versions (manuscript_id, number, title, abstract, keywords, body, reply) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    manuscriptId, number, content.title, content.abstract, JSON.stringify(content.keywords), content.body, content.reply,
  )
}

export function countReviews(db: Database, manuscriptId: number): number {
  return db.get<{ total: number }>(
    `SELECT count(*) AS total FROM reviews r JOIN versions v ON v.id = r.version_id
     WHERE v.manuscript_id = ? AND r.status = 'done'`, manuscriptId,
  )!.total
}

export function decisionsOf(db: Database, manuscriptId: number): (Decision & { editor: string | null })[] {
  return db.all(
    `SELECT v.number AS version, d.decision, d.letter, d.created_at, u.name AS editor
     FROM decisions d JOIN versions v ON v.id = d.version_id LEFT JOIN users u ON u.id = d.editor_id
     WHERE v.manuscript_id = ? ORDER BY d.id`, manuscriptId,
  )
}

export function articleOf(db: Database, manuscriptId: number): number | null {
  return db.get<{ id: number }>('SELECT id FROM articles WHERE manuscript_id = ?', manuscriptId)?.id ?? null
}

/** Akun beserta lembaga dan ORCID-nya, untuk memeriksa konflik kepentingan. */
export function handler(db: Database, userId: number): Handler {
  return db.get<Handler>(
    `SELECT u.id, u.name, coalesce(p.affiliation, '') AS affiliation, p.orcid
     FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.id = ?`, userId,
  )!
}
