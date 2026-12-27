/** Alur lengkap lewat peramban sungguhan, terhadap container yang sedang berjalan. */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { addPerson, ADDRESS, ADMIN, ADMIN_PASSWORD, closeBrowser, enter, openMenu, openPage, PASSWORD, signIn } from './bantu.ts'

const TITLE = 'Penyiraman Taman Atap Menurut Kelembapan Tanah'
const SENTENCE = 'Katup air dibuka hanya bila kelembapan tanah turun di bawah batas yang sudah ditentukan bersama petugas taman.'
const BODY = `## Metode\n\n${Array(8).fill(SENTENCE).join(' ')}\n\n| Hari | Air |\n|---|---|\n| Senin | 12 liter |\n\n## Daftar Pustaka\n\n- Tim Contoh. (2022). *Buku karangan*.`

before(async () => {
  await addPerson('uji-editor', 'Lintang Aksarani', 'editor')
  await addPerson('uji-tinjau-1', 'Kirana Penaloka', 'reviewer')
  await addPerson('uji-tinjau-2', 'Bayu Tintamas', 'reviewer')
})
after(closeBrowser)

async function openAs(t, username) {
  const page = await openPage(t)
  await enter(page, username)
  return page
}

async function review(t, username, comments) {
  const page = await openAs(t, username)
  await page.getByRole('link', { name: TITLE }).click()
  await page.getByRole('heading', { name: 'Tinjauan Anda' }).waitFor()
  assert.doesNotMatch(await page.getByRole('main').innerText(), /Rimba|Kertasari|Universitas Contoh/)
  for (const label of ['Kebaruan', 'Metode', 'Kejelasan']) await page.getByLabel(label).selectOption('4')
  await page.getByLabel('Rekomendasi').selectOption('accept')
  await page.getByLabel('Catatan untuk penulis').fill(comments)
  await page.getByLabel('Catatan untuk editor').fill('Hanya untuk editor.')
  await page.getByRole('button', { name: 'Kirim tinjauan' }).click()
  await page.getByText('Rekomendasi: terima.').waitFor()
}

async function decide(page, decision, letter) {
  await page.getByLabel('Keputusan').selectOption({ label: decision })
  await page.getByLabel('Surat untuk penulis').fill(letter)
  await page.getByRole('button', { name: 'Kirim keputusan' }).click()
  await page.getByRole('heading', { name: 'Putuskan' }).waitFor({ state: 'detached' })
}

