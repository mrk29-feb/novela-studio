# Changelog — Novela Studio byLia

## v1.1.1 — 2026-12-05
- Nomor halaman PDF kini dimulai dari Bab 1 (= halaman 1); sampul, halaman judul, hak cipta, persembahan, dan daftar isi tidak dinomori. Daftar isi mengikuti nomor yang sama.
- Sampul belakang: tanpa tautan toko dan label genre; huruf "b" pada monogram kini terlihat di latar gelap.
- Halaman "Tentang byLia" tanpa tautan toko.
- Kata berhubung di halaman belakang tidak lagi terpisah spasi saat rata kiri-kanan.

## v1.1.0 — 2026-12-05
Berdasarkan uji coba edisi perdana *Menghitung Pulang di Kotabaru* (10 bab, 25 draf). Dengan aturan baru, draf yang ditolak pada data uji coba turun dari 13 menjadi 4.

**Pemeriksa & perbaikan otomatis**
- Perbaikan otomatis tanpa AI (dicatat): ejaan baku (hutang→utang, dll.), "di/ke" dipisah, pemisah adegan diseragamkan menjadi `* * *`, tanda baca ganda, markdown, judul bab atau "Bersambung" yang ikut tertulis.
- Bug: kata baku "keluar"/"keluarga" tidak lagi dianggap salah ejaan.
- Batas konten dua tingkat: kata seksual, umpatan, zat, dll. tetap mutlak; kata kekerasan yang bisa berupa kiasan ("hujan memukul kaca", "cicilan mencekik") menjadi konfirmasi dengan tombol "Ini kiasan/benda".
- Singkatan (KPR, PPh, BPKB, THR, dll.) tidak dianggap teriakan.
- Frasa angka/nominal dan fakta Story Bible tidak dihitung sebagai pengulangan; ambang daur ulang lintas bab: gagal >10, peringatan 4–10.
- Isian yang sedikit melebihi batas kata (≤15%) menjadi peringatan.
- Epilog bonus: 600–1200 kata.

**Prompt lebih tahan gagal**
- Batas kata per isian ditulis di prompt konsep; kerangka kini memuat rencana adegan per bab; prompt bab memuat rencana adegan + anggaran kata dan daftar periksa.
- Perbaikan terarah: naskah lama diberi label paragraf, hanya paragraf bermasalah yang diubah.
- POV opsional: "Otomatis (rekomendasi saat konsep)".

**Genre baru**: religi_islami (dengan larangan kutipan ayat/hadis harfiah), horor_ringan, slice_of_life (healing).

**Produksi**
- PDF A5 baru (pdfmake, langsung terunduh): nomor halaman, daftar isi bernomor, kepala halaman, sampul depan & belakang.
- Halaman judul diperbaiki (nama pena di tengah), halaman persembahan opsional.
- Identitas byLia: monogram dan ornamen pemisah adegan (PDF & EPUB).
- Sampul belakang otomatis (PDF; opsional untuk EPUB).
- Paket promosi: carousel IG, story, teaser per bab, teks caption IG/Threads/TikTok + tagar; kutipan diperiksa persis terhadap naskah.
- Tombol salin/unduh per bab; kartu promosi ditata ulang (teks tidak tertimpa dekorasi).


Aturan rilis: perbaikan dikumpulkan dari panel **Catatan Perbaikan** lalu dirilis sekaligus. Proyek yang sedang berjalan tetap memakai versi paket dan prompt saat proyek dibuat.

## v1.0.1 — 2026-12-04
- Gem diganti **skill Gemini** `/penulis-bylia` (`skill/penulis-bylia/SKILL.md`), mengikuti peralihan Gems → skills di Gemini.
- Setiap paket prompt kini juga memuat aturan escape tanda kutip di JSON, sehingga tetap aman walau skill lupa dipanggil.
- Teks antarmuka disesuaikan (panggil `/penulis-bylia`, kritikus di chat baru).

## v1.0.0 — 2026-12-04 (rilis pertama, spesifikasi beku)
- Arsitektur "AI menulis, dashboard mengatur"; dashboard 100% tanpa AI/API.
- Tahap: Konsep (+ kritikus) → Kerangka → Bab 1…N (+ kritikus) → Blurb → Sampul → Epilog bonus → Ekspor → Rilis.
- 4 lapis kontrol mutu: format, aturan keras, metrik gaya, kritikus berbukti kutipan (diverifikasi mesin).
- Batas konten global byLia (eksplisit & tersirat) yang tidak bisa dikecualikan.
- Paket genre: drama_keluarga 1.0, romance_realistis 1.0, misteri_ringan 1.0; genre campuran berbobot.
- Paket bahasa: Indonesia 1.0 (ejaan baku, klise AI, pembuka lemah, statistik kalimat).
- Story Bible otomatis: matriks pengetahuan tokoh, kondisi emosi, fakta tetap, buku janji setup–bayaran.
- Gerbang penulis di bab pertama dan terakhir; batas 2 perbaikan lalu status macet.
- Versi terkunci per proyek (snapshot DNA, genre, bahasa, prompt).
- Ekspor EPUB 3, DOCX, PDF A5 (cetak browser), TXT per bab, sampel, paket ZIP; sampul, kartu promo, mockup.
- Pernyataan penggunaan AI otomatis (singkat & rinci) dari log proyek.
- Pembuat paket genre baru lewat prompt + validasi skema.
