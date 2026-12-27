/** Bahan sebuah sitasi, dan cara memecah nama penulis. */

export interface CitedWork {
  local_id: string
  title: string
  authors: { name: string; affiliation: string; orcid: string | null }[]
  journal: string
  abbreviation: string
  issn: string | null
  volume: number
  number: number
  year: number
  first_page: number
  last_page: number
  published_at: number
  abstract: string
  keywords: string[]
  /** null bila PUBLIC_URL belum diatur. */
  url: string | null
}

export interface Name {
  family: string
  given: string
}

// Kata sambung nama ditulis dengan huruf kecil, dan ikut menjadi bagian nama belakang: "Raka van Dermaga".
const PARTICLE = /^(van|von|de|der|den|la|al|el|bin|binti)$/

/** Kata terakhir dianggap nama belakang, seperti kebiasaan sitasi untuk nama Indonesia. Nama tunggal tidak punya nama depan. */
export function splitName(full: string): Name {
  const words = full.split(',')[0]!.trim().split(/\s+/)
  let start = words.length - 1
  while (start > 1 && PARTICLE.test(words[start - 1]!)) start--
  return { family: words.slice(start).join(' '), given: words.slice(0, start).join(' ') }
}

/** "Siti Nur-Aini" menjadi "S. N.-A." */
export const initials = (given: string): string =>
  given.split(/\s+/).filter(Boolean)
    .map((word) => word.split('-').filter(Boolean).map((part) => `${[...part][0]!.toUpperCase()}.`).join('-'))
    .join(' ')

export const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim()
