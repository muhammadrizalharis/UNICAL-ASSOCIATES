/** Pemeriksa naskah sebelum dikirim. Temuan "error" harus dibereskan, "warning" boleh diabaikan. */
import type { Author, Content, Finding } from '../../../shared/api.ts'
import { isOrcid } from '../../../shared/identifiers.ts'
import { personKey, plain, similarity } from '../text.ts'
import { hasEmail, mentioned } from './blinding.ts'

/** Judul yang kemiripannya mencapai angka ini dianggap perlu dilihat. */
export const SIMILAR = 0.7

const countWords = (text: string) => plain(text).split(' ').filter(Boolean).length

function* checkContent({ title, abstract, keywords, body }: Content): Generator<Finding> {
  if (title.length < 15) yield { level: 'error', message: 'Judul terlalu pendek (paling sedikit 15 huruf).' }
  else if (title === title.toUpperCase()) yield { level: 'warning', message: 'Judul ditulis dengan huruf besar semua.' }

  const words = countWords(abstract)
  if (words < 30) yield { level: 'error', message: `Abstrak baru ${words} kata (paling sedikit 30).` }
  else if (words > 300) yield { level: 'warning', message: `Abstrak ${words} kata. Kebanyakan jurnal membatasi 300.` }

  if (keywords.length < 3) yield { level: 'error', message: 'Tulis paling sedikit 3 kata kunci.' }
  else if (new Set(keywords.map(plain)).size < keywords.length) yield { level: 'warning', message: 'Ada kata kunci yang berulang.' }

  if (countWords(body) < 80) yield { level: 'error', message: 'Isi naskah terlalu pendek (paling sedikit 80 kata).' }
  else if (!/^#+ *(daftar pustaka|referensi|rujukan)/im.test(body)) yield { level: 'warning', message: 'Isi naskah belum punya bagian "Daftar Pustaka".' }
}

function* checkAuthors(authors: Author[]): Generator<Finding> {
  if (!authors.length) yield { level: 'error', message: 'Isi paling sedikit satu penulis.' }
  const names = new Set<string>()
  const numbers = new Set<string>()
  for (const [i, { name, affiliation, orcid }] of authors.entries()) {
    const who = name || `Penulis ke-${i + 1}`
    if (!name) yield { level: 'error', message: `${who} belum bernama.` }
    if (!affiliation) yield { level: 'error', message: `Lembaga ${who} belum diisi.` }
    if (!orcid) yield { level: 'warning', message: `${who} belum mencantumkan ORCID.` }
    else if (!isOrcid(orcid)) yield { level: 'error', message: `ORCID ${who} salah: angka periksanya tidak cocok.` }
    if (names.has(personKey(name)) || (orcid && numbers.has(orcid))) yield { level: 'error', message: `${who} tercantum dua kali.` }
    names.add(personKey(name))
    if (orcid) numbers.add(orcid)
  }
}

/** Peninjau membaca isinya, jadi identitas penulis tidak boleh tertulis di sana. */
function* checkBlind({ title, abstract, keywords, body, reply }: Content, authors: Author[]): Generator<Finding> {
  const texts = [title, abstract, keywords.join('\n'), body, reply]
  const name = mentioned(texts, authors.filter((author) => author.name))
  if (name) yield { level: 'error', message: `Nama atau ORCID ${name} tertulis di naskah. Hapus supaya peninjau tidak mengenali penulisnya.` }
  if (hasEmail(texts)) yield { level: 'error', message: 'Ada alamat email di naskah. Hapus supaya peninjau tidak mengenali penulisnya.' }
}

export interface Known {
  title: string
  /** Tempat judul itu berada, misalnya "sudah terbit". */
  source: string
}

export function similarTitles(title: string, known: Known[]): (Known & { score: number })[] {
  return known
    .map((other) => ({ ...other, score: similarity(title, other.title) }))
    .filter(({ score }) => score >= SIMILAR)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
}

export function checkManuscript(content: Content, authors: Author[], version: number, known: Known[]): Finding[] {
  const findings = [...checkContent(content), ...checkAuthors(authors), ...checkBlind(content, authors)]
  if (version > 1 && content.reply.length < 20) findings.push({ level: 'error', message: 'Tulis tanggapan atas tinjauan sebelumnya.' })
  for (const { title, source, score } of similarTitles(content.title, known)) {
    findings.push({ level: score === 1 ? 'error' : 'warning', message: `Judulnya ${score === 1 ? 'sama' : 'mirip'} dengan "${title}" (${source}).` })
  }
  return findings.sort((a, b) => Number(a.level === 'warning') - Number(b.level === 'warning'))
}
