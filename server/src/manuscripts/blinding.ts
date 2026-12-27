/** Mencari identitas yang tertulis di dalam teks, supaya tinjauan tetap buta di kedua arah. */
import { bareName, fold } from '../text.ts'

export interface Identity {
  name: string
  orcid: string | null
}

// Panjangnya dibatasi supaya teks panjang yang sengaja dibuat jahat tidak memperlambat server.
const EMAIL = /[\w.+-]{1,64}@[\w-]{1,63}\.[a-z]/i

function includesName(text: string, name: string): boolean {
  const bare = bareName(name)
  // Nama satu kata, misalnya "Bunga", hanya dicocokkan bila huruf besarnya juga sama.
  const same = (value: string) => (bare.includes(' ') ? value.toLowerCase() : value)
  return bare !== '' && ` ${same(fold(text))} `.includes(` ${same(bare)} `)
}

/** Nama orang pertama yang disebut di salah satu teks, atau null. */
export function mentioned(texts: string[], people: Identity[]): string | null {
  const found = people.find(({ name, orcid }) => texts.some((text) =>
    includesName(text, name) || (orcid && text.replaceAll('-', '').includes(orcid.replaceAll('-', '')))))
  return found?.name ?? null
}

export const hasEmail = (texts: string[]): boolean => texts.some((text) => EMAIL.test(text))
