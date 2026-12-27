/** Bentuk teks untuk dibandingkan. */

/** Tanpa aksen dan tanda baca. Besar kecil hurufnya dipertahankan. */
export const fold = (text: string): string =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export const plain = (text: string): string => fold(text).toLowerCase()

const TITLES = new Set(['prof', 'dr', 'drs', 'dra', 'ir', 'h', 'hj'])

/** Nama tanpa gelar: "Dr. Kirana Penaloka, M.Kom." menjadi "Kirana Penaloka". */
export function bareName(name: string): string {
  const words = fold(name.split(',')[0]!).split(' ')
  while (words.length > 1 && TITLES.has(words[0]!.toLowerCase())) words.shift()
  return words.join(' ')
}

export const personKey = (name: string): string => bareName(name).toLowerCase()

/** Kemiripan 0 sampai 1 menurut potongan tiga huruf yang sama (koefisien Dice). */
export function similarity(a: string, b: string): number {
  const pieces = (text: string) => {
    const padded = `  ${plain(text)} `
    return new Set(Array.from({ length: padded.length - 2 }, (_, i) => padded.slice(i, i + 3)))
  }
  const [left, right] = [pieces(a), pieces(b)]
  return (2 * left.intersection(right).size) / (left.size + right.size)
}
