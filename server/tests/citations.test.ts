import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bibtex, ris } from '../src/citations/files.ts'
import { citationTags, html, jsonLd } from '../src/citations/meta.ts'
import { apa, ieee } from '../src/citations/styles.ts'
import { initials, splitName, type CitedWork } from '../src/citations/work.ts'

const people = (...names: string[]) => names.map((name) => ({ name, affiliation: 'Universitas Contoh', orcid: null }))

const WORK: CitedWork = {
  local_id: 'unical:jki.2025.0001', title: 'Pemetaan Rute Perpustakaan Keliling', authors: people('Rimba Kertasari', 'Damar van Dermaga', 'Tirta'),
  journal: 'Jurnal Karangan Informatika', abbreviation: 'J. Karangan Inform.', issn: '9999-1013', volume: 2, number: 1, year: 2025,
  first_page: 11, last_page: 19, published_at: Date.UTC(2025, 3, 6), abstract: 'Rute lama terlalu panjang.', keywords: ['graf', 'rute'], url: null,
}

const plainText = (segments: { text: string }[]) => segments.map(({ text }) => text).join('')

test('nama dipecah menjadi nama belakang dan inisial', () => {
  assert.deepEqual(splitName('Rimba Ayu Kertasari'), { family: 'Kertasari', given: 'Rimba Ayu' })
  assert.deepEqual(splitName('Damar van Dermaga'), { family: 'van Dermaga', given: 'Damar' })
  assert.deepEqual(splitName('Tirta'), { family: 'Tirta', given: '' })
  assert.deepEqual(splitName('Kirana Penaloka, M.Contoh'), { family: 'Penaloka', given: 'Kirana' })
  assert.equal(initials('Siti Nur-Aini'), 'S. N.-A.')
})

test('gaya APA', () => {
  assert.equal(
    plainText(apa(WORK)),
    'Kertasari, R., van Dermaga, D., & Tirta. (2025). Pemetaan Rute Perpustakaan Keliling. Jurnal Karangan Informatika, 2(1), 11–19.',
  )
  assert.deepEqual(apa(WORK).filter(({ italic }) => italic).map(({ text }) => text), ['Jurnal Karangan Informatika, 2'])
  const alone = { ...WORK, authors: people('Rimba Kertasari'), title: 'Perlukah Rute Baru?', first_page: 5, last_page: 5, url: 'https://arsip.example/artikel/1' }
  assert.equal(plainText(apa(alone)), 'Kertasari, R. (2025). Perlukah Rute Baru? Jurnal Karangan Informatika, 2(1), 5. https://arsip.example/artikel/1')
  assert.match(plainText(apa({ ...WORK, authors: people('Rimba Kertasari', 'Arka Naskahwan') })), /^Kertasari, R., & Naskahwan, A. \(2025\)/)
  const crowd = people(...Array.from({ length: 22 }, (_, i) => `Orang Ke${i + 1}`))
  assert.match(plainText(apa({ ...WORK, authors: crowd })), /Ke19, O., \. \. \. Ke22, O. \(2025\)/)
  assert.match(plainText(apa({ ...WORK, authors: crowd.slice(0, 20) })), /Ke19, O., & Ke20, O. \(2025\)/)
})

test('gaya IEEE', () => {
  assert.equal(
    plainText(ieee(WORK)),
    'R. Kertasari, D. van Dermaga, and Tirta, “Pemetaan Rute Perpustakaan Keliling,” J. Karangan Inform., vol. 2, no. 1, pp. 11–19, 2025.',
  )
  assert.match(plainText(ieee({ ...WORK, authors: people('A Satu', 'B Dua') })), /^A. Satu and B. Dua, /)
  assert.match(plainText(ieee({ ...WORK, authors: people('A Satu', 'B Dua', 'C Tiga', 'D Empat', 'E Lima', 'F Enam', 'G Tujuh') })), /^A. Satu et al., “/)
  assert.match(plainText(ieee({ ...WORK, title: 'Perlukah?', last_page: 11, url: 'https://arsip.example/artikel/1' })), /“Perlukah\?” .* p. 11, 2025. \[Online\]. Available: https/)
})

