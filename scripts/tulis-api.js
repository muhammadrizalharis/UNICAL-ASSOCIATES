/**
 * Tulis docs/API.md dari kode, supaya dokumentasinya tidak pernah tertinggal.
 *
 *   npm run api                  menulis
 *   npm run api -- --periksa     gagal bila berkasnya sudah usang
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { build } from '../server/src/app.ts'
import { loadSettings } from '../server/src/settings.ts'

const BERKAS = new URL('../docs/API.md', import.meta.url)

const PEMBUKA = `# API

> Berkas ini dibuat otomatis oleh \`scripts/tulis-api.js\`. Jangan disunting langsung.

- Jalur bertanda 🔓 terbuka untuk umum. Yang lain butuh cookie sesi dari \`POST /api/auth/login\`.
- Tanda 🔎 berarti khusus peninjau, 🖋️ khusus editor, dan 🛡️ khusus admin. Tanpa tanda berarti semua yang sudah masuk.
- Permintaan selain \`GET\` wajib menyertakan header \`X-Requested-With: unical\`, dan isinya dikirim sebagai JSON.
- Isian yang tidak dikenal ditolak. Kesalahan dikirim sebagai \`{"detail": "pesan"}\`.
- Naskah milik orang lain dan naskah yang tidak ada dijawab sama, yaitu 404.
- Bentuk jawabannya ada di \`shared/base.ts\` dan \`shared/api.ts\`. Contoh pemakaiannya ada di \`contoh/unduh-sitasi.js\`.
`

const KELOMPOK = [
  ['Sistem', /^\/api\/health/],
  ['Arsip umum', /^\/api\/(journals|issues|articles|people|search|statistics)/],
  ['Akun', /^\/api\/(auth\/|profile)/],
  ['Naskah sendiri', /^\/api\/manuscripts/],
  ['Tinjauan', /^\/api\/reviews/],
  ['Meja redaksi', /^\/api\/editor\//],
  ['Pengelolaan', /^\/api\/manage\//],
]

const TANDA = { public: ' 🔓', user: '', reviewer: ' 🔎', editor: ' 🖋️', admin: ' 🛡️' }

function tulisJalur({ method, path, access, summary, query, body }) {
  const isian = Object.entries(query ?? body ?? {}).map(
    ([nama, { shape, required }]) => `| \`${nama}\` | ${shape.replaceAll('|', '\\|')} | ${required ? 'ya' : 'tidak'} |`,
  )
  const tabel = isian.length ? ['', '| Isian | Bentuk | Wajib |', '|---|---|---|', ...isian] : []
  return [`### \`${method} ${path}\`${TANDA[access]}`, '', summary, ...tabel, ''].join('\n')
}

function susun() {
  const app = build({ ...loadSettings({}), databasePath: ':memory:' })
  app.close()
  const bagian = KELOMPOK.map(([nama, pola]) => {
    const jalur = app.routes.filter(({ path }) => pola.test(path))
    return `## ${nama}\n\n${jalur.map(tulisJalur).join('\n')}`
  })
  const tercatat = app.routes.filter(({ path }) => KELOMPOK.some(([, pola]) => pola.test(path)))
  if (tercatat.length !== app.routes.length) throw new Error('Ada jalur yang belum masuk kelompok mana pun.')
  return [PEMBUKA, ...bagian].join('\n')
}

const isi = susun()
if (!process.argv.includes('--periksa')) writeFileSync(BERKAS, isi)
else if (readFileSync(BERKAS, 'utf8') !== isi) {
  console.error('docs/API.md sudah usang. Jalankan: npm run api')
  process.exitCode = 1
}
