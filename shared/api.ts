/** Bentuk data jurnal, artikel, dan naskah. Dipakai server dan tampilan. */

export interface Author {
  name: string
  affiliation: string
  orcid: string | null
}

export interface Profile {
  affiliation: string
  orcid: string | null
}

// Terbitan, terbuka untuk umum

export interface Journal {
  id: number
  code: string
  name: string
  abbreviation: string
  issn: string | null
  scope: string
  articles: number
}

export interface Issue {
  id: number
  journal_id: number
  volume: number
  number: number
  year: number
  title: string
  articles: number
}

export interface ArticleSummary {
  id: number
  /** Pengenal di aplikasi ini saja. Bukan DOI. */
  local_id: string
  title: string
  authors: { id: number; name: string }[]
  journal_id: number
  journal: string
  issue_id: number
  volume: number
  number: number
  year: number
  first_page: number
  last_page: number
  published_at: number
  lead: string
}

/** Potongan sitasi. Judul jurnal dicetak miring. */
export interface Segment {
  text: string
  italic?: boolean
}

export interface Article extends Omit<ArticleSummary, 'authors' | 'lead'> {
  authors: (Author & { id: number })[]
  abstract: string
  keywords: string[]
  body: string
  issn: string | null
  citations: { apa: Segment[]; ieee: Segment[] }
}

export interface IssueDetail extends Issue {
  journal: string
  contents: ArticleSummary[]
}

export interface Person extends Author {
  id: number
  articles: ArticleSummary[]
  coauthors: { id: number; name: string; articles: number }[]
}

export interface Facet {
  value: string
  label: string
  count: number
}

export interface SearchResult {
  total: number
  page: number
  pages: number
  articles: ArticleSummary[]
  facets: { year: Facet[]; journal: Facet[]; keyword: Facet[] }
  /** Ejaan terdekat bila ada kata yang tidak ditemukan. */
  suggestion: string | null
}

export interface Tally {
  label: string
  count: number
}

export interface Statistics {
  totals: { journals: number; issues: number; articles: number; authors: number }
  authors_per_article: number
  years: Tally[]
  journals: Tally[]
  keywords: Tally[]
}

// Alur naskah

export const STATUS = {
  draft: 'Konsep',
  submitted: 'Menunggu editor',
  in_review: 'Ditinjau',
  revision: 'Perlu revisi',
  accepted: 'Diterima',
  rejected: 'Ditolak',
  published: 'Terbit',
  withdrawn: 'Ditarik',
} as const
export type Status = keyof typeof STATUS

export type Action =
  | 'submit' | 'withdraw' | 'assign' | 'cancel_review' | 'review' | 'decline' | 'accept' | 'revise' | 'reject' | 'publish'

export const DECISIONS = { accept: 'Terima', revise: 'Minta revisi', reject: 'Tolak' } as const
export type DecisionKind = keyof typeof DECISIONS

export const REVIEW_STATUS = { waiting: 'Menunggu', done: 'Selesai', declined: 'Menolak meninjau', cancelled: 'Dibatalkan' } as const
export type ReviewStatus = keyof typeof REVIEW_STATUS

export interface Content {
  title: string
  abstract: string
  keywords: string[]
  body: string
  /** Tanggapan penulis atas tinjauan sebelumnya. Kosong pada versi pertama. */
  reply: string
}

export interface Draft extends Content {
  journal_id: number
  authors: Author[]
}

export interface Version extends Content {
  number: number
  submitted_at: number | null
}

export interface Finding {
  level: 'error' | 'warning'
  message: string
}

export interface Decision {
  version: number
  decision: DecisionKind
  letter: string
  created_at: number
}

export interface ManuscriptSummary {
  id: number
  title: string
  journal: string
  status: Status
  version: number
  updated_at: number
}

/** Yang dilihat penulis. Tidak ada satu pun isian tentang siapa peninjaunya. */
export interface AuthorManuscript extends ManuscriptSummary {
  journal_id: number
  authors: Author[]
  versions: Version[]
  decisions: Decision[]
  reviews: { version: number; label: string; comments: string }[]
  actions: Action[]
  article_id: number | null
}

export interface ReviewTask {
  id: number
  title: string
  journal: string
  version: number
  status: ReviewStatus
  due_at: number
}

export interface ReviewAnswer {
  recommendation: DecisionKind
  originality: number
  method: number
  clarity: number
  comments: string
  private_comments: string
}

/** Yang dilihat peninjau. Tidak ada satu pun isian tentang siapa penulisnya. */
export interface ReviewPaper extends ReviewTask, Content {
  answer: ReviewAnswer | null
}

export interface EditorSummary extends ManuscriptSummary {
  authors: string[]
  reviews: { done: number; waiting: number; overdue: number }
}

export interface EditorReview {
  id: number
  version: number
  /** null bila akunnya sudah dihapus. */
  reviewer: string | null
  status: ReviewStatus
  due_at: number
  answer: ReviewAnswer | null
  /** Alasan menolak meninjau. */
  reason: string | null
}

export interface EditorManuscript extends EditorSummary {
  journal_id: number
  people: Author[]
  versions: Version[]
  decisions: (Decision & { editor: string | null })[]
  assignments: EditorReview[]
  similar: { title: string; source: string; score: number }[]
  actions: Action[]
  article_id: number | null
}

export interface Candidate extends Profile {
  id: number
  name: string
  /** Tugas yang belum selesai, tidak termasuk naskah yang tidak boleh dibuka editor ini. */
  active: number
  assigned: boolean
  /** Alasan yang melarang penugasan. */
  conflict: string | null
  same_affiliation: boolean
}
