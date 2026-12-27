/** Artikel dan penulis yang sudah terbit. Berkas ini tidak pernah membaca tabel naskah. */
import type { Article, ArticleSummary, Author, Person } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'
import { apa, ieee } from '../citations/styles.ts'
import type { CitedWork } from '../citations/work.ts'

const LEAD = 240

const ARTICLE = `
  SELECT a.id, a.local_id, a.title, a.abstract, a.first_page, a.last_page, a.published_at,
    i.id AS issue_id, i.volume, i.number, i.year, j.id AS journal_id, j.name AS journal
  FROM articles a JOIN issues i ON i.id = a.issue_id JOIN journals j ON j.id = i.journal_id`

function shorten(text: string): string {
  const line = text.replace(/\s+/g, ' ')
  return line.length <= LEAD ? line : `${line.slice(0, line.lastIndexOf(' ', LEAD))} …`
}

/** Ringkasan artikel dengan urutan yang sama seperti `ids`. */
export function articlesOf(db: Database, ids: number[]): ArticleSummary[] {
  const list = JSON.stringify(ids)
  const rows = db.all<Omit<ArticleSummary, 'authors' | 'lead'> & { abstract: string }>(
    `${ARTICLE} WHERE a.id IN (SELECT value FROM json_each(?))`, list,
  )
  const authors = Map.groupBy(
    db.all<{ article_id: number; id: number; name: string }>(
      `SELECT article_id, person_id AS id, name FROM article_authors
       WHERE article_id IN (SELECT value FROM json_each(?)) ORDER BY article_id, position`, list,
    ),
    (author) => author.article_id,
  )
  return rows
    .map(({ abstract, ...row }) => ({
      ...row, lead: shorten(abstract), authors: (authors.get(row.id) ?? []).map(({ id, name }) => ({ id, name })),
    }))
    .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
}

/** `url` di hasilnya null bila PUBLIC_URL belum diatur. */
export function findWork(db: Database, id: number, publicUrl: string | null) {
  const row = db.get<Omit<CitedWork, 'authors' | 'keywords' | 'url'> & { keywords: string; body: string; issue_id: number; journal_id: number }>(
    `SELECT x.*, a.keywords, a.body, j.abbreviation, j.issn
     FROM (${ARTICLE}) x JOIN articles a ON a.id = x.id JOIN journals j ON j.id = x.journal_id WHERE x.id = ?`, id,
  )
  if (!row) throw new HttpError(404, 'Artikel tidak ditemukan.')
  const authors = db.all<Author & { id: number }>(
    `SELECT p.id, w.name, w.affiliation, p.orcid FROM article_authors w JOIN people p ON p.id = w.person_id
     WHERE w.article_id = ? ORDER BY w.position`, id,
  )
  return { ...row, id, authors, keywords: JSON.parse(row.keywords) as string[], url: publicUrl && `${publicUrl}/artikel/${id}` }
}

export function findArticle(db: Database, id: number, publicUrl: string | null): Article {
  const work = findWork(db, id, publicUrl)
  const { url: _url, abbreviation: _abbreviation, ...article } = work
  return { ...article, citations: { apa: apa(work), ieee: ieee(work) } }
}

export function findPerson(db: Database, id: number): Person {
  const person = db.get<Author & { id: number }>('SELECT id, name, affiliation, orcid FROM people WHERE id = ?', id)
  if (!person) throw new HttpError(404, 'Penulis tidak ditemukan.')
  const ids = db.all<{ id: number }>(
    `SELECT a.id FROM article_authors w JOIN articles a ON a.id = w.article_id
     WHERE w.person_id = ? ORDER BY a.published_at DESC, a.id DESC`, id,
  )
  return {
    ...person,
    articles: articlesOf(db, ids.map((row) => row.id)),
    coauthors: db.all(
      `SELECT p.id, p.name, count(*) AS articles
       FROM article_authors mine JOIN article_authors w ON w.article_id = mine.article_id AND w.person_id <> mine.person_id
       JOIN people p ON p.id = w.person_id
       WHERE mine.person_id = ? GROUP BY p.id ORDER BY articles DESC, p.name`, id,
    ),
  }
}
