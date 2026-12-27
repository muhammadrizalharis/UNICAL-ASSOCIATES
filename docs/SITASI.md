# Sitasi dan metadata

Semua bentuk sitasi dibuat dari metadata artikel oleh kode di [`server/src/citations/`](../server/src/citations), tanpa
pustaka luar dan tanpa internet.

## Pengenal lokal

Tiap artikel mendapat pengenal seperti `unical:jki.2025.0003`: kode jurnal, tahun terbit, dan nomor urut. Pengenal ini
hanya berlaku di situs yang menerbitkannya.

> **Ini bukan DOI.** DOI sungguhan diawali `10.` dan harus didaftarkan. Karena itu pengenal lokal tidak pernah ditulis di
> isian DOI. Di BibTeX dan RIS ia masuk ke catatan dengan keterangan "bukan DOI", dan sebuah pengujian memeriksanya.

## Memecah nama

Penulis mengisi namanya dalam satu kolom. Untuk sitasi, kata terakhir dianggap nama belakang:

| Nama | Nama belakang | Inisial |
|---|---|---|
| Rimba Ayu Kertasari | Kertasari | R. A. |
| Damar van Dermaga | van Dermaga | D. |
| Tirta | Tirta | tidak ada |
| Kirana Penaloka, M.Contoh | Penaloka | K. |

Kata sambung huruf kecil (`van`, `von`, `de`, `bin`, `binti`, dan sejenisnya) ikut nama belakang. Aturan ini tidak cocok
untuk nama yang marganya di depan. Penulisnya perlu membalik urutan namanya sendiri.

## Gaya APA edisi 7

```text
Kertasari, R., van Dermaga, D., & Tirta. (2025). Judul artikel. Jurnal Karangan Informatika, 2(1), 11–19.
```

- Nama jurnal dan volume dicetak miring.
- Sampai 20 penulis ditulis semua. Lebih dari itu, 19 yang pertama, titik tiga, lalu yang terakhir.
- Judul ditulis seperti yang diketik penulis. APA meminta huruf kecil setelah kata pertama, tetapi mengubahnya otomatis
  akan merusak nama diri.

## Gaya IEEE

```text
R. Kertasari, D. van Dermaga, and Tirta, “Judul artikel,” J. Karangan Inform., vol. 2, no. 1, pp. 11–19, 2025.
```

- Memakai singkatan jurnal yang diisi admin.
- Lebih dari enam penulis ditulis sebagai penulis pertama dan "et al."
- Bulan terbit tidak ditulis.

## BibTeX dan RIS

| | BibTeX | RIS |
|---|---|---|
| Jenis | `@article` | `TY  - JOUR` |
| Kunci | nama belakang, tahun, dan kata pertama judul yang lebih dari tiga huruf | tidak ada |
| Tanda khusus | Diubah ke bentuk LaTeX. Kurung kurawal ditulis `\textbraceleft{}`, karena BibTeX tetap menghitung kurung yang didahului garis miring. | Tiap nilai dijadikan satu baris, supaya isian tidak bisa menyisipkan tanda RIS baru. |
| Huruf besar di judul | Dijaga dengan kurung kurawal ganda | Seperti aslinya |

Dua artikel dengan penulis, tahun, dan kata pertama yang sama akan punya kunci BibTeX yang sama. Ganti salah satunya
setelah diunduh.

## Metadata untuk mesin pencari

Halaman `/artikel/:id` disusun server dengan:

- tag `citation_*` (Highwire Press), yang dibaca Google Scholar,
- JSON-LD `ScholarlyArticle` dari schema.org,
- judul, penulis, dan abstrak di dalam `<noscript>`, untuk pembaca tanpa JavaScript.

Isinya berasal dari penulis, jadi tidak dipercaya begitu saja:

| Tempat | Cara mengamankannya |
|---|---|
| Atribut dan isi HTML | `& < > " '` diubah menjadi entitas |
| JSON di dalam `<script>` | `< > &` dan pemisah baris Unicode ditulis sebagai `\u003c` dan seterusnya, sehingga `</script>` di judul tidak menutup elemennya |
| Penyisipan ke kerangka halaman | Memakai fungsi, karena `$&` di judul punya arti khusus bagi `String.replace` |

Blok JSON-LD bukan skrip yang dijalankan, jadi tetap sesuai dengan CSP `script-src 'self'`.

Alamat lengkap artikel hanya ditulis bila `PUBLIC_URL` diisi. Alamat dari header `Host` sengaja tidak dipakai, karena bisa
dikirim oleh siapa saja.

## Pemeriksa nomor

| Nomor | Cara memeriksa |
|---|---|
| ORCID | ISO 7064 MOD 11-2 atas 15 angka pertama. Hasil 10 ditulis `X`. |
| ISSN | Tujuh angka pertama dikali bobot 8 sampai 2, lalu MOD 11. Hasil 10 ditulis `X`. |

Pemeriksaan ini menangkap salah ketik, tetapi **tidak membuktikan** nomor itu terdaftar atau milik orang yang
menuliskannya. Data contoh sengaja memakai ORCID `0000-0000-0000-xxxx` dan ISSN `9999-xxxx`, yang angka periksanya benar
tetapi berada di luar rentang yang dibagikan.
