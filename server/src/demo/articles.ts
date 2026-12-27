/** Artikel karangan. Tidak ada penelitian, angka, atau rujukan di sini yang sungguh ada. */
import type { Content } from '../../../shared/api.ts'
import type { PersonKey } from './people.ts'

export interface Sample {
  title: string
  authors: PersonKey[]
  keywords: string[]
  /** Empat kalimat pokok: latar, cara, hasil, dan simpulan. */
  parts: [background: string, method: string, result: string, closing: string]
}

/** Nomor terbitan: kode jurnal, volume, nomor, tahun, bulan, dan artikelnya. */
export const ISSUES: { journal: string; volume: number; number: number; year: number; month: number; title: string; articles: Sample[] }[] = [
  {
    journal: 'jki', volume: 1, number: 1, year: 2024, month: 3, title: '', articles: [
      {
        title: 'Pemetaan Rute Perpustakaan Keliling dengan Graf Berbobot',
        authors: ['rimba', 'arka'],
        keywords: ['graf', 'rute terpendek', 'perpustakaan keliling'],
        parts: [
          'Mobil perpustakaan keliling sering menempuh jalan yang sama dua kali karena rutenya disusun dari ingatan sopir.',
          'Dua belas dusun karangan dijadikan simpul graf, lalu jarak dan kondisi jalannya dijadikan bobot sisi.',
          'Rute hasil hitungan 23 persen lebih pendek daripada rute lama dan tidak melewati jalan yang banjir saat hujan.',
          'Graf berbobot cukup untuk menyusun jadwal mingguan tanpa perangkat lunak peta berbayar.',
        ],
      },
      {
        title: 'Deteksi Ejaan Keliru pada Catatan Rapat Berbahasa Indonesia',
        authors: ['embun'],
        keywords: ['ejaan', 'pengolahan bahasa', 'jarak sunting'],
        parts: [
          'Catatan rapat biasanya diketik cepat sehingga banyak kata yang salah tulis dan sulit dicari kembali.',
          'Sebanyak 400 kalimat karangan dibandingkan dengan daftar kata dasar memakai jarak sunting satu huruf.',
          'Cara ini menemukan 88 persen salah ketik, tetapi masih keliru menandai nama orang dan singkatan.',
          'Jarak sunting cocok sebagai saran, bukan sebagai pengganti otomatis.',
        ],
      },
      {
        title: 'Antarmuka Kartu Pinjam yang Ramah bagi Pembaca Lanjut Usia',
        authors: ['wening', 'embun', 'tirta'],
        keywords: ['antarmuka', 'aksesibilitas', 'lanjut usia'],
        parts: [
          'Layar peminjaman mandiri di perpustakaan jarang diuji bersama pembaca yang berusia lanjut.',
          'Tiga rancangan layar dicoba oleh 24 peserta karangan berusia di atas 60 tahun dengan tugas meminjam satu buku.',
          'Huruf besar, satu tindakan per layar, dan tombol kembali yang tetap di tempatnya memangkas waktu hampir separuh.',
          'Tiga perubahan kecil itu lebih berpengaruh daripada mengganti seluruh tampilan.',
        ],
      },
    ],
  },
  {
    journal: 'jki', volume: 2, number: 1, year: 2025, month: 4, title: 'Data untuk Layanan Umum', articles: [
      {
        title: 'Peringkat Pencarian Artikel dengan Pembobotan Judul dan Kata Kunci',
        authors: ['arka', 'rimba', 'damar'],
        keywords: ['pencarian', 'peringkat', 'BM25'],
        parts: [
          'Pencarian artikel di arsip kecil sering menampilkan tulisan yang hanya sekali menyebut kata yang dicari.',
          'Judul, kata kunci, dan abstrak diberi bobot berbeda, lalu diuji dengan 60 pertanyaan karangan.',
          'Artikel yang dimaksud berada di tiga teratas pada 91 persen pertanyaan, naik dari 74 persen tanpa bobot.',
          'Pembobotan bagian dokumen memberi hasil besar dengan perubahan kode yang sedikit.',
        ],
      },
      {
        title: 'Pencadangan Basis Data Kecil tanpa Menghentikan Layanan',
        authors: ['damar', 'tirta'],
        keywords: ['basis data', 'pencadangan', 'layanan daring'],
        parts: [
          'Layanan kecil kerap menunda pencadangan karena takut mengganggu orang yang sedang memakainya.',
          'Salinan diambil setiap jam selama dua minggu sambil 50 pengguna tiruan terus menulis data.',
          'Semua salinan bisa dipulihkan, dan jeda tulis terlama hanya 40 milidetik.',
          'Pencadangan saat berjalan aman dijadwalkan sering selama pemulihannya juga dicoba.',
        ],
      },
      {
        title: 'Membaca Pola Kunjungan Museum dari Tiket Digital',
        authors: ['embun', 'rimba'],
        keywords: ['analisis data', 'museum', 'deret waktu'],
        parts: [
          'Pengelola museum karangan menambah petugas menurut perkiraan, bukan menurut data kunjungan.',
          'Tiket digital selama 18 bulan dikelompokkan menurut jam, hari, dan musim libur.',
          'Puncak kunjungan bergeser ke sore hari pada bulan kering dan bisa diperkirakan seminggu sebelumnya.',
          'Jadwal petugas yang mengikuti pola itu mengurangi antrean tanpa menambah orang.',
        ],
      },
    ],
  },
  {
    journal: 'jki', volume: 3, number: 1, year: 2026, month: 2, title: '', articles: [
      {
        title: 'Uji Coba Kunci Akses sebagai Pengganti Kata Sandi di Kampus',
        authors: ['wening', 'damar'],
        keywords: ['keamanan', 'kata sandi', 'kunci akses'],
        parts: [
          'Permintaan mengatur ulang kata sandi menghabiskan waktu petugas layanan komputer kampus karangan.',
          'Sebanyak 120 relawan memakai kunci akses di gawai mereka selama satu semester.',
          'Permintaan bantuan turun 64 persen, tetapi relawan yang berganti ponsel butuh jalur pemulihan.',
          'Kunci akses layak dipakai asalkan cara memulihkannya disiapkan lebih dulu.',
        ],
      },
      {
        title: 'Penjadwalan Laboratorium Komputer dengan Prioritas yang Terbuka',
        authors: ['rimba'],
        keywords: ['penjadwalan', 'laboratorium', 'keadilan'],
        parts: [
          'Jadwal laboratorium yang disusun tertutup menimbulkan dugaan bahwa ada kelas yang selalu didahulukan.',
          'Aturan prioritas ditulis terbuka dan dihitung ulang setiap Senin dari pemakaian minggu sebelumnya.',
          'Selisih jam pakai antarkelas turun dari 11 jam menjadi 3 jam dalam enam minggu.',
          'Keterbukaan aturan sama pentingnya dengan rumus penjadwalannya.',
        ],
      },
    ],
  },
  {
    journal: 'jkp', volume: 1, number: 1, year: 2024, month: 6, title: '', articles: [
      {
        title: 'Membaca Nyaring Sepuluh Menit sebelum Pelajaran Pertama',
        authors: ['kirana', 'wening'],
        keywords: ['literasi', 'sekolah dasar', 'membaca nyaring'],
        parts: [
          'Waktu membaca di sekolah dasar sering tergeser oleh kegiatan lain sejak pagi.',
          'Guru di empat kelas karangan membacakan satu bagian cerita selama sepuluh menit setiap pagi.',
          'Setelah satu semester, murid di kelas itu meminjam buku dua kali lebih sering daripada kelas pembanding.',
          'Kebiasaan singkat yang tetap jadwalnya lebih mudah dijaga daripada program besar tahunan.',
        ],
      },
      {
        title: 'Rubrik Penilaian Proyek yang Disusun Bersama Mahasiswa',
        authors: ['sekar'],
        keywords: ['penilaian', 'rubrik', 'pembelajaran berbasis proyek'],
        parts: [
          'Mahasiswa kerap baru mengetahui ukuran penilaian setelah proyeknya selesai dinilai.',
          'Dua kelas karangan menyusun rubrik bersama dosen pada pertemuan kedua dan memakainya untuk menilai sendiri.',
          'Selisih antara nilai sendiri dan nilai dosen mengecil dari 14 menjadi 5 angka.',
          'Menyusun rubrik bersama membuat mahasiswa memahami mutu yang diharapkan sejak awal.',
        ],
      },
    ],
  },
  {
    journal: 'jkp', volume: 2, number: 1, year: 2025, month: 5, title: 'Belajar di Luar Kelas', articles: [
      {
        title: 'Kebun Sekolah sebagai Bahan Ajar Pecahan dan Perbandingan',
        authors: ['kirana', 'tirta'],
        keywords: ['matematika', 'kebun sekolah', 'sekolah dasar'],
        parts: [
          'Pecahan terasa jauh bagi murid bila hanya muncul sebagai gambar lingkaran di papan tulis.',
          'Murid membagi petak kebun, menakar pupuk, dan mencatat perbandingan hasil panen selama delapan minggu.',
          'Nilai soal cerita naik 17 angka, sedangkan nilai soal hitungan biasa hampir tidak berubah.',
          'Kebun membantu murid mengenali kapan pecahan dipakai, bukan sekadar cara menghitungnya.',
        ],
      },
      {
        title: 'Diskusi Tertulis untuk Mahasiswa yang Jarang Berbicara di Kelas',
        authors: ['sekar', 'kirana'],
        keywords: ['diskusi', 'partisipasi', 'pendidikan tinggi'],
        parts: [
          'Diskusi lisan cenderung diisi oleh orang yang sama dari minggu ke minggu.',
          'Setiap pertemuan dibuka dengan lima menit menulis tanggapan yang kemudian dibaca berpasangan.',
          'Jumlah mahasiswa yang menyumbang pendapat naik dari 9 menjadi 26 orang per pertemuan.',
          'Menulis lebih dulu memberi waktu berpikir dan membuat diskusi lebih merata.',
        ],
      },
      {
        title: 'Peta Suara Kampung: Belajar Mendengar melalui Rekaman Warga',
        authors: ['wening'],
        keywords: ['pembelajaran luar kelas', 'rekaman suara', 'kampung'],
        parts: [
          'Pelajaran mengenal lingkungan lebih sering memakai gambar daripada suara.',
          'Murid merekam bunyi pagi di lima sudut kampung karangan, lalu menempelkannya pada peta.',
          'Murid menyebut dua kali lebih banyak kegiatan warga dibandingkan saat hanya memakai foto.',
          'Suara membuka pengamatan yang tidak tertangkap oleh gambar.',
        ],
      },
    ],
  },
  {
    journal: 'jkl', volume: 1, number: 1, year: 2025, month: 1, title: '', articles: [
      {
        title: 'Penyaring Air Hujan dari Ijuk dan Pasir untuk Rumah Panggung',
        authors: ['bayu', 'damar'],
        keywords: ['air hujan', 'penyaring', 'rumah panggung'],
        parts: [
          'Rumah panggung di pesisir karangan menampung air hujan tanpa menyaringnya lebih dulu.',
          'Tiga susunan ijuk, pasir, dan arang diuji dengan air dari sepuluh kali hujan.',
          'Susunan berlapis lima menurunkan kekeruhan 82 persen dan mudah dibersihkan setiap bulan.',
          'Bahan setempat cukup untuk air cucian, tetapi air minum tetap perlu direbus.',
        ],
      },
      {
        title: 'Pemilahan Sampah Pasar dengan Warna Wadah yang Seragam',
        authors: ['arka', 'bayu'],
        keywords: ['sampah', 'pasar', 'pemilahan'],
        parts: [
          'Pedagang pasar karangan mengaku bingung karena tiap lorong memakai warna wadah yang berbeda.',
          'Warna wadah disamakan di empat lorong, lalu isinya ditimbang selama 30 hari.',
          'Sampah basah yang terpilah dengan benar naik dari 41 menjadi 73 persen.',
          'Keseragaman tanda lebih murah dan lebih cepat terasa daripada menambah petugas.',
        ],
      },
    ],
  },
  {
    journal: 'jkl', volume: 2, number: 1, year: 2026, month: 1, title: 'Kota dan Pesisir', articles: [
      {
        title: 'Bayangan Pohon dan Suhu Trotoar pada Siang Hari',
        authors: ['bayu'],
        keywords: ['suhu kota', 'pohon', 'pejalan kaki'],
        parts: [
          'Pejalan kaki di kota karangan memilih jalan memutar demi menghindari trotoar yang panas.',
          'Suhu permukaan 18 ruas trotoar diukur setiap dua jam selama dua minggu.',
          'Ruas yang teduh 9 derajat lebih sejuk pada pukul 13.00 dan dilalui dua kali lebih banyak orang.',
          'Menanam pohon di ruas yang putus bayangannya memberi manfaat paling besar.',
        ],
      },
      {
        title: 'Pemetaan Abrasi Pantai dengan Foto Warga dari Titik Tetap',
        authors: ['damar', 'arka', 'bayu'],
        keywords: ['abrasi', 'pesisir', 'pemantauan warga'],
        parts: [
          'Pemantauan garis pantai dengan drone terlalu mahal untuk dilakukan setiap bulan.',
          'Warga memotret pantai karangan dari sembilan tiang bertanda pada waktu surut yang sama.',
          'Perubahan garis pantai lebih dari satu meter terbaca jelas dan cocok dengan pengukuran pita.',
          'Foto dari titik tetap bisa menjadi peringatan awal sebelum pengukuran yang lebih teliti.',
        ],
      },
    ],
  },
]

