# Changelog — Novela Studio byLia

## v1.15.2 (2026-12-28)
- **Prompt terpotong saat ditempel ke Gemini**: jumlah karakter tampil di samping tombol Salin, dengan peringatan merah bila lebih dari 30.000 karakter (pakai Unduh .txt lalu lampirkan). Story Bible lebih ringkas untuk bab-bab jauh (ringkasan 12 kata) dan pengetahuan tokoh dibatasi 6 butir terakhir; fakta WAJIB COCOK tetap utuh.
- **Pernyataan AI tidak dicentang secara bawaan** di sampul ("Ilustrasi dibuat dengan AI") maupun ekspor; pilihan yang sudah dicentang di proyek tetap tersimpan.

## v1.15.1 (2026-12-28)
Catatan internal dirapikan otomatis; penolakan hanya untuk masalah yang merusak naskah.
- **Kritikus tidak lagi "TIDAK SAH" karena bukti batas_konten kosong**: null, kosong, atau "tidak ada pelanggaran" diterima (batas konten tetap diperiksa mesin baris demi baris); bukti berupa daftar digabung otomatis; prompt kritikus memberi aturan tegas.
- **Panjang naskah**: kelebihan sampai 10% di atas batas atas cukup peringatan; lebih dari itu, atau kurang dari batas bawah, tetap ditolak. Prompt menyebut target dan batas atas dengan tegas.
- **Ringkasan bab**: batas 150 kata dan fakta_baru 10 butir; kelebihan dipangkas otomatis (di akhir kalimat) dengan catatan, tidak ditolak.

## v1.15.0 (2026-12-28)
Naskah ditulis dengan standar yang sama ketatnya dengan kritikus, dan pelajaran dari penolakan lama dipakai ulang. Prompt P1.7.
- **Kotak kode di semua tahap**: konsep, kerangka, blurb, promosi, dan glosarium kini meminta jawaban di satu blok kode dengan tombol salin.
- **Bank pelajaran otomatis**: penolakan mesin (GAGAL), masalah editor per aspek (dengan contoh teks), dan Catatan Perbaikan (umum + proyek) dari semua proyek dihimpun; 5 teratas plus catatan terbaru masuk ke prompt bab sebagai aturan konkret.
- **Rubrik bergambar** (nilai 9 vs nilai 6) per aspek, dipakai sama di prompt penulis dan prompt kritikus; **daftar periksa sebelum menjawab**; **standar editor profesional & pembaca** di prompt konsep dan kerangka.
- **Buku fakta benda & tempat**: ringkasan bab mencatat detail benda/tulisan/tempat konkret; Story Bible menandainya WAJIB COCOK.
- **Opsi "Romansa dewasa"** (centang utama, bukan genre): ketertarikan diakui terang-terangan, kerinduan dan imajinasi, ciuman lebih emosional, tema dewasa. Fade-to-black, imajinasi seksual, dan deskripsi tubuh tetap dilarang. Sentuhan otomatis "manis"; promosi tetap tersaring.
- **Peran uang "Tipis"**: uang hanya detail kehidupan, tanpa simpul uang wajib; bawaan untuk genre romance.
- **Hook dan akhir bab kuat di SEMUA bab**: hook dan cliffhanger ambang 8 (lunak 7 setelah satu perbaikan); bab terakhir dan epilog boleh menutup.
- **Riset 5 ide berperingkat**: skor 1-10 per kriteria (premis, taruhan, mesin konflik, keunikan, daya tarik, hook bab 1), penalaran sebelum skor, kelemahan terbesar wajib, kalibrasi; dashboard mengurutkan dan menampilkan skor, kelemahan, bukti pasar.
- **Romance utama lebih kuat**: beat romance wajib, minimal 40% adegan interaksi pasangan (di bawah 25% ditolak), teknik kerinduan, aspek kritikus baru "rasa_romansa" (ambang 8).
- **Komedi romantis tidak nanggung**: konsep wajib `mesin_komedi` dan `lelucon_berulang`, kerangka wajib `adegan_komedi` per bab, humor dan chemistry ambang 8.
- Pernyataan AI di halaman hak cipta **tidak dicentang** secara bawaan.
- Proyek lama (P1.6 ke bawah) tetap memakai aturan lamanya; bank pelajaran dan kotak kode berlaku untuk semua.

