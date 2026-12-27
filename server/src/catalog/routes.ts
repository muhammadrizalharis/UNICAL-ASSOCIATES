/** Halaman umum. Semua jalurnya hanya membaca, dan boleh dibuka tanpa masuk. */
import type { Database } from '../base/database.ts'
import { choice, integer, optional, text } from '../base/fields.ts'
import { route, type Route } from '../base/http.ts'
import { download } from '../base/reply.ts'
import { bibtex, ris } from '../citations/files.ts'
import type { Settings } from '../settings.ts'
import { findArticle, findPerson, findWork } from './articles.ts'
import { findIssue, findJournal, issuesOf, listJournals } from './journals.ts'
import { Catalog } from './search.ts'
import { articlesCsv, statistics } from './statistics.ts'

const year = (label: string) => optional(integer(label, 1900, 2100))
const phrase = (label: string, max: number) => optional(text(label, { min: 0, max }))

export function catalogRoutes(db: Database, { publicUrl }: Settings): Route[] {
  const catalog = new Catalog(db)
  return [
    route({
      method: 'GET',
      path: '/api/journals',
      access: 'public',
      summary: 'Semua jurnal.',
      handle: () => listJournals(db),
    }),
    route({
      method: 'GET',
      path: '/api/journals/:id',
      access: 'public',
      summary: 'Satu jurnal beserta nomor terbitannya.',
      handle: ({ params }) => ({ ...findJournal(db, params.id), issues: issuesOf(db, params.id) }),
    }),
    route({
      method: 'GET',
      path: '/api/issues/:id',
      access: 'public',
      summary: 'Satu nomor terbitan beserta artikelnya.',
      handle: ({ params }) => findIssue(db, params.id),
    }),
    route({
      method: 'GET',
      path: '/api/articles/:id',
      access: 'public',
      summary: 'Satu artikel, dengan sitasi gaya APA dan IEEE.',
      handle: ({ params }) => findArticle(db, params.id, publicUrl),
    }),
    route({
      method: 'GET',
      path: '/api/articles/:id/citation',
      access: 'public',
      summary: 'Unduh sitasi sebagai berkas BibTeX atau RIS.',
      query: { format: choice('Bentuk', ['bib', 'ris']) },
      handle({ params, query }) {
        const work = findWork(db, params.id, publicUrl)
        return query.format === 'bib'
          ? download(`artikel-${params.id}.bib`, 'application/x-bibtex', bibtex(work))
          : download(`artikel-${params.id}.ris`, 'application/x-research-info-systems', ris(work))
      },
    }),
    route({
      method: 'GET',
      path: '/api/people/:id',
      access: 'public',
      summary: 'Halaman penulis: artikelnya dan rekan menulisnya.',
      handle: ({ params }) => findPerson(db, params.id),
    }),
    route({
      method: 'GET',
      path: '/api/search',
      access: 'public',
      summary: 'Cari artikel. Tanpa `q`, hasilnya urut dari yang terbaru.',
      query: {
        q: phrase('Pencarian', 200),
        author: phrase('Penulis', 100),
        keyword: phrase('Kata kunci', 60),
        journal: optional(integer('Jurnal', 1, 1_000_000_000)),
        from: year('Tahun awal'),
        to: year('Tahun akhir'),
        page: optional(integer('Halaman', 1, 10_000)),
      },
      handle: ({ query: { q = '', author = '', keyword = '', page = 1, ...rest } }) => catalog.search({ q, author, keyword, page, ...rest }),
    }),
    route({
      method: 'GET',
      path: '/api/statistics',
      access: 'public',
      summary: 'Jumlah terbitan menurut tahun, jurnal, dan kata kunci.',
      handle: () => statistics(db),
    }),
    route({
      method: 'GET',
      path: '/api/statistics/csv',
      access: 'public',
      summary: 'Unduh daftar semua artikel sebagai CSV.',
      handle: () => download('artikel-terbit.csv', 'text/csv', articlesCsv(db)),
    }),
  ]
}
