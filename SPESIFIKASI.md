# SPESIFIKASI NOVELA STUDIO byLia — v1.1

Status: **dibekukan 4 Desember 2026**, disetujui pemilik. Perubahan hanya lewat rilis berkala (lihat §12).

## 1. Tujuan dan prinsip

- Memproduksi novela digital berkualitas tinggi, menjual, dan bersih, untuk dijual per bab di platform non-eksklusif dan sebagai edisi lengkap (lynk, Gumroad, Google Play Books, dll.).
- **AI menulis, dashboard mengatur.** Dashboard statis (GitHub Pages) **100% tanpa AI/API**. Semua kalimat cerita ditulis Gemini (skill "/penulis-bylia") lewat salin-tempel; dashboard menyusun prompt, memvalidasi, menyimpan ingatan cerita, dan memproduksi berkas.
- **Tanpa revisi manual.** Penulis tidak mengetik ulang naskah. Perannya: menetapkan premis pasar, menyetujui/menolak, membaca gerbang (bab pertama dan terakhir), dan memberi pengecualian beralasan bila macet.
- **Ketat dan terlacak.** Setiap draf, penilaian, pengecualian, dan ekspor tercatat di log proyek.

## 2. Identitas dan DNA penulis (global)

- Nama pena **byLia**, terhubung dengan @littlefindsbylia; tautan toko bawaan lynk.id/kap29 (dapat diubah).
- Pilar: (1) simpul uang yang realistis, (2) tamat sekali duduk, (3) bersih tanpa kompromi, (4) gaya suara byLia.
- Latar **bukan** bagian DNA; latar adalah parameter per proyek (bebas/kota nyata/fiktif).
- Semesta bersama: opsional (cameo lintas buku), nonaktif secara bawaan.
- Trope terlarang global: amnesia, bayi/anak tertukar, kebetulan beruntun, tokoh jahat tanpa motif, kematian mendadak untuk efek kejut, kekerasan fisik, deus ex machina, mimpi semua, kembar rahasia, pernikahan kontrak, CEO/miliarder dingin.
- Tingkat dramatisasi 1–5 (bawaan 3), dengan batas tanda seru per 1000 kata: 4 / 6 / 9 / 12 / 15.

## 3. Batas konten (aturan global tertinggi)

| Kategori | Isi |
|---|---|
| Boleh | utang & kesulitan keuangan, warisan & sengketa, konflik mertua/ipar, kehilangan pekerjaan, sakit & kematian tanpa detail grafis, kecurangan bisnis & penipuan, pertengkaran verbal wajar |
| Disebut, tidak digambarkan | perselingkuhan (fakta saja), pertengkaran keras (dilaporkan), judi online sebagai masalah |
| Dilarang (eksplisit & tersirat) | seksual/sensual, sentuhan romantis selain bergandengan tangan, kekerasan fisik termasuk KDRT, kekerasan grafis/darah, bunuh diri & menyakiti diri, narkoba & minuman keras, kata kasar, SARA & ejekan fisik |

Penegakan: (a) tertulis di setiap paket prompt; (b) leksikon regex ±100 pola (eksplisit + eufemisme), satu temuan = GAGAL **mutlak** (tidak bisa dikecualikan); (c) aspek kritikus `batas_konten` wajib 10.

## 4. Data dan versi

- Paket adalah **data** (`js/packs.js`): DNA, Bahasa, Genre, Konfigurasi.
- Saat proyek dibuat, dashboard menyimpan **snapshot** DNA, paket bahasa, paket genre utama/sekunder, konfigurasi, versi prompt, dan versi aplikasi. Proyek selalu memakai snapshot-nya sendiri.
- Penyimpanan: IndexedDB di browser (cadangan otomatis ke localStorage bila tidak tersedia). Cadangan/pemulihan JSON manual.

### 4.1 Skema paket genre
`id, versi, nama, deskripsi, beat[{id,label,posisi[a,b],keterangan}] (5–9), palet_emosi (5–10), trope[{id,label}] (4–12), trope_terlarang, tempo{kata_per_bab, adegan_per_bab}, pov_bawaan, pov_diizinkan, rasio_dialog[min,max], indra, klise_genre{dilarang[], batas{frasa:maks}}, cliffhanger[{id,label}] (4–8), kritikus_tambahan[{id,label,min}] (1–3), sampul{gaya, palet[hex], font_judul, font_sub, prompt_ilustrasi}, blurb_rumus, kata_kunci`.

