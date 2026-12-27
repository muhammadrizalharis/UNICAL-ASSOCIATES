/** Konflik kepentingan antara seseorang dan sebuah naskah. */
import type { Author, Profile } from '../../../shared/api.ts'
import { personKey, plain } from '../text.ts'

export interface Handler extends Profile {
  id: number
  name: string
}

export interface Ownership {
  author_id: number
  authors: Author[]
}

/** Alasan orang ini tidak boleh menangani naskahnya, atau null. Berlaku untuk peninjau maupun editor. */
export function conflictOf(person: Handler, { author_id: owner, authors }: Ownership): string | null {
  if (person.id === owner) return 'orang ini yang mengirim naskahnya'
  if (person.orcid && authors.some(({ orcid }) => orcid === person.orcid)) return 'ORCID-nya tercantum sebagai penulis'
  if (authors.some(({ name }) => personKey(name) === personKey(person.name))) return 'namanya sama dengan salah satu penulis'
  return null
}

/** Satu lembaga belum tentu berkonflik, jadi hanya ditampilkan sebagai peringatan. */
export function sameAffiliation(person: Handler, { authors }: Ownership): boolean {
  const mine = plain(person.affiliation)
  return mine !== '' && authors.some(({ affiliation }) => plain(affiliation) === mine)
}
