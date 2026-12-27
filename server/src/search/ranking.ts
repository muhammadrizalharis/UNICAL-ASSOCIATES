/**
 * Peringkat BM25F: satu artikel dinilai dari beberapa bagian dengan bobot berbeda. Rumusnya dijelaskan di
 * docs/PENCARIAN.md.
 */
import { plain } from '../text.ts'
import { oneTypoApart } from './spelling.ts'
import { terms, type Term } from './terms.ts'

const WEIGHTS = { title: 5, authors: 4, keywords: 4, abstract: 1.5, body: 0.5 }
type Part = keyof typeof WEIGHTS
const PARTS = Object.keys(WEIGHTS) as Part[]
const K1 = 1.2
const B = 0.6
const PHRASE_BONUS = 1.5
/** Kata terakhir boleh belum selesai diketik. Awalan yang cocok dihitung lebih rendah. */
const PREFIX_VALUE = 0.6

export type Searchable = { id: number } & Record<Part, string>

interface Entry {
  id: number
  /** Kemunculan tiap kata, sudah dikalikan bobot dan disesuaikan dengan panjang bagiannya. */
  weights: Map<string, number>
  title: string
}

export class Ranking {
  readonly #entries: Entry[]
  readonly #frequency = new Map<string, number>()
  readonly #words = new Map<string, string>()

  constructor(documents: Searchable[]) {
    const split = documents.map((document) => ({
      document, parts: PARTS.map((part) => [part, terms(document[part])] as const),
    }))
    const average = PARTS.map((_, i) => split.reduce((sum, { parts }) => sum + parts[i]![1].length, 0) / split.length || 1)
    this.#entries = split.map(({ document, parts }) => {
      const weights = new Map<string, number>()
      for (const [i, [part, list]] of parts.entries()) {
        const value = WEIGHTS[part] / (1 - B + (B * list.length) / average[i]!)
        for (const { stem, word } of list) {
          weights.set(stem, (weights.get(stem) ?? 0) + value)
          if (!this.#words.has(stem)) this.#words.set(stem, word)
        }
      }
      for (const stem of weights.keys()) this.#frequency.set(stem, (this.#frequency.get(stem) ?? 0) + 1)
      return { id: document.id, weights, title: ` ${plain(document.title)} ` }
    })
  }

  /** Kata di indeks yang dianggap cocok, beserta nilainya. */
  #matches({ stem, word }: Term, last: boolean): [string, number][] {
    if (this.#frequency.has(stem)) return [[stem, 1]]
    if (!last || word.length < 3) return []
    return [...this.#words].filter(([, known]) => known.startsWith(word)).map(([known]) => [known, PREFIX_VALUE])
  }

  /** Nomor artikel dari yang paling cocok. Artikel yang tidak memuat satu kata pun tidak ikut. */
  search(query: string): number[] {
    const asked = terms(query)
    const wanted = asked.map((term, i) => this.#matches(term, i === asked.length - 1))
    const phrase = ` ${plain(query)} `
    const scored = this.#entries.flatMap(({ id, weights, title }) => {
      let score = 0
      let found = 0
      for (const options of wanted) {
        const best = Math.max(0, ...options.map(([stem, value]) => {
          const weight = weights.get(stem)
          if (!weight) return 0
          const having = this.#frequency.get(stem)!
          const rarity = Math.log(1 + (this.#entries.length - having + 0.5) / (having + 0.5))
          return (value * rarity * weight) / (K1 + weight)
        }))
        score += best
        if (best) found++
      }
      if (!found) return []
      const bonus = asked.length > 1 && title.includes(phrase) ? PHRASE_BONUS : 1
      return [{ id, score: score * bonus * (found / wanted.length) }]
    })
    return scored.sort((a, b) => b.score - a.score || b.id - a.id).map(({ id }) => id)
  }

  /** Kueri dengan kata yang tidak dikenal diganti kata terdekat, atau null bila tidak ada yang perlu diganti. */
  suggest(query: string): string | null {
    let changed = false
    const words = plain(query).split(' ').map((word) => {
      const [term] = terms(word)
      if (!term || word.length < 4 || this.#matches(term, true).length) return word
      const near = [...this.#words].filter(([, known]) => oneTypoApart(word, known))
        .sort(([a], [b]) => this.#frequency.get(b)! - this.#frequency.get(a)!)[0]
      if (near) changed = true
      return near?.[1] ?? word
    })
    return changed ? words.join(' ') : null
  }
}
