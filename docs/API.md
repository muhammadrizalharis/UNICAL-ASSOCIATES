# API

> Berkas ini dibuat otomatis oleh `scripts/tulis-api.js`. Jangan disunting langsung.

- Jalur bertanda 🔓 terbuka untuk umum. Yang lain butuh cookie sesi dari `POST /api/auth/login`.
- Tanda 🔎 berarti khusus peninjau, 🖋️ khusus editor, dan 🛡️ khusus admin. Tanpa tanda berarti semua yang sudah masuk.
- Permintaan selain `GET` wajib menyertakan header `X-Requested-With: unical`, dan isinya dikirim sebagai JSON.
- Isian yang tidak dikenal ditolak. Kesalahan dikirim sebagai `{"detail": "pesan"}`.
- Naskah milik orang lain dan naskah yang tidak ada dijawab sama, yaitu 404.
- Bentuk jawabannya ada di `shared/base.ts` dan `shared/api.ts`. Contoh pemakaiannya ada di `contoh/unduh-sitasi.js`.

## Sistem

### `GET /api/health` 🔓

Tanda bahwa aplikasi berjalan.

## Arsip umum

### `GET /api/journals` 🔓

Semua jurnal.

### `GET /api/journals/:id` 🔓

Satu jurnal beserta nomor terbitannya.

### `GET /api/issues/:id` 🔓

Satu nomor terbitan beserta artikelnya.

### `GET /api/articles/:id` 🔓

Satu artikel, dengan sitasi gaya APA dan IEEE.

### `GET /api/articles/:id/citation` 🔓

Unduh sitasi sebagai berkas BibTeX atau RIS.

| Isian | Bentuk | Wajib |
|---|---|---|
| `format` | `bib` atau `ris` | ya |

### `GET /api/people/:id` 🔓

Halaman penulis: artikelnya dan rekan menulisnya.

### `GET /api/search` 🔓

Cari artikel. Tanpa `q`, hasilnya urut dari yang terbaru.

| Isian | Bentuk | Wajib |
|---|---|---|
| `q` | teks (0–200 huruf) | tidak |
| `author` | teks (0–100 huruf) | tidak |
| `keyword` | teks (0–60 huruf) | tidak |
| `journal` | bilangan (1–1000000000) | tidak |
| `from` | bilangan (1900–2100) | tidak |
| `to` | bilangan (1900–2100) | tidak |
| `page` | bilangan (1–10000) | tidak |

### `GET /api/statistics` 🔓

Jumlah terbitan menurut tahun, jurnal, dan kata kunci.

### `GET /api/statistics/csv` 🔓

Unduh daftar semua artikel sebagai CSV.

## Akun

### `GET /api/auth/config` 🔓

Apakah pendaftaran dibuka.

### `POST /api/auth/register` 🔓

Buat akun dan langsung masuk. Perannya selalu penulis.

| Isian | Bentuk | Wajib |
|---|---|---|
| `username` | teks (3–32 huruf) | ya |
| `name` | teks (1–60 huruf) | ya |
| `password` | teks (10–128 huruf) | ya |

### `POST /api/auth/login` 🔓

Masuk. Sesinya disimpan di cookie.

| Isian | Bentuk | Wajib |
|---|---|---|
| `username` | teks (3–32 huruf) | ya |
| `password` | teks (1–128 huruf) | ya |

### `POST /api/auth/logout`

Akhiri sesi ini.

### `POST /api/auth/logout-others`

Akhiri semua sesi lain milik akun ini.

### `GET /api/auth/me`

Akun yang sedang masuk.

### `POST /api/auth/password`

Ganti kata sandi. Sesi di perangkat lain berakhir.

| Isian | Bentuk | Wajib |
|---|---|---|
| `old` | teks (1–128 huruf) | ya |
| `new` | teks (10–128 huruf) | ya |

### `POST /api/auth/remove`

Hapus akun sendiri beserta naskahnya yang belum terbit.

| Isian | Bentuk | Wajib |
|---|---|---|
| `password` | teks (1–128 huruf) | ya |

### `GET /api/profile`

Lembaga dan ORCID akun ini.

### `PUT /api/profile`

Simpan lembaga dan ORCID. Dipakai untuk memeriksa konflik kepentingan.

| Isian | Bentuk | Wajib |
|---|---|---|
| `affiliation` | teks (0–120 huruf) | ya |
| `orcid` | teks ORCID atau null | ya |

## Naskah sendiri

### `GET /api/manuscripts`

Naskah sendiri.

### `POST /api/manuscripts`

Buat konsep naskah.

| Isian | Bentuk | Wajib |
|---|---|---|
| `journal_id` | bilangan (1–1000000000) | ya |
| `title` | teks (1–250 huruf) | ya |
| `abstract` | teks panjang (0–4000 huruf) | ya |
| `keywords` | daftar (0–8) berisi teks (1–40 huruf) | ya |
| `body` | teks panjang (0–60000 huruf) | ya |
| `authors` | daftar (0–20) berisi { name: teks (0–80 huruf); affiliation: teks (0–120 huruf); orcid: teks ORCID atau null } | ya |
| `reply` | teks panjang (0–8000 huruf) | ya |

### `GET /api/manuscripts/:id`

Naskah sendiri beserta versi, keputusan, dan catatan peninjau tanpa nama.

### `PUT /api/manuscripts/:id`

Simpan konsep atau revisi yang belum dikirim.

