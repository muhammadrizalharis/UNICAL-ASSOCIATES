# Keamanan

Cara melaporkan celah ada di [`SECURITY.md`](../SECURITY.md). Halaman ini menjelaskan apa yang sudah
dilindungi, bagaimana caranya, dan apa yang belum.

## Yang dilindungi

Letak ditulis relatif terhadap `server/src/`.

| Ancaman | Perlindungan | Letak |
|---|---|---|
| Penulis mengetahui peninjaunya, atau sebaliknya | Kueri dipisah menurut peran, identitas di dalam teks ditolak, dan audit tidak menyebut nama peninjau. Rinciannya di [`ALUR-NASKAH.md`](ALUR-NASKAH.md). | `manuscripts/` |
| Meninjau atau memutuskan naskah sendiri | Konflik diperiksa menurut akun, ORCID, dan nama, setiap kali naskahnya dibuka. | `manuscripts/conflicts.ts` |
| Membaca naskah orang lain | Setiap pencarian disaring menurut pemilik atau tugas. "Bukan hak Anda" dan "tidak ada" dijawab sama. | `manuscripts/` |
| Naskah bocor sebelum terbit | Arsip umum memakai tabel yang terpisah. | `catalog/` |
| Mengangkat diri menjadi editor atau admin | Isian yang tidak dikenal ditolak, termasuk `role` saat mendaftar. Hanya admin yang bisa mengubahnya, dan tercatat. | `base/fields.ts`, `base/routes/manage.ts` |
| Jalur yang lupa dijaga | Tiap jalur wajib menyebut siapa yang boleh. Pengujian gagal bila ada jalur terbuka yang tidak terdaftar. | `base/http.ts` |
| Skrip yang disisipkan (XSS) | Markdown menjadi elemen React, tautan hanya http dan https, dan CSP hanya mengizinkan skrip milik aplikasi. | `web/src/markdown/`, `base/guard.ts` |
| Penyisipan lewat metadata | Atribut HTML dan JSON-LD di-escape menurut tempatnya. | `citations/meta.ts` |
| Penyisipan lewat berkas sitasi | Tanda khusus BibTeX diganti, dan nilai RIS dijadikan satu baris. | `citations/files.ts` |
| Rumus berbahaya di Excel | Sel CSV yang diawali tanda rumus dinetralkan. | `base/csv.ts` |
| Kebocoran basis data | Kata sandi disimpan sebagai hash scrypt bergaram, token sesi sebagai sidik SHA-256. | `base/passwords.ts` |
| Menebak kata sandi | Dibatasi 5 kali gagal per akun dan 50 kali per alamat dalam 15 menit. Dihitung sebelum hash dimulai, supaya percobaan serentak tidak lolos. | `base/routes/auth.ts` |
| Mencari nama akun yang ada | Jawabannya sama untuk akun yang ada dan yang tidak ada, dan hash tetap dihitung supaya lamanya mirip. | `base/passwords.ts` |
| Permintaan dari situs lain (CSRF) | Cookie `SameSite=Strict`, ditambah header wajib yang tidak bisa dipasang situs lain. | `base/guard.ts` |
| Domain palsu ke komputer lokal (DNS rebinding) | Hanya nama di `ALLOWED_HOSTS` yang dilayani. | `base/guard.ts` |
| Mengambil berkas server | Hanya berkas yang terdaftar saat mulai yang disajikan. | `base/static.ts` |
| Memaksa server membuka alamat lain (SSRF) | Server tidak pernah menghubungi alamat mana pun. ORCID dan ISSN hanya dihitung angka periksanya. | |
| Berkas berbahaya | Tidak ada unggahan. Naskah berupa teks. | |
| Menghabiskan server | Batas ukuran permintaan, panjang isian, jumlah naskah yang belum selesai, memori, dan jumlah proses. Pola teks diuji dengan masukan yang sengaja dibuat jahat. | `manuscripts/routes.ts`, `compose.yaml` |

Container berjalan sebagai pengguna biasa, tanpa hak istimewa, dan berkas aplikasinya hanya bisa dibaca. Pengujiannya
ada di `server/tests/`. Percobaan serangan terhadap container yang berjalan ada di `e2e/serangan.test.js`.

## Yang belum dilindungi

- **Buta ganda punya batas.** Gaya menulis, topik, dan tautan bisa membuat orang menebak. Daftarnya ada di
  [`ALUR-NASKAH.md`](ALUR-NASKAH.md#yang-tidak-bisa-dijamin).
- **Admin bisa melihat jam masuk semua akun** di catatan audit. Bila admin juga mengirim naskah, ia bisa mencoba menebak
  peninjaunya dari kapan orang masuk. Pakai admin yang tidak menulis naskah di situs yang sama.
- **Orang yang punya akses ke berkas basis data bisa membaca semuanya,** termasuk siapa meninjau siapa. Berkas dan
  cadangannya tidak dienkripsi.
- **ORCID, nama, dan lembaga tidak diverifikasi.** Siapa pun bisa menulis ORCID orang lain sebagai rekan penulis. Editor
  perlu memeriksanya sebelum menerbitkan.
- **Tidak ada verifikasi email atau dua langkah.** Tutup pendaftaran dengan `ALLOW_REGISTRATION=false` bila tidak ingin
  orang mendaftar sendiri.
- **Tidak ada pemberitahuan.** Orang perlu membuka aplikasi untuk mengetahui ada tugas baru.
- **Saat mendaftar, nama yang sudah dipakai akan ditolak,** jadi keberadaan sebuah nama bisa dicoba dari sana.
  Pendaftaran dibatasi 10 kali per jam per alamat.
- **Orang lain bisa mengunci akun Anda selama 15 menit** dengan sengaja salah sandi lima kali. Sesi yang sudah terbuka
  tidak terpengaruh.
- **Hitungan percobaan disimpan di memori,** jadi kembali nol saat aplikasi dinyalakan ulang.
- **Halaman umum dan pencarian tidak dibatasi jumlah permintaannya.** Pasang pembatas di proksi bila dibuka ke internet.
- **Catatan audit bisa diubah** oleh orang yang punya akses langsung ke berkas basis data.

## Bila ingin dibuka ke jaringan

Bawaannya hanya bisa dibuka dari komputer yang menjalankannya. Sebelum mengubah itu:

1. Pasang proksi HTTPS di depan aplikasi, misalnya Caddy atau Nginx. Jangan membuka port aplikasi langsung ke jaringan.
2. Isi `COOKIE_SECURE=true`, `ALLOWED_HOSTS`, dan `PUBLIC_URL` dengan domain Anda.
3. Isi `TRUSTED_PROXIES` dengan alamat proksi seperti yang terlihat oleh aplikasi. Tanpa ini, semua orang terhitung dari
   satu alamat.
4. Pertimbangkan `ALLOW_REGISTRATION=false`.
5. Jadwalkan `scripts/cadangkan.sh`, lalu coba pulihkan sekali.
