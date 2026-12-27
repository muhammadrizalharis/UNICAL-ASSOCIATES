/** Angka terbitan. Semuanya dari artikel yang sudah terbit, jadi boleh dilihat siapa pun. */
import type { Statistics, Tally } from '../../../shared/api.ts'
import { toCsv } from '../base/csv.ts'
import type { Database } from '../base/database.ts'

export function statistics(db: Database): Statistics {
  const count = (table: 'journals' | 'issues' | 'articles' | 'people') => db.get<{ total: number }>(`SELECT count(*) AS total FROM ${table}`)!.total
  const articles = count('articles')
  const { total: links } = db.get<{ total: number }>('SELECT count(*) AS total FROM article_authors')!
  return {
    totals: { journals: count('journals'), issues: count('issues'), articles, authors: count('people') },
    authors_per_article: articles ? Math.round((links / articles) * 10) / 10 : 0,
    years: db.all<Tally>(
      `SELECT CAST(i.year AS TEXT) AS label, count(*) AS count FROM articles a JOIN issues i ON i.id = a.issue_id GROUP BY i.year ORDER BY i.year`,
    ),
    journals: db.all<Tally>(
      `SELECT j.name AS label, count(a.id) AS count FROM journals j
       LEFT JOIN issues i ON i.journal_id = j.id LEFT JOIN articles a ON a.issue_id = i.id
       GROUP BY j.id ORDER BY count DESC, j.name`,
    ),
    keywords: db.all<Tally>(
      `SELECT min(k.value) AS label, count(*) AS count FROM articles a, json_each(a.keywords) k
       GROUP BY lower(k.value) ORDER BY count DESC, label LIMIT 10`,
    ),
  }
}

export function articlesCsv(db: Database): string {
  const rows = db.all<Record<string, string | number>>(
    `SELECT a.local_id, a.title, (SELECT group_concat(name, '; ' ORDER BY position) FROM article_authors WHERE article_id = a.id) AS authors,
       j.name AS journal, i.volume, i.number, i.year, a.first_page, a.last_page
     FROM articles a JOIN issues i ON i.id = a.issue_id JOIN journals j ON j.id = i.journal_id
     ORDER BY i.year, j.name, i.volume, i.number, a.first_page`,
  )
  return toCsv(['ID lokal', 'Judul', 'Penulis', 'Jurnal', 'Volume', 'Nomor', 'Tahun', 'Halaman awal', 'Halaman akhir'], rows.map((row) => Object.values(row)))
}