Paket v1.0: **drama_keluarga**, **romance_realistis**, **misteri_ringan**. Genre campuran: utama + sekunder (bobot 20–50%); beat dari genre utama, palet/trope/cliffhanger/kritikus digabung, rasio dialog dirata-rata berbobot.

### 4.2 Paket bahasa (id 1.0)
Instruksi bahasa, kata kapital yang diizinkan, ±35 aturan ejaan baku, daftar klise AI (dilarang total & dibatasi per bab), pembuka bab lemah, statistik: rerata kalimat 7–20 kata, simpangan ≥4, kalimat maks 45 kata (maks 2 pelanggaran), paragraf narasi maks 120 kata, paragraf pertama maks 80 kata.

## 5. Setelan proyek (gerbang pasar)

Wajib: judul kerja, genre utama (+ sekunder opsional), bobot, tingkat dramatisasi, POV (dibatasi `pov_diizinkan`), jumlah bab (6–30, bawaan 12), kata per bab (1000–4000, bawaan 2000), bahasa, pembaca sasaran, **2–3 judul pembanding dari riset penulis**. Opsional: latar, catatan tren, arahan khusus, tanda **edisi perdana**.

## 6. Tahap dan mesin status

Urutan wajib: Konsep → Kerangka → Bab 1 → … → Bab N → (Blurb, Epilog bonus) → Ekspor.

Status tahap: `belum → gagal | konfirmasi | menunggu_kritik | kritik_gagal | lulus → terkunci`, plus `macet`.
- Batas percobaan: 1 draf + **2 perbaikan**. Melewati batas → `macet`.
- `macet`: (a) **Ulangi dari awal** (prompt baru, penghitung direset, tercatat); atau (b) **Kecualikan dengan alasan** hanya bila semua kegagalan berkode gaya (panjang, adegan, paragraf, ritme, kalimat panjang, dialog, lebay, frasa, pengulangan, pembuka, ejaan, kurva, posisi beat, judul) **dan** kritikus memberi penilaian sah dengan `batas_konten` = 10.
- `konfirmasi`: kata berhuruf kapital tak terdaftar → tombol "Izinkan" (masuk daftar istilah proyek) → validasi ulang otomatis.
- Gerbang penulis: Bab 1 dan Bab N hanya bisa dikunci setelah centang "sudah saya baca".
- Buka kunci hanya bila tahap sesudahnya belum berjalan.
- Kritikus wajib untuk Konsep, setiap Bab, dan Epilog; tidak untuk Kerangka dan Blurb (keduanya divalidasi aturan struktural).

## 7. Format jawaban AI (kontrak)

