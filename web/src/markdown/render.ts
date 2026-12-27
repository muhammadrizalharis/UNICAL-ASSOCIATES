/** Mengubah hasil pengurai menjadi elemen React. Ditulis tanpa JSX supaya bisa diuji langsung oleh Node. */
import { createElement as h, useMemo, type ReactNode } from 'react'
import { parseMarkdown, type Block, type Inline } from './parse.ts'

const HEADING = { 2: 'mt-4 text-xl font-semibold', 3: 'mt-2 text-lg font-semibold', 4: 'font-semibold' }

function inline(nodes: Inline[]): ReactNode[] {
  return nodes.map((node, key) => {
    switch (node.type) {
      case 'text': return node.text
      case 'code': return h('code', { key, className: 'rounded bg-raised px-1 text-[0.9em]' }, node.text)
      case 'link': return h('a', { key, href: node.href, target: '_blank', rel: 'noopener noreferrer nofollow ugc', className: 'underline' }, node.text)
      default: return h(node.type, { key }, ...inline(node.children))
    }
  })
}

function block(node: Block, key: number): ReactNode {
  switch (node.type) {
    case 'heading': return h(`h${node.level}`, { key, className: HEADING[node.level] }, ...inline(node.children))
    case 'paragraph': return h('p', { key }, ...inline(node.children))
    case 'quote': return h('blockquote', { key, className: 'border-l-4 border-line pl-4 text-muted italic' }, ...inline(node.children))
    case 'list': return h(
      node.ordered ? 'ol' : 'ul', { key, className: `grid gap-1 pl-6 ${node.ordered ? 'list-decimal' : 'list-disc'}` },
      ...node.items.map((item, i) => h('li', { key: i }, ...inline(item))),
    )
    // Tabel lebar bergulir sendiri, supaya halamannya tidak ikut melebar di HP.
    case 'table': return h('div', { key, className: 'overflow-x-auto', tabIndex: 0, role: 'group', 'aria-label': 'Tabel' }, h(
      'table', { className: 'w-full border-y-2 border-text text-left font-sans text-sm' },
      h('thead', null, h('tr', null, ...node.head.map((cell, i) => h('th', { key: i, className: 'border-b border-text px-2 py-1.5' }, ...inline(cell))))),
      h('tbody', null, ...node.rows.map((row, i) => h('tr', { key: i }, ...row.map((cell, j) => h('td', { key: j, className: 'px-2 py-1.5' }, ...inline(cell)))))),
    ))
  }
}

export function Markdown({ source }: { source: string }) {
  const blocks = useMemo(() => parseMarkdown(source), [source])
  return h('div', { className: 'grid min-w-0 gap-3 font-serif text-[1.05rem] leading-relaxed break-words' }, ...blocks.map(block))
}
