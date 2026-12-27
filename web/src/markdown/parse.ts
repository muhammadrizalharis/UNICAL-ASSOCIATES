/**
 * Pengurai Markdown terbatas untuk naskah. Hasilnya pohon data, bukan HTML, jadi isi naskah tidak bisa menjadi skrip.
 * Yang dikenal: judul bagian, paragraf, daftar satu tingkat, kutipan, tabel, tebal, miring, kode, dan tautan http(s).
 */
export type Inline =
  | { type: 'text' | 'code'; text: string }
  | { type: 'strong' | 'em'; children: Inline[] }
  | { type: 'link'; href: string; text: string }

export type Block =
  | { type: 'heading'; level: 2 | 3 | 4; children: Inline[] }
  | { type: 'paragraph' | 'quote'; children: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }
  | { type: 'table'; head: Inline[][]; rows: Inline[][][] }

// Panjang tiap bagian dibatasi, supaya tanda yang tidak pernah ditutup tidak membuat pencariannya lambat.
const MARK = /`([^`]{1,300})`|\*\*([^*]{1,1000})\*\*|\*([^*\s][^*]{0,999})\*|\[([^\][]{1,300})\]\((https?:\/\/[^\s()<>"]{1,1000})\)/g

export function parseInline(text: string): Inline[] {
  const nodes: Inline[] = []
  let end = 0
  const plain = (until: number) => {
    if (until > end) nodes.push({ type: 'text', text: text.slice(end, until) })
  }
  for (const match of text.matchAll(MARK)) {
    const [whole, code, strong, em, label, href] = match
    plain(match.index)
    end = match.index + whole.length
    if (code) nodes.push({ type: 'code', text: code })
    else if (strong) nodes.push({ type: 'strong', children: parseInline(strong) })
    else if (em) nodes.push({ type: 'em', children: parseInline(em) })
    else nodes.push({ type: 'link', href: href!, text: label! })
  }
  plain(text.length)
  return nodes
}

const HEADING = /^(#{1,6}) +(.+)$/
const BULLET = /^[-*] +(.+)$/
const NUMBER = /^\d{1,3}[.)] +(.+)$/
const QUOTE = /^> ?(.*)$/
const ROW = /^\|(.+)\|$/
const RULER = /^\|[\s:|-]+\|$/

const cells = (line: string) => ROW.exec(line)![1]!.split('|').map((cell) => parseInline(cell.trim()))

export function parseMarkdown(source: string): Block[] {
  const lines = source.split('\n').map((line) => line.trim())
  const blocks: Block[] = []
  let at = 0

  /** Ambil baris berurutan yang cocok dengan pola, dan kembalikan bagian dalamnya. */
  function take(pattern: RegExp): string[] {
    const found: string[] = []
    for (let match; at < lines.length && (match = pattern.exec(lines[at]!)); at++) found.push(match[1]!)
    return found
  }

  const starts = (line: string) => [HEADING, BULLET, NUMBER, QUOTE].some((pattern) => pattern.test(line))

  while (at < lines.length) {
    const line = lines[at]!
    const heading = HEADING.exec(line)
    if (!line) at++
    else if (heading) {
      const level = Math.min(Math.max(heading[1]!.length, 2), 4) as 2 | 3 | 4
      blocks.push({ type: 'heading', level, children: parseInline(heading[2]!) })
      at++
    } else if (BULLET.test(line)) blocks.push({ type: 'list', ordered: false, items: take(BULLET).map(parseInline) })
    else if (NUMBER.test(line)) blocks.push({ type: 'list', ordered: true, items: take(NUMBER).map(parseInline) })
    else if (QUOTE.test(line)) blocks.push({ type: 'quote', children: parseInline(take(QUOTE).join(' ')) })
    else if (ROW.test(line) && RULER.test(lines[at + 1] ?? '')) {
      const head = cells(line)
      at += 2
      const rows: Inline[][][] = []
      for (; at < lines.length && ROW.test(lines[at]!); at++) {
        const row = cells(lines[at]!)
        rows.push(head.map((_, i) => row[i] ?? []))
      }
      blocks.push({ type: 'table', head, rows })
    } else {
      const text = [line]
      for (at++; at < lines.length && lines[at] && !starts(lines[at]!); at++) text.push(lines[at]!)
      blocks.push({ type: 'paragraph', children: parseInline(text.join(' ')) })
    }
  }
  return blocks
}
