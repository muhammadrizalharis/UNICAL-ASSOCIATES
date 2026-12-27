import type { ReactNode } from 'react'
import { PageBody } from '../base/Shell.tsx'
import { Card } from '../base/ui.tsx'

const TOPICS: { title: string; body: ReactNode }[] = [
  {
    title: 'Mencari dan mengutip artikel',
    body: <p>Ketik judul, nama penulis, atau kata kunci di kotak cari, lalu persempit dengan saringan. Di halaman artikel, tekan <b>Salin</b> untuk gaya APA atau IEEE, atau unduh BibTeX dan RIS untuk aplikasi pustaka.</p>,
  },
  {
    title: 'Mengirim naskah',
    body: (
      <ol className="list-decimal pl-5">
        <li>Buat akun, lalu buka <b>Naskah saya</b> dan tekan <b>Tulis naskah baru</b>.</li>
        <li>Isi judul, abstrak, kata kunci, penulis, dan isi naskahnya, lalu simpan.</li>
        <li>Tekan <b>Simpan dan periksa</b> untuk melihat apa yang masih kurang.</li>
        <li>Tekan <b>Kirim ke editor</b>. Setelah itu isinya terkunci sampai editor meminta revisi.</li>
      </ol>
    ),
  },
  {
    title: 'Menulis dengan Markdown',
    body: <p><code>## Judul bagian</code>, <code>**tebal**</code>, <code>*miring*</code>, <code>- daftar</code>, <code>1. daftar bernomor</code>, <code>&gt; kutipan</code>, <code>[teks](https://alamat)</code>, dan tabel dengan tanda <code>|</code>. Gambar dan HTML tidak didukung.</p>,
  },
  {
    title: 'Tinjauan buta ganda',
    body: <p>Peninjau tidak melihat nama penulis, dan penulis tidak melihat nama peninjau. Karena itu nama, ORCID, dan alamat email tidak boleh ditulis di dalam naskah, catatan tinjauan, atau surat keputusan. Tidak ada yang bisa meninjau atau memutuskan naskahnya sendiri.</p>,
  },
  {
    title: 'Arti status',
    body: <p><b>Menunggu editor</b>: belum ada tindakan. <b>Ditinjau</b>: sudah ada peninjau. <b>Perlu revisi</b>: giliran penulis. <b>Diterima</b>: menunggu nomor terbitan. <b>Terbit</b>: sudah bisa dibaca umum.</p>,
  },
  {
    title: 'Menjadi peninjau atau editor',
    body: <p>Semua akun baru adalah akun penulis. Hanya admin yang bisa mengubah peran.</p>,
  },
]

export function Help() {
  return (
    <PageBody title="Bantuan">
      {TOPICS.map(({ title, body }) => <Card key={title} title={title}><div className="font-serif leading-relaxed">{body}</div></Card>)}
    </PageBody>
  )
}