## v1.14.0 (2026-12-27)
Kritikus tidak lagi "tidak sah" berulang-ulang karena hal kecil.
- **Jawaban kritikus di dalam kotak kode** dengan tombol salin (konsep, bab, adaptasi), seperti jawaban naskah.
- **Kutipan lebih toleran tanpa membuka celah**: kutipan yang digabung dari beberapa bagian naskah atau memakai "…" diterima bila setiap potongannya ada; kutipan yang beda satu kata diterima dengan peringatan. Kutipan karangan 1-2 buah cukup ditandai; penilaian baru batal bila lebih dari 2.
- **Aspek di bawah 8 tanpa butir masalah** kini peringatan, bukan pembatal.
- **Isian kepanjangan dipangkas otomatis** (catatan editor 80 kata, saran 50, masalah 40, kutipan 40), tidak ditolak.
- **Tombol "Perbaiki format penilaian"**: prompt pendek berisi kesalahan persisnya, ditempel di percakapan kritikus yang SAMA sehingga hanya bagian yang salah yang dibetulkan.
- Prompt kritikus melarang menggabung kalimat dan memakai "…" saat mengutip.

## v1.13.0 (2026-12-27)
Cara membuka bab terkunci di rak byLia dipilih per novel.
- Panel Ekspor ke laman byLia: **Cara buka** berisi Gratis, Traktir seikhlasnya, Lewat DM Instagram, atau Tetap terkunci. Bawaan: Coming soon lewat DM, novel yang sudah rilis lewat traktir.
- Traktir: tanpa harga, unit, atau kode. Pembaca membuka Trakteer, lalu semua bab yang siap terbuka saat kembali. Studio meminta persetujuan sekali sebelum pengiriman pertama, karena isinya menjadi bisa dibaca siapa pun.
- DM: kode yang sudah ada tetap berlaku. Studio menyiapkan balasan DM berisi kode dan cara membacanya. Novel yang pernah dibuka lewat traktir mendapat kunci baru saat kembali ke DM.
- Coming soon tidak bisa memakai traktir; pengiriman dibatalkan bila kode atau kunci naskahnya terbawa.
- Kotak harga, teks karya, dan tautan karya Trakteer dihapus.

## v1.12.2 (2026-12-27)
- PDF: halaman "Karya Lain" selalu utuh. Ukuran sampul menyesuaikan jumlah judul dan panjang teks; lebih dari enam judul dibagi rata ke beberapa halaman, dan baris yang ganjil berada di tengah.
- EPUB: kartu karya lain tidak terpotong antarhalaman.

## v1.12.1 (2026-12-27)
- Harga buka kunci disebut "makanan kucing", sama dengan nama unit di Trakteer.
- Halaman novel di laman memakai tampilan ajakan buka kunci yang baru.

## v1.12.0 (2026-12-27)
Buka kunci novel di rak byLia dengan kode yang dijual lewat Trakteer.
- Panel Ekspor ke laman byLia punya kotak **Buka kunci lewat Trakteer**: harga dalam mangkuk (1 = Rp5.000), Buat kode, Ganti kode, teks siap salin untuk karya di Trakteer, dan tautan karyanya.
- Bab berbayar yang sudah dikunci ikut terkirim dalam bentuk teracak (`terkunci.json`, AES-GCM). Kodenya tidak pernah dikirim; pengiriman dibatalkan bila kode terbawa.
- Bab susulan otomatis terbuka di perangkat pembaca yang sudah membeli. Mengganti kode tidak mengunci mereka lagi.
- Tanpa kode atau tanpa tautan karya, novel di rak tetap seperti sebelumnya. Novel Gratis tidak punya kotak ini.
- Skill Gemini tidak berubah.

