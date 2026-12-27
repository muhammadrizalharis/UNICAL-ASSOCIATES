# Pencarian

Pencarian ditulis sendiri di [`server/src/search/`](../server/src/search). Indeksnya disimpan di memori dan dibuat ulang
saat ada artikel baru atau jurnal berganti nama.

## Dari kalimat menjadi kata

1. Huruf dikecilkan, aksen dan tanda baca dibuang.
2. Kata umum seperti "yang" dan "dengan" dilewati.
3. Imbuhan dipotong secara kasar: "pemetaan" dan "memetakan" sama-sama menjadi "peta". Sisa yang kurang dari empat huruf
   dibiarkan utuh.

Pemotongan ini memakai aturan, bukan kamus, jadi kadang keliru. Karena artikel dan pencarian dipotong dengan cara yang
sama, kekeliruannya biasanya tidak terasa.

## Peringkat

Tiap artikel dinilai dengan BM25F, yaitu BM25 yang memberi bobot berbeda untuk tiap bagian:

| Judul | Penulis | Kata kunci | Abstrak | Isi |
|---|---|---|---|---|
| 5 | 4 | 4 | 1,5 | 0,5 |

$$
\text{nilai} = \sum_{k} \ln\left(1 + \frac{N - n_k + 0{,}5}{n_k + 0{,}5}\right) \cdot \frac{w_k}{1{,}2 + w_k},
\qquad
w_k = \sum_{b} \frac{\text{bobot}_b \cdot f_{k,b}}{0{,}4 + 0{,}6 \cdot \frac{\text{panjang}_b}{\text{rata-rata}_b}}
$$

$N$ adalah jumlah artikel, $n_k$ jumlah artikel yang memuat kata $k$, dan $f_{k,b}$ berapa kali kata itu muncul di bagian
$b$. Setelah itu:

- dikalikan bagian kata yang ditemukan, sehingga artikel yang memuat semua kata naik,
- dikalikan 1,5 bila judulnya memuat seluruh kalimat pencarian,
- kata terakhir boleh belum selesai diketik. Kecocokan awalan dihitung 0,6.

Kata yang tidak ada di indeks dicarikan ejaan terdekat yang berbeda satu huruf, lalu ditawarkan sebagai saran.

## Ukuran mutu

[`catalog.test.ts`](../server/tests/catalog.test.ts) memuat 16 pencarian atas artikel contoh. Pengujiannya gagal bila artikel
yang dimaksud tidak berada di urutan pertama. Artikel contohnya hanya belasan, jadi ini penjaga supaya mutunya tidak turun,
bukan bukti bahwa peringkatnya baik untuk ribuan artikel.

## Batas

- Belum mengenal sinonim. "Sampah" tidak menemukan "limbah".
- Seluruh indeks berada di memori. Cocok untuk ribuan artikel, bukan jutaan.