/** Naskah contoh untuk alur redaksi. */
export const MANUSCRIPTS: Record<'bus' | 'garden' | 'archive' | 'quiz' | 'river' | 'novel', Sample> = {
  bus: {
    title: 'Perkiraan Kedatangan Bus Kampus dari Data Pintu Terbuka',
    authors: ['rimba', 'embun'],
    keywords: ['transportasi kampus', 'perkiraan waktu', 'sensor'],
    parts: [
      'Penumpang bus kampus karangan menunggu tanpa mengetahui kapan bus berikutnya tiba.',
      'Waktu pintu terbuka di tujuh halte dicatat selama sebulan, lalu dipakai untuk memperkirakan perjalanan berikutnya.',
      'Perkiraan meleset rata-rata 70 detik pada hari biasa dan 3 menit saat hujan.',
      'Data pintu cukup untuk papan informasi sederhana tanpa pelacak lokasi.',
    ],
  },
  garden: {
    title: 'Penyiraman Taman Atap Menurut Kelembapan Tanah',
    authors: ['rimba'],
    keywords: ['taman atap', 'kelembapan', 'hemat air'],
    parts: [
      'Taman atap biasanya disiram menurut jam, termasuk sesudah hujan.',
      'Katup dibuka hanya bila kelembapan di dua kedalaman turun di bawah batas yang ditentukan.',
      'Pemakaian air turun 38 persen tanpa menambah tanaman yang layu selama musim kering karangan.',
      'Dua sensor di kedalaman berbeda lebih penting daripada satu sensor yang mahal.',
    ],
  },
  archive: {
    title: 'Menata Ulang Arsip Foto Keluarga dengan Penanda Peristiwa',
    authors: ['wening', 'embun'],
    keywords: ['arsip foto', 'penanda', 'keluarga'],
    parts: [
      'Foto keluarga di ponsel menumpuk tanpa keterangan sehingga peristiwanya mudah terlupa.',
      'Sepuluh keluarga karangan menandai foto menurut peristiwa, bukan menurut tanggal, selama enam minggu.',
      'Waktu untuk menemukan foto tertentu turun dari 95 menjadi 28 detik.',
      'Penanda peristiwa mudah dipahami anggota keluarga dari segala usia.',
    ],
  },
  quiz: {
    title: 'Kuis Tanpa Nilai pada Awal Kuliah dan Kesiapan Belajar',
    authors: ['jagat', 'embun'],
    keywords: ['kuis', 'umpan balik', 'pendidikan tinggi'],
    parts: [
      'Kuis yang dinilai membuat mahasiswa menghafal semalam sebelumnya lalu melupakannya.',
      'Dua kelas karangan mengerjakan tiga soal tanpa nilai pada lima menit pertama setiap kuliah.',
      'Pertanyaan yang diajukan mahasiswa bertambah, dan nilai ujian akhirnya naik 6 angka.',
      'Kuis tanpa nilai bekerja sebagai pemanasan, asalkan jawabannya langsung dibahas.',
    ],
  },
  river: {
    title: 'Papan Tinggi Air Sungai yang Dibaca Bersama Warga',
    authors: ['wening', 'damar'],
    keywords: ['sungai', 'banjir', 'pemantauan warga'],
    parts: [
      'Warga bantaran sungai karangan sering terlambat mengetahui bahwa air sedang naik.',
      'Lima papan ukur berwarna dipasang dan dibaca bergiliran oleh warga setiap enam jam.',
      'Peringatan sampai 50 menit lebih awal daripada kabar dari hilir pada dua kejadian air naik.',
      'Papan sederhana berhasil karena warga sendiri yang membacanya.',
    ],
  },
  novel: {
    title: 'Novel Bersambung sebagai Pintu Masuk Kelas Sejarah',
    authors: ['wening'],
    keywords: ['pelajaran sejarah', 'novel', 'sekolah menengah'],
    parts: [
      'Pelajaran sejarah di sekolah menengah sering dimulai dari tahun dan nama yang harus dihafal.',
      'Satu bab novel karangan dibaca pada awal minggu, lalu murid memeriksa mana yang mungkin terjadi.',
      'Murid mengajukan pertanyaan sumber tiga kali lebih banyak daripada kelas yang memakai buku teks saja.',
      'Cerita membantu murid membedakan peristiwa, tafsiran, dan khayalan.',
    ],
  },
}

export function sampleContent({ title, keywords, parts }: Sample): Content {
  const [background, method, result, closing] = parts
  return {
    title,
    keywords,
    abstract: parts.join(' '),
    body: `> Tulisan ini contoh. Penelitian, angka, dan rujukannya karangan.

## Pendahuluan

${background} Keadaan itu dibahas dengan contoh kecil supaya langkahnya bisa diikuti dari awal sampai akhir.

## Metode

${method} Langkahnya dijalankan tiga kali:

1. Kumpulkan data awal sebagai pembanding.
2. Terapkan perubahan pada **satu bagian** lebih dulu.
3. Bandingkan hasilnya dengan ukuran yang sama.

## Hasil

${result}

| Tahap | Lama | Catatan |
|---|---|---|
| Persiapan | 2 minggu | Data pembanding |
| Penerapan | 6 minggu | Perubahan bertahap |

## Simpulan

${closing}

## Daftar Pustaka

- Penulis Karangan. (2020). *Contoh metode yang mudah diulang*. Penerbit Rekaan.
- Tim Contoh. (2022). *Mencatat hasil dengan jujur*. Penerbit Rekaan.`,
    reply: '',
  }
}
