/**
 * Halaman HTML. Semuanya memakai kerangka index.html yang sama; yang berbeda hanya judul dan metadatanya.
 * Halaman artikel juga memuat abstraknya untuk pembaca dan mesin pencari tanpa JavaScript.
 */
import type { Database } from '../base/database.ts'
import { matchPath } from '../base/http.ts'
import { HttpError, Reply } from '../base/reply.ts'
import { citationTags, html, jsonLd } from '../citations/meta.ts'
import { findPerson, findWork } from './articles.ts'
import { findIssue, findJournal } from './journals.ts'

const SITE = 'UNICAL ASSOCIATES'
const MISSING = { title: 'Tidak ditemukan' }

/** Halaman tanpa data di alamatnya. */
const PLAIN: Record<string, string> = {
  '/': 'Arsip jurnal ilmiah',
  '/jurnal': 'Jurnal',
  '/cari': 'Cari artikel',
  '/statistik': 'Statistik terbitan',
  '/bantuan': 'Bantuan',
  '/masuk': 'Masuk',
  '/naskah': 'Naskah saya',
  '/naskah/baru': 'Naskah baru',
  '/tinjauan': 'Tugas tinjauan',
  '/redaksi': 'Meja redaksi',
  '/kelola': 'Kelola',
  '/akun': 'Akun',
}

interface Head {
  title: string
  tags?: string
  /** Isi untuk peramban tanpa JavaScript. */
  content?: string
}

type Describe = (id: number) => Head

export function pages(db: Database, template: string, publicUrl: string | null): (path: string) => Reply | null {
  // Naskah tidak pernah dibaca di sini. Judulnya sama untuk semua nomor, termasuk yang tidak ada.
  const closed = (title: string): Describe => () => ({ title })

  const numbered: [string, Describe][] = [
    ['/jurnal/:id', (id) => ({ title: findJournal(db, id).name })],
    ['/nomor/:id', (id) => {
      const { journal, volume, number, year } = findIssue(db, id)
      return { title: `${journal}, Vol. ${volume} No. ${number} (${year})` }
    }],
    ['/penulis/:id', (id) => ({ title: findPerson(db, id).name })],
    ['/artikel/:id', (id) => {
      const work = findWork(db, id, publicUrl)
      const names = work.authors.map(({ name }) => name).join(', ')
      return {
        title: work.title,
        tags: [
          `<meta name="description" content="${html(work.abstract.slice(0, 300))}">`,
          ...(work.url ? [`<link rel="canonical" href="${html(work.url)}">`] : []),
          citationTags(work),
          jsonLd(work),
        ].join('\n    '),
        content: `<h1>${html(work.title)}</h1><p>${html(names)}</p><p>${html(work.journal)}, ${work.year}</p><p>${html(work.abstract)}</p>`,
      }
    }],
    ['/naskah/:id', closed('Naskah')],
    ['/tinjauan/:id', closed('Tinjauan')],
    ['/redaksi/:id', closed('Naskah di redaksi')],
  ]

  function describe(path: string): Head | null {
    if (Object.hasOwn(PLAIN, path)) return { title: PLAIN[path]! }
    for (const [pattern, head] of numbered) {
      const match = matchPath(pattern, path)
      if (match) return head(match.id!)
    }
    return null
  }

  function render({ title, tags = '', content = 'Halaman ini membutuhkan JavaScript.' }: Head, status: number): Reply {
    // Penggantinya fungsi, karena tanda seperti "$&" di judul punya arti khusus bila dikirim sebagai teks.
    const page = template
      .replace(/<title>.*<\/title>/, () => `<title>${html(title)} · ${SITE}</title>`)
      .replace('<!--metadata-->', () => tags)
      .replace('<!--isi-->', () => content)
    return new Reply(status, page, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
  }

  return (path) => {
    try {
      const head = describe(path)
      if (head) return render(head, 200)
      // Yang bertitik adalah nama berkas, dan dicari di daftar berkas tampilan.
      return path.includes('.') ? null : render(MISSING, 404)
    } catch (error) {
      if (error instanceof HttpError) return render(MISSING, error.status)
      throw error
    }
  }
}