test('dari jurnal kosong sampai artikel terbit dan dikutip', async (t) => {
  const admin = await openPage(t)
  await enter(admin, ADMIN, ADMIN_PASSWORD)
  await openMenu(admin, 'Kelola')
  await admin.getByRole('button', { name: 'Tambah jurnal' }).click()
  await admin.getByLabel('Kode').fill('juk')
  await admin.getByLabel('Nama jurnal').fill('Jurnal Uji Karangan')
  await admin.getByLabel('Singkatan').fill('J. Uji Karang.')
  await admin.getByLabel('ISSN').fill('9999-9993')
  await admin.getByLabel('Cakupan').fill('Jurnal karangan untuk pengujian.')
  await admin.getByRole('button', { name: 'Simpan' }).click()
  await admin.getByRole('alert').filter({ hasText: 'ISSN salah' }).waitFor()
  await admin.getByLabel('ISSN').fill('9999-9994')
  await admin.getByRole('button', { name: 'Simpan' }).click()
  await admin.getByText('juk · 9999-9994').waitFor()

  const author = await openPage(t)
  await author.getByRole('link', { name: 'Masuk' }).click()
  await author.getByRole('button', { name: 'Belum punya akun' }).click()
  await author.getByLabel('Nama pengguna').fill('uji-penulis')
  await author.getByLabel('Nama lengkap').fill('Rimba Kertasari')
  await author.getByLabel('Kata sandi').fill(PASSWORD)
  await author.getByRole('button', { name: 'Daftar', exact: true }).click()
  await author.getByRole('link', { name: 'Tulis naskah baru' }).click()
  await author.getByLabel('Judul', { exact: true }).fill(TITLE)
  await author.getByLabel('Abstrak').fill('Terlalu pendek.')
  await author.getByLabel('Kata kunci').fill('taman atap, kelembapan, hemat air')
  await author.getByLabel('Lembaga').fill('Universitas Contoh')
  await author.getByLabel('ORCID').fill('0000000000001013')
  await author.getByText('angka periksanya tidak cocok').waitFor()
  await author.getByLabel('Isi naskah').fill(`${BODY}\n\nDitulis oleh Rimba Kertasari.`)
  await author.getByRole('button', { name: 'Simpan konsep' }).click()

  await author.getByRole('button', { name: 'Simpan dan periksa' }).click()
  const findings = author.getByRole('list', { name: 'Hasil pemeriksaan' })
  assert.match(await findings.innerText(), /Abstrak baru 2 kata[^]*ORCID Rimba Kertasari salah[^]*tertulis di naskah/)
  await author.getByLabel('Abstrak').fill(Array(3).fill(SENTENCE).join(' '))
  await author.getByLabel('ORCID').fill('https://orcid.org/0000000000001012')
  await author.getByLabel('Isi naskah').fill(BODY)
  assert.equal(await author.getByLabel('ORCID').inputValue(), '0000-0000-0000-1012')
  await author.getByRole('button', { name: 'Lihat hasilnya' }).click()
  await author.getByRole('cell', { name: '12 liter' }).waitFor()
  await author.getByRole('button', { name: 'Kirim ke editor' }).click()
  await author.getByRole('dialog').getByRole('button', { name: 'Kirim' }).click()
  await author.getByText('Naskah sedang menunggu editor').waitFor()

  const editor = await openAs(t, 'uji-editor')
  await editor.getByRole('link', { name: TITLE }).click()
  for (const name of ['Bayu Tintamas', 'Kirana Penaloka']) {
    await editor.getByRole('button', { name: `Tugaskan ${name}` }).click()
    await editor.getByRole('button', { name: `Batalkan tugas ${name}` }).waitFor()
  }
  await review(t, 'uji-tinjau-1', 'Jelaskan cara menentukan batas kelembapannya.')
  await review(t, 'uji-tinjau-2', 'Sebutkan jenis tanamannya di bagian metode.')
  await editor.reload()
  await decide(editor, 'Minta revisi', 'Mohon lengkapi dua hal yang ditanyakan peninjau.')

  await author.reload()
  const notes = author.getByRole('list', { name: 'Catatan peninjau versi 1' })
  assert.match(await notes.innerText(), /Peninjau 1[^]*Peninjau 2/)
  assert.doesNotMatch(await author.getByRole('main').innerText(), /Kirana|Penaloka|Bayu|Tintamas|Hanya untuk editor/)
  await author.getByLabel('Tanggapan atas tinjauan').fill('Batas kelembapan dan jenis tanaman sudah ditambahkan.')
  await author.getByRole('button', { name: 'Kirim revisi' }).click()
  await author.getByRole('dialog').getByRole('button', { name: 'Kirim' }).click()
  await author.getByText('Naskah sedang menunggu editor').waitFor()

  await openMenu(editor, 'Redaksi')
  await editor.getByLabel('Volume').fill('1')
  await editor.getByLabel('Nomor', { exact: true }).fill('1')
  await editor.getByLabel('Tahun').fill('2026')
  await editor.getByRole('button', { name: 'Buka nomor terbitan' }).click()
  await editor.getByText('Vol. 1 No. 1 dibuka.').waitFor()
  await editor.getByRole('link', { name: TITLE }).click()
  await editor.getByText('Tanggapan penulis atas tinjauan').waitFor()
  await decide(editor, 'Terima', 'Selamat, naskah ini diterima untuk diterbitkan.')
  await editor.getByLabel('Halaman awal').fill('1')
  await editor.getByLabel('Halaman akhir').fill('8')
  await editor.getByRole('button', { name: 'Terbitkan' }).click()
  await editor.getByRole('link', { name: 'Buka artikel yang terbit' }).waitFor()

  const guest = await openPage(t)
  await guest.getByLabel('Cari artikel').fill('kelembapan taman')
  await guest.keyboard.press('Enter')
  await guest.getByRole('link', { name: TITLE }).click()
  await guest.getByText('Kertasari, R. (2026).').waitFor()
  await guest.getByRole('button', { name: 'Salin sitasi APA' }).click()
  await guest.getByRole('button', { name: 'Salin sitasi APA' }).filter({ hasText: 'Tersalin' }).waitFor()
  assert.equal(await guest.evaluate(() => navigator.clipboard.readText()), `Kertasari, R. (2026). ${TITLE}. Jurnal Uji Karangan, 1(1), 1–8.`)
  const [download] = await Promise.all([guest.waitForEvent('download'), guest.getByRole('link', { name: 'BibTeX' }).click()])
  assert.match(download.suggestedFilename(), /^artikel-\d+\.bib$/)
  assert.match(readFileSync(await download.path(), 'utf8'), /^@article\{kertasari2026penyiraman,/)
  assert.doesNotMatch(await guest.content(), /Kirana|Bayu|Lintang/)

  await guest.getByRole('link', { name: 'Rimba Kertasari' }).click()
  await guest.getByRole('heading', { name: 'Rimba Kertasari' }).waitFor()
  await guest.goBack()
  await guest.getByRole('heading', { name: TITLE }).waitFor()
})

test('halaman artikel terbaca tanpa JavaScript, lengkap dengan metadatanya', async () => {
  const page = await (await fetch(`${ADDRESS}/artikel/1`)).text()
  for (const part of [`<h1>${TITLE}</h1>`, `<meta name="citation_title" content="${TITLE}">`, '<meta name="citation_author" content="Rimba Kertasari">', '<script type="application/ld+json">']) {
    assert.ok(page.includes(part), part)
  }
  assert.equal((await fetch(`${ADDRESS}/artikel/999`)).status, 404)
})

test('contoh klien menggabungkan sitasi menjadi satu berkas', () => {
  const { status, stdout, stderr } = spawnSync(process.execPath, ['contoh/unduh-sitasi.js', 'taman'], { env: { ...process.env, ALAMAT: ADDRESS }, encoding: 'utf8' })
  assert.equal(status, 0, stderr)
  assert.match(stdout, /^@article\{kertasari2026penyiraman,/)
})

test('peninjau menolak tugas, dan konsep bisa dihapus', async (t) => {
  const author = await openAs(t, 'uji-penulis')
  await author.getByRole('link', { name: 'Tulis naskah baru' }).click()
  await author.getByLabel('Judul', { exact: true }).fill('Konsep yang tidak jadi')
  await author.getByRole('button', { name: 'Simpan konsep' }).click()
  await author.getByRole('button', { name: 'Hapus konsep' }).click()
  await author.getByRole('dialog').getByRole('button', { name: 'Hapus konsep' }).click()
  await author.getByRole('heading', { name: 'Naskah saya' }).waitFor()
  assert.equal(await author.getByText('Konsep yang tidak jadi').count(), 0)

  await author.getByRole('link', { name: 'Tulis naskah baru' }).click()
  await author.getByLabel('Judul', { exact: true }).fill('Papan Tinggi Air Sungai yang Dibaca Warga')
  await author.getByLabel('Abstrak').fill(Array(3).fill(SENTENCE).join(' '))
  await author.getByLabel('Kata kunci').fill('sungai, banjir, warga')
  await author.getByLabel('Lembaga').fill('Universitas Contoh')
  await author.getByLabel('Isi naskah').fill(BODY)
  await author.getByRole('button', { name: 'Simpan konsep' }).click()
  await author.getByRole('button', { name: 'Kirim ke editor' }).click()
  await author.getByRole('dialog').getByRole('button', { name: 'Kirim' }).click()
  await author.getByText('Naskah sedang menunggu editor').waitFor()

  const editor = await openAs(t, 'uji-editor')
  await editor.getByRole('link', { name: /Papan Tinggi/ }).click()
  await editor.getByRole('button', { name: 'Tugaskan Kirana Penaloka' }).click()
  await editor.getByRole('button', { name: 'Batalkan tugas Kirana Penaloka' }).waitFor()
  const reviewer = await openAs(t, 'uji-tinjau-1')
  await reviewer.getByRole('link', { name: /Papan Tinggi/ }).click()
  await reviewer.getByLabel('Alasan menolak').fill('Saya mengenal tempatnya.')
  await reviewer.getByRole('button', { name: 'Tolak tugas ini' }).click()
  await reviewer.getByText('Menolak meninjau').waitFor()
  await editor.reload()
  await editor.getByText('Alasan: Saya mengenal tempatnya.').waitFor()
})

test('ganti profil dan kata sandi, lalu hapus akun', async (t) => {
  await addPerson('uji-akun', 'Pengguna Uji', 'user')
  const page = await openAs(t, 'uji-akun')
  await openMenu(page, 'Akun')
  await page.getByLabel('Lembaga').fill('Institut Karangan')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await page.getByRole('status').filter({ hasText: 'Tersimpan' }).waitFor()
  await page.getByLabel('Kata sandi sekarang').fill(PASSWORD)
  await page.getByLabel('Kata sandi baru').fill('sandi-baru-uji')
  await page.getByRole('button', { name: 'Ganti kata sandi' }).click()
  await page.getByRole('status').filter({ hasText: 'Kata sandi diganti' }).waitFor()
  await page.getByLabel('Kata sandi untuk menghapus').fill('sandi-baru-uji')
  await page.getByRole('button', { name: 'Hapus akun' }).click()
  await page.getByRole('button', { name: 'Hapus selamanya' }).click()
  await page.getByRole('link', { name: 'Masuk' }).click()
  await signIn(page, 'uji-akun', 'sandi-baru-uji')
  await page.getByRole('alert').filter({ hasText: 'salah' }).waitFor()
})

test('bisa dipakai dengan papan ketik saja', async (t) => {
  const page = await openPage(t, 390, 800)
  await page.getByRole('button', { name: 'Menu' }).waitFor()
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Langsung ke isi')
  await page.getByRole('button', { name: 'Menu' }).focus()
  await page.keyboard.press('Enter')
  const drawer = page.getByRole('dialog', { name: 'Menu' })
  await drawer.waitFor()
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    assert.ok(await drawer.evaluate((element) => element.contains(document.activeElement) || document.activeElement === document.body))
  }
  await drawer.getByRole('link', { name: 'Cari artikel' }).focus()
  await page.keyboard.press('Enter')
  await drawer.waitFor({ state: 'detached' })
  await page.getByRole('heading', { name: 'Cari artikel' }).waitFor()
  await page.locator('main:focus').waitFor()
})

/** Halaman yang dibuka tiap orang: nama pengguna, kata sandi, dan alamatnya. */
const VISITS = [
  [null, '', ['/', '/jurnal', '/jurnal/1', '/nomor/1', '/artikel/1', '/penulis/1', '/cari?q=taman', '/statistik', '/bantuan', '/masuk', '/tidak-ada']],
  ['uji-penulis', PASSWORD, ['/naskah', '/naskah/1', '/naskah/baru', '/akun']],
  ['uji-tinjau-2', PASSWORD, ['/tinjauan', '/tinjauan/1']],
  ['uji-editor', PASSWORD, ['/redaksi', '/redaksi/1', '/redaksi/3']],
  [ADMIN, ADMIN_PASSWORD, ['/kelola']],
]

for (const width of [360, 768, 1280]) {
  test(`tidak ada yang keluar layar dan semua isian berlabel pada lebar ${width}`, async (t) => {
    for (const [username, password, paths] of VISITS) {
      const page = await openPage(t, width)
      if (username) await enter(page, username, password)
      for (const path of paths) {
        await page.goto(ADDRESS + path)
        await page.waitForLoadState('networkidle')
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} melebar`)
        assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1, `judul utama di ${path}`)
        const unlabeled = await page.evaluate(() => [...document.querySelectorAll('input, select, textarea')]
          .filter((field) => !field.labels?.length && !field.ariaLabel).length)
        assert.equal(unlabeled, 0, `isian tanpa label di ${path}`)
      }
    }
  })
}
