<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&height=180&color=0:1E1B4B,45:4338CA,100:A5B4FC&section=header&text=UNICAL%20ASSOCIATES&fontColor=FFFFFF&fontSize=38&fontAlignY=34&desc=Arsip%20dan%20alur%20naskah%20jurnal%20ilmiah%2C%20edisi%20terbuka&descAlignY=54&descSize=15" width="100%" alt="UNICAL ASSOCIATES, edisi terbuka" />

<img src="https://readme-typing-svg.demolab.com?font=Inter&weight=600&size=21&duration=2600&pause=900&color=4F46E5&center=true&vCenter=true&width=720&lines=Arsip+Jurnal+yang+Terbuka+untuk+Dibaca;Tinjauan+Buta+Ganda+yang+Diuji;Sitasi+APA+%C2%B7+IEEE+%C2%B7+BibTeX+%C2%B7+RIS;Berjalan+Penuh+Tanpa+Internet" alt="Arsip jurnal, tinjauan buta ganda, dan sitasi" />

<br />

<code>edisi: terbuka</code> &nbsp;·&nbsp; <code>license: MIT</code> &nbsp;·&nbsp; <code>UNISMUH · Informatika</code>

<br /><br />

[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node.js](https://img.shields.io/badge/Node.js-22%20%7C%2024-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white)](https://sqlite.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)

[![Last Commit](https://img.shields.io/github/last-commit/muhammadrizalharis/UNICAL-ASSOCIATES?logo=git&logoColor=white&color=4338CA&label=commit%20terakhir)](https://github.com/muhammadrizalharis/UNICAL-ASSOCIATES/commits/main)
[![Repo Size](https://img.shields.io/github/repo-size/muhammadrizalharis/UNICAL-ASSOCIATES?logo=github&color=6366F1&label=ukuran)](https://github.com/muhammadrizalharis/UNICAL-ASSOCIATES)
[![Stars](https://img.shields.io/github/stars/muhammadrizalharis/UNICAL-ASSOCIATES?logo=github&color=818CF8&label=bintang)](https://github.com/muhammadrizalharis/UNICAL-ASSOCIATES/stargazers)

<br />

**[Tentang](#-tentang) · [Fitur](#-fitur-utama) · [Alur Naskah](#-cara-kerja-alur-naskah) · [Menjalankan](#-mulai-cepat) · [Dokumentasi](#-dokumentasi) · [Lisensi](#-hak-cipta--lisensi)**

</div>

---

## 🌟 Tentang

**UNICAL ASSOCIATES** edisi terbuka adalah aplikasi kecil untuk mengelola jurnal ilmiah: arsip artikel yang bisa dibaca
siapa saja, dan alur naskah dari konsep sampai terbit dengan tinjauan buta ganda.

Repositori ini ditulis terpisah dari awal supaya cara kerjanya mudah dipelajari. Ia berjalan di satu container, tanpa
internet dan tanpa kunci API.

<img src="docs/assets/beranda.png" width="100%" alt="Beranda dengan kotak cari, terbitan terbaru, dan daftar jurnal" />

### Bedanya dengan versi asli

| | Edisi terbuka ini | Versi asli |
|---|---|---|
| **Kode** | Terbuka, di repositori ini | Privat |
| **Kegunaan** | Menerbitkan: naskah ditulis, ditinjau, lalu terbit di sini | Mengatalog karya yang sudah terbit di tempat lain |
| **Metadata** | Diisi penulis, diperiksa tanpa internet | Diambil otomatis dari DOI |
| **Pengenal** | ID lokal, bukan DOI | DOI resmi dan UNICAL ID |
| **Metrik riset** | Jumlah terbitan saja | h-index, i10-index, dan sitasi |
| **Teknologi** | Node.js dan satu berkas SQLite | Beberapa layanan data |

> Semua jurnal, artikel, dan nama di data contoh adalah **karangan**. ID artikel seperti `unical:jki.2025.0001` hanya
> berlaku di situs yang menerbitkannya dan **bukan DOI**.

---

## ⚡ Cara Kerja Alur Naskah

```mermaid
flowchart LR
    A[Konsep] -->|kirim| B[Menunggu editor]
    B -->|tugaskan| C[Ditinjau]
    C -->|terima| D[Diterima]
    C -->|minta revisi| E[Perlu revisi]
    E -->|kirim versi baru| B
    C -->|tolak| F[Ditolak]
    D -->|pilih nomor| G[Terbit]
```

Penulis tidak mengetahui siapa peninjaunya, dan peninjau tidak mengetahui siapa penulisnya. Ini juga berlaku bila
penulisnya seorang editor atau admin. Aturan lengkapnya, termasuk apa yang **tidak** bisa dijamin, ada di
[`docs/ALUR-NASKAH.md`](docs/ALUR-NASKAH.md).

---

## 🚀 Fitur Utama

| | Fitur | Deskripsi |
|:--:|---|---|
| `📚` | **Arsip terbuka** | Jurnal, volume dan nomor, artikel, dan halaman penulis tanpa perlu masuk |
| `🔍` | **Pencarian** | Peringkat BM25F buatan sendiri, saringan penulis, tahun, jurnal, dan kata kunci, serta saran ejaan |
| `📎` | **Ekspor sitasi** | APA, IEEE, BibTeX, dan RIS |
| `🔎` | **Metadata** | Tag `citation_*` dan JSON-LD, disusun server dengan escape yang diuji |
| `📝` | **Naskah berversi** | Ditulis dalam Markdown terbatas, dengan tanggapan atas tinjauan di tiap revisi |
| `🎭` | **Tinjauan buta ganda** | Identitas disembunyikan di API, dan ditolak bila tertulis di dalam teks |
| `⚖️` | **Konflik kepentingan** | Diperiksa menurut akun, ORCID, dan nama, untuk peninjau maupun editor |
| `✅` | **Pemeriksa naskah** | Angka periksa ORCID dan ISSN, kelengkapan, dan judul ganda, tanpa internet |
| `🗂️` | **Meja redaksi** | Naskah yang perlu tindakan, yang menunggu orang lain, dan tinjauan yang terlambat |
| `📊` | **Statistik** | Terbitan per tahun, jurnal, dan kata kunci, dengan unduhan CSV |

<table>
<tr>
<td width="50%"><img src="docs/assets/artikel.png" alt="Halaman artikel dengan sitasi APA dan IEEE" /></td>
<td width="50%"><img src="docs/assets/redaksi.png" alt="Meja redaksi dengan naskah yang perlu tindakan" /></td>
</tr>
<tr>
<td width="50%"><img src="docs/assets/revisi.png" alt="Naskah yang perlu direvisi dengan catatan peninjau tanpa nama" /></td>
<td width="50%"><img src="docs/assets/statistik.png" alt="Statistik terbitan" /></td>
</tr>
</table>

---

## 🐳 Mulai Cepat

**Prasyarat:** Docker dengan Docker Compose v2.

```bash
git clone https://github.com/muhammadrizalharis/UNICAL-ASSOCIATES.git
cd UNICAL-ASSOCIATES
./scripts/mulai.sh admin
```

Skrip itu membangun aplikasi, menunggu sampai siap, lalu meminta kata sandi untuk admin pertama.
Buka **http://localhost:8000**.

**Berisi data contoh**: 3 jurnal, 18 artikel, 6 naskah di berbagai tahap, dan 8 akun.

```bash
./scripts/mulai.sh --contoh   # kata sandi akunnya hanya ditampilkan sekali
```

**Pengembangan, tanpa Docker** (butuh Node.js 22.18 atau lebih baru)

```bash
./scripts/kembangkan.sh
```

---

## 🛠 Arsitektur

```mermaid
flowchart TD
    U["Pembaca, penulis, peninjau, editor"] --> S["Server Node.js"]
    S --> P["Arsip umum · hanya membaca"]
    S --> N["Alur naskah · menurut peran"]
    P --> C["Pencarian · sitasi · metadata"]
    P --> A[("Artikel terbit")]
    N --> W["Aturan status dan konflik"]
    W --> M[("Naskah dan tinjauan")]
    W -->|"terbit: disalin"| A
```

| Lapisan | Teknologi |
|---|---|
| Tampilan | React 19, Vite 8, Tailwind CSS 4 |
| Server | Node.js tanpa dependensi: `node:http`, `node:sqlite`, `node:crypto` |
| Bahasa | TypeScript, dijalankan langsung tanpa langkah kompilasi di server |
| Data | SQLite |
| Pengujian | `node:test`, Playwright |

---

## 📖 Dokumentasi

| Dokumen | Isi |
|---|---|
| [Panduan pengguna](docs/PANDUAN-PENGGUNA.md) | Membaca, mengirim, meninjau, dan mengelola |
| [Alur naskah](docs/ALUR-NASKAH.md) | Status, syarat, tinjauan buta ganda, dan konflik kepentingan |
| [Sitasi](docs/SITASI.md) | Aturan APA, IEEE, BibTeX, RIS, metadata, ORCID, dan ISSN |
| [Pencarian](docs/PENCARIAN.md) | Rumus peringkat dan ukuran mutunya |
| [Arsitektur](docs/ARSITEKTUR.md) | Pembagian kode dan alasan rancangannya |
| [API](docs/API.md) | Semua jalur API |
| [Keamanan](docs/KEAMANAN.md) | Yang dilindungi dan yang belum |
| [Pengaturan](docs/PENGATURAN.md) | Semua variabel lingkungan dan batas |
| [Pengembangan](docs/PENGEMBANGAN.md) | Menjalankan, menguji, dan mengubah kode |

### Struktur proyek

```text
server/src/
  base/          akun, sesi, keamanan, basis data, dan peladen HTTP
  catalog/       jurnal, artikel, penulis, statistik, dan halaman HTML
  citations/     APA, IEEE, BibTeX, RIS, dan metadata
  search/        pemotong kata, peringkat, dan saran ejaan
  manuscripts/   alur naskah: aturan status, konflik, dan tiap peran
  demo/          jurnal, artikel, dan orang karangan
server/tests/    pengujian server
web/src/         tampilan React
web/tests/       pengujian perender Markdown
shared/          bentuk data dan pemeriksa ORCID serta ISSN
e2e/             uji alur lewat peramban, cadangan, dan percobaan serangan
contoh/          klien API yang mengunduh sitasi
scripts/         memasang, memeriksa, dan mencadangkan
docs/            penjelasan rancangan dan API
```

---

## 🧪 Pengujian

```bash
./scripts/periksa.sh    # tipe, pengujian, dokumentasi API, dan dependensi
./scripts/uji-alur.sh   # alur lengkap, cadangan, dan percobaan serangan terhadap container
```

---

## 🔒 Keamanan

Bila menemukan celah keamanan, mohon **jangan** membuka Issue publik. Ikuti [`SECURITY.md`](SECURITY.md). Yang sudah dan
belum dilindungi ditulis di [`docs/KEAMANAN.md`](docs/KEAMANAN.md).

---

## 🤝 Kontribusi

Laporan masalah dan perbaikan dipersilakan. Baca [`CONTRIBUTING.md`](CONTRIBUTING.md) terlebih dahulu.

---

## 📄 Hak Cipta & Lisensi

| | |
|---|---|
| 🔓 **Kode di repositori ini** | Lisensi [MIT](LICENSE), bebas dipakai dan diubah. |
| 🔒 **Versi asli** | © 2026 Muhammad Rizal Haris. Privat, dan bukan bagian dari repositori ini. |
| 🏷️ **Nama, banner & logo** | UNICAL ASSOCIATES dan Universitas Muhammadiyah Makassar tetap milik pemiliknya, tidak termasuk lisensi MIT. |

---

## 📞 Kontak

| Peran | Nama |
|---|---|
| Owner & Pengembang | **Muhammad Rizal Haris** |
| Institusi | Universitas Muhammadiyah Makassar |

Pertanyaan dan saran silakan disampaikan lewat [Issues](https://github.com/muhammadrizalharis/UNICAL-ASSOCIATES/issues).

---

<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Inter&weight=600&size=18&duration=3000&pause=1000&color=4F46E5&center=true&vCenter=true&width=560&lines=Menulis%2C+Meninjau%2C+Menerbitkan;Menghimpun+Karya%2C+Memperluas+Dampak" alt="Menulis, meninjau, menerbitkan" />

<br />

**UNICAL ASSOCIATES** · dibangun untuk peneliti Indonesia 🇮🇩

<img src="https://capsule-render.vercel.app/api?type=waving&height=120&color=0:A5B4FC,55:4338CA,100:1E1B4B&section=footer" width="100%" alt="" />

</div>
