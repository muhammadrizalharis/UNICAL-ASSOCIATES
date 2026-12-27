# Pengembangan

Butuh Node.js 22.18 atau lebih baru, dan Docker untuk uji alur.

```bash
./scripts/kembangkan.sh   # server di port 8000, tampilan di http://localhost:5173
./scripts/periksa.sh      # pemeriksaan sebelum mengirim perubahan
./scripts/uji-alur.sh     # alur lengkap dan percobaan serangan, di container sementara
```

Bila port itu sudah dipakai, isi `PORT` untuk server dan `PORT_TAMPILAN` untuk tampilan. Perintah yang sama tersedia
lewat `make`, misalnya `make periksa`.

Uji alur butuh Chromium. Pasang dengan `npx playwright-core install chromium`, atau tunjuk yang sudah ada:

```bash
PERAMBAN=/usr/bin/chromium ./scripts/uji-alur.sh
```

Untuk mengisi basis data pengembangan dengan contoh, jalankan `node server/src/demo.ts` di folder proyek.

## Letak perubahan

| Ingin mengubah | Mulai dari |
|---|---|
| Aturan status naskah | `server/src/manuscripts/workflow.ts`, lalu diagram di [`ALUR-NASKAH.md`](ALUR-NASKAH.md) |
| Konflik kepentingan dan pencarian identitas | `server/src/manuscripts/conflicts.ts` dan `blinding.ts` |
| Pemeriksa naskah | `server/src/manuscripts/check.ts` |
| Gaya sitasi | `server/src/citations/styles.ts`, lihat [`SITASI.md`](SITASI.md) |
| Pencarian | `server/src/search/`, lihat [`PENCARIAN.md`](PENCARIAN.md) |
| Jalur API dan isiannya | `routes.ts` di folder fiturnya, lalu `npm run api` |
| Halaman | `web/src/`, lalu daftarkan di `App.tsx` dan di `server/src/catalog/pages.ts` |
| Akun, sesi, dan komponen dasar | `server/src/base/` dan `web/src/base/` |

## Kebiasaan di kode ini

- TypeScript dijalankan langsung oleh Node, jadi hanya sintaks yang bisa dihapus yang dipakai: tanpa `enum`, dan impor
  menyebut akhiran `.ts`.
- `base/` tidak boleh mengimpor dari folder fitur.
- Semua jalur API baru wajib masuk. Pengujian gagal bila ada jalur terbuka yang tidak terdaftar.
- Isian baru untuk penulis atau peninjau harus lolos `blinding.test.ts`. Pengujian itu memeriksa isi jawaban dan nama
  isiannya.
- Pesan kesalahan untuk pengguna ditulis dalam bahasa Indonesia.
- Naskah bisa sepanjang 60.000 huruf dan sengaja dibuat jahat. Pola yang bisa lambat diuji dengan masukan seperti itu.

## Mengubah tabel

Edisi ini belum memakai migrasi. Tabel baru dibuat otomatis dari `schema.ts`, tetapi perubahan pada tabel yang sudah
ada tidak. Saat mengembangkan, hapus `unical.db` agar dibuat ulang. Bila datanya sudah dipakai orang, tambahkan migrasi
lebih dulu.

## Mencadangkan dan memulihkan

```bash
./scripts/cadangkan.sh                          # ke folder cadangan/
./scripts/pulihkan.sh cadangan/unical-....db    # data sekarang dicadangkan dulu
```

Folder tujuannya bisa diganti lewat `FOLDER_CADANGAN`. Jangan meng-commit folder `cadangan/`. Isinya data pengguna,
termasuk siapa meninjau siapa.
