# Pengaturan

Semua pengaturan dibaca dari variabel lingkungan saat aplikasi dinyalakan. Nilai yang salah membuat aplikasi
berhenti dengan pesan yang menyebut nama variabelnya.

```bash
PORT=8080 ALLOW_REGISTRATION=false ./scripts/mulai.sh
```

| Variabel | Bawaan | Arti |
|---|---|---|
| `PORT` | `8000` | Port di komputer Anda. Hanya dibuka di `127.0.0.1`. |
| `LISTEN_ADDRESS` | `127.0.0.1` | Alamat yang didengarkan bila dijalankan tanpa Docker. Di container selalu `0.0.0.0`, dan yang membatasinya adalah `compose.yaml`. |
| `PUBLIC_URL` | kosong | Alamat umum situs, misalnya `https://jurnal.example`. Dipakai di sitasi dan metadata. Bila kosong, tautannya tidak ditulis. |
| `SESSION_HOURS` | `12` | Lama sesi sebelum harus masuk lagi (1–168). |
| `COOKIE_SECURE` | `false` | Isi `true` bila dibuka lewat HTTPS. |
| `ALLOW_REGISTRATION` | `true` | Apakah orang boleh mendaftar sendiri. |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1` | Nama yang dilayani, dipisah koma, tanpa port. |
| `TRUSTED_PROXIES` | kosong | Alamat proksi yang header `X-Forwarded-For`-nya dipercaya. |
| `DATABASE_PATH` | `unical.db` | Letak berkas basis data. Di container selalu `/data/unical.db`. |

## Batas yang ditulis di kode

| Batas | Nilai | Letak |
|---|---|---|
| Tinjauan selesai untuk menerima, dan untuk meminta revisi | 2, dan 1 | `server/src/manuscripts/workflow.ts` |
| Naskah yang belum selesai per orang | 20 | `server/src/manuscripts/author.ts` |
| Judul, abstrak, dan isi | 250, 4.000, dan 60.000 huruf | `server/src/manuscripts/routes.ts` |
| Penulis dan kata kunci per naskah | 20 dan 8 | `server/src/manuscripts/routes.ts` |
| Isi minimal sebelum dikirim | abstrak 30 kata, isi 80 kata, 3 kata kunci | `server/src/manuscripts/check.ts` |
| Kemiripan judul yang ditandai | 70% | `server/src/manuscripts/check.ts` |
| Batas waktu tinjauan | 1–90 hari | `server/src/manuscripts/routes.ts` |
| Artikel per halaman hasil pencarian | 10 | `server/src/catalog/search.ts` |
| Ukuran permintaan | 128 KB | `server/src/base/guard.ts` |