| Isian | Bentuk | Wajib |
|---|---|---|
| `journal_id` | bilangan (1–1000000000) | ya |
| `title` | teks (1–250 huruf) | ya |
| `abstract` | teks panjang (0–4000 huruf) | ya |
| `keywords` | daftar (0–8) berisi teks (1–40 huruf) | ya |
| `body` | teks panjang (0–60000 huruf) | ya |
| `authors` | daftar (0–20) berisi { name: teks (0–80 huruf); affiliation: teks (0–120 huruf); orcid: teks ORCID atau null } | ya |
| `reply` | teks panjang (0–8000 huruf) | ya |

### `DELETE /api/manuscripts/:id`

Hapus konsep yang belum pernah dikirim.

### `GET /api/manuscripts/:id/check`

Periksa kelengkapan, ORCID, judul ganda, dan identitas yang tertulis di naskah.

### `POST /api/manuscripts/:id/submit`

Kirim naskah atau revisinya ke editor.

### `POST /api/manuscripts/:id/withdraw`

Tarik naskah yang belum terbit.

## Tinjauan

### `GET /api/reviews` 🔎

Tugas tinjauan sendiri.

### `GET /api/reviews/:id` 🔎

Naskah yang ditinjau, tanpa identitas penulisnya.

### `POST /api/reviews/:id` 🔎

Kirim hasil tinjauan. Tidak bisa diubah sesudahnya.

| Isian | Bentuk | Wajib |
|---|---|---|
| `recommendation` | `accept` atau `revise` atau `reject` | ya |
| `originality` | bilangan (1–5) | ya |
| `method` | bilangan (1–5) | ya |
| `clarity` | bilangan (1–5) | ya |
| `comments` | teks panjang (20–8000 huruf) | ya |
| `private_comments` | teks panjang (0–4000 huruf) | ya |

### `POST /api/reviews/:id/decline` 🔎

Tolak tugas tinjauan. Naskahnya tidak bisa dibuka lagi.

| Isian | Bentuk | Wajib |
|---|---|---|
| `reason` | teks (1–300 huruf) | ya |

## Meja redaksi

### `GET /api/editor/manuscripts` 🖋️

Semua naskah yang boleh ditangani, dari yang paling lama menunggu.

### `GET /api/editor/manuscripts/:id` 🖋️

Satu naskah beserta penulis, peninjau, dan riwayatnya.

### `GET /api/editor/manuscripts/:id/reviewers` 🖋️

Calon peninjau, dengan beban kerja dan konflik kepentingannya.

### `POST /api/editor/manuscripts/:id/reviews` 🖋️

Tugaskan peninjau untuk versi terbaru.

| Isian | Bentuk | Wajib |
|---|---|---|
| `reviewer_id` | bilangan (1–1000000000) | ya |
| `days` | bilangan (1–90) | ya |

### `DELETE /api/editor/reviews/:id` 🖋️

Batalkan tugas tinjauan yang masih menunggu.

### `POST /api/editor/manuscripts/:id/decision` 🖋️

Putuskan naskah: terima, minta revisi, atau tolak.

| Isian | Bentuk | Wajib |
|---|---|---|
| `decision` | `accept` atau `revise` atau `reject` | ya |
| `letter` | teks panjang (20–8000 huruf) | ya |

### `POST /api/editor/manuscripts/:id/publish` 🖋️

Terbitkan naskah yang diterima ke sebuah nomor.

| Isian | Bentuk | Wajib |
|---|---|---|
| `issue_id` | bilangan (1–1000000000) | ya |
| `first_page` | bilangan (1–100000) | ya |
| `last_page` | bilangan (1–100000) | ya |

### `POST /api/editor/issues` 🖋️

Buka nomor terbitan baru.

| Isian | Bentuk | Wajib |
|---|---|---|
| `journal_id` | bilangan (1–1000000000) | ya |
| `volume` | bilangan (1–1000) | ya |
| `number` | bilangan (1–100) | ya |
| `year` | bilangan (1900–2100) | ya |
| `title` | teks (0–120 huruf) | ya |

## Pengelolaan

### `GET /api/manage/users` 🛡️

Semua akun.

### `PUT /api/manage/users/:id` 🛡️

Ubah peran atau aktifkan akun. Akun yang dinonaktifkan langsung keluar.

| Isian | Bentuk | Wajib |
|---|---|---|
| `role` | `user` atau `reviewer` atau `editor` atau `admin` | ya |
| `active` | ya/tidak | ya |

### `GET /api/manage/audit` 🛡️

Catatan audit terbaru.

| Isian | Bentuk | Wajib |
|---|---|---|
| `limit` | bilangan (1–500) | tidak |

### `POST /api/manage/journals` 🛡️

Tambah jurnal. Kodenya dipakai di ID lokal artikel dan tidak bisa diganti.

| Isian | Bentuk | Wajib |
|---|---|---|
| `code` | teks (2–12 huruf) | ya |
| `name` | teks (5–120 huruf) | ya |
| `abbreviation` | teks (2–60 huruf) | ya |
| `issn` | teks (1–9 huruf) atau null | ya |
| `scope` | teks panjang (10–1000 huruf) | ya |

### `PUT /api/manage/journals/:id` 🛡️

Ubah data jurnal.

| Isian | Bentuk | Wajib |
|---|---|---|
| `name` | teks (5–120 huruf) | ya |
| `abbreviation` | teks (2–60 huruf) | ya |
| `issn` | teks (1–9 huruf) atau null | ya |
| `scope` | teks panjang (10–1000 huruf) | ya |

### `DELETE /api/manage/journals/:id` 🛡️

Hapus jurnal yang masih kosong.