## v1.11.0 (2026-12-26)
Coming soon tanpa batas jumlah di laman byLia.
- Batas dua judul coming soon dihapus. Rak menampilkan semuanya sebagai deretan sampul di bagian paling bawah, dari rilis terdekat; tanpa perkiraan rilis labelnya "Segera".
- Halaman novel coming soon berisi tombol "Ikuti Instagram untuk kabar rilis" dan "Sambil menunggu, baca yang gratis".
- Saat status diganti ke Ongoing, Tamat, atau Gratis lalu dikirim ulang, novelnya pindah sendiri ke papan yang sesuai.
- Skill Gemini tidak berubah.

## v1.10.0 (2026-12-25)
Ekspor ke laman byLia: satu tombol untuk menaruh novel di rak littlefindsbylia.my.id/novel.
- Panel baru di tab Ekspor: status (Tamat, Ongoing, Coming soon, Gratis), kalimat pancingan, tautan lynk dan KaryaKarsa, novel utama, dan keterangan LARAYA. Isian tersimpan per novel.
- **Kirim ke laman** langsung ke GitHub (token disimpan di perangkat ini saja), atau **Unduh ZIP**. Novel bisa diturunkan lagi dari rak.
- Yang dikirim: sampul, sinopsis dari blurb panjang, bab gratis sesuai tab Rilis, judul dan cuplikan bab berbayar, jadwal terbit untuk novel ongoing, dan gambar pratinjau tautan.
- Pengaman: pengiriman dibatalkan bila ada kalimat dari bab berbayar atau epilog yang terbawa.

