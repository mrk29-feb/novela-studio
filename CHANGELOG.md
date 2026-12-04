# Changelog — Novela Studio byLia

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
