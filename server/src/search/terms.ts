/** Memecah teks menjadi kata dasar kira-kira, supaya "pemetaan" menemukan "memetakan". */
import { plain } from '../text.ts'

const COMMON = new Set(('ada adalah akan antara atas atau bagi bahwa bisa dalam dan dapat dari dengan di hingga ini itu juga ' +
  'karena ke lebih maka namun oleh pada para paling saat sampai sangat sebagai sebuah secara sedangkan sehingga seperti serta ' +
  'suatu telah tentang terhadap tetapi tidak untuk yaitu yang the of and in for on to with a an is are by from').split(' '))

const SUFFIX = /(nya|kan|an|i)$/

/** Awalan yang meluluhkan huruf pertama dikembalikan hurufnya: "menulis" menjadi "tulis". */
const PREFIXES: [RegExp, string][] = [
  [/^(meny|peny)(?=[aiueo])/, 's'],
  [/^(men|pen)(?=[aiueo])/, 't'],
  [/^(mem|pem)(?=[aiueo])/, 'p'],
  [/^(meng|peng|mem|pem|men|pen|me|pe|ber|ter|di|se)/, ''],
]

/** Pemotong imbuhan ringan. Sisa yang kurang dari empat huruf dibiarkan utuh. */
export function stem(word: string): string {
  const cut = (text: string, pattern: RegExp, by: string) => {
    const shorter = text.replace(pattern, by)
    return shorter.length >= 4 ? shorter : text
  }
  const short = cut(word, SUFFIX, '')
  for (const [pattern, by] of PREFIXES) {
    if (pattern.test(short)) return cut(short, pattern, by)
  }
  return short
}

export interface Term {
  stem: string
  /** Bentuk yang tertulis, untuk menyarankan ejaan. */
  word: string
}

export function terms(text: string): Term[] {
  return plain(text).split(' ').filter((word) => word && !COMMON.has(word)).map((word) => ({ stem: stem(word), word }))
}
