import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { parseInline, parseMarkdown } from '../src/markdown/parse.ts'
import { Markdown } from '../src/markdown/render.ts'

const render = (source: string) => renderToStaticMarkup(createElement(Markdown, { source })).replace(/ class="[^"]*"/g, '')

test('bagian yang dikenal', () => {
  const html = render('# Hasil\n\nDua **kata** dan `kode`\nlanjutan.\n\n- satu\n- dua\n\n1. awal\n2. akhir\n\n> kutipan\n> panjang')
  assert.match(html, /<h2>Hasil<\/h2><p>Dua <strong>kata<\/strong> dan /)
  assert.match(html, /<code>kode<\/code> lanjutan\.<\/p><ul><li>satu<\/li><li>dua<\/li><\/ul><ol><li>awal<\/li><li>akhir<\/li><\/ol>/)
  assert.match(html, /<blockquote>kutipan panjang<\/blockquote>/)
  assert.deepEqual(parseInline('**a** *b*'), [
    { type: 'strong', children: [{ type: 'text', text: 'a' }] }, { type: 'text', text: ' ' }, { type: 'em', children: [{ type: 'text', text: 'b' }] },
  ])
})

test('tabel: baris yang kurang dilengkapi, dan yang lebih dipotong', () => {
  const [table] = parseMarkdown('| A | B |\n|---|---|\n| 1 |\n| 1 | 2 | 3 |')
  assert.ok(table?.type === 'table')
  assert.deepEqual(table.rows.map((row) => row.length), [2, 2])
  assert.equal(parseMarkdown('| bukan | tabel |')[0]?.type, 'paragraph')
})

test('HTML dan tautan berbahaya tetap menjadi teks', () => {
  const attacks = [
    '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '[klik](javascript:alert(1))', '[klik](data:text/html,x)',
    '[klik](https://a.example/"onmouseover="alert(1))', '![x](https://a.example/x.png)', '**<b onclick=x>**', '[x](//a.example)', '[x](/api/auth/logout)',
  ]
  for (const attack of attacks) {
    const html = render(attack)
    assert.doesNotMatch(html, /<(script|img|b)\b|<[^>]*(onerror|onclick|onmouseover|javascript:)/, attack)
  }
  assert.equal(
    render('[situs](https://a.example/x?y=1&z=2)'),
    '<div><p><a href="https://a.example/x?y=1&amp;z=2" target="_blank" rel="noopener noreferrer nofollow ugc">situs</a></p></div>',
  )
})

test('naskah panjang yang sengaja dibuat jahat tetap cepat', () => {
  for (const piece of ['*', '**a', '[', '[a](', '`', '| a ', '> ', '#', '# ', '- ', '[a](https://', '|\n|-|\n']) {
    const source = piece.repeat(Math.ceil(60_000 / piece.length))
    const started = performance.now()
    render(source)
    assert.ok(performance.now() - started < 1500, `${JSON.stringify(piece)}: ${Math.round(performance.now() - started)} ms`)
  }
})