test('BibTeX', () => {
  assert.equal(bibtex(WORK), `@article{kertasari2025pemetaan,
  author = {Kertasari, Rimba and van Dermaga, Damar and {Tirta}},
  title = {{Pemetaan Rute Perpustakaan Keliling}},
  journal = {Jurnal Karangan Informatika},
  year = {2025},
  volume = {2},
  number = {1},
  pages = {11--19},
  issn = {9999-1013},
  keywords = {graf, rute},
  note = {ID lokal unical:jki.2025.0001 (bukan DOI)}
}
`)
})

test('BibTeX: tanda khusus di isian tidak merusak berkasnya', () => {
  const text = bibtex({ ...WORK, title: 'Biaya 50% & {hemat}} \\input{rahasia} $x_1$ #1 ~ ^', authors: people('Élan Über-Öst') })
  assert.ok(text.includes('title = {{Biaya 50\\% \\& \\textbraceleft{}hemat\\textbraceright{}\\textbraceright{} \\textbackslash{}input\\textbraceleft{}rahasia\\textbraceright{} \\$x\\_1\\$ \\#1 \\textasciitilde{} \\textasciicircum{}}}'))
  assert.match(text, /^@article\{uberost2025biaya,/)
  const depth = [...text].reduce((level, sign) => level + (sign === '{' ? 1 : sign === '}' ? -1 : 0), 0)
  assert.equal(depth, 0)
})

test('RIS: satu baris untuk tiap isian, dan isian tidak bisa menyisipkan baris baru', () => {
  const lines = ris({ ...WORK, abstract: 'Baris satu.\nER  - \r\nTY  - BOOK' }).split('\r\n')
  assert.deepEqual(lines.slice(0, 5), ['TY  - JOUR', 'AU  - Kertasari, Rimba', 'AU  - van Dermaga, Damar', 'AU  - Tirta', 'TI  - Pemetaan Rute Perpustakaan Keliling'])
  assert.equal(lines.filter((line) => line.startsWith('TY')).length, 1)
  assert.deepEqual(lines.filter((line) => line.startsWith('ER')), ['ER  - '])
  assert.ok(lines.includes('AB  - Baris satu. ER - TY - BOOK'))
  assert.ok(lines.includes('N1  - ID lokal unical:jki.2025.0001 (bukan DOI)'))
  assert.ok(lines.every((line) => line === '' || /^[A-Z][A-Z0-9] {2}- /.test(line)))
})

test('pengenal lokal tidak pernah ditulis sebagai DOI', () => {
  for (const text of [bibtex(WORK), ris(WORK), citationTags(WORK), jsonLd(WORK), plainText(apa(WORK)), plainText(ieee(WORK))]) {
    assert.doesNotMatch(text.replaceAll('bukan DOI', ''), /doi|10\.\d{4}/i)
  }
})

test('metadata: isian tidak bisa keluar dari atribut atau elemennya', () => {
  const evil = `"><script>alert(1)</script></script><!-- ' & \u2028`
  const work = { ...WORK, title: evil, abstract: evil, keywords: [evil], authors: [{ name: evil, affiliation: evil, orcid: '0000-0000-0000-1012' }] }
  const tags = citationTags(work)
  assert.doesNotMatch(tags, /<script|<!--/)
  for (const line of tags.split('\n')) assert.match(line.trim(), /^<meta name="citation_\w+" content="[^"<>]*">$/)

  const data = jsonLd(work)
  const inner = data.slice('<script type="application/ld+json">'.length, -'</script>'.length)
  assert.doesNotMatch(inner, /[<>&\u2028]/)
  const parsed = JSON.parse(inner)
  assert.deepEqual([parsed.headline, parsed.author[0].name], [evil, evil])
  assert.equal(html(`<a href='x'>&"`), '&lt;a href=&#39;x&#39;&gt;&amp;&quot;')
})

test('metadata: tag yang dibaca mesin pencari', () => {
  const tags = citationTags({ ...WORK, url: 'https://arsip.example/artikel/1' })
  for (const [name, value] of [
    ['title', WORK.title], ['author', 'Tirta'], ['publication_date', '2025/04/06'], ['journal_title', WORK.journal], ['issn', '9999-1013'],
    ['volume', '2'], ['issue', '1'], ['firstpage', '11'], ['lastpage', '19'], ['abstract_html_url', 'https://arsip.example/artikel/1'],
  ]) assert.ok(tags.includes(`<meta name="citation_${name}" content="${value}">`), name)
  assert.doesNotMatch(citationTags(WORK), /html_url/)
})
