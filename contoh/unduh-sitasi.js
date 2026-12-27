/**
 * Cari artikel lewat API, lalu gabungkan sitasinya menjadi satu berkas BibTeX. Tidak perlu akun atau pustaka tambahan.
 *
 *   node contoh/unduh-sitasi.js "perpustakaan keliling" > pustaka.bib
 *
 * Alamat lain bisa diisi lewat variabel ALAMAT.
 */
const ALAMAT = (process.env.ALAMAT ?? 'http://localhost:8000').replace(/\/+$/, '')

async function ambil(jalur) {
  const jawaban = await fetch(`${ALAMAT}/api${jalur}`)
  if (!jawaban.ok) throw new Error((await jawaban.json()).detail)
  return jawaban
}

/** Semua artikel yang cocok, dari yang paling relevan. Hasil pencarian dibagi per sepuluh artikel. */
async function* cari(q) {
  for (let page = 1, pages = 1; page <= pages; page++) {
    const hasil = await (await ambil(`/search?${new URLSearchParams({ q, page })}`)).json()
    pages = hasil.pages
    yield* hasil.articles
  }
}

const pencarian = process.argv[2]
if (!pencarian) {
  console.error('Pakai: node contoh/unduh-sitasi.js "kata yang dicari"')
  process.exit(1)
}

let jumlah = 0
for await (const { id } of cari(pencarian)) {
  console.log(await (await ambil(`/articles/${id}/citation?format=bib`)).text())
  jumlah++
}
console.error(`${jumlah} artikel ditulis.`)
