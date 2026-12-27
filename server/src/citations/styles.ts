/** Gaya APA edisi 7 dan IEEE untuk artikel jurnal. Yang belum ditangani dicatat di docs/SITASI.md. */
import type { Segment } from '../../../shared/api.ts'
import { initials, splitName, type CitedWork } from './work.ts'

const pages = ({ first_page: first, last_page: last }: CitedWork) => (first === last ? `${first}` : `${first}–${last}`)

function apaAuthors(names: string[]): string {
  const written = names.map((name) => {
    const { family, given } = splitName(name)
    return given ? `${family}, ${initials(given)}` : family
  })
  // APA 7: sampai 20 penulis ditulis semua. Lebih dari itu, 19 yang pertama, tanda titik tiga, lalu yang terakhir.
  if (written.length > 20) return `${written.slice(0, 19).join(', ')}, . . . ${written.at(-1)}`
  return written.length < 2 ? written.join('') : `${written.slice(0, -1).join(', ')}, & ${written.at(-1)}`
}

const endStop = (text: string) => (/[.?!]$/.test(text) ? text : `${text}.`)

export function apa(work: CitedWork): Segment[] {
  return [
    { text: `${endStop(apaAuthors(work.authors.map(({ name }) => name)))} (${work.year}). ${endStop(work.title)} ` },
    { text: `${work.journal}, ${work.volume}`, italic: true },
    { text: `(${work.number}), ${pages(work)}.${work.url ? ` ${work.url}` : ''}` },
  ]
}

function ieeeAuthors(names: string[]): string {
  const written = names.map((name) => {
    const { family, given } = splitName(name)
    return given ? `${initials(given)} ${family}` : family
  })
  if (written.length > 6) return `${written[0]} et al.`
  if (written.length < 3) return written.join(' and ')
  return `${written.slice(0, -1).join(', ')}, and ${written.at(-1)}`
}

export function ieee(work: CitedWork): Segment[] {
  const { title } = work
  const single = work.first_page === work.last_page
  return [
    { text: `${ieeeAuthors(work.authors.map(({ name }) => name))}, “${title}${/[?!]$/.test(title) ? '' : ','}” ` },
    { text: work.abbreviation, italic: true },
    { text: `, vol. ${work.volume}, no. ${work.number}, ${single ? 'p.' : 'pp.'} ${pages(work)}, ${work.year}.${work.url ? ` [Online]. Available: ${work.url}` : ''}` },
  ]
}
