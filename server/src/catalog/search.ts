/** Pencarian artikel terbit: peringkat dari search/ranking.ts, lalu saringan dan hitungannya. */
import type { Facet, SearchResult } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { Ranking, type Searchable } from '../search/ranking.ts'
import { plain } from '../text.ts'
import { articlesOf } from './articles.ts'

const PAGE_SIZE = 10

export interface Filters {
  q: string
  author: string
  keyword: string
  journal?: number
  from?: number
  to?: number
  page: number
}

interface Document extends Searchable {
  year: number
  journal_id: number
  journal: string
  keywordList: string[]
}

export class Catalog {
  readonly #db: Database
  #stamp = ''
  #documents = new Map<number, Document>()
  #ranking = new Ranking([])

  constructor(db: Database) {
    this.#db = db
  }

  /** Artikel terbit tidak pernah berubah, jadi indeks dibuat ulang hanya saat ada artikel baru atau jurnal berganti nama. */
  #refresh(): void {
    const { stamp } = this.#db.get<{ stamp: string }>(
      "SELECT (SELECT count(*) FROM articles) || ' ' || coalesce((SELECT group_concat(name) FROM journals), '') AS stamp",
    )!
    if (stamp === this.#stamp) return
    const rows = this.#db.all<Omit<Document, 'keywordList'>>(
      `SELECT a.id, a.title, a.abstract, a.keywords, a.body, i.year, i.journal_id, j.name AS journal,
         (SELECT group_concat(name, ' ; ' ORDER BY position) FROM article_authors WHERE article_id = a.id) AS authors
       FROM articles a JOIN issues i ON i.id = a.issue_id JOIN journals j ON j.id = i.journal_id
       ORDER BY a.published_at DESC, a.id DESC`,
    )
    const documents = rows.map((row) => ({ ...row, keywordList: JSON.parse(row.keywords) as string[] }))
    this.#documents = new Map(documents.map((document) => [document.id, document]))
    this.#ranking = new Ranking(documents)
    this.#stamp = stamp
  }

  search({ q, author, keyword, journal, from, to, page }: Filters): SearchResult {
    this.#refresh()
    const ordered = q ? this.#ranking.search(q).map((id) => this.#documents.get(id)!) : [...this.#documents.values()]
    const [name, topic] = [plain(author), plain(keyword)]
    const found = ordered.filter((document) =>
      (!name || plain(document.authors).includes(name)) &&
      (!topic || document.keywordList.some((word) => plain(word) === topic)) &&
      (journal === undefined || document.journal_id === journal) &&
      (from === undefined || document.year >= from) &&
      (to === undefined || document.year <= to))
    const shown = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    return {
      total: found.length,
      page,
      pages: Math.ceil(found.length / PAGE_SIZE),
      articles: articlesOf(this.#db, shown.map(({ id }) => id)),
      facets: {
        year: tally(found, ({ year }) => [[String(year), String(year)]]).sort((a, b) => Number(b.value) - Number(a.value)),
        journal: tally(found, (document) => [[String(document.journal_id), document.journal]]),
        keyword: tally(found, ({ keywordList }) => keywordList.map((word) => [plain(word), word])).slice(0, 12),
      },
      suggestion: q ? this.#ranking.suggest(q) : null,
    }
  }
}

/** Hitung nilai yang muncul, dari yang terbanyak. */
function tally(documents: Document[], values: (document: Document) => [value: string, label: string][]): Facet[] {
  const counts = new Map<string, Facet>()
  for (const [value, label] of documents.flatMap(values)) {
    const facet = counts.get(value) ?? { value, label, count: 0 }
    facet.count++
    counts.set(value, facet)
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'id'))
}