## v1.9.1 (2026-12-15)
Jawaban bab dari Gemini kini di dalam blok kode, supaya bisa disalin dengan tombol salin di pojok kanan atas.
- Prompt naskah bab (termasuk prompt perbaikan bab), adaptasi bab bahasa Inggris, perbaikan ringan, dan pertajam penutup meminta Gemini menulis seluruh jawaban di dalam satu blok kode ```text, dari ===BAB n=== sampai ===SELESAI===. Di dalam blok kode, pemisah adegan * * * dan tanda kutip tidak diubah tampilan Gemini.
- Tempelan tetap diterima dalam semua bentuk: teks biasa tanpa blok kode, isi blok kode (tombol salin), atau seluruh jawaban yang memuat ``` beserta salam/catatan Gemini di luar blok (isi blok saja yang dipakai). Pagar ``` dengan nama bahasa apa pun (text, plaintext, markdown) dan ~~~ dibuang otomatis.
- Prompt lain (konsep, kerangka, kritikus, blurb, promosi) tidak berubah.
- Skill Gemini penulis-bylia diperbarui (aturan 3): blok kode boleh bila paket memintanya.

## v1.9.0 (2026-12-14)
Bab gratis yang bisa diatur, promosi novel tamat, dan paket adegan untuk Shorts.
- **Bab gratis per novel**: atur jumlahnya di Proyek baru (bawaan 5) atau tab Rilis (1 sampai jumlah bab dikurangi 1). Ekspor KaryaKarsa, teks platform, dan promosi mengikuti angka ini. Pola rilis baru: 2 hari sekali.
- **Penutup bab gratis terakhir** (tab Rilis): pemeriksa mesin (tanpa pertanyaan terbuka, paragraf akhir terlalu panjang, kalimat penutup yang menenangkan) dan prompt "pertajam penutup" untuk Gemini. Hasilnya menggantikan paragraf penutup bab yang sudah terkunci, diperiksa mesin, dan bisa dikembalikan.
- **Promosi novel tamat** (tab Promosi): tahap Gemini baru yang merangkum sampai bab batas (bawaan setengah novel) tanpa membuka akhir. Hasil: carousel feed, story untuk sorotan IG beserta sampul sorotan, naskah reels 20-30 detik dengan kartu teks layar, caption, tagar. Twist, rahasia, jawaban misteri, dan peristiwa bab sesudah batas diperiksa mesin. Tautan KaryaKarsa dan Google Play Books (opsional) masuk kartu "di mana membaca" dan caption.
- **Paket adegan untuk Shorts** (tab Promosi): tahap Gemini yang menyusun tampilan tokoh, lokasi, adegan kunci, dan gaya visual dari bab yang aman, lalu dashboard mengunduh `paket-adegan_<id-novel>.json` sesuai format "paket-adegan-novel" versi 1 untuk Studio Animasi. Rahasia dan akhir cerita masuk daftar larangan, bukan isi.

## v1.8.1 (2026-12-11)
- Pemeriksa pengulangan lintas bab (frasa 6-kata) tidak lagi menghitung rangkaian yang memuat nama tokoh, tempat, atau istilah (dari konsep, atau kata berhuruf kapital di tengah kalimat seperti "kedai kopi Ruang Temu"). Peringatan kini hanya muncul untuk kalimat deskripsi yang benar-benar berulang.

## v1.8.0 (2026-12-11)
Bab yang lulus kritikus tetapi masih punya catatan editor kini bisa dirapikan tanpa macet.
- **Perbaikan ringan**: untuk bab berstatus LULUS, dashboard menyusun prompt dari "Masalah dari editor" (ubah hanya bagian yang dikutip). Hasilnya diperiksa mesin seperti biasa dan wajib mirip naskah lama (minimal 80% sama); tidak perlu kritikus ulang. Bila ditolak, naskah lama tetap dipakai.
- **Sunting langsung**: koreksi satu-dua kalimat di dashboard, diperiksa mesin yang sama.
- **Kunci yang sadar**: bila editor mencatat masalah logika/konsistensi yang belum diperbaiki, tombol kunci menampilkannya dulu (kunci saja atau perbaiki dulu); pilihan dicatat di log.
- **Pemisah adegan**: varian seperti "- * *", "* * -", "***", "• * *", juga yang menempel di tengah baris, otomatis menjadi "* * *" di paragraf sendiri (berlaku juga saat ekspor naskah lama).
- **Peringatan emosi dinamai langsung** (mis. "debar hangat bercampur canggung", "merasa sangat malu") bila muncul 3 kali atau lebih; hanya peringatan.

## v1.7.1 (2026-12-10)
Adendum format baku Ruang Analis v1.3/v1.4 (pencatat ID resmi: Studio Analis).
- Brief v1.2, v1.3, dan v1.4 diterima.
- Kolom baru KODE_PROMO (huruf besar/angka atau "-"); bila diisi, masuk ke kalimat ajakan dan BACA-DULU.
- FORMAT baru: reels-sudut (gambar baru: empat bingkai 9:16 + teks layar) dan video (sampul + teks layar). Reels biasa = cuplikan (sampul + teks layar).
- Format per EPISODE boleh lebih dari satu (dipisah ";"), masing-masing harus ada di kolom FORMAT; "-" mengikuti kolom FORMAT.
- Kandidat kutipan jauh lebih cepat (pemeriksa bocoran di-cache).

## v1.7.0 (2026-12-10)
Modul tambahan **Brief Analis**: jembatan baku dengan Ruang Analis (format v1.2). Tahapan menulis yang ada tidak berubah.
- Menu baru **Brief Analis**: tempel BRIEF-INTEL v1.2 (atau POLA-INTEL v1 untuk bank pola). Dashboard memeriksa format (kolom wajib per peran, "|" hanya pemisah, ID dari Ruang Analis termasuk revisi -r2, akhiran A/B), mencocokkan novel lewat NOVEL_ID atau judul, dan hanya menerima novel yang sudah siap (konsep, kerangka, semua bab, blurb terkunci).
- Bahan promosi dirakit dari naskah tanpa AI: hook & isi dari brief; kandidat kutipan asli dari BAB_SUMBER (tidak melewati BATAS_BAB, tidak mengulang kutipan brief lain); caption per platform dengan CTA dan kata kunci (DM atau link di bio; "segera tayang" bila belum ada tautan); kartu Story/carousel/Reels/Threads dengan palet berbeda per episode.
- Penjaga bocoran: nama/istilah yang baru muncul setelah BATAS_BAB diberi peringatan.
- Saringan promosi untuk akun bersama: kutipan bersentuhan romantis tidak ditawarkan; ciuman tidak pernah dipajang; pelukan hanya untuk Threads/Story dengan SISI kos.
- Paket TRAILER-NOVEL v1.1 untuk brief 00xA: konflik, adegan kunci, kutipan persis, pertanyaan yang terjawab paling lambat di BATAS_BAB (dari mesin penasaran, atau kalimat tanya penutup bab untuk novel lama).
- Pelacakan posting (terbit, tautan, 8 metrik) dan LAPOR-INTEL v1.2 siap salin; PEMBACA_PER_BAB diambil dari Statistik. Status brief: Diterima → Disiapkan → Terbit → Dilaporkan. Brief & pola ikut dicadangkan.

## v1.6.0 (2026-12-08)
Getaran romance, rasa penasaran di bab gratis, dan pemeriksa konten yang membaca konteks.
- **Tingkat sentuhan per novel**: Bersih (bergandengan), Hangat (sampai pelukan dan kecupan dahi/pipi), Manis (sampai ciuman bibir singkat, bawaan; genre religi bawaannya Hangat). Adegan seksual, fade-to-black, deskripsi sensual, dan kontak romantis dengan tokoh di bawah 18 tahun tetap mutlak dilarang di semua tingkat.
- **Pemeriksa berbasis konteks**: "malam pertama", "tidur bersama", "mendesah", "melepas baju", dan sejenisnya hanya bermasalah bila ada kata bernuansa intim di sekitarnya (±12 kata): satu pemicu = konfirmasi, lebih banyak = ditolak. Berlaku juga untuk proyek lama, jadi "malam pertama di toko" tidak lagi diblokir.
- **Romance sebagai poros**: kerangka wajib berisi momen_hubungan (momen getaran yang spesifik) di setiap bab bila ada pasangan utama; pasangan bertemu di bab 1.
- **Mesin penasaran**: kerangka memuat pertanyaan yang dibuka/dijawab per bab dan teaser_lanjut. Bab 1 membuka minimal 2 pertanyaan; bab gratis membuka lebih banyak daripada menjawab; bab gratis terakhir menyisakan pertanyaan besar untuk bab berbayar.
- **Bab gratis (bawaan 1-3)**: blok [TARGET BAB] di prompt memuat rubrik yang sama dengan kritikus; ambang hook, emosi, chemistry, cliffhanger, dan aspek baru "penasaran" = 8. Setelah satu perbaikan, skor 7 cukup menjadi peringatan sehingga tidak macet. Mesin memberi peringatan untuk pembuka cuaca/bangun tidur, paragraf penutup panjang, dan pasangan yang tidak muncul.
- **Paket KaryaKarsa**: akhir setiap naskah berisi teaser bab berikutnya dan "Lanjut baca Bab N →"; bab gratis terakhir berisi ajakan ke bab berbayar dan paket. Juga untuk novel lama (teaser diambil dari materi promosi).
- **Statistik**: persentase pembaca yang bertahan dari bab ke bab dan tabel perbandingan antarnovel.
- **Tagar maksimal 5** dengan #novelbylia di depan; #NovelBersih diganti #RomanceManis untuk novel bertingkat sentuhan Hangat/Manis.
- Skill `penulis-bylia` v1.6.0.

## v1.5.0 (2026-12-06)
Pelajaran dari dua novel pertama, latar fiktif, enam genre baru, edisi bahasa Inggris, dan gerbang kata sandi.
- **Pemisah adegan** `* * *` selalu menjadi paragraf sendiri, juga saat mengekspor naskah lama (novel kedua memakai baris tunggal sehingga pemisah sempat menempel ke paragraf).
- **Tanpa kata "Novela" untuk pembaca**: label kartu carousel kini judul buku, prompt memakai "novel", dan blurb, promosi, tagar, serta teks ekspor dirapikan otomatis (novela → novel).
- **Ajakan**: pilihan tautan di kartu ajakan (tidak ada, lynk, KaryaKarsa, tautan lain) dan cara ajakan (bawaan "link di bio"). Ajakan "komen lalu DM" hanya peringatan.
- **Sampul A5 di PDF** digambar ulang pada rasio 1:1,414 (depan dan belakang), tidak lagi tertarik. Ukuran huruf sampul mengikuti proporsi buku di kanvas yang tinggi.
- **Sampul belakang**: area sampul mini + identitas dipesan dulu, blurb mengecil sampai muat; bila tetap tidak muat, dipotong dengan peringatan.
- **Karya lain byLia**: kartu bersampul (sampul mini, judul, tagline; satu kartu besar bila hanya satu karya) ditutup "Temukan karya byLia lainnya di Instagram @littlefindsbylia", di PDF dan EPUB.
- **Mockup ponsel** memakai rasio layar sehingga judul tetap di area aman.
- **Folder posting**: `01-rilis-bab-1-3` (sampul feed 4:5, hook, premis, teaser, ajakan, caption.txt), satu folder per bab berikutnya, dan folder tamat (teaser epilog). Jadwal opsional; tanpa jadwal caption menulis "Bab N sudah tayang".
- **Enam genre baru**: komedi romantis, fantasi ringan/realisme magis, thriller psikologis ringan, petualangan, romansa sejarah, "Awal Dewasa: Kuliah & Kerja Pertama" (tokoh utama minimal 18 tahun sebagai aturan internal). Genre sekunder dibatasi matriks kombinasi.
- **Latar fiktif**: pilihan lokasi Indonesia / luar negeri (10 negara umum) / dunia fiksi; konsep wajib `nama_tempat`; nama tempat nyata (±500 kota/daerah Indonesia dan kota dunia) dan nama alay ditolak; tautan "Cek nama" (Google, Maps); kritikus menilai ketepatan latar untuk luar negeri.
- **Laporan mutu** per novel dan **catatan mutu lintas novel**: aspek yang mepet ambang dan frasa yang berulang dari novel sebelumnya masuk ke prompt bab; pengulangan frasa lintas bab hanya peringatan.
- **Pengingat cadangan** bila belum mencadangkan selama 7 hari.
- **Bahasa Inggris**: mode tulis langsung (pilih bahasa English (US)) dan **mode adaptasi** dari novel Indonesia yang sudah selesai (glosarium & judul, lalu adaptasi per bab dengan pemeriksaan kesetiaan dan kritikus kefasihan). Pemeriksa ejaan US, salah ketik umum, a/an, kata ganda, klise AI, leksikon konten Inggris. Ekspor berlabel Inggris.
- **Gerbang kata sandi** sederhana (PBKDF2), opsi "Ingat di perangkat ini", alat ganti sandi di `alat/ganti-sandi.html`.
- Skill `penulis-bylia` v1.5.0.

## v1.4.0 (2026-12-05)
Sampul yang benar-benar bervariasi; identitas byLia cukup lewat tipografi dan monogram.
- **Konsep visual sampul** per novel dari katalog baru: 13 gaya (cat air, risograph, gouache, kolase kertas, cukil kayu, isometrik, dll.), 15 komposisi, 10 cahaya/suasana, 6 sudut pandang (disesuaikan dengan komposisi), dan simbol yang diambil dari cerita (momen kunci hubungan, jenis rahasia, tema).
- Bisa diatur satu per satu, **diacak**, atau dipilih dari **3 varian** yang saling berbeda gaya dan komposisinya; setiap varian punya prompt sendiri. Kombinasi yang sudah dipakai sampul novel sebelumnya dihindari dan disebut di prompt sebagai "harus berbeda".
- **20 palet warna** (atau warna bawaan genre) yang dipakai sekaligus di prompt ilustrasi, sampul tipografi, sampul belakang, kartu promosi, halaman PDF, dan mockup.
- **Warna teks selalu terbaca**: judul dan nama pena di atas ilustrasi membaca kecerahan area di bawahnya; di sampul tipografi, sampul belakang, dan kartu, warna teks dipilih berdasarkan kontras. Sampul belakang punya pengaturan warna latar dan warna teks (otomatis atau manual).
- Sampul tipografi: bentuk dekoratif kini menjauhi blok judul agar tidak menimpa teks.

## v1.3.2 (2026-12-05)
- JSON yang rusak karena tanda kutip ganda di dalam teks (paling sering: kritikus mengutip dialog naskah), baris baru mentah, atau koma berlebih kini diperbaiki otomatis di semua tahap (peringatan `json_diperbaiki`), tidak lagi "TIDAK SAH".
- Prompt dan skill meminta kutip tunggal (') di dalam nilai JSON; pencocokan kutipan mengabaikan jenis tanda kutip; kutip tunggal dialog dirapikan menjadi kutip lengkung di kartu promosi.

## v1.3.1 (2026-12-05)
Prinsip: yang ketat adalah batas konten dan kualitas naskah, bukan hal teknis di riset.
- Riset pasar tidak lagi ditolak karena hal teknis. Isian terlalu panjang, trope lebih dari 3, id yang tertukar antardaftar (dinamika/trope/rahasia/latar), peran angle, kemiripan profesi, dan dunia khusus kini dirapikan otomatis atau cukup menjadi catatan. Riset hanya ditolak bila datanya tidak ada sama sekali atau melanggar batas konten mutlak.
- Pencocok padanan: rekan_kerja→rival_jadi_rekan, surat_lama→surat_misterius, penolong_misterius→pengirim_anonim, dll.; nilai yang tidak dikenal dikosongkan dan bisa dipilih di formulir.
- Konsep v1.3: id tertukar dan daftar kelebihan butir juga dirapikan otomatis; isian kelebihan panjang ≤30% hanya peringatan.
- Batas panjang riset dilonggarkan (pembaca sasaran 60 kata, latar 20, platform 8) dan prompt menegaskan setiap daftar pilihan terpisah.

## v1.3.0 (2026-12-05)
Genre menjadi poros cerita; uang menjadi lapisan.
- DNA byLia v1.2: pilar "simpul uang" diganti "genre adalah poros, uang lapisan realistis".
- Pengaturan proyek **Peran uang**: Lapisan (bawaan) atau Inti. Pada lapisan: simpul uang cukup 5-40 kata dan bergerak di minimal 2 bab, mekanisme uang tidak wajib dan tidak dibandingkan dengan arsip, kritikus konsep menilai "poros genre" alih-alih "simpul uang".
- Romance: konsep wajib berisi **dinamika hubungan** (jenis, pasangan, tarikan, halangan, momen kunci); kerangka ditolak bila pasangan utama tampil bersama di kurang dari 60% bab; Story Bible menonjolkan poros hubungan di setiap bab.
- Misteri diarahkan ke rahasia manusiawi (surat, identitas, masa lalu, orang menghilang, benda kenangan); trope baru di romance dan misteri.
- Katalog v1.1: 14 dinamika hubungan, profesi dan jenis latar yang akrab (kantor, kafe, kampus, kos, keluarga), jenis rahasia.
- **Dunia khusus** (tambang, sawit, tambak, asuransi, pekerja migran, dll.) ditolak di konsep dan riset kecuali ditulis di **Arah rasa** (kolom baru).
- Riset pasar dirombak: mulai dari apa yang dicari pembaca, poros genre, lalu rahasia, lalu uang (opsional); tiga angle berperan **aman / variasi / berani**; disarankan memakai chat sementara agar memori ChatGPT tidak memengaruhi.

## v1.2.1 (2026-12-05)
- Riset pasar tidak lagi macet di "Tidak ditemukan penanda": penanda yang rusak saat disalin dari ChatGPT/Gemini/Claude (di-escape `\=`, ditebalkan, dijadikan judul, huruf kecil, menempel satu baris) dirapikan otomatis untuk semua tahap.
- Riset: bila penanda tetap tidak ada, data JSON berisi "angle" diambil langsung dari jawaban; teks di luar format hanya peringatan; sitasi chat dan tautan markdown dibersihkan.
- Prompt riset meminta jawaban di dalam satu blok kode (salin dengan tombol Copy), plus tombol baru "Ubah ke format" untuk pesan lanjutan bila AI menjawab berupa laporan.

## v1.2.0 (2026-12-05)
Berdasarkan uji novel kedua: Gemini mengulang cerita dan tokoh novel pertama.

**Anti-kemiripan antarkarya**
- Menu baru **Arsip Karya**: semua novel yang konsepnya terkunci otomatis masuk; karya dari perangkat lain bisa diimpor dari berkas proyek/cadangan. Profesi, mekanisme uang, dan jenis teka-teki karya lama ditebak dari teks konsep dan bisa dibetulkan.
- **Katalog variasi**: 25 mekanisme uang, 12 jenis teka-teki, 32 profesi, 12 jenis latar. Contoh indra genre yang terlalu sempit (stempel, kuitansi) diperluas.
- **Kunci pembeda (benih)**: profesi protagonis, mekanisme uang, jenis latar, dan jenis teka-teki dipilih acak dari yang belum dipakai (bisa diubah). Konsep wajib memakainya.
- **Pemeriksa kemiripan**: konsep ditolak otomatis bila nama tokoh, profesi, mekanisme uang, latar, kombinasi trope, atau judul sama dengan arsip, atau inti cerita (logline, simpul uang, twist, hook) terlalu mirip (kemiripan kata ≥20%).
- **Tiga mode hubungan**: karya baru; semesta yang sama (maks. 2 tokoh lama sebagai cameo, bukan protagonis/antagonis); lanjutan/volume berikutnya (tokoh dan fakta lama diimpor, nama harus persis, usia tidak boleh mundur, konflik uang baru).

**Riset pasar (ChatGPT)**: tombol di formulir proyek baru membuat prompt riset dengan penelusuran web; jawaban `===RISET===` diperiksa (tautan, tanggal, pilihan katalog, kemiripan dengan arsip, batas konten), lalu satu dari tiga angle mengisi formulir otomatis.

**Lain-lain**
- Judul pembanding kini opsional.
- Tanda pisah panjang (—) dan en dash (–) dilarang di prompt dan diganti otomatis di naskah, konsep, kerangka, blurb, promosi, dan semua ekspor (termasuk novel lama).
- **Paket unggah platform** (KaryaKarsa & Novelah): panduan, teks seri/paket/bab siap salin (deskripsi bab dari teaser promosi), naskah per bab, jadwal, sampul 1200×1800, pemeriksaan syarat Novelah. Ikut di paket lengkap.
- Promosi: teaser epilog (bila epilog terkunci).
- Sampul: pilihan 10 font, ukuran, perataan, posisi atas/tengah/bawah, seret judul di pratinjau, bayangan, garis tepi, pindah baris manual; "Kembalikan ke Gaya byLia". Font juga dipakai di kartu promosi.
- Proyek lama (v1.1) tetap berjalan dengan aturannya sendiri; pemeriksa kemiripan hanya aktif untuk proyek baru.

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