Semua jawaban memakai penanda baris penuh `===NAMA===`, diakhiri `===SELESAI===`. Teks di luar penanda, penanda ganda/asing/salah urutan, atau tanpa `===SELESAI===` (terpotong) → GAGAL. Pagar ``` dibuang otomatis. `===GALAT===` diperlakukan sebagai kegagalan dengan alasan dari AI.

| Tahap | Bagian wajib |
|---|---|
| Konsep | `===KONSEP===` JSON |
| Kerangka | `===KERANGKA===` JSON |
| Bab n / Epilog | `===BAB n===` (atau `BAB BONUS`), `===NASKAH===` prosa, `===RINGKASAN===` JSON |
| Kritikus | `===NILAI===` JSON |
| Blurb | `===BLURB===` JSON |
| Paket genre | `===PAKET_GENRE===` JSON |

## 8. Validator

### 8.1 Konsep
Skema (judul ≤8 kata, 2–4 alternatif, logline 15–45 kata, janji pembaca, 2–4 emosi dari palet, 1–3 trope dari paket, tema, simpul uang 10–50 kata, latar, hook, titik tengah, twist, akhir, punchline, tingkat dramatisasi = setelan, 3–8 tokoh dengan id/nama/sapaan/peran/usia/keinginan/kebutuhan/luka/rahasia/penanda suara/fisik); tepat 1 protagonis; id & nama depan unik; batas konten; trope terlarang.

### 8.2 Kerangka
Jumlah bab = setelan; nomor urut; semua beat muncul berurutan dan di jendela posisinya (toleransi 1 bab); kurva intensitas: simpangan ≥1,2, bab 1 ≥4, puncak di 40% akhir, tidak ada 3 bab berturut sama; pergeseran nilai berubah; POV ada di tokoh hadir (orang pertama = protagonis); protagonis hadir ≥80% bab; setiap tokoh hadir ≥1×; ≥3 setup, setiap setup ditanam sekali dan dilunasi tepat sekali di bab sesudahnya; simpul uang bergerak di ≥max(3, N/3) bab; bab terakhir "penutup", bab lain tidak; jenis cliffhanger tidak sama 3× berturut; judul bab unik; batas konten; trope terlarang.

### 8.3 Bab
Nomor bab sesuai; panjang dalam [0,85×; 1,2×] target (epilog 900–1600); jumlah adegan sesuai paket (pemisah `* * *`); tanpa markdown/judul; pembuka tidak lemah; paragraf & kalimat sesuai statistik bahasa; rasio dialog sesuai genre; tanda kutip seimbang; dramatisasi (tanda seru per 1000 kata, tanpa `!!`/`?!`, tanpa teriakan kapital); POV (orang ketiga: "aku/saya" di narasi ≤2/1000; orang pertama: "aku" ≥8/1000, "saya" ≤2); semua tokoh hadir disebut; kata kapital baru → KONFIRMASI; klise dilarang & dibatasi; ejaan; batas konten; trope terlarang; frasa 4-kata berulang ≥4× → GAGAL; >5 frasa 6-kata sama dengan bab terkunci sebelumnya → GAGAL (3–5 → peringatan).

Ringkasan JSON: ringkasan 40–120 kata, 2–6 peristiwa kunci, pengetahuan baru per tokoh, kondisi emosi (wajib tokoh POV, id valid), fakta baru, **setup_ditanam/bayaran_dilunasi/jenis_cliffhanger persis sesuai rencana**, **kalimat_penutup harus sama dengan kalimat terakhir naskah** (bukti ringkasan sesuai naskah).

### 8.4 Kritikus
Aspek bab: hook, emosi, logika (termasuk logika uang), konsistensi, gaya suara, dramatisasi, cliffhanger, batas konten (=10), ditambah aspek khusus genre. Aspek konsep: hook, kebaruan, pasar, simpul uang, tokoh, janji pembaca, batas konten. Ambang 7 per aspek.
Penilaian **tidak sah** bila: format/skema salah, kutipan bukti/masalah tidak ditemukan persis di teks (anti-halusinasi), atau aspek <8 tanpa butir masalah. Penilaian tidak sah tidak menghabiskan percobaan; jalankan ulang di percakapan baru.

### 8.5 Blurb
Tagline 3–12 kata, blurb pendek 25–60, blurb panjang 80–160, sinopsis 120–260 (untuk platform), 5–10 kata kunci, catatan penulis 40–120; batas konten; klise; ejaan; **anti-spoiler**: frasa 4 kata dari twist/akhir tidak boleh muncul di tagline/blurb.

## 9. Paket prompt

Setiap paket berisi kepala (ID proyek, mode, versi prompt/genre/bahasa), peran, DNA, batas konten, genre & dramatisasi, bahasa, data tahap, aturan teknis bernomor, aturan jawaban, dan contoh format persis.
Prompt bab memuat **Story Bible bertingkat**: profil tokoh hadir (termasuk rahasia yang tidak boleh diungkap sebelum waktunya), kondisi emosi terakhir, pengetahuan per tokoh, fakta tetap, janji terbuka, ringkasan lengkap 2 bab terakhir + ringkasan singkat bab lebih awal, dan ±180 kata terakhir bab sebelumnya. Prompt perbaikan = prompt asli + daftar masalah mesin + masalah editor + draf sebelumnya. Prompt kritikus diawali tanda **buka percakapan baru**.

## 10. Kelengkapan dan produksi

- Sampul: prompt ilustrasi (tanpa teks) untuk Gemini; dashboard menyusun judul, tagline, nama pena; mode ilustrasi atau tipografi; sampul final 1600×2560; kotak 1600×1600; mockup ponsel.
- Kartu promosi 1080×1350 dan 1080×1920.
- Isi buku otomatis: halaman judul, hak cipta (+ pernyataan AI singkat opsional), daftar isi, bab, epilog bonus, catatan penulis, tentang byLia, karya lain.
- Ekspor: EPUB 3 (mimetype STORE, nav + NCX), DOCX, PDF A5 (jendela cetak), TXT per bab (ZIP), sampel bab 1–2, paket lengkap ZIP.
- Pemeriksaan akhir: semua bab terkunci, semua janji tertanam & lunas, blurb terkunci (sampul final dianjurkan).

## 11. Rilis, statistik, pengungkapan

- Semua bab selesai sebelum bab 1 terbit. Jadwal bersambung (harian, 3×, 2×, 1× per minggu), bab gratis bawaan 3.
- Statistik pembaca/pembelian per bab → retensi dan penurunan terbesar.
- Pernyataan AI singkat & rinci dihasilkan dari log (konsep, kerangka, naskah, kritikus, sampul AI, blurb). Penulis melakukan pengungkapan penuh bila platform meminta.

## 12. Perubahan dan rilis

- Novel pertama berlabel **edisi perdana** sekaligus menjadi uji coba sambil berjalan.
- Temuan dicatat di **Catatan Perbaikan** (proyek atau umum) dan dikerjakan dalam rilis berkala dengan CHANGELOG.
- Genre baru ditambah sebagai paket data (prompt pembuat paket + validasi skema) tanpa mengubah kode; proyek lama tidak terpengaruh.

## 13. Batas yang diterima

Dashboard menaikkan **batas bawah** mutu (konsistensi, kebersihan, struktur, bahasa). Daya pikat tertinggi tetap bergantung pada kekuatan premis dan kemampuan prosa Gemini; karena itu gerbang pasar, kritikus berbukti, dan gerbang penulis dipertahankan.

## 14. Perubahan v1.1 (5 Desember 2026)

Ringkasan perubahan terhadap bagian di atas; rincian ada di CHANGELOG.

- **§3 Batas konten**: leksikon dua tingkat. `leksikon` (mutlak, GAGAL, tidak bisa dikecualikan) dan `leksikon_ambigu` (KONFIRMASI; penulis menandai frasa sebagai kiasan/benda, tersimpan di `proyek.kiasan`). Kritikus tetap wajib memberi `batas_konten` = 10.
- **§5 Setelan**: POV boleh `otomatis`; konsep wajib mengisi `pov` + `pov_alasan`, dan POV dikunci saat konsep dikunci (`setelan.pov_efektif`).
- **§6 Tahap**: tahap baru **Paket promosi** (setelah blurb terkunci, tanpa kritikus). Status macet hanya terjadi setelah perbaikan otomatis dijalankan.
- **§8 Validator**: perbaikan otomatis deterministik sebelum validasi (ejaan baku, di/ke, pemisah adegan, tanda baca ganda, markdown, judul/"Bersambung"); kata baku "keluar/keluarga" dikecualikan; singkatan tidak dianggap teriakan; frasa angka & teks kanon Story Bible diabaikan dalam pemeriksaan pengulangan; daur ulang lintas bab gagal bila >10 frasa (peringatan 4–10); kelebihan panjang isian ≤15% = peringatan; epilog 600–1200 kata; jumlah adegan naskah harus sama dengan `adegan` di kerangka (proyek P1.1); pola terlarang per genre (`pola_terlarang`).
- **§9 Prompt (P1.1)**: batas kata per isian konsep; `adegan` di kerangka; rencana adegan + anggaran kata + daftar periksa di prompt bab; perbaikan terarah berlabel paragraf.
- **§4.1 Paket genre**: kunci opsional `pola_terlarang[{pola, pesan}]`. Paket baru: `religi_islami`, `horor_ringan`, `slice_of_life`.
- **§10 Produksi**: PDF A5 via pdfmake (nomor halaman, daftar isi bernomor, kepala halaman, sampul depan & belakang); halaman persembahan opsional; monogram & ornamen byLia; sampul belakang (PDF bawaan, EPUB opsional); paket promosi (carousel, story, teaser per bab, teks caption). Kolofon tidak dipakai.

## 15. Perubahan v1.2 (5 Desember 2026)
- **Arsip & sidik karya**: `NV.sidikKarya` (judul, tokoh, profesi, mekanisme uang, jenis teka-teki/latar, latar, trope, logline, simpul uang, twist, hook). Arsip dipotret ke `p.arsip` saat proyek dibuat; tombol "Perbarui arsip" sebelum konsep dikunci.
- **Katalog** (`PAKET.KATALOG`, dipotret ke `snap.katalog`): mekanisme uang (dengan kata kunci untuk penebakan), jenis teka-teki, profesi, jenis latar.
- **Konsep P1.2** menambah isian wajib `profesi_protagonis`, `mekanisme_uang`, `jenis_latar`, `jenis_teka_teki`.
- **`NV.cekKemiripan`**: GAGAL untuk `mirip_nama`, `mirip_profesi`, `mirip_mekanisme`, `mirip_latar`, `mirip_trope`, `mirip_judul`, `mirip_cerita` (Jaccard kata isi ≥ `KONFIG.kemiripan.batas_cerita` = 0,20), `benih`, `cameo`, `kontinuitas_nama`, `kontinuitas_usia`.
- **Hubungan** (`setelan.hubungan.mode`: baru/semesta/lanjutan; `p.acuan` = `NV.snapAcuan`): blok prompt khusus di konsep, Story Bible, dan nama yang diizinkan.
- **Riset pasar**: `NV.promptRiset`, `NV.validasiRiset` (skema, tautan https, tanggal ≤18 bulan = peringatan, tiga angle berbeda, tidak sama dengan arsip, batas konten), `NV.setelanDariRiset`. Riset terpilih disimpan di `setelan.riset`.
- **Tanda pisah**: `NV.perbaikiTanda`/`NV.perbaikiObjek` (berpasangan → koma, dialog terputus → elipsis, rentang angka → tanda hubung); validator bab menolak sisa tanda pisah; ekspor membersihkan semua teks (`NVEkspor.bersih`).
- **Platform**: `NVEkspor.teksPlatform`/`zipPlatform` (karyakarsa/, novelah/).
- **Sampul**: `p.sampul.tata` {font_judul, ukuran, x, y, rata, bayangan, garis_tepi}; kosong = Gaya byLia.
- Judul pembanding opsional (0-5).

## 16. Perubahan v1.3 (5 Desember 2026)
- `setelan.peran_uang` ('lapisan' bawaan | 'inti'); `NV.peranUang(p)` (proyek < P1.3 = 'inti'). `setelan.arah_rasa`. `benih.dinamika`.
- Konsep P1.3: `dinamika_hubungan` {jenis, pasangan[2], tarikan, halangan, momen_kunci[3-6]} wajib bila romance terlibat; `simpul_uang` 5-40 kata dan `mekanisme_uang` boleh "" pada mode lapisan.
- Kode isu baru: `poros_romance`, `tidak_relatable` (`KONFIG.dunia_khusus`, dikecualikan bila kata itu ada di arah rasa).
- `NV.minSimpulUang`: lapisan = 2; inti = max(3, N/3). Aspek kritik konsep `simpul_uang` → `poros_genre` pada lapisan.
- Riset: `angle.peran` (aman/variasi/berani, ketiganya berbeda), `angle.dinamika`, `angle.lapisan_uang`; mekanisme uang hanya wajib dan dibandingkan bila inti.

## 17. Perubahan v1.4 (5 Desember 2026)
- `KATALOG.sampul` {komposisi (dengan sudut yang cocok), gaya, cahaya, sudut} dan `KATALOG.palet` ([terang, aksen, gelap, aksen2]).
- `p.sampul.konsep` {gaya, komposisi, cahaya, sudut, palet, simbol}; `NV.acakKonsepSampul`, `NV.variasiSampul(p, 3)`, `NV.kandidatSimbol`, `NV.promptSampul(p, konsep?)`. Sidik arsip memuat `sampul` (karya lama ditebak dari gaya bawaan genre).
- `NVEkspor.palet(p)`, `rasioKontras`, `warnaTerbaca` (WCAG), `warnaBelakang(p)`; `p.sampul.warna_belakang`, `warna_teks_belakang`, `warna_pena` (opsional).

## 18. Perubahan v1.5 (6 Desember 2026)
- Proyek v1.5 (`versi_prompt` P1.5) mengaktifkan: `nama_tempat` di konsep, pemeriksa tempat nyata/alay (`js/tempat.js`), blok latar fiktif, blok ajakan, catatan mutu lintas novel (`p.pelajaran`), dan peringatan pengulangan lintas bab. Proyek lama tetap memakai aturan versinya; perapian ekspor (pemisah, novela → novel) berlaku untuk semua.
- Setelan baru: `lokasi {jenis: indonesia|luar_negeri|dunia_fiksi, negara}`; rilis: `cara_ajakan`, `tautan_ajakan`, `url_karyakarsa`, `url_kustom`.
- Genre: `usia_min_tokoh` (Awal Dewasa = 18) dan `KOMBINASI_GENRE`.
- Bahasa: paket `en` (English US). Proyek adaptasi (`mode: 'adaptasi'`) menyalin konsep & kerangka dari sumber (terkunci), menambah tahap `glosarium`, memvalidasi bab dengan kesetiaan (pemisah sama, rasio panjang 0,85-1,8, tokoh, angka, sisa kata Indonesia, dialog) dan kritikus kesetiaan/kefasihan/tata bahasa/gaya/konsistensi/batas konten.
- Gerbang kata sandi hanya menghalangi pengunjung iseng: kode situs tetap publik, naskah tetap di browser pengguna.

## 19. Perubahan v1.6 (8 Desember 2026)
- DNA v1.4: `batas_konten.sentuhan` (bersih/hangat/manis) dengan `sentuhan_aktif` di snapshot proyek; `konteks` + `pemicu` untuk frasa bermakna ganda (proyek lama memakai daftar bawaan di kode).
- Setelan: `sentuhan`. Kerangka P1.6: `pertanyaan_dibuka`, `pertanyaan_dijawab`, `teaser_lanjut`, `momen_hubungan` (bila ada dinamika hubungan).
- Kritikus bab gratis (`NV.babGratis`, bawaan 3): aspek `penasaran` (+`chemistry` untuk romance); hook/emosi/chemistry/cliffhanger/penasaran berambang 8 dengan ambang lunak 7 setelah minimal satu perbaikan.
- Tagar promosi P1.6: 3-5, dirapikan otomatis.

## 20. Modul Brief Analis v1.7 (10 Desember 2026)
- Berkas `js/brief.js` (NVBrief), terpisah dari mesin inti. Penyimpanan: kunci `brief_intel` dan `pola_intel` di IndexedDB; `p.novel_id` dicatat saat brief pertama diterima.
- Format baku Ruang Analis v1.2: BRIEF-INTEL v1.2, TRAILER-NOVEL v1.1, POLA-INTEL v1, LAPOR-INTEL v1.2. Novela Studio hanya menerima SEGMEN novel dan ID tanpa akhiran B.
- Uji: `node tests/test_brief.js`.

## 21. Perubahan v1.15 (28 Desember 2026, prompt P1.7)
- `NV.v17(p)` menggerbangi perubahan skema/ambang: hook & cliffhanger 8 (lunak 7) di semua bab bernomor (cliffhanger tidak dinaikkan di bab terakhir); `rasa_romansa`, `chemistry` (romance utama) dan `humor` (komedi romantis) ambang 8 lunak 7.
- `NV.RUBRIK` + `NV.blokRubrik` (gambaran nilai 9/6), `NV.STANDAR_EDITOR`, `NV.blokDaftarPeriksa`.
- `NV.bankPelajaran(proyek, catatanGlobal)` → `p.bank` (diperbarui saat proyek dibuka), `NV.blokBank` masuk lewat `NV.blokPelajaran`.
- `setelan.romansa_dewasa` → `snap.dna.batas_konten.romansa_dewasa`; `NV.romansaDewasa(p)`.
- `setelan.peran_uang = 'tipis'`: `NV.uangTipis(p)`; `NV.peranUang` tetap 'lapisan'/'inti'; `minSimpulUang` 0; `simpul_uang` konsep opsional.
- Konsep komedi: `mesin_komedi`, `lelucon_berulang`; kerangka komedi: `adegan_komedi`; `NV.cekPorosRomance` (≥40% adegan pasangan; <25% GAGAL).
- Riset: tepat 5 angle dengan `skor` (`NV.KRITERIA_RISET`), `alasan_skor`, `kelemahan`, `bukti_pasar`; `total` dihitung dashboard, diurutkan; `peran` opsional.

