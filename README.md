# Novela Studio · byLia (v1.15.0)

Dashboard penulisan novela **tanpa AI** untuk GitHub Pages. Prinsipnya: **AI menulis, dashboard mengatur.** Gemini (skill **/penulis-bylia**) menulis kalimat; dashboard menyusun paket prompt yang ketat, memeriksa setiap jawaban baris demi baris, menjaga Story Bible, lalu memproduksi buku siap jual.

## Isi folder

| Berkas | Fungsi |
|---|---|
| `index.html` | Halaman dashboard |
| `js/packs.js` | **Data**: DNA byLia, batas konten, 12 paket genre + matriks kombinasi, paket bahasa Indonesia & English (US) |
| `js/tamat.js` | Bab gratis terakhir, promosi novel tamat, dan paket adegan (JSON) untuk Shorts di Studio Animasi |
| `js/brief.js` | Modul Brief Analis: terima BRIEF-INTEL, rakit bahan promosi dari naskah, trailer, LAPOR-INTEL |
| `js/tempat.js` | Daftar nama tempat nyata untuk pemeriksa latar fiktif |
| `js/kunci.js` · `alat/ganti-sandi.html` | Gerbang kata sandi sederhana dan alat ganti sandi |
| `js/core.js` | Mesin: parser jawaban AI, validator, penyusun prompt, Story Bible, mesin status |
| `js/export.js` | PDF A5 (pdfmake), EPUB, DOCX, TXT per bab, sampul depan & belakang, monogram, ornamen, paket promosi, mockup |
| `js/store.js` · `js/app.js` | Penyimpanan di browser (IndexedDB) dan antarmuka |
| `js/vendor/jszip.min.js`, `js/vendor/pdfmake.min.js` | Pustaka ZIP dan PDF (MIT), disertakan agar tidak bergantung CDN; pdfmake hanya dimuat saat ekspor PDF |
| `fonts/` | Lora & DM Serif Display (SIL OFL) untuk PDF |
| `skill/penulis-bylia/SKILL.md` | Skill Gemini "penulis-bylia" |
| `SPESIFIKASI.md` | Spesifikasi v1.0 yang dibekukan |
| `CHANGELOG.md` | Riwayat rilis |
| `tests/` | Uji otomatis (tidak wajib diunggah) |

## Pasang di GitHub Pages

1. Unggah folder ini ke repo sebagai folder `novela/` (misalnya di repo yang sama dengan Kos Tanggal Tua), atau ke repo baru.
2. Pastikan GitHub Pages aktif untuk repo tersebut.
3. Buka `https://<akun>.github.io/<repo>/novela/`.
4. Pasang skill di Gemini: gemini.google.com → Settings/Customize → **Skills** → unggah `skill/penulis-bylia/SKILL.md` (atau Create manually dan salin nama, deskripsi, dan isi instruksinya).
5. Saat bekerja: buka chat, ketik `/penulis-bylia`, lalu tempel paket prompt dari dashboard. Kritikus selalu di chat baru.

Kata sandi: dashboard dibuka dengan kata sandi (centang "Ingat di perangkat ini"). Untuk mengganti, buka `alat/ganti-sandi.html`, lalu ganti baris `GARAM` dan `HASH` di `js/kunci.js`. Gerbang ini menghalangi pengunjung iseng saja; kode tetap publik.

Catatan privasi: data proyek tersimpan **di browser perangkat Anda**, bukan di GitHub. Isi repo publik hanya kode dan paket aturan. Gunakan menu **Proyek → Cadangan** secara rutin, dan pulihkan cadangan itu jika berpindah perangkat atau browser.

## Alur kerja satu novel

1. **Proyek baru**: genre, tingkat dramatisasi, POV, jumlah bab, pembaca sasaran, dan 2–3 judul pembanding dari riset Anda (gerbang pasar).
2. **Konsep** → mesin → **kritikus (percakapan baru)** → kunci.
3. **Kerangka** → mesin (beat, kurva intensitas, setup–bayaran, simpul uang) → kunci.
4. **Bab 1…N** berurutan: prompt → jawaban → mesin → kritikus → kunci. Bab 1 dan bab terakhir wajib Anda baca (gerbang penulis).
5. Ditolak? Salin **prompt perbaikan** otomatis. Batasnya 2 perbaikan. Setelah itu status menjadi **macet**: pilih ulangi dari awal, atau kecualikan dengan alasan (hanya untuk masalah gaya).
6. **Kelengkapan**: blurb & metadata, sampul depan (ilustrasi Gemini + teks dashboard) dan belakang, persembahan, kartu promosi, epilog bonus.
7. **Promosi**: carousel IG, story, teaser per bab, caption IG/Threads/TikTok.
8. **Ekspor**: PDF A5 bernomor halaman, EPUB, DOCX, TXT per bab, sampel, paket lengkap.
9. **Rilis & Statistik**: jadwal bersambung (bab gratis/berbayar) dan retensi pembaca per bab. Jumlah bab gratis diatur per novel; tab Rilis juga memeriksa dan mempertajam penutup bab gratis terakhir.
10. **Setelah tamat** (tab Promosi): promosi novel tamat (carousel, story sorotan, reels) dan paket adegan `.json` untuk Studio Animasi, keduanya berhenti di bab batas tanpa membuka akhir.

## Menjalankan uji (opsional)

```
node tests/test_core.js          # 55 uji mesin
node tests/make_fixtures.js && python3 tests/browser_smoke.py   # uji alur penuh di browser (butuh Playwright)
python3 tests/laman_smoke.py   # uji Ekspor ke laman byLia dengan GitHub tiruan
```

## Ekspor ke laman byLia
Tab Ekspor, panel **Ekspor ke laman byLia**, menaruh novel di rak littlefindsbylia.my.id/novel (repo `littlefindsbylia/beranda`).
- Pilih status: Tamat, Ongoing, Coming soon (berapa pun judulnya, tampil dari rilis terdekat), atau Gratis.
- Tombol **Kirim ke laman** butuh token GitHub sekali saja (hanya repo beranda, izin Contents: Read and write). Tanpa token: **Unduh ZIP**, ekstrak, unggah isinya ke repo.
- **Cara membuka bab terkunci**, dipilih per novel:
  - *Gratis*: sama dengan status Gratis, semua bab tampil langsung.
  - *Traktir seikhlasnya*: pembaca membuka halaman Trakteer, lalu semua bab yang siap terbuka saat ia kembali. Pembayarannya tidak bisa diperiksa, dan kunci naskahnya ikut terbit. Tidak bisa dipakai untuk Coming soon.
  - *Lewat DM Instagram*: Buat kode → Kirim ke laman → kirim balasan DM siap salin setelah pembayaran masuk. Naskahnya teracak; kode dan kuncinya hanya ada di studio (dan di cadangan proyek), jadi jangan unggah cadangan ke repo.
  - *Tetap terkunci*: hanya judul bab yang tampil.
- Naskah bab berbayar tidak pernah ikut dalam bentuk terbaca. Sebelum mengirim, `js/laman.js` memeriksa hasilnya dan membatalkan bila ada kalimat dari bab berbayar yang terbawa.
- Kirim ulang setiap kali status, sampul, harga tautan, atau jumlah bab gratis berubah. Alamat novel tidak berubah walau judulnya diganti.
