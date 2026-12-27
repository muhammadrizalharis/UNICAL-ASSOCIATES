# Panduan pengguna

## Membaca dan mengutip

Tidak perlu akun. Ketik judul, nama penulis, atau kata kunci di kotak cari, lalu persempit menurut penulis, tahun,
jurnal, atau kata kunci. Alamat halaman hasilnya bisa disimpan dan dibagikan.

<img src="assets/artikel.png" width="100%" alt="Halaman artikel dengan abstrak, keterangan, dan kotak sitasi" />

Di halaman artikel:

- **Salin** menyalin sitasi gaya APA atau IEEE.
- **BibTeX** dan **RIS** mengunduh berkas untuk aplikasi pustaka seperti Zotero atau Mendeley.
- Nama penulis membuka daftar artikelnya. Kata kunci membuka artikel lain yang memakainya.

Nomor "ID lokal" hanya berlaku di situs ini dan bukan DOI.

## Mengirim naskah

1. Buat akun, lalu isi lembaga dan ORCID di menu **Akun**. Keduanya dipakai untuk mengisi naskah baru.
2. Buka **Naskah saya**, tekan **Tulis naskah baru**, lalu isi dan simpan.
3. Tekan **Simpan dan periksa**. Yang bertanda "Harus diperbaiki" harus dibereskan sebelum bisa dikirim.
4. Tekan **Kirim ke editor**. Versi itu terkunci, begitu juga jurnal dan daftar penulisnya.

Jangan menulis nama, ORCID, atau alamat email penulis di judul, abstrak, atau isi. Peninjau membacanya.

Bila editor meminta revisi, surat dan catatan peninjau muncul di halaman naskah. Perbaiki isinya, tulis tanggapan, lalu
kirim lagi. Naskah yang belum terbit bisa ditarik kapan saja.

<img src="assets/revisi.png" width="100%" alt="Halaman naskah yang perlu direvisi, dengan catatan peninjau tanpa nama" />

## Meninjau

Tugas dari editor muncul di menu **Tinjauan**. Beri nilai, rekomendasi, dan catatan untuk penulis. Catatan untuk editor
tidak terlihat oleh penulis. Tinjauan yang sudah dikirim tidak bisa diubah.

Tolak tugasnya bila Anda mengenali penulisnya, punya kepentingan, atau tidak sempat.

## Menangani naskah sebagai editor

<img src="assets/redaksi.png" width="100%" alt="Meja redaksi dengan naskah yang perlu tindakan" />

Menu **Redaksi** membagi naskah menjadi tiga daftar: yang perlu tindakan Anda, yang menunggu orang lain, dan yang
selesai.

1. Buka naskahnya, lalu tugaskan paling sedikit dua peninjau. Orang yang berkonflik tidak bisa dipilih.
2. Setelah tinjauan masuk, pilih keputusan dan tulis suratnya. Jangan menyebut nama peninjau.
3. Untuk naskah yang diterima, pilih nomor terbitan dan halamannya, lalu tekan **Terbitkan**.

Nomor terbitan baru dibuka dari bagian bawah halaman yang sama. Naskah yang Anda tulis sendiri tidak muncul di sini.
Karena itu dibutuhkan paling sedikit dua editor bila editornya juga menulis.

## Mengelola sebagai admin

Menu **Kelola** berisi daftar jurnal, pengguna, dan catatan audit. Semua akun baru adalah akun penulis. Angkat peninjau
dan editor dari daftar pengguna. Satu akun hanya punya satu peran.

Admin tidak bisa membaca naskah atau tinjauan, dan admin aktif terakhir tidak bisa dihapus atau diturunkan.

## Akun

Di menu **Akun** Anda bisa mengganti kata sandi, mengeluarkan perangkat lain, dan menghapus akun. Menghapus akun ikut
menghapus naskah yang belum terbit. Artikel yang sudah terbit tetap ada.

Lupa kata sandi? Minta pengelola server menjalankan:

```bash
docker compose exec unical node server/src/cli.ts ganti-sandi NAMA_PENGGUNA
```
