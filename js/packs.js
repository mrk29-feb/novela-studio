/* ==========================================================================
   NOVELA STUDIO byLia — PAKET DATA v1.0
   Semua aturan cerita ada di sini sebagai DATA, bukan kode.
   - DNA penulis (global, berlaku untuk semua genre)
   - Paket genre (drama_keluarga, romance_realistis, misteri_ringan)
   - Paket bahasa (id)
   Proyek menyalin (snapshot) paket ini saat dibuat, sehingga perubahan
   paket di kemudian hari tidak mengubah novel yang sedang berjalan.
   ========================================================================== */
(function (root) {
  'use strict';

  // ------------------------------------------------------------------------
  // DNA PENULIS — byLia
  // ------------------------------------------------------------------------
  const DNA = {
    versi: '1.2',
    pen_name: 'byLia',
    handle: '@littlefindsbylia',
    tautan_toko: 'https://lynk.id/kap29',
    bio: 'byLia menulis cerita keluarga dan kehidupan sehari-hari: tentang uang, pilihan, dan orang-orang yang tetap pulang. Ceritanya tamat sekali duduk dan aman dibaca siapa saja. Temukan juga di @littlefindsbylia.',
    pilar: [
      'Genre adalah poros cerita: romance berporos pada hubungan dua tokoh, misteri pada rahasia dan rasa penasaran, keluarga pada ikatan keluarga. Uang hadir sebagai lapisan realistis (kondisi dan keputusan finansial tokoh yang masuk akal dan ikut memberi tekanan), bukan sebagai pusat cerita, kecuali proyek menetapkan peran uang sebagai inti.',
      'Tamat sekali duduk: novela utuh yang bisa dibaca dalam 1-2 jam, dengan akhir yang tuntas.',
      'Bersih tanpa kompromi: tidak ada konten dewasa negatif, baik eksplisit maupun implisit.',
      'Gaya suara byLia: hangat, jernih, membumi; emosi ditunjukkan lewat tindakan dan detail kecil, bukan lewat kata sifat berlebihan.'
    ],
    gaya_suara: {
      aturan: [
        'Tunjukkan emosi lewat tindakan, benda, dan dialog; jangan menamai emosi secara langsung lebih dari sekali per adegan.',
        'Kalimat bervariasi: campur kalimat pendek yang tegas dengan kalimat sedang; hindari paragraf narasi lebih dari 120 kata.',
        'Dialog terdengar seperti orang sungguhan: boleh santai dan tidak baku, tetapi narasi memakai bahasa baku yang luwes.',
        'Humor ringan dan kering, muncul dari situasi atau karakter, bukan lelucon yang dipaksakan.',
        'Setiap adegan punya detail konkret yang spesifik (nominal uang, merek generik, benda rumah tangga, kebiasaan kecil), bukan deskripsi umum.',
        'Bila uang muncul, logikanya harus benar: angka dan konsekuensinya masuk akal dan konsisten antarbab.',
        'Tokoh antagonis punya motif yang bisa dipahami; tidak ada tokoh jahat tanpa alasan.'
      ],
      humor: 'ringan, kering, situasional'
    },
    semesta_bersama: { aktif: false, elemen: '' },

    // Tingkat Dramatisasi (1 = sangat kalem, 5 = sangat dramatis). Default proyek: 3.
    dramatisasi: {
      '1': { label: 'Kalem', seru_per_1000: 4, aturan: ['Konflik disampaikan dengan tenang dan tersirat.', 'Tidak ada adegan teriak-teriakan.'] },
      '2': { label: 'Membumi', seru_per_1000: 6, aturan: ['Konflik nyata tetapi tertahan.', 'Maksimal satu adegan konfrontasi terbuka per tiga bab.'] },
      '3': { label: 'Drama terukur', seru_per_1000: 9, aturan: ['Konflik terbuka boleh, tetapi selalu punya sebab yang logis.', 'Maksimal satu konfrontasi besar per bab.'] },
      '4': { label: 'Drama kuat', seru_per_1000: 12, aturan: ['Konfrontasi besar boleh lebih sering, tetap logis.', 'Tidak ada kebetulan beruntun.'] },
      '5': { label: 'Sangat dramatis', seru_per_1000: 15, aturan: ['Intensitas tinggi, tetapi tetap dilarang memakai trope terlarang.'] }
    },
    trope_terlarang_global: [
      'amnesia', 'bayi atau anak tertukar', 'kebetulan beruntun yang menyelesaikan masalah', 'tokoh jahat tanpa motif',
      'kematian mendadak hanya untuk efek kejut', 'tamparan atau kekerasan fisik', 'deus ex machina (masalah selesai oleh pihak luar tiba-tiba)',
      'mimpi yang ternyata semua kejadian', 'kembar rahasia', 'pernikahan kontrak', 'CEO/miliarder dingin'
    ],

    // ---------------- BATAS KONTEN (aturan global tertinggi) ----------------
    batas_konten: {
      boleh: ['utang dan kesulitan keuangan', 'warisan dan sengketa keluarga', 'konflik dengan mertua atau ipar', 'kehilangan pekerjaan', 'penyakit dan kematian (tanpa detail grafis)', 'kecurangan bisnis dan penipuan', 'pertengkaran verbal yang wajar'],
      disebut_tidak_digambarkan: ['perselingkuhan (hanya sebagai fakta yang diketahui/terungkap, tanpa adegan apa pun)', 'pertengkaran keras (dilaporkan, tidak diperagakan detail)', 'judi online sebagai masalah (tanpa memperagakan cara berjudi)'],
      dilarang: ['segala hal bersifat seksual atau sensual, eksplisit maupun tersirat', 'sentuhan romantis selain bergandengan tangan', 'kekerasan fisik yang digambarkan, termasuk KDRT', 'kekerasan grafis atau darah', 'bunuh diri dan menyakiti diri', 'narkoba dan minuman keras', 'kata kasar dan umpatan', 'SARA dan ejekan fisik'],
      // Pola regex (huruf kecil). MUTLAK: satu temuan = GAGAL, tidak bisa dikecualikan.
      leksikon: [
        // seksual / sensual (eksplisit & tersirat)
        'seks', 'seksual', 'seksi', 'sensual', 'erotis', 'birahi', 'bergairah', 'gairah(?:nya)?', 'hasrat (?:liar|terpendam|membara)', 'telanjang', 'tanpa busana', 'setengah telanjang', 'bercinta', 'bercumbu', 'mencumbu', 'cumbu(?:an)?',
        'ciuman(?!\\s+(?:di\\s+)?(?:tangan|kening|dahi))', 'berciuman', 'mencium bibir', 'menciumi', 'bibir(?:nya)? (?:menyentuh|bertemu|melumat)', 'melumat', 'mendesah', 'desahan', 'lekuk tubuh', 'tubuh (?:molek|indah(?:nya)?|mungil(?:nya)?)',
        'malam pertama', 'menghabiskan malam (?:bersama|berdua)', 'tidur bersama', 'satu ranjang', 'di atas ranjang', 'kamar hotel berdua', 'menginap berdua', 'membuka (?:baju|pakaian)(?:nya)?', 'melepas (?:baju|pakaian)(?:nya)?', 'pelukan hangat (?:sang )?kekasih',
        'memeluk (?:erat )?tubuh(?:nya)?', 'mengecup(?!\\s+(?:kening|dahi|tangan|pipi|ubun))', 'kecupan(?!\\s+(?:di\\s+)?(?:kening|dahi))', 'menggoda (?:dengan|sambil) (?:tatapan|senyum) nakal', 'nakal(?:nya)? menggoda', 'genit',
        // kekerasan grafis
        'darah (?:mengucur|muncrat|menggenang|segar)', 'bersimbah darah', 'berlumuran darah', 'jenazah membusuk', 'menganiaya', 'dianiaya', 'penganiayaan', 'babak belur', 'memukuli',
        // menyakiti diri
        'bunuh diri', 'gantung diri', 'mengakhiri hidup(?:nya)?', 'menyakiti diri', 'urat nadi',
        // zat
        'narkoba', 'sabu', 'ganja', 'miras', 'minuman keras', 'bir', 'wine', 'anggur merah', 'vodka', 'teler',
        // kata kasar
        'bangsat', 'bajingan', 'keparat', 'brengsek', 'sialan', 'goblok', 'tolol', 'bego', 'anjing(?:\\s+(?:kamu|lo|lu))', 'setan kau', 'jancuk', 'kampret'
      ],
      // AMBIGU: bisa kiasan atau benda ("hujan memukul kaca", "cicilan mencekik"). Temuan = KONFIRMASI;
      // penulis menekan "Ini kiasan" untuk frasa itu (dicatat). Tetap diawasi kritikus (batas_konten = 10).
      leksikon_ambigu: [
        'menampar', 'ditampar', 'tamparan', 'memukul(?!\\s+meja)', 'dipukul', 'pukulan keras', 'menendang', 'ditendang', 'tendangan', 'mencekik', 'dicekik', 'menjambak', 'dijambak', 'ditusuk', 'tusukan', 'menyayat',
        'lebam', 'mayat', 'membuka kancing(?:nya)?', 'paha(?:nya)?(?!\\s+ayam)', 'pinggul(?:nya)?', 'mabuk', 'alkohol'
      ]
    }
  };

  // ------------------------------------------------------------------------
  // PAKET BAHASA — Indonesia
  // ------------------------------------------------------------------------
  const BAHASA = {
    id: {
      id: 'id', versi: '1.2', nama: 'Bahasa Indonesia',
      singkatan: ['KPR', 'KTA', 'BPKB', 'STNK', 'SHM', 'SHGB', 'AJB', 'PBB', 'NJOP', 'PPh', 'PPN', 'SPT', 'THR', 'UMR', 'UMK', 'PHK', 'BPJS', 'OJK', 'BI', 'BRI', 'BNI', 'BCA', 'BSI', 'BTN', 'DP', 'CV', 'PT', 'UD', 'UMKM', 'BUMN', 'ASN', 'PNS', 'TNI', 'POLRI', 'RSUD', 'IGD', 'ICU', 'PAUD', 'TK', 'SD', 'SMP', 'SMA', 'SMK', 'KUA', 'KK', 'KTP', 'NIK', 'NPWP', 'ATM', 'QRIS', 'PIN', 'OTP', 'CEO', 'HRD', 'CCTV', 'WA', 'HP', 'TV', 'AC', 'RT', 'RW', 'MRT', 'KRL', 'LRT', 'BBM', 'SPBU', 'PDAM', 'PLN', 'PR', 'UAS', 'UTS', 'IPK', 'KKN', 'SKS', 'S1', 'S2', 'S3', 'DPR', 'DPRD', 'KPK', 'PN', 'PA', 'LBH', 'APBD', 'RAB', 'SOP', 'PDF', 'OK'],
      instruksi: [
        'Tulis dalam bahasa Indonesia sesuai PUEBI/KBBI untuk narasi; dialog boleh santai dan tidak baku sesuai karakter.',
        'Dialog memakai tanda kutip ganda dan setiap kutipan dibuka serta ditutup dengan benar.',
        'Jangan memakai istilah bahasa Inggris bila padanan Indonesianya lazim, kecuali dalam dialog tokoh yang memang begitu bicaranya.',
        'Angka dan nominal uang ditulis wajar dalam prosa (contoh: dua juta rupiah, Rp2.000.000 hanya untuk dokumen/nota di dalam cerita).',
        'DILARANG memakai tanda pisah panjang (—) maupun en dash (–) di teks apa pun. Pakai koma, titik, titik dua, atau elipsis (...) untuk kalimat yang terputus.'
      ],
      kata_ganti: { orang_pertama: ['aku', 'saya', 'ku'], narasi_orang_pertama: 'aku' },
      kapital_diizinkan: ['Tuhan', 'Allah', 'Ibu', 'Bapak', 'Bu', 'Pak', 'Mas', 'Mbak', 'Kak', 'Kakak', 'Dik', 'Adik', 'Nak', 'Om', 'Tante', 'Nenek', 'Kakek', 'Mama', 'Papa', 'Ayah', 'Bunda', 'Umi', 'Abah', 'Abi', 'Eyang', 'Mbah', 'Bang', 'Abang', 'Teh', 'Aa', 'Uda', 'Uni', 'Koh', 'Cik', 'Ci',
        'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
        'Indonesia', 'Rp', 'RT', 'RW', 'KTP', 'KK', 'NPWP', 'BPJS', 'ATM', 'WhatsApp', 'WA', 'SMS', 'HP', 'TV', 'PNS', 'SD', 'SMP', 'SMA', 'SMK', 'Lebaran', 'Ramadan', 'Idulfitri', 'Iduladha', 'Natal', 'Imlek', 'Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya', 'Assalamualaikum', 'Waalaikumsalam', 'Alhamdulillah', 'Astagfirullah', 'Bismillah', 'Insyaallah', 'Masyaallah', 'Inna', 'Lillahi', 'Pemda', 'Satpam', 'Bank', 'Notaris', 'Pengadilan', 'Agama', 'Negeri', 'Pak RT', 'OK', 'Oke'],
      // Ejaan tidak baku → GAGAL
      ejaan: [
        { pola: '\\bdi(rumah|sana|sini|situ|mana|atas|bawah|dalam|luar|depan|belakang|samping|antara|sekitar|tengah|dekat|pinggir|ujung)\\b', saran: 'kata depan "di" dipisah (di rumah, di mana, ...)' },
        { pola: '\\bke(mana|sana|sini|situ|rumah|atas|bawah|dalam|depan|belakang)\\b', saran: 'kata depan "ke" dipisah (ke mana, ke sana, ...)' },
        { pola: '\\bpraktek\\b', saran: 'praktik' }, { pola: '\\bresiko\\b', saran: 'risiko' }, { pola: '\\bnafas(nya)?\\b', saran: 'napas' },
        { pola: '\\bmerubah\\b', saran: 'mengubah' }, { pola: '\\bijin\\b', saran: 'izin' }, { pola: '\\bjaman\\b', saran: 'zaman' },
        { pola: '\\bsekedar\\b', saran: 'sekadar' }, { pola: '\\bantri\\b', saran: 'antre' }, { pola: '\\bapotik\\b', saran: 'apotek' },
        { pola: '\\bhutang(nya)?\\b', saran: 'utang' }, { pola: '\\bberhutang\\b', saran: 'berutang' }, { pola: '\\bsilahkan\\b', saran: 'silakan' }, { pola: '\\bnasehat\\b', saran: 'nasihat' },
        { pola: '\\baktifitas\\b', saran: 'aktivitas' }, { pola: '\\bkwitansi\\b', saran: 'kuitansi' }, { pola: '\\btrampil\\b', saran: 'terampil' },
        { pola: '\\bsholat\\b', saran: 'salat' }, { pola: '\\bfikir(an)?\\b', saran: 'pikir/pikiran' },
        { pola: '\\bmenyolok\\b', saran: 'mencolok' }, { pola: '\\bjadual\\b', saran: 'jadwal' }, { pola: '\\bkarir\\b', saran: 'karier' }, { pola: '\\bobyek\\b', saran: 'objek' },
        { pola: '\\bsistim\\b', saran: 'sistem' }, { pola: '\\bteoritis\\b', saran: 'teoretis' }, { pola: '\\btehnik\\b', saran: 'teknik' }, { pola: '\\bfoto copy\\b', saran: 'fotokopi' },
        { pola: '\\bmesjid\\b', saran: 'masjid' }, { pola: '\\bsupir\\b', saran: 'sopir' }, { pola: '\\bpondasi\\b', saran: 'fondasi' }, { pola: '\\bketemu\\b', saran: 'bertemu (di narasi; di dialog boleh)', hanya_narasi: true }
      ],
      // Frasa khas AI/sinetron
      ai_isme: {
        dilarang: [
          'hatinya hancur berkeping-keping', 'hancur berkeping-keping', 'air mata mengalir deras', 'air matanya mengalir deras', 'dunia(?:nya)? seakan runtuh', 'dunia(?:nya)? seolah runtuh', 'bagai(?:kan)? disambar petir', 'seolah waktu berhenti', 'waktu seakan berhenti',
          'tak bisa dipungkiri', 'tidak bisa dipungkiri', 'di tengah hiruk[- ]pikuk', 'bagai(?:kan)? pisau yang menusuk', 'sebuah perasaan', 'dengan penuh tekad', 'sebuah senyuman', 'senyuman yang tulus',
          'bersambung', 'to be continued', 'tamat\\.?$', 'jantungnya berdegup kencang', 'jantungku berdegup kencang', 'perasaan campur aduk', 'campur aduk', 'menembus relung hati', 'relung hati(?:nya)?', 'tak terlukiskan', 'tak terbendung',
          'sesuatu yang tak terduga', 'sebuah babak baru', 'lembaran baru', 'menatap kosong ke depan', 'tatapan kosong', 'menyeruak', 'menyelimuti hatinya'
        ],
        batas: {
          'menghela napas': 1, 'tersenyum tipis': 1, 'senyum tipis': 1, 'menelan ludah': 1, 'jantung(?:nya|ku)? berdegup': 1, 'entah mengapa': 1, 'entah kenapa': 1,
          'tiba-tiba': 2, 'sejenak': 2, 'terdiam': 3, 'mengangguk pelan': 1, 'menggeleng pelan': 1, 'mengepalkan tangan': 1, 'menggigit bibir': 1, 'menatap tajam': 1, 'suasana hening': 1, 'hening sejenak': 1, 'dalam hati': 3
        }
      },
      // Pembuka bab yang lemah → GAGAL
      pembuka_lemah: ['pagi itu', 'pagi ini', 'matahari', 'hari itu', 'hari ini', 'alarm', 'langit', 'suara alarm', 'cuaca', 'udara pagi', 'sinar mentari', 'mentari'],
      statistik: {
        rerata_kalimat: [7, 20], simpangan_kalimat_min: 4, paragraf_narasi_maks_kata: 120, paragraf_pertama_maks_kata: 80,
        kalimat_maks_kata: 45
      },
      kata_henti: ['dan', 'yang', 'di', 'ke', 'dari', 'itu', 'ini', 'dengan', 'untuk', 'pada', 'tidak', 'tak', 'aku', 'kamu', 'dia', 'ia', 'ada', 'akan', 'sudah', 'juga', 'saja', 'lagi', 'yang', 'sebuah', 'seperti', 'karena', 'tapi', 'tetapi', 'atau', 'kalau', 'jika', 'masih', 'bisa', 'lebih', 'satu', 'nya', 'pun', 'lalu', 'kemudian', 'sambil', 'apa', 'kan', 'ya', 'sih', 'kok']
    }
  };

  // ------------------------------------------------------------------------
  // PAKET GENRE
  // ------------------------------------------------------------------------
  const GENRE = {};

  GENRE.drama_keluarga = {
    id: 'drama_keluarga', versi: '1.1', nama: 'Drama Keluarga',
    deskripsi: 'Konflik keluarga dan rumah tangga yang realistis: warisan, utang, generasi sandwich, ipar, usaha keluarga, nafkah. Emosi kuat, logika kuat, akhir yang tuntas dan memulihkan.',
    beat: [
      { id: 'luka_awal', label: 'Luka awal / dunia normal yang retak', posisi: [0.0, 0.15], keterangan: 'Perkenalkan protagonis, keluarganya, dan masalah uang yang sudah ada.' },
      { id: 'pemicu', label: 'Pemicu', posisi: [0.05, 0.25], keterangan: 'Peristiwa yang memaksa konflik keluar ke permukaan.' },
      { id: 'tekanan_naik', label: 'Tekanan naik', posisi: [0.2, 0.5], keterangan: 'Protagonis mencoba menyelesaikan dengan cara lama; situasi memburuk.' },
      { id: 'titik_tengah', label: 'Titik tengah / pengungkapan', posisi: [0.4, 0.6], keterangan: 'Rahasia atau fakta besar terungkap; arah cerita berubah.' },
      { id: 'kejatuhan', label: 'Kejatuhan', posisi: [0.55, 0.8], keterangan: 'Titik terendah protagonis: kehilangan terbesar, hubungan paling retak.' },
      { id: 'keputusan', label: 'Keputusan berani', posisi: [0.7, 0.9], keterangan: 'Protagonis memilih jalan baru berdasarkan kebutuhan, bukan keinginan.' },
      { id: 'resolusi', label: 'Resolusi', posisi: [0.85, 1.0], keterangan: 'Konflik tuntas; harga yang dibayar terasa; keluarga berubah.' }
    ],
    palet_emosi: ['haru', 'marah', 'kecewa', 'cemas', 'lega', 'bangga', 'rindu', 'malu', 'tegar'],
    trope: [
      { id: 'warisan_memecah', label: 'Warisan yang memecah saudara' },
      { id: 'generasi_sandwich', label: 'Generasi sandwich menanggung orang tua dan anak' },
      { id: 'utang_tersembunyi', label: 'Utang yang disembunyikan pasangan/keluarga' },
      { id: 'ipar_menumpang', label: 'Ipar atau saudara yang menumpang' },
      { id: 'usaha_keluarga_bangkrut', label: 'Usaha keluarga di ambang bangkrut' },
      { id: 'anak_yang_diremehkan', label: 'Anak yang selalu diremehkan membuktikan diri' },
      { id: 'pulang_kampung', label: 'Pulang ke rumah keluarga setelah lama pergi' },
      { id: 'rahasia_orang_tua', label: 'Rahasia orang tua yang terungkap' },
      { id: 'mertua_menuntut', label: 'Mertua yang menuntut' },
      { id: 'bangkit_mandiri', label: 'Bangkit mandiri setelah ditinggalkan' }
    ],
    trope_terlarang: ['pelakor/pebinor sebagai bumbu utama', 'balas dendam yang kejam', 'penyiksaan oleh mertua'],
    tempo: { kata_per_bab: [1700, 2400], adegan_per_bab: [2, 4] },
    pov_bawaan: 'orang_ketiga_terbatas', pov_diizinkan: ['orang_ketiga_terbatas', 'orang_pertama'],
    rasio_dialog: [0.25, 0.55],
    indra: ['bau dapur dan rumah', 'suara rumah (pintu, televisi, motor di depan)', 'benda kenangan keluarga', 'catatan uang keluarga (amplop, buku tabungan, daftar belanja)'],
    klise_genre: { dilarang: ['dasar menantu tidak tahu diri', 'dasar anak durhaka', 'kau bukan anakku lagi'], batas: { 'menangis': 3, 'terisak': 1 } },
    cliffhanger: [
      { id: 'pengungkapan', label: 'Pengungkapan fakta baru' }, { id: 'keputusan_menggantung', label: 'Keputusan yang belum diambil' },
      { id: 'kedatangan', label: 'Kedatangan seseorang/sesuatu' }, { id: 'ancaman_finansial', label: 'Ancaman finansial (tagihan, tenggat, sita)' },
      { id: 'kalimat_kunci', label: 'Satu kalimat dialog yang mengubah situasi' }
    ],
    kritikus_tambahan: [{ id: 'kedalaman_keluarga', label: 'Kedalaman dinamika keluarga (setiap anggota punya alasan)', min: 7 }],
    sampul: {
      gaya: 'ilustrasi lembut semi-realistis, suasana rumah, cahaya hangat, satu benda simbolik',
      palet: ['#F4EDE4', '#C8553D', '#2D3047', '#E0A458'],
      font_judul: 'DM Serif Display', font_sub: 'Lora',
      prompt_ilustrasi: 'Ilustrasi sampul novel bergaya lukisan digital lembut semi-realistis, cahaya hangat sore hari, suasana rumah keluarga Indonesia sederhana, fokus pada satu benda simbolik yang mewakili konflik cerita, komposisi vertikal dengan ruang kosong di sepertiga atas untuk judul.'
    },
    blurb_rumus: 'Kalimat 1: situasi protagonis dan beban uangnya. Kalimat 2: pemicu. Kalimat 3: taruhan (apa yang bisa hilang). Kalimat 4: pertanyaan yang menggantung.',
    kata_kunci: ['drama keluarga', 'novel keluarga', 'cerita rumah tangga', 'novela', 'cerita inspiratif', 'novel bersih']
  };

  GENRE.romance_realistis = {
    id: 'romance_realistis', versi: '1.1', nama: 'Romance Realistis',
    deskripsi: 'Kisah cinta yang membumi dan bersih. Poros cerita adalah hubungan dua tokoh utama: tarikan, chemistry, halangan, dan pilihan mereka. Hubungan tumbuh lewat kepercayaan dan momen-momen kecil yang berkesan. Tanpa sentuhan selain bergandengan tangan.',
    beat: [
      { id: 'dunia_sendiri', label: 'Dunia masing-masing', posisi: [0.0, 0.15], keterangan: 'Kedua tokoh utama dan beban hidupnya.' },
      { id: 'pertemuan', label: 'Pertemuan', posisi: [0.05, 0.2], keterangan: 'Pertemuan yang wajar, bukan kebetulan ajaib.' },
      { id: 'tarik_ulur', label: 'Tarik-ulur', posisi: [0.2, 0.5], keterangan: 'Kedekatan tumbuh lewat momen-momen kecil; perbedaan sifat atau nilai terlihat.' },
      { id: 'titik_tengah', label: 'Komitmen kecil / titik tengah', posisi: [0.4, 0.6], keterangan: 'Mereka memilih saling percaya pada satu hal penting.' },
      { id: 'retak', label: 'Retak', posisi: [0.55, 0.8], keterangan: 'Rahasia, salah paham yang logis, keluarga, atau keadaan memisahkan mereka.' },
      { id: 'pilihan', label: 'Pilihan besar', posisi: [0.7, 0.9], keterangan: 'Salah satu atau keduanya berkorban/berubah.' },
      { id: 'bersatu', label: 'Bersatu atau berpisah dengan damai', posisi: [0.85, 1.0], keterangan: 'Akhir yang tuntas dan memuaskan.' }
    ],
    palet_emosi: ['debar', 'rindu', 'canggung', 'cemburu', 'kecewa', 'harap', 'lega', 'hangat', 'ragu'],
    trope: [
      { id: 'teman_jadi_cinta', label: 'Teman lama menjadi cinta' }, { id: 'beda_kelas', label: 'Beda latar ekonomi' },
      { id: 'kesempatan_kedua', label: 'Kesempatan kedua' }, { id: 'rekan_kerja', label: 'Rekan kerja' },
      { id: 'dijodohkan_keluarga', label: 'Dijodohkan keluarga (tanpa paksaan kejam)' }, { id: 'tetangga_baru', label: 'Tetangga baru' },
      { id: 'jarak_jauh', label: 'Hubungan jarak jauh' }, { id: 'musuh_jadi_cinta', label: 'Saling tidak suka menjadi cinta' },
      { id: 'pura_pura_pacaran', label: 'Pura-pura pacaran (bersih) yang jadi sungguhan' }, { id: 'satu_atap_kerja', label: 'Terpaksa bekerja sama dalam satu proyek' },
      { id: 'cinta_diam_diam', label: 'Cinta diam-diam yang lama dipendam' }, { id: 'bertemu_kembali', label: 'Bertemu kembali setelah bertahun-tahun' }
    ],
    trope_terlarang: ['cinta segitiga yang melibatkan perselingkuhan', 'obsesi/posesif yang diromantisasi', 'pemaksaan'],
    tempo: { kata_per_bab: [1700, 2400], adegan_per_bab: [2, 4] },
    pov_bawaan: 'orang_ketiga_terbatas', pov_diizinkan: ['orang_ketiga_terbatas', 'orang_pertama'],
    rasio_dialog: [0.3, 0.6],
    indra: ['aroma kopi/makanan yang mengikat kenangan', 'lagu atau suara tertentu', 'pesan singkat di ponsel', 'benda kecil pemberian'],
    klise_genre: { dilarang: ['pipinya merona merah', 'kupu-kupu di perut(?:nya)?', 'pria tampan itu', 'gadis cantik itu', 'senyum menawan'], batas: { 'tersipu': 1, 'merona': 1, 'deg-degan': 2 } },
    cliffhanger: [
      { id: 'pesan_masuk', label: 'Pesan/telepon yang mengubah arah' }, { id: 'kesalahpahaman_wajar', label: 'Kesalahpahaman yang wajar dan logis' },
      { id: 'pengakuan', label: 'Pengakuan yang belum dijawab' }, { id: 'kedatangan', label: 'Kedatangan pihak ketiga (keluarga/mantan)' },
      { id: 'keputusan_menggantung', label: 'Keputusan yang belum diambil' }
    ],
    kritikus_tambahan: [{ id: 'chemistry', label: 'Chemistry tokoh terasa tanpa sentuhan fisik', min: 7 }],
    sampul: {
      gaya: 'ilustrasi flat modern pastel, dua siluet dari kejauhan atau dua benda berpasangan',
      palet: ['#FBEFEF', '#E07A5F', '#3D405B', '#81B29A'],
      font_judul: 'Playfair Display', font_sub: 'Lora',
      prompt_ilustrasi: 'Ilustrasi sampul novel romance bergaya flat modern dengan warna pastel, dua sosok dewasa berpakaian sopan terlihat dari kejauhan atau dari belakang tanpa wajah jelas dan tanpa bersentuhan, atau dua benda berpasangan (dua cangkir, dua payung), suasana kota Indonesia, komposisi vertikal dengan ruang kosong di sepertiga atas untuk judul.'
    },
    blurb_rumus: 'Kalimat 1: tokoh A dan bebannya. Kalimat 2: tokoh B dan pertemuan. Kalimat 3: apa yang menghalangi mereka (rahasia/keluarga/nilai/keadaan). Kalimat 4: pertanyaan yang menggantung.',
    kata_kunci: ['romance', 'novel romantis bersih', 'kisah cinta', 'novela', 'romance realistis', 'clean romance']
  };

  GENRE.misteri_ringan = {
    id: 'misteri_ringan', versi: '1.2', nama: 'Misteri Ringan',
    deskripsi: 'Teka-teki manusiawi sehari-hari tanpa kekerasan grafis: rahasia masa lalu, surat atau pesan misterius, identitas, orang yang menghilang, benda yang berpindah. Petunjuk adil (fair-play), pembaca bisa menebak.',
    beat: [
      { id: 'kejanggalan', label: 'Kejanggalan', posisi: [0.0, 0.15], keterangan: 'Sesuatu tidak beres: pesan aneh, benda hilang, orang berbohong, kebiasaan yang berubah.' },
      { id: 'terlibat', label: 'Protagonis terlibat', posisi: [0.05, 0.25], keterangan: 'Alasan pribadi kenapa protagonis harus mencari tahu.' },
      { id: 'penyelidikan', label: 'Penyelidikan', posisi: [0.2, 0.5], keterangan: 'Petunjuk dan tersangka; setiap bab memberi satu petunjuk nyata.' },
      { id: 'pembalikan', label: 'Pembalikan', posisi: [0.4, 0.65], keterangan: 'Dugaan utama ternyata keliru.' },
      { id: 'terpojok', label: 'Terpojok', posisi: [0.6, 0.85], keterangan: 'Protagonis dalam posisi terdesak (dituduh, kehilangan kepercayaan, kehilangan sesuatu yang berharga).' },
      { id: 'pengungkapan', label: 'Pengungkapan', posisi: [0.75, 0.95], keterangan: 'Kebenaran terungkap lewat petunjuk yang sudah ditanam.' },
      { id: 'penutup', label: 'Penutup', posisi: [0.85, 1.0], keterangan: 'Konsekuensi dan pemulihan.' }
    ],
    palet_emosi: ['curiga', 'penasaran', 'cemas', 'terkejut', 'lega', 'puas', 'takut (ringan)', 'bimbang'],
    trope: [
      { id: 'uang_hilang', label: 'Uang yang hilang' }, { id: 'dokumen_palsu', label: 'Dokumen/surat palsu' },
      { id: 'penipuan_investasi', label: 'Penipuan investasi' }, { id: 'arisan_bermasalah', label: 'Arisan bermasalah' },
      { id: 'warisan_misterius', label: 'Warisan misterius' }, { id: 'identitas_dipinjam', label: 'Identitas yang dipinjam/dicuri' },
      { id: 'detektif_amatir', label: 'Detektif amatir (tetangga/kerabat)' }, { id: 'ruangan_terkunci', label: 'Teka-teki ruang/benda terkunci' },
      { id: 'surat_lama', label: 'Surat atau buku harian lama' }, { id: 'pengirim_anonim', label: 'Pesan/hadiah dari pengirim tanpa nama' },
      { id: 'orang_menghilang', label: 'Seseorang menghilang tanpa kabar (bukan kejahatan berat)' }, { id: 'rahasia_masa_lalu', label: 'Rahasia masa lalu yang terungkap' }
    ],
    trope_terlarang: ['pembunuhan yang digambarkan', 'penyiksaan', 'pelaku ternyata orang yang tidak pernah muncul'],
    tempo: { kata_per_bab: [1700, 2400], adegan_per_bab: [2, 4] },
    pov_bawaan: 'orang_pertama', pov_diizinkan: ['orang_pertama', 'orang_ketiga_terbatas'],
    rasio_dialog: [0.25, 0.55],
    indra: ['detail kecil yang janggal (benda, jadwal, kebiasaan, pesan)', 'jejak yang ditinggalkan orang (rute, waktu, barang)', 'suara dan kebiasaan orang', 'benda yang berpindah tempat'],
    klise_genre: { dilarang: ['tiba-tiba semuanya menjadi jelas', 'ternyata selama ini', 'aku punya firasat buruk'], batas: { 'curiga': 3, 'mencurigakan': 2 } },
    cliffhanger: [
      { id: 'petunjuk_baru', label: 'Petunjuk baru' }, { id: 'tersangka_baru', label: 'Tersangka baru' },
      { id: 'kebohongan_terbongkar', label: 'Kebohongan terbongkar' }, { id: 'ancaman_finansial', label: 'Ancaman finansial' },
      { id: 'benda_hilang', label: 'Benda/dokumen hilang' }
    ],
    kritikus_tambahan: [{ id: 'keadilan_petunjuk', label: 'Keadilan petunjuk (fair-play): pembaca diberi petunjuk yang cukup', min: 7 }],
    sampul: {
      gaya: 'ilustrasi grafis kontras, satu benda petunjuk, bayangan, palet gelap dengan satu warna aksen',
      palet: ['#1B1F3B', '#F2C14E', '#E8E9ED', '#5C6B73'],
      font_judul: 'DM Serif Display', font_sub: 'Inter',
      prompt_ilustrasi: 'Ilustrasi sampul novel misteri bergaya grafis modern berkontras tinggi, satu benda petunjuk (amplop, kunci, buku tabungan, stempel) dengan bayangan dramatis, palet gelap dengan satu warna aksen kuning, tanpa darah dan tanpa senjata, komposisi vertikal dengan ruang kosong di sepertiga atas untuk judul.'
    },
    blurb_rumus: 'Kalimat 1: kejanggalan. Kalimat 2: kenapa protagonis harus terlibat. Kalimat 3: apa yang dipertaruhkan. Kalimat 4: pertanyaan teka-teki.',
    kata_kunci: ['misteri', 'novel misteri ringan', 'cozy mystery', 'teka-teki', 'novela', 'novel bersih']
  };

  GENRE.religi_islami = {
    id: 'religi_islami', versi: '1.0', nama: 'Religi Islami',
    deskripsi: 'Kisah iman dalam kehidupan sehari-hari: hijrah, keluarga muslim, ujian rezeki, dan ikhtiar yang jujur. Hangat, tidak menggurui, nilai agama tampak lewat pilihan dan sikap tokoh.',
    beat: [
      { id: 'kehidupan_awal', label: 'Kehidupan awal & kegelisahan', posisi: [0.0, 0.15], keterangan: 'Tokoh dengan iman, kebiasaan, dan beban uangnya; ada sesuatu yang terasa kosong atau goyah.' },
      { id: 'ujian_datang', label: 'Ujian datang', posisi: [0.05, 0.25], keterangan: 'Musibah, godaan, atau pilihan sulit yang menguji prinsip.' },
      { id: 'pergulatan', label: 'Pergulatan', posisi: [0.2, 0.5], keterangan: 'Tokoh mencoba jalan pintas atau bertahan dengan cara lama; doa dan ikhtiar diuji.' },
      { id: 'titik_balik', label: 'Titik balik / hidayah kecil', posisi: [0.4, 0.6], keterangan: 'Pertemuan, peristiwa, atau kesadaran yang mengubah cara pandang; tidak ajaib, tetap logis.' },
      { id: 'harga_pilihan', label: 'Harga sebuah pilihan', posisi: [0.55, 0.8], keterangan: 'Memilih yang benar terasa mahal: kehilangan uang, relasi, atau kenyamanan.' },
      { id: 'tawakal', label: 'Ikhtiar dan tawakal', posisi: [0.7, 0.9], keterangan: 'Tokoh berusaha maksimal lalu berserah; keputusan besar diambil.' },
      { id: 'buah_kesabaran', label: 'Buah kesabaran', posisi: [0.85, 1.0], keterangan: 'Akhir yang menenangkan; berkah tidak selalu berupa harta, tetapi terasa adil.' }
    ],
    palet_emosi: ['haru', 'tenang', 'gelisah', 'rindu', 'syukur', 'malu', 'teguh', 'kecewa', 'lega'],
    trope: [
      { id: 'hijrah', label: 'Perjalanan hijrah' }, { id: 'ujian_rezeki', label: 'Ujian rezeki dan utang' },
      { id: 'taaruf', label: 'Taaruf yang santun' }, { id: 'keluarga_muslim', label: 'Dinamika keluarga muslim' },
      { id: 'riba_vs_halal', label: 'Memilih jalan halal ketimbang riba' }, { id: 'doa_ibu', label: 'Doa ibu dan bakti' },
      { id: 'pesantren', label: 'Kehidupan pesantren/ustaz muda' }, { id: 'sedekah_mengubah', label: 'Sedekah yang mengubah keadaan' }
    ],
    trope_terlarang: ['menghakimi atau merendahkan pemeluk agama lain', 'tokoh agama sebagai penjahat karikatural', 'keajaiban instan yang menghapus semua masalah', 'poligami sebagai bumbu konflik'],
    tempo: { kata_per_bab: [1700, 2400], adegan_per_bab: [2, 4] },
    pov_bawaan: 'orang_ketiga_terbatas', pov_diizinkan: ['orang_ketiga_terbatas', 'orang_pertama'],
    rasio_dialog: [0.25, 0.55],
    indra: ['suara azan dan suasana masjid', 'sajadah, mukena, tasbih', 'aroma masakan sahur/berbuka', 'kotak amal, amplop, buku tabungan'],
    klise_genre: { dilarang: ['hidayah datang begitu saja', 'seketika hatinya bergetar', 'air mata taubat mengalir'], batas: { 'istigfar': 2, 'beristigfar': 2, 'bertasbih': 1 } },
    pola_terlarang: [
      { pola: '[\\u0600-\\u06FF]', pesan: 'Ada huruf Arab. Jangan menulis ayat/doa dalam huruf Arab; cukup sebut maknanya.' },
      { pola: '\\b(?:QS|Q\\.S)\\.?\\s*[A-Za-z]', pesan: 'Ada rujukan "QS" (nomor surah/ayat). Jangan kutip ayat secara harfiah; cukup sebut maknanya.' },
      { pola: '\\bsurah\\s+[A-Za-z\\-]+\\s+ayat\\s+\\d+', pesan: 'Ada rujukan surah dan nomor ayat. Cukup sebut maknanya tanpa nomor ayat.' },
      { pola: '\\(\\s*HR\\.?\\s', pesan: 'Ada rujukan hadis "(HR ...)". Jangan kutip hadis secara harfiah; cukup sebut maknanya.' },
      { pola: '(?:Allah|Rasulullah|Nabi)\\s+(?:berfirman|bersabda)\\s*[,:]?\\s*[“"]', pesan: 'Ada kutipan langsung firman/sabda. Ubah menjadi penyampaian makna tanpa tanda kutip.' }
    ],
    cliffhanger: [
      { id: 'ujian_baru', label: 'Ujian baru datang' }, { id: 'pilihan_prinsip', label: 'Pilihan yang menguji prinsip' },
      { id: 'kedatangan', label: 'Kedatangan seseorang' }, { id: 'ancaman_finansial', label: 'Ancaman finansial' },
      { id: 'pengungkapan', label: 'Pengungkapan rahasia' }
    ],
    kritikus_tambahan: [{ id: 'nilai_tanpa_menggurui', label: 'Nilai agama terasa lewat sikap tokoh, tidak menggurui, dan akurat', min: 7 }],
    sampul: {
      gaya: 'ilustrasi lembut bernuansa teduh, siluet masjid/rumah sederhana, cahaya senja atau fajar',
      palet: ['#F3EFE6', '#2E7D6B', '#1F2A44', '#D9A441'],
      font_judul: 'DM Serif Display', font_sub: 'Lora',
      prompt_ilustrasi: 'Ilustrasi sampul novel religi bergaya lukisan digital lembut, suasana teduh saat fajar atau senja, siluet masjid kecil atau rumah sederhana Indonesia, satu benda simbolik (sajadah terlipat, kotak amal, buku tabungan, lampu teplok), tanpa wajah close-up, tanpa huruf Arab, komposisi vertikal dengan ruang kosong di sepertiga atas untuk judul.'
    },
    blurb_rumus: 'Kalimat 1: tokoh dan ujian imannya yang berkaitan dengan uang/keluarga. Kalimat 2: pemicu. Kalimat 3: pilihan sulit dan harganya. Kalimat 4: pertanyaan yang menggantung.',
    kata_kunci: ['novel religi', 'novel islami', 'kisah hijrah', 'novela', 'cerita inspiratif', 'novel bersih']
  };

  GENRE.horor_ringan = {
    id: 'horor_ringan', versi: '1.0', nama: 'Horor Ringan',
    deskripsi: 'Horor atmosferik dari mitos dan ruang sehari-hari (rumah warisan, desa, kos tua), tanpa darah dan kekerasan grafis. Takut yang merayap, rahasia keluarga, dan akhir yang menjelaskan atau menenangkan.',
    beat: [
      { id: 'tempat_baru', label: 'Tempat baru / kepulangan', posisi: [0.0, 0.15], keterangan: 'Tokoh datang ke tempat yang menyimpan cerita; alasan uang membuatnya tidak bisa pergi.' },
      { id: 'tanda_pertama', label: 'Tanda pertama', posisi: [0.05, 0.25], keterangan: 'Kejanggalan kecil yang masih bisa dijelaskan secara wajar.' },
      { id: 'teror_meningkat', label: 'Teror meningkat', posisi: [0.2, 0.5], keterangan: 'Kejadian makin sulit dijelaskan; warga atau keluarga menyimpan rahasia.' },
      { id: 'asal_usul', label: 'Asal-usul terungkap', posisi: [0.4, 0.6], keterangan: 'Mitos atau sejarah kelam mulai terkuak.' },
      { id: 'terjebak', label: 'Terjebak', posisi: [0.55, 0.8], keterangan: 'Tokoh terdesak: tidak bisa pergi, orang terdekat terancam.' },
      { id: 'konfrontasi', label: 'Konfrontasi', posisi: [0.7, 0.92], keterangan: 'Tokoh menghadapi sumber teror dengan keberanian dan akal, bukan kekerasan.' },
      { id: 'sunyi_setelahnya', label: 'Sunyi setelahnya', posisi: [0.85, 1.0], keterangan: 'Akhir tuntas; boleh menyisakan satu gema kecil yang membuat merinding.' }
    ],
    palet_emosi: ['ngeri', 'cemas', 'penasaran', 'merinding', 'takut', 'lega', 'sedih', 'bimbang'],
    trope: [
      { id: 'rumah_warisan', label: 'Rumah warisan yang menyimpan sesuatu' }, { id: 'kos_tua', label: 'Kos/kontrakan murah yang ganjil' },
      { id: 'mitos_desa', label: 'Mitos desa dan pantangan' }, { id: 'benda_peninggalan', label: 'Benda peninggalan keluarga' },
      { id: 'pesugihan_terungkap', label: 'Rahasia kekayaan keluarga (pesugihan) yang terungkap' }, { id: 'penunggu', label: 'Penunggu tempat lama' },
      { id: 'lagu_atau_suara', label: 'Suara/lagu yang berulang di malam hari' }, { id: 'kerja_shift_malam', label: 'Kerja shift malam di tempat sepi' }
    ],
    trope_terlarang: ['kesurupan yang dieksploitasi secara grafis', 'pembunuhan yang digambarkan', 'ritual yang diperagakan langkah demi langkah', 'mengejek kepercayaan/agama'],
    tempo: { kata_per_bab: [1700, 2400], adegan_per_bab: [2, 4] },
    pov_bawaan: 'orang_pertama', pov_diizinkan: ['orang_pertama', 'orang_ketiga_terbatas'],
    rasio_dialog: [0.2, 0.5],
    indra: ['bunyi lantai kayu, pintu, dan angin', 'bau melati, tanah basah, atau dupa', 'cahaya lampu yang berkedip', 'suhu ruangan yang tiba-tiba berubah'],
    klise_genre: { dilarang: ['bulu kuduknya berdiri', 'bulu kudukku berdiri', 'tiba-tiba lampu padam', 'sosok berambut panjang bergaun putih'], batas: { 'merinding': 2, 'bayangan': 3, 'berbisik': 2 } },
    cliffhanger: [
      { id: 'penampakan', label: 'Penampakan atau tanda baru' }, { id: 'pengungkapan', label: 'Pengungkapan rahasia' },
      { id: 'hilang', label: 'Seseorang/sesuatu menghilang' }, { id: 'pantangan_dilanggar', label: 'Pantangan dilanggar' },
      { id: 'ancaman_finansial', label: 'Ancaman finansial yang mengikat tokoh di tempat itu' }
    ],
    kritikus_tambahan: [{ id: 'atmosfer', label: 'Atmosfer mencekam tanpa darah/kekerasan grafis', min: 7 }],
    sampul: {
      gaya: 'ilustrasi atmosferik gelap, rumah atau lorong tua, satu sumber cahaya, kabut tipis',
      palet: ['#E9E4DA', '#7A1F2B', '#14161F', '#8A9A8E'],
      font_judul: 'Playfair Display', font_sub: 'Lora',
      prompt_ilustrasi: 'Ilustrasi sampul novel horor ringan bergaya lukisan digital atmosferik, rumah tua Indonesia atau lorong kos di malam hari, satu sumber cahaya hangat, kabut tipis, satu benda simbolik (kebaya tergantung, kotak kayu, lampu minyak), tanpa darah, tanpa wajah menyeramkan close-up, tanpa makhluk grafis, komposisi vertikal dengan ruang kosong di sepertiga atas untuk judul.'
    },
    blurb_rumus: 'Kalimat 1: tokoh dan alasan uang yang membuatnya tinggal. Kalimat 2: tanda pertama. Kalimat 3: apa yang dipertaruhkan. Kalimat 4: pertanyaan yang membuat merinding.',
    kata_kunci: ['horor', 'novel horor ringan', 'cerita seram', 'misteri rumah tua', 'novela', 'horor tanpa gore']
  };

  GENRE.slice_of_life = {
    id: 'slice_of_life', versi: '1.0', nama: 'Slice of Life (Healing)',
    deskripsi: 'Kisah hidup sehari-hari yang reflektif dan menyembuhkan: kehilangan, kegagalan, pekerjaan, pertemanan, dan keberanian memulai lagi. Tenang, hangat, jujur, dengan momen kecil yang membekas.',
    beat: [
      { id: 'hidup_berjalan', label: 'Hidup yang sekadar berjalan', posisi: [0.0, 0.15], keterangan: 'Rutinitas tokoh dan luka/beban yang belum diakui, termasuk soal uang.' },
      { id: 'gangguan_kecil', label: 'Gangguan kecil', posisi: [0.05, 0.25], keterangan: 'Peristiwa sederhana yang memaksa tokoh keluar dari rutinitas.' },
      { id: 'pertemuan_bermakna', label: 'Pertemuan bermakna', posisi: [0.2, 0.5], keterangan: 'Orang, tempat, atau kebiasaan baru yang perlahan mengubah tokoh.' },
      { id: 'pengakuan', label: 'Pengakuan', posisi: [0.4, 0.6], keterangan: 'Tokoh mengakui luka atau kesalahannya, kepada diri sendiri atau orang lain.' },
      { id: 'kemunduran', label: 'Kemunduran', posisi: [0.55, 0.8], keterangan: 'Kebiasaan lama atau kehilangan menariknya kembali.' },
      { id: 'langkah_kecil', label: 'Langkah kecil', posisi: [0.7, 0.9], keterangan: 'Keputusan sederhana tapi berani untuk hidup lebih jujur.' },
      { id: 'hari_baru', label: 'Hari baru', posisi: [0.85, 1.0], keterangan: 'Akhir yang hangat: tidak semuanya beres, tetapi tokoh sudah berbeda.' }
    ],
    palet_emosi: ['hangat', 'sepi', 'rindu', 'lega', 'canggung', 'sedih', 'bersyukur', 'tenang', 'haru'],
    trope: [
      { id: 'warung_kecil', label: 'Warung/kedai kecil tempat orang singgah' }, { id: 'pulang_ke_rumah', label: 'Pulang setelah gagal di kota' },
      { id: 'kehilangan_orang_tua', label: 'Belajar hidup setelah kehilangan' }, { id: 'pertemanan_tak_terduga', label: 'Pertemanan lintas usia yang tak terduga' },
      { id: 'pekerjaan_sederhana', label: 'Pekerjaan sederhana yang bermakna' }, { id: 'resep_keluarga', label: 'Resep/kebiasaan keluarga' },
      { id: 'mulai_dari_nol', label: 'Mulai dari nol secara finansial' }, { id: 'surat_lama', label: 'Surat atau catatan lama' }
    ],
    trope_terlarang: ['romantisasi depresi', 'motivasi kosong ala kutipan media sosial', 'masalah selesai karena menang undian/warisan mendadak'],
    tempo: { kata_per_bab: [1700, 2400], adegan_per_bab: [2, 4] },
    pov_bawaan: 'orang_pertama', pov_diizinkan: ['orang_pertama', 'orang_ketiga_terbatas'],
    rasio_dialog: [0.2, 0.5],
    indra: ['aroma makanan dan minuman sederhana', 'suara kota/kampung di pagi dan malam hari', 'benda kecil yang menyimpan kenangan', 'catatan pengeluaran harian'],
    klise_genre: { dilarang: ['hidup ini indah jika kita bersyukur', 'semua akan indah pada waktunya', 'menemukan jati diri'], batas: { 'tersenyum': 4, 'menarik napas': 2 } },
    cliffhanger: [
      { id: 'pertanyaan_kecil', label: 'Pertanyaan kecil yang mengganjal' }, { id: 'kabar_masuk', label: 'Kabar yang masuk' },
      { id: 'keputusan_menggantung', label: 'Keputusan yang belum diambil' }, { id: 'kenangan_terbuka', label: 'Kenangan yang terbuka' },
      { id: 'ancaman_finansial', label: 'Ancaman finansial' }
    ],
    kritikus_tambahan: [{ id: 'kedalaman_reflektif', label: 'Kedalaman reflektif yang jujur, tidak klise dan tidak menggurui', min: 7 }],
    sampul: {
      gaya: 'ilustrasi hangat gaya anime/watercolor, suasana sehari-hari, tempat kecil yang nyaman',
      palet: ['#FBF6EC', '#E07A3F', '#2F3E46', '#9CB380'],
      font_judul: 'Playfair Display', font_sub: 'Lora',
      prompt_ilustrasi: 'Ilustrasi sampul novel slice of life bergaya cat air hangat, suasana sehari-hari Indonesia (warung kecil, teras rumah, jendela kamar kos) saat pagi atau senja, satu atau dua sosok kecil dari kejauhan tanpa wajah jelas, satu benda simbolik (mangkuk mi, buku catatan, sepeda tua), komposisi vertikal dengan ruang kosong di sepertiga atas untuk judul.'
    },
    blurb_rumus: 'Kalimat 1: tokoh dan rutinitas/lukanya. Kalimat 2: gangguan kecil. Kalimat 3: apa yang perlahan berubah. Kalimat 4: kalimat penutup yang hangat dan menggantung.',
    kata_kunci: ['slice of life', 'healing fiction', 'novel inspiratif', 'novela', 'cerita hangat', 'novel bersih']
  };


  // ------------------------------------------------------------------------
  // KATALOG VARIASI (anti-kemiripan antarkarya). Benih dipilih dari sini.
  // ------------------------------------------------------------------------
  const KATALOG = {
    versi: '1.2',
    mekanisme_uang: [
      { id: 'warisan_rumah', label: 'Warisan rumah/tanah yang diperebutkan atau ternyata bermasalah', kunci: ['warisan', 'ahli waris', 'pembagian harta'] },
      { id: 'sertifikat_digadai', label: 'Sertifikat rumah digadaikan diam-diam', kunci: ['sertifikat', 'digadaikan', 'agunan', 'jaminan pinjaman'] },
      { id: 'arisan_macet', label: 'Arisan yang macet atau dibawa kabur bandar', kunci: ['arisan', 'bandar arisan'] },
      { id: 'investasi_bodong', label: 'Investasi bodong yang menyeret keluarga', kunci: ['investasi bodong', 'skema ponzi', 'investasi abal'] },
      { id: 'pinjol_atas_nama', label: 'Pinjaman daring atas nama orang lain', kunci: ['pinjol', 'pinjaman daring', 'pinjaman online'] },
      { id: 'utang_usaha_keluarga', label: 'Utang usaha keluarga yang hampir bangkrut', kunci: ['usaha keluarga', 'bangkrut', 'toko keluarga'] },
      { id: 'biaya_pengobatan', label: 'Biaya pengobatan anggota keluarga yang membengkak', kunci: ['biaya pengobatan', 'biaya rumah sakit', 'operasi'] },
      { id: 'biaya_pendidikan', label: 'Biaya kuliah/sekolah dan beasiswa yang terancam', kunci: ['biaya kuliah', 'uang kuliah', 'beasiswa', 'uang sekolah'] },
      { id: 'biaya_pernikahan', label: 'Biaya pernikahan dan tuntutan gengsi keluarga', kunci: ['biaya pernikahan', 'resepsi', 'biaya nikah'] },
      { id: 'cicilan_kendaraan', label: 'Cicilan kendaraan yang menunggak dan terancam ditarik', kunci: ['cicilan motor', 'cicilan mobil', 'leasing', 'debt collector'] },
      { id: 'kredit_rumah', label: 'Cicilan rumah (KPR) yang menekan', kunci: ['kpr', 'cicilan rumah'] },
      { id: 'tabungan_haji_umrah', label: 'Tabungan haji/umrah keluarga yang terpakai', kunci: ['tabungan haji', 'umrah', 'ongkos haji'] },
      { id: 'dana_kas_komunitas', label: 'Uang kas komunitas (RT, masjid, kelompok, koperasi) yang raib', kunci: ['uang kas', 'kas rt', 'kas masjid', 'dana koperasi'] },
      { id: 'selisih_kas_usaha', label: 'Selisih kas atau pembukuan usaha yang janggal', kunci: ['selisih kas', 'pembukuan', 'audit', 'kuitansi fiktif', 'nota fiktif'] },
      { id: 'penipuan_pemasok', label: 'Pemasok/klien yang menipu usaha kecil', kunci: ['pemasok', 'supplier', 'klien menipu'] },
      { id: 'sewa_lapak', label: 'Sewa lapak/kios/ruko yang dinaikkan atau digusur', kunci: ['sewa lapak', 'sewa kios', 'ruko', 'penggusuran'] },
      { id: 'gaji_ditahan', label: 'Gaji ditahan, PHK, atau pesangon yang tak dibayar', kunci: ['gaji ditahan', 'phk', 'pesangon'] },
      { id: 'pajak_tertunggak', label: 'Tunggakan pajak usaha atau PBB yang mendadak ditagih', kunci: ['tunggakan pajak', 'pbb', 'denda pajak'] },
      { id: 'asuransi_klaim', label: 'Klaim asuransi yang ditolak atau dipermainkan', kunci: ['asuransi', 'klaim'] },
      { id: 'jual_beli_tanah', label: 'Jual beli tanah dengan surat yang meragukan', kunci: ['jual beli tanah', 'girik', 'akta jual beli', 'sengketa tanah'] },
      { id: 'jaminan_teman', label: 'Menjadi penjamin utang teman/saudara', kunci: ['penjamin', 'menjamin utang'] },
      { id: 'uang_kiriman_perantau', label: 'Uang kiriman perantau yang tidak sampai/dipakai', kunci: ['kiriman', 'perantau', 'tki', 'pekerja migran'] },
      { id: 'modal_usaha_rintisan', label: 'Modal usaha rintisan yang dipertaruhkan', kunci: ['modal usaha', 'rintisan', 'startup'] },
      { id: 'mahar_seserahan', label: 'Mahar, seserahan, atau hantaran yang memberatkan', kunci: ['mahar', 'seserahan', 'hantaran', 'uang panai'] },
      { id: 'tabungan_pensiun', label: 'Tabungan pensiun orang tua yang habis diam-diam', kunci: ['tabungan pensiun', 'uang pensiun', 'dana pensiun'] }
    ],
    jenis_teka_teki: [
      { id: 'surat_misterius', label: 'Surat, pesan, atau hadiah misterius' }, { id: 'identitas', label: 'Identitas yang disamarkan atau dipinjam' },
      { id: 'masa_lalu', label: 'Rahasia masa lalu seseorang' }, { id: 'orang_hilang_kabar', label: 'Orang yang menghilang tanpa kabar (bukan kejahatan berat)' },
      { id: 'benda_hilang', label: 'Benda berharga/kenangan yang hilang' }, { id: 'rekaman_foto', label: 'Foto atau rekaman lama yang mengubah cerita' },
      { id: 'alibi_janggal', label: 'Jadwal atau alasan yang janggal' }, { id: 'buku_harian', label: 'Buku harian atau catatan lama' },
      { id: 'ruang_terkunci', label: 'Ruang, lemari, atau kotak terkunci' }, { id: 'warisan_tersembunyi', label: 'Wasiat atau warisan yang disembunyikan' },
      { id: 'resep_rahasia', label: 'Resep atau rahasia usaha yang dicuri' }, { id: 'uang_hilang', label: 'Uang yang hilang' }, { id: 'dokumen_palsu', label: 'Dokumen/surat palsu' },
      { id: 'pesan_misterius', label: 'Pesan misterius' }, { id: 'jadwal_janggal', label: 'Jadwal janggal' }, { id: 'transaksi_aneh', label: 'Transaksi aneh' }
    ],
    // Dinamika hubungan (poros genre romance)
    dinamika_hubungan: [
      { id: 'rival_jadi_rekan', label: 'Rival di kantor/kampus yang terpaksa jadi rekan' }, { id: 'cinta_lama', label: 'Cinta lama yang bertemu kembali' },
      { id: 'teman_lama', label: 'Sahabat lama yang perlahan berubah jadi cinta' }, { id: 'pura_pura_pacaran', label: 'Pura-pura pacaran (bersih) demi sebuah alasan' },
      { id: 'tetangga_baru', label: 'Tetangga baru yang menyebalkan sekaligus menolong' }, { id: 'dijodohkan', label: 'Dijodohkan keluarga, saling menolak lalu saling mengenal' },
      { id: 'atasan_bawahan', label: 'Atasan dan bawahan yang saling menghormati (tanpa penyalahgunaan kuasa)' }, { id: 'satu_proyek', label: 'Dua orang asing terjebak dalam satu proyek/acara' },
      { id: 'penolong_misterius', label: 'Penolong tanpa nama yang ternyata dekat' }, { id: 'beda_dunia', label: 'Dua orang dari dunia yang berbeda (sifat, kota, kebiasaan)' },
      { id: 'cinta_diam_diam', label: 'Cinta diam-diam yang lama dipendam' }, { id: 'jarak_jauh', label: 'Hubungan jarak jauh yang diuji' },
      { id: 'mantan_klien', label: 'Pelanggan setia dan pemilik usaha kecil' }, { id: 'kesempatan_kedua', label: 'Kesempatan kedua setelah perpisahan' }
    ],
    profesi: ['staf kantor pemasaran', 'desainer grafis', 'barista', 'pemilik toko kue', 'guru SD', 'dosen muda', 'perawat', 'apoteker', 'arsitek', 'editor buku', 'penerjemah', 'fotografer', 'perencana acara pernikahan', 'admin media sosial', 'programmer', 'dokter hewan', 'pustakawan', 'penyiar radio', 'staf HRD', 'pemilik toko bunga', 'koki restoran', 'jurnalis', 'pemilik kafe', 'penata rias', 'pegawai bank', 'akuntan', 'mahasiswa tingkat akhir', 'pengajar les musik', 'pemandu museum', 'konsultan interior'],
    jenis_latar: ['kantor di kota besar', 'kafe dan sekitarnya', 'kompleks perumahan', 'rumah kos atau apartemen sederhana', 'kampus', 'toko kecil di pusat kota', 'kota kecil yang tenang', 'kota wisata', 'acara keluarga atau pernikahan', 'rumah sakit atau klinik', 'sekolah', 'gang padat di kota besar', 'kota pesisir'],

    // Variasi sampul (v1.4): komposisi, gaya, cahaya, sudut kamera, dan palet warna
    sampul: {
      komposisi: [
        { id: 'dua_dari_belakang', label: 'Dua sosok dari belakang', prompt: 'dua sosok dewasa berpakaian sopan terlihat dari belakang, berjalan atau berdiri berdampingan tanpa bersentuhan', sudut: ['sejajar_mata', 'jauh', 'dari_bawah'] },
        { id: 'satu_di_jendela', label: 'Satu sosok di balik jendela', prompt: 'satu sosok dilihat dari luar jendela, sebagian tertutup bingkai dan pantulan kaca', sudut: ['sejajar_mata', 'dekat'] },
        { id: 'benda_berpasangan', label: 'Close-up benda berpasangan', prompt: 'close-up dua benda berpasangan yang mewakili kedua tokoh, tanpa sosok manusia', sudut: ['dekat', 'dari_atas', 'sejajar_mata'] },
        { id: 'benda_tunggal', label: 'Satu benda simbolik', prompt: 'satu benda simbolik sebagai pusat perhatian, ditata seperti foto still life', sudut: ['dekat', 'sejajar_mata', 'miring'] },
        { id: 'pemandangan_luas', label: 'Pemandangan luas, sosok kecil', prompt: 'pemandangan luas dengan satu atau dua sosok sangat kecil di dalamnya', sudut: ['jauh', 'dari_bawah', 'dari_atas'] },
        { id: 'tampak_atas_meja', label: 'Tampak atas meja', prompt: 'tampak dari atas sebuah meja berisi benda-benda kecil yang bercerita', sudut: ['dari_atas'] },
        { id: 'bingkai_pintu', label: 'Bingkai pintu/lorong', prompt: 'adegan dilihat melalui bingkai pintu atau lorong, memberi kesan mengintip ke dunia cerita', sudut: ['sejajar_mata'] },
        { id: 'siluet_hujan', label: 'Siluet di bawah hujan', prompt: 'siluet di bawah hujan dengan pantulan cahaya di jalan basah', sudut: ['jauh', 'sejajar_mata', 'dari_bawah'] },
        { id: 'dua_sisi_terpisah', label: 'Dua sisi terpisah', prompt: 'komposisi terbelah dua: dua tokoh di dua sisi gambar yang dipisahkan oleh elemen latar (jalan, jendela, rak), saling tidak melihat', sudut: ['sejajar_mata', 'jauh'] },
        { id: 'tangan_dan_benda', label: 'Tangan memegang benda', prompt: 'close-up tangan yang memegang benda penting dalam cerita, tanpa wajah', sudut: ['dekat', 'dari_atas'] },
        { id: 'bayangan_panjang', label: 'Bayangan panjang', prompt: 'bayangan panjang dua sosok yang jatuh di lantai atau trotoar, sosoknya sendiri di luar bingkai', sudut: ['dari_atas', 'miring'] },
        { id: 'pola_dekoratif', label: 'Pola dekoratif simbolik', prompt: 'ilustrasi dekoratif berpola dengan benda-benda simbolik cerita yang disusun berulang dan rapi', sudut: ['sejajar_mata'] },
        { id: 'jendela_kendaraan', label: 'Dari dalam kendaraan', prompt: 'pemandangan kota dilihat dari dalam bus, kereta, atau mobil, dengan satu sosok dari samping atau belakang', sudut: ['sejajar_mata', 'dekat'] },
        { id: 'rak_dan_ruang', label: 'Interior yang hidup', prompt: 'interior ruang yang penuh detail (kafe, kamar, toko, kantor) dengan sosok kecil sedang beraktivitas', sudut: ['sejajar_mata', 'jauh', 'miring'] },
        { id: 'langit_dominan', label: 'Langit dominan', prompt: 'langit yang mendominasi dua pertiga gambar, dengan siluet kota atau atap di bagian bawah', sudut: ['dari_bawah', 'jauh'] }
      ],
      gaya: [
        { id: 'flat_pastel', label: 'Flat modern pastel', prompt: 'ilustrasi flat modern dengan warna pastel dan bentuk sederhana' },
        { id: 'cat_air', label: 'Cat air', prompt: 'lukisan cat air dengan tekstur kertas dan sapuan warna yang lembut meresap' },
        { id: 'digital_lembut', label: 'Lukisan digital lembut', prompt: 'lukisan digital semi-realistis yang lembut dengan cahaya atmosferik' },
        { id: 'garis_blok', label: 'Garis tegas + blok warna', prompt: 'ilustrasi garis tinta tegas dengan blok warna rata, nuansa editorial' },
        { id: 'kolase_kertas', label: 'Kolase kertas', prompt: 'kolase potongan kertas berlapis dengan bayangan tipis, tampak buatan tangan' },
        { id: 'risograph', label: 'Risograph', prompt: 'gaya cetak risograph dengan dua atau tiga warna, butiran halus, dan sedikit pergeseran warna' },
        { id: 'gouache', label: 'Gouache', prompt: 'lukisan gouache dengan warna padat, tekstur kuas terlihat, nuansa buku cerita modern' },
        { id: 'minimalis_geometris', label: 'Minimalis geometris', prompt: 'ilustrasi minimalis geometris dengan bentuk dasar dan ruang negatif yang luas' },
        { id: 'pensil_warna', label: 'Pensil warna', prompt: 'gambar pensil warna dengan arsiran halus dan nuansa hangat seperti jurnal pribadi' },
        { id: 'cukil_kayu', label: 'Cukil kayu modern', prompt: 'gaya cukil kayu/linocut modern dengan garis kontras dan tekstur cetak' },
        { id: 'anime_lembut', label: 'Ilustrasi lembut ala slice-of-life', prompt: 'ilustrasi lembut bergaya slice-of-life dengan detail latar yang kaya dan cahaya hangat, tanpa wajah close-up' },
        { id: 'isometrik', label: 'Isometrik mungil', prompt: 'ilustrasi isometrik mungil seperti diorama, penuh detail kecil' },
        { id: 'siluet_grafis', label: 'Siluet grafis', prompt: 'ilustrasi siluet grafis dengan gradasi langit dan bentuk hitam/gelap yang rapi' }
      ],
      cahaya: [
        { id: 'golden_hour', label: 'Sore keemasan', prompt: 'cahaya sore keemasan yang hangat' }, { id: 'pagi_berkabut', label: 'Pagi berkabut', prompt: 'pagi berkabut dengan cahaya pucat dan lembut' },
        { id: 'hujan_malam', label: 'Hujan malam', prompt: 'malam berhujan dengan pantulan lampu' }, { id: 'lampu_kota', label: 'Lampu kota', prompt: 'malam cerah dengan lampu kota dan jendela yang menyala' },
        { id: 'mendung_teduh', label: 'Mendung teduh', prompt: 'siang mendung yang teduh dan tenang' }, { id: 'siang_cerah', label: 'Siang cerah', prompt: 'siang cerah dengan bayangan tegas dan warna segar' },
        { id: 'biru_senja', label: 'Senja kebiruan', prompt: 'senja kebiruan setelah matahari terbenam' }, { id: 'lampu_dalam', label: 'Lampu dalam ruangan', prompt: 'cahaya lampu dalam ruangan yang hangat, kontras dengan luar yang gelap' },
        { id: 'fajar', label: 'Fajar', prompt: 'cahaya fajar merah muda dan jingga yang tipis' }, { id: 'kilau_jendela', label: 'Cahaya dari jendela', prompt: 'berkas cahaya matahari yang masuk dari jendela' }
      ],
      sudut: [
        { id: 'sejajar_mata', label: 'Sejajar mata', prompt: 'sudut pandang sejajar mata' }, { id: 'dari_bawah', label: 'Dari bawah', prompt: 'sudut pandang sedikit dari bawah, terasa lapang' },
        { id: 'dari_atas', label: 'Dari atas', prompt: 'sudut pandang dari atas (bird view)' }, { id: 'jauh', label: 'Jarak jauh', prompt: 'bidikan jarak jauh' },
        { id: 'dekat', label: 'Jarak dekat', prompt: 'bidikan jarak dekat yang intim namun sopan' }, { id: 'miring', label: 'Sedikit miring', prompt: 'komposisi sedikit miring yang dinamis' }
      ]
    },
    // Palet: [terang, aksen, gelap, aksen kedua]
    palet: [
      { id: 'senja_jingga', label: 'Senja jingga', warna: ['#FBF1E6', '#E07A5F', '#3D405B', '#F2CC8F'] },
      { id: 'hijau_sage', label: 'Hijau sage', warna: ['#F1F5EE', '#8FB996', '#2F4A3A', '#E9C46A'] },
      { id: 'biru_hujan', label: 'Biru hujan', warna: ['#EEF3F8', '#5B8DB8', '#1F3247', '#F4A259'] },
      { id: 'merah_bata', label: 'Merah bata', warna: ['#FAF0EB', '#C0583D', '#4A2A22', '#E8B04B'] },
      { id: 'lavender', label: 'Lavender', warna: ['#F5F1FA', '#9D86C9', '#3B2F55', '#F2B5A7'] },
      { id: 'teal_laut', label: 'Teal laut', warna: ['#EAF6F5', '#2A9D8F', '#16363A', '#F4A261'] },
      { id: 'mawar_debu', label: 'Mawar debu', warna: ['#FBF0F1', '#D48A99', '#4E2E3A', '#B8C5A6'] },
      { id: 'kopi_susu', label: 'Kopi susu', warna: ['#F6EFE7', '#A9744F', '#3B2A20', '#D9B48F'] },
      { id: 'malam_kota', label: 'Malam kota', warna: ['#EDEFF7', '#F2B134', '#1B1F3B', '#6C7AA8'] },
      { id: 'mustard', label: 'Mustard', warna: ['#FDF7E7', '#D9A421', '#2E2A24', '#5E8C61'] },
      { id: 'peach', label: 'Peach', warna: ['#FFF3EE', '#F28C7C', '#5A3A45', '#8CC5C2'] },
      { id: 'hutan_tua', label: 'Hutan tua', warna: ['#F0F3EE', '#4F7942', '#1E2B1E', '#D8A47F'] },
      { id: 'monokrom_emas', label: 'Monokrom emas', warna: ['#F4F4F2', '#C9A227', '#232323', '#8A8A85'] },
      { id: 'navy_emas', label: 'Navy emas', warna: ['#F5F2EA', '#C9A227', '#14213D', '#7D8FA9'] },
      { id: 'plum', label: 'Plum', warna: ['#F7EFF3', '#8E4162', '#2B1B2E', '#E3B23C'] },
      { id: 'mint', label: 'Mint', warna: ['#F4FBF7', '#6CC5A1', '#24453A', '#F7B267'] },
      { id: 'terakota_biru', label: 'Terakota biru', warna: ['#FBF3EC', '#D2694A', '#264653', '#9CC5D3'] },
      { id: 'ceri', label: 'Ceri', warna: ['#FFF2F2', '#C8344B', '#3A1C24', '#F3C969'] },
      { id: 'langit_pucat', label: 'Langit pucat', warna: ['#F3F8FC', '#7FB3D5', '#2C3E50', '#F5CBA7'] },
      { id: 'zaitun', label: 'Zaitun', warna: ['#F6F5EC', '#8A8C3C', '#33341D', '#D98F4E'] }
    ],  };

  // ------------------------------------------------------------------------
  // KONFIGURASI UMUM
  // ------------------------------------------------------------------------
  const KONFIG = {
    versi_aplikasi: '1.4.0',
    versi_prompt: 'P1.3',
    bawaan_proyek: { target_bab: 12, kata_per_bab: 2000, tingkat_dramatisasi: 3, bahasa: 'id', bobot_sekunder: 0.3 },
    batas_percobaan: 2, // maksimal perbaikan per tahap sebelum MACET
    kritikus: { skor_min: 7, aspek: [
      { id: 'hook', label: 'Daya tarik pembuka (hook) dan dorongan membaca lanjut' },
      { id: 'emosi', label: 'Kekuatan emosi sesuai palet genre' },
      { id: 'logika', label: 'Logika tokoh dan sebab-akibat (termasuk logika uang)' },
      { id: 'konsistensi', label: 'Konsistensi dengan Story Bible dan bab sebelumnya' },
      { id: 'gaya_suara', label: 'Kesesuaian dengan gaya suara byLia' },
      { id: 'dramatisasi', label: 'Kesesuaian dengan tingkat dramatisasi (tidak lebay)' },
      { id: 'cliffhanger', label: 'Kekuatan akhir bab' },
      { id: 'batas_konten', label: 'Kepatuhan batas konten (harus 10)', min: 10 }
    ] },
    kritikus_konsep: { skor_min: 7, aspek: [
      { id: 'hook', label: 'Daya tarik premis dan logline' },
      { id: 'kebaruan', label: 'Kesegaran/kebaruan dibanding judul pembanding dan karya byLia sebelumnya' },
      { id: 'pasar', label: 'Kecocokan dengan pembaca sasaran dan tren' },
      { id: 'simpul_uang', label: 'Kekuatan dan kelogisan simpul uang' },
      { id: 'tokoh', label: 'Kedalaman tokoh (keinginan, kebutuhan, luka, rahasia)' },
      { id: 'janji_pembaca', label: 'Kejelasan janji pembaca' },
      { id: 'batas_konten', label: 'Kepatuhan batas konten (harus 10)', min: 10 }
    ] },
    ukuran_sampul: [
      { id: 'ebook', label: 'Sampul ebook (EPUB/Play Books/lynk) 1600×2560', w: 1600, h: 2560 },
      { id: 'kotak', label: 'Pratinjau toko (kotak) 1600×1600', w: 1600, h: 1600 },
      { id: 'feed', label: 'Kartu feed IG 1080×1350', w: 1080, h: 1350 },
      { id: 'story', label: 'Story/Reels/TikTok 1080×1920', w: 1080, h: 1920 }
    ],
    peran_tokoh: ['protagonis', 'antagonis', 'deuteragonis', 'pendukung', 'mentor', 'figuran_penting'],
    // Pemeriksa kemiripan antarkarya (konsep baru dibanding arsip karya byLia)
    kemiripan: { batas_cerita: 0.2, maks_cameo: 2 },
    // Dunia yang terlalu khusus untuk pembaca umum romance (hanya boleh bila diminta di arah rasa)
    dunia_khusus: ['tambang', 'sawit', 'perkebunan', 'tambak', 'asuransi', 'pekerja migran', 'tki', 'tkw', 'kapal tongkang', 'batu bara', 'smelter', 'penilai'],
    font_sampul: ['Playfair Display', 'DM Serif Display', 'Cormorant Garamond', 'Libre Baskerville', 'Abril Fatface', 'Cinzel', 'Lora', 'Josefin Sans', 'Montserrat', 'Dancing Script']
  };

  const PAKET = { DNA, BAHASA, GENRE, KONFIG, KATALOG };
  if (typeof module !== 'undefined' && module.exports) module.exports = PAKET;
  else root.NOVELA_PAKET = PAKET;
})(typeof window !== 'undefined' ? window : globalThis);
