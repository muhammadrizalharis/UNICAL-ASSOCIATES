/** Berkas sitasi untuk pengelola pustaka: BibTeX dan RIS. */
import { plain } from '../text.ts'
import { oneLine, splitName, type CitedWork } from './work.ts'

// BibTeX menghitung kurung kurawal walau didahului garis miring, jadi `\{` yang tidak berpasangan merusak berkasnya.
const LATEX: Record<string, string> = {
  '\\': '\\textbackslash{}', '{': '\\textbraceleft{}', '}': '\\textbraceright{}', '$': '\\$', '&': '\\&', '%': '\\%', '#': '\\#', _: '\\_',
  '^': '\\textasciicircum{}', '~': '\\textasciitilde{}',
}
const latex = (text: string) => oneLine(text).replace(/[\\{}$&%#_^~]/g, (sign) => LATEX[sign]!)

const pureKey = (text: string) => plain(text).replace(/[^a-z0-9]/g, '')

/** Kunci seperti `kertasari2025pemetaan`: nama belakang, tahun, kata pertama judul yang cukup panjang. */
function bibKey({ authors, year, title }: CitedWork): string {
  const word = plain(title).split(' ').find((candidate) => candidate.length > 3) ?? ''
  return `${pureKey(splitName(authors[0]?.name ?? 'anonim').family)}${year}${pureKey(word)}`
}

const notDoi = ({ local_id: id }: CitedWork) => `ID lokal ${id} (bukan DOI)`

export function bibtex(work: CitedWork): string {
  const names = work.authors.map(({ name }) => {
    const { family, given } = splitName(name)
    return given ? `${latex(family)}, ${latex(given)}` : `{${latex(family)}}`
  })
  const fields: [string, string | null][] = [
    ['author', names.join(' and ')],
    // Kurung kurawal ganda menjaga huruf besar di judul.
    ['title', `{${latex(work.title)}}`],
    ['journal', latex(work.journal)],
    ['year', String(work.year)],
    ['volume', String(work.volume)],
    ['number', String(work.number)],
    ['pages', `${work.first_page}--${work.last_page}`],
    ['issn', work.issn],
    ['keywords', latex(work.keywords.join(', '))],
    ['url', work.url],
    ['note', latex(notDoi(work))],
  ]
  const lines = fields.filter(([, value]) => value).map(([name, value]) => `  ${name} = {${value}}`)
  return `@article{${bibKey(work)},\n${lines.join(',\n')}\n}\n`
}

/** Tiap nilai dijadikan satu baris, supaya isian tidak bisa menyisipkan tanda RIS baru. */
export function ris(work: CitedWork): string {
  const fields: [string, string | number | null][] = [
    ['TY', 'JOUR'],
    ...work.authors.map(({ name }): [string, string] => {
      const { family, given } = splitName(name)
      return ['AU', given ? `${family}, ${given}` : family]
    }),
    ['TI', work.title],
    ['T2', work.journal],
    ['J2', work.abbreviation],
    ['VL', work.volume],
    ['IS', work.number],
    ['SP', work.first_page],
    ['EP', work.last_page],
    ['PY', work.year],
    ['SN', work.issn],
    ...work.keywords.map((keyword): [string, string] => ['KW', keyword]),
    ['AB', work.abstract],
    ['UR', work.url],
    ['N1', notDoi(work)],
  ]
  const lines = fields.filter(([, value]) => value !== null).map(([tag, value]) => `${tag}  - ${oneLine(String(value))}`)
  return `${[...lines, 'ER  - '].join('\r\n')}\r\n`
}
