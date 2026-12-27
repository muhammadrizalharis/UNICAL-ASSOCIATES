# Alur naskah

Dokumen ini menjelaskan perjalanan sebuah naskah dari konsep sampai terbit, siapa yang boleh melakukan apa, dan
bagaimana identitas penulis dan peninjau dijaga.

## Status dan perpindahannya

Semua aturan ada di satu tabel, `RULES` di [`workflow.ts`](../server/src/manuscripts/workflow.ts). Tidak ada berkas lain
yang mengubah kolom status, dan sebuah pengujian gagal bila ada yang mencobanya.

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> submitted: submit (penulis)
    submitted --> in_review: assign (editor)
    submitted --> accepted: accept (editor)
    submitted --> revision: revise (editor)
    submitted --> rejected: reject (editor)
    in_review --> accepted: accept (editor)
    in_review --> revision: revise (editor)
    in_review --> rejected: reject (editor)
    revision --> submitted: submit (penulis)
    accepted --> published: publish (editor)
    submitted --> withdrawn: withdraw (penulis)
    in_review --> withdrawn: withdraw (penulis)
    revision --> withdrawn: withdraw (penulis)
    accepted --> withdrawn: withdraw (penulis)
    published --> [*]
    rejected --> [*]
    withdrawn --> [*]
```

| Status | Nama di layar | Giliran siapa |
|---|---|---|
| `draft` | Konsep | Penulis. Belum terlihat oleh siapa pun. |
| `submitted` | Menunggu editor | Editor |
| `in_review` | Ditinjau | Peninjau, lalu editor |
| `revision` | Perlu revisi | Penulis |
| `accepted` | Diterima | Editor, untuk memilih nomor terbitan |
| `published`, `rejected`, `withdrawn` | Terbit, Ditolak, Ditarik | Selesai, tidak bisa dibuka lagi |

Menugaskan, membatalkan, mengirim, dan menolak tinjauan tidak mengubah status selama naskah masih `in_review`, tetapi
tetap diperiksa lewat tabel yang sama.

## Syarat tambahan

| Tindakan | Syarat |
|---|---|
| Kirim | Pemeriksa naskah tidak menemukan kesalahan. Revisi harus disertai tanggapan atas tinjauan. |
| Tugaskan | Peninjaunya aktif, tidak berkonflik, dan belum pernah ditugaskan untuk versi itu. |
| Minta revisi | Ada paling sedikit **1** tinjauan selesai. |
| Terima | Ada paling sedikit **2** tinjauan selesai. |
| Tolak | Bisa kapan saja, termasuk sebelum ada tinjauan. |
| Terbitkan | Nomornya milik jurnal yang dituju, dan halamannya tidak bertabrakan dengan artikel lain. |

Tinjauan dihitung dari semua versi. Jadi setelah revisi, editor boleh langsung menerima bila dua tinjauan sudah ada, atau
menugaskan peninjau lagi untuk versi barunya.

## Versi

- Saat editor meminta revisi, isi versi terakhir disalin menjadi salinan kerja. Penulis bisa menyimpannya berkali-kali.
- Editor dan peninjau baru melihat salinan itu setelah dikirim.
- Versi yang sudah dikirim tidak pernah berubah. Peninjau selalu membaca versi yang ditugaskan kepadanya.
- Jurnal dan daftar penulis terkunci sejak pengiriman pertama. Ini mencegah peninjau ditambahkan sebagai penulis di
  tengah jalan.

## Tinjauan buta ganda

| Yang melihat | Isi naskah | Nama penulis | Nama peninjau | Catatan untuk penulis | Catatan untuk editor |
|---|---|---|---|---|---|
| Penulis | ya | ya | **tidak** | setelah keputusan | **tidak** |
| Peninjau | versi yang ditugaskan | **tidak** | dirinya saja | miliknya saja | miliknya saja |
| Editor tanpa konflik | yang sudah dikirim | ya | ya | ya | ya |
| Editor yang berkonflik | sebagai penulis saja | ya | **tidak** | setelah keputusan | **tidak** |
| Admin | **tidak** | **tidak** | **tidak** | **tidak** | **tidak** |

Bagaimana caranya:

- Tiap peran punya berkas kueri sendiri: `author.ts`, `reviewer.ts`, dan `editor.ts`. Kueri di sisi penulis tidak
  mengambil akun peninjau, dan sebaliknya.
- Peninjau hanya menerima nomor tugas, bukan nomor naskah.
- Penulis melihat "Peninjau 1" dan "Peninjau 2" tanpa waktu pengirimannya. Waktu perubahan naskah juga tidak bergerak saat
  tinjauan masuk.
- Nama, ORCID, dan alamat email dicari di naskah, tanggapan, catatan tinjauan, dan surat keputusan. Bila ditemukan,
  pengirimannya ditolak.
- Catatan audit menyebut bahwa peninjau ditugaskan, tetapi tidak menyebut siapa. Admin juga bisa menjadi penulis.
- Beban kerja calon peninjau dihitung tanpa naskah milik editor yang melihatnya. Kalau tidak, seorang editor bisa menebak
  siapa yang memegang naskahnya sendiri dari selisihnya.

Pengujiannya, [`blinding.test.ts`](../server/tests/blinding.test.ts), membuka **semua** jalur `GET` sebagai penulis dan
sebagai peninjau, lalu mencari jejak nama, lembaga, dan ORCID pihak lain di seluruh jawabannya.

## Konflik kepentingan

Seseorang dianggap berkonflik dengan sebuah naskah bila:

1. ia yang mengirimnya,
2. ORCID-nya tercantum di daftar penulis, atau
3. namanya sama dengan salah satu penulis, setelah gelar, besar huruf, dan tanda baca diabaikan.

Peninjau yang berkonflik tidak bisa ditugaskan. Editor yang berkonflik mendapat jawaban "tidak ditemukan", dan naskah itu
tidak ikut dihitung di dasbornya. Satu lembaga dengan penulis hanya ditampilkan sebagai peringatan, karena belum tentu
berkonflik.

Konflik peninjau diperiksa lagi setiap kali naskahnya dibuka. Bila ORCID-nya baru diisi setelah ditugaskan dan ternyata
cocok, naskah itu langsung tertutup baginya.

## Yang tidak bisa dijamin

- Gaya menulis, topik, atau tautan di naskah bisa membuat peninjau menebak penulisnya. Yang diperiksa hanya nama lengkap,
  ORCID, dan alamat email.
- Setelah artikel terbit, nama penulisnya terbuka untuk umum, termasuk bagi peninjaunya.
- Seseorang yang punya dua akun dengan nama berbeda tidak terdeteksi.
- Nama akun tidak diverifikasi. Admin perlu memeriksa siapa yang ia angkat menjadi peninjau atau editor.
- Belum ada penarikan, ralat, atau perbaikan artikel yang sudah terbit.
