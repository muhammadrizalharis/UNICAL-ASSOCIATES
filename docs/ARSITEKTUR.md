# Arsitektur

Satu proses Node.js melayani API, halaman HTML, dan berkas tampilan. Datanya satu berkas SQLite.

## Dua sisi yang dipisah

| | Arsip umum | Alur naskah |
|---|---|---|
| Kode | `catalog/`, `citations/`, `search/` | `manuscripts/` |
| Tabel | `journals`, `issues`, `articles`, `people` | `manuscripts`, `versions`, `reviews`, `decisions` |
| Siapa | Siapa pun, hanya membaca | Yang sudah masuk, sesuai perannya |

Keduanya bertemu di satu tempat, yaitu `manuscripts/publish.ts`. Saat terbit, isi naskah **disalin** ke tabel `articles`.
Jalur umum tidak pernah membaca tabel naskah, sehingga naskah yang belum terbit tidak bisa bocor lewat pencarian,
statistik, atau halaman artikel.

## Perjalanan sebuah permintaan

1. `base/guard.ts` memeriksa host, header wajib, dan ukuran isi.
2. `base/http.ts` mencari jalurnya, memeriksa sesi dan peran, lalu memeriksa isiannya.
3. `routes.ts` memanggil fungsi di berkas perannya: `author.ts`, `reviewer.ts`, atau `editor.ts`.
4. Berkas itu memeriksa apakah orang ini boleh menyentuh naskahnya. Bila tidak, jawabannya 404.
5. `workflow.ts` memeriksa apakah tindakannya boleh dilakukan sekarang, lalu menyimpan status barunya dalam transaksi
   yang sama.

Permintaan yang bukan `/api/` dijawab `catalog/pages.ts`, yang mengisi judul dan metadata ke kerangka `index.html`.

## Dua lapis kode

| Lapis | Isi | Aturannya |
|---|---|---|
| `server/src/base/`, `web/src/base/`, `shared/base.ts` | Akun, sesi, pembatas, pemeriksaan permintaan, basis data, audit, perintah terminal, dan komponen antarmuka | Tidak tahu apa-apa tentang jurnal |
| Folder lain | Arsip, sitasi, pencarian, dan naskah | Boleh memakai lapis dasar |

Lapis dasarnya berasal dari proyek lain milik pemilik yang sama,
[CALYZR-AI](https://github.com/muhammadrizalharis/CALYZR-AI), dan disesuaikan di sini.

## Keputusan rancangan

| Keputusan | Alasan |
|---|---|
| Server tanpa dependensi | Node sudah punya HTTP, SQLite, scrypt, dan bisa menjalankan TypeScript langsung. Image akhirnya tidak memuat `node_modules`. |
| Jalur ditulis sebagai data | Satu definisi jalur dipakai untuk memeriksa hak, memeriksa isian, tipe TypeScript, dan [`API.md`](API.md). |
| Satu berkas kueri untuk tiap peran | Kolom yang tidak boleh dilihat penulis atau peninjau tidak diambil sejak awal, bukan disaring belakangan. |
| Aturan status dalam satu tabel | Tombol di layar dan pemeriksaan di server membaca tabel yang sama. |
| Satu peran untuk satu akun | Lebih mudah diperiksa. Akibatnya, editor yang ingin meninjau butuh akun kedua. |
| Alamat halaman biasa, bukan `#/` | Mesin pencari hanya membaca alamat biasa, dan tiap artikel butuh metadatanya sendiri. |
| Markdown menjadi pohon data, lalu elemen React | Tidak ada HTML dari naskah yang dipasang ke halaman, sehingga tidak perlu pembersih HTML. |
| SQLite lewat satu sambungan yang sinkron | Dua permintaan serentak tidak bisa sama-sama lolos dari pemeriksaan yang sama. Akibatnya, kueri yang lambat menahan semua orang. |

`node:sqlite` masih bertanda percobaan di Node 22, dan peringatannya dimatikan di skrip. Semua pemakaiannya ada di
`base/database.ts` dan `base/cli.ts`.
