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
    versi: '1.0',
    pen_name: 'byLia',
    handle: '@littlefindsbylia',
    tautan_toko: 'https://lynk.id/kap29',
    bio: 'byLia menulis cerita keluarga dan kehidupan sehari-hari: tentang uang, pilihan, dan orang-orang yang tetap pulang. Ceritanya tamat sekali duduk dan aman dibaca siapa saja. Temukan juga di @littlefindsbylia.',
    pilar: [
      'Simpul uang yang realistis: setiap cerita punya konflik yang berakar pada uang, keputusan finansial, dan konsekuensinya, digarap dengan logika yang masuk akal (utang, warisan, cicilan, usaha keluarga, nafkah, tabungan, pajak).',
      'Tamat sekali duduk: novela utuh yang bisa dibaca dalam 1–2 jam, dengan akhir yang tuntas.',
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
        'Logika uang harus benar: angka, bunga, cicilan, dan konsekuensi hukum/finansial masuk akal dan konsisten antarbab.',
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
      // Pola regex (huruf kecil). Satu temuan = GAGAL, tidak bisa dikecualikan.
      leksikon: [
        // seksual / sensual (eksplisit & tersirat)
        'seks', 'seksual', 'seksi', 'sensual', 'erotis', 'birahi', 'bergairah', 'gairah(?:nya)?', 'hasrat (?:liar|terpendam|membara)', 'telanjang', 'tanpa busana', 'setengah telanjang', 'bercinta', 'bercumbu', 'mencumbu', 'cumbu(?:an)?',
        'ciuman(?!\\s+(?:di\\s+)?(?:tangan|kening|dahi))', 'berciuman', 'mencium bibir', 'menciumi', 'bibir(?:nya)? (?:menyentuh|bertemu|melumat)', 'melumat', 'mendesah', 'desahan', 'lekuk tubuh', 'tubuh (?:molek|indah(?:nya)?|mungil(?:nya)?)', 'paha(?:nya)?(?!\\s+ayam)', 'pinggul(?:nya)?',
        'malam pertama', 'menghabiskan malam (?:bersama|berdua)', 'tidur bersama', 'satu ranjang', 'di atas ranjang', 'kamar hotel berdua', 'menginap berdua', 'membuka (?:kancing|baju|pakaian)(?:nya)?', 'melepas (?:baju|pakaian)(?:nya)?', 'pelukan hangat (?:sang )?kekasih',
        'memeluk (?:erat )?tubuh(?:nya)?', 'mengecup(?!\\s+(?:kening|dahi|tangan|pipi|ubun))', 'kecupan(?!\\s+(?:di\\s+)?(?:kening|dahi))', 'menggoda (?:dengan|sambil) (?:tatapan|senyum) nakal', 'nakal(?:nya)? menggoda', 'genit',
        // kekerasan fisik / grafis
        'menampar', 'ditampar', 'tamparan', 'memukul(?!\\s+meja)', 'dipukul(?:i)?', 'memukuli', 'menendang', 'ditendang', 'tendangan', 'mencekik', 'dicekik', 'menjambak', 'dijambak', 'ditusuk', 'tusukan', 'menyayat', 'darah (?:mengucur|muncrat|menggenang|segar)', 'bersimbah darah', 'berlumuran darah', 'mayat', 'jenazah membusuk', 'menganiaya', 'dianiaya', 'penganiayaan', 'babak belur', 'lebam',
        // menyakiti diri
        'bunuh diri', 'gantung diri', 'mengakhiri hidup(?:nya)?', 'menyakiti diri', 'urat nadi',
        // zat
        'narkoba', 'sabu', 'ganja', 'mabuk', 'miras', 'minuman keras', 'alkohol', 'bir', 'wine', 'anggur merah', 'vodka', 'teler',
        // kata kasar
        'bangsat', 'bajingan', 'keparat', 'brengsek', 'sialan', 'goblok', 'tolol', 'bego', 'anjing(?:\\s+(?:kamu|lo|lu))', 'setan kau', 'jancuk', 'kampret'
      ]
    }
  };

  // ------------------------------------------------------------------------
  // PAKET BAHASA — Indonesia
  // ------------------------------------------------------------------------
  const BAHASA = {
    id: {
      id: 'id', versi: '1.0', nama: 'Bahasa Indonesia',
      instruksi: [
        'Tulis dalam bahasa Indonesia sesuai PUEBI/KBBI untuk narasi; dialog boleh santai dan tidak baku sesuai karakter.',
        'Dialog memakai tanda kutip ganda dan setiap kutipan dibuka serta ditutup dengan benar.',
        'Jangan memakai istilah bahasa Inggris bila padanan Indonesianya lazim, kecuali dalam dialog tokoh yang memang begitu bicaranya.',
        'Angka dan nominal uang ditulis wajar dalam prosa (contoh: dua juta rupiah, Rp2.000.000 hanya untuk dokumen/nota di dalam cerita).'
      ],
      kata_ganti: { orang_pertama: ['aku', 'saya', 'ku'], narasi_orang_pertama: 'aku' },
      kapital_diizinkan: ['Tuhan', 'Allah', 'Ibu', 'Bapak', 'Bu', 'Pak', 'Mas', 'Mbak', 'Kak', 'Kakak', 'Dik', 'Adik', 'Nak', 'Om', 'Tante', 'Nenek', 'Kakek', 'Mama', 'Papa', 'Ayah', 'Bunda', 'Umi', 'Abah', 'Abi', 'Eyang', 'Mbah', 'Bang', 'Abang', 'Teh', 'Aa', 'Uda', 'Uni', 'Koh', 'Cik', 'Ci',
        'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
        'Indonesia', 'Rp', 'RT', 'RW', 'KTP', 'KK', 'NPWP', 'BPJS', 'ATM', 'WhatsApp', 'WA', 'SMS', 'HP', 'TV', 'PNS', 'SD', 'SMP', 'SMA', 'SMK', 'Lebaran', 'Ramadan', 'Idulfitri', 'Iduladha', 'Natal', 'Imlek', 'Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya', 'Assalamualaikum', 'Waalaikumsalam', 'Alhamdulillah', 'Astagfirullah', 'Bismillah', 'Insyaallah', 'Masyaallah', 'Inna', 'Lillahi', 'Pemda', 'Satpam', 'Bank', 'Notaris', 'Pengadilan', 'Agama', 'Negeri', 'Pak RT', 'OK', 'Oke'],
      // Ejaan tidak baku → GAGAL
      ejaan: [
        { pola: '\\bdi(rumah|sana|sini|situ|mana|atas|bawah|dalam|luar|depan|belakang|samping|antara|sekitar|tengah|dekat|pinggir|ujung)\\b', saran: 'kata depan "di" dipisah (di rumah, di mana, ...)' },
        { pola: '\\bke(mana|sana|sini|situ|rumah|atas|bawah|dalam|luar|depan|belakang)\\b', saran: 'kata depan "ke" dipisah (ke mana, ke sana, ...)' },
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
    id: 'drama_keluarga', versi: '1.0', nama: 'Drama Keluarga',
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
    indra: ['bau dapur dan rumah', 'suara rumah (pintu, televisi, motor di depan)', 'benda kenangan keluarga', 'nota, kuitansi, buku tabungan'],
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
    id: 'romance_realistis', versi: '1.0', nama: 'Romance Realistis',
    deskripsi: 'Kisah cinta yang membumi dan bersih: dua orang dengan beban hidup dan uang masing-masing, hubungan tumbuh lewat kepercayaan dan pilihan. Tanpa sentuhan selain bergandengan tangan.',
    beat: [
      { id: 'dunia_sendiri', label: 'Dunia masing-masing', posisi: [0.0, 0.15], keterangan: 'Kedua tokoh utama dan beban hidupnya.' },
      { id: 'pertemuan', label: 'Pertemuan', posisi: [0.05, 0.2], keterangan: 'Pertemuan yang wajar, bukan kebetulan ajaib.' },
      { id: 'tarik_ulur', label: 'Tarik-ulur', posisi: [0.2, 0.5], keterangan: 'Kedekatan tumbuh, perbedaan nilai/uang terlihat.' },
      { id: 'titik_tengah', label: 'Komitmen kecil / titik tengah', posisi: [0.4, 0.6], keterangan: 'Mereka memilih saling percaya pada satu hal penting.' },
      { id: 'retak', label: 'Retak', posisi: [0.55, 0.8], keterangan: 'Rahasia, keluarga, atau uang memisahkan mereka.' },
      { id: 'pilihan', label: 'Pilihan besar', posisi: [0.7, 0.9], keterangan: 'Salah satu atau keduanya berkorban/berubah.' },
      { id: 'bersatu', label: 'Bersatu atau berpisah dengan damai', posisi: [0.85, 1.0], keterangan: 'Akhir yang tuntas dan memuaskan.' }
    ],
    palet_emosi: ['debar', 'rindu', 'canggung', 'cemburu', 'kecewa', 'harap', 'lega', 'hangat', 'ragu'],
    trope: [
      { id: 'teman_jadi_cinta', label: 'Teman lama menjadi cinta' }, { id: 'beda_kelas', label: 'Beda latar ekonomi' },
      { id: 'kesempatan_kedua', label: 'Kesempatan kedua' }, { id: 'rekan_kerja', label: 'Rekan kerja' },
      { id: 'dijodohkan_keluarga', label: 'Dijodohkan keluarga (tanpa paksaan kejam)' }, { id: 'tetangga_baru', label: 'Tetangga baru' },
      { id: 'jarak_jauh', label: 'Hubungan jarak jauh' }, { id: 'musuh_jadi_cinta', label: 'Saling tidak suka menjadi cinta' }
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
    blurb_rumus: 'Kalimat 1: tokoh A dan bebannya. Kalimat 2: tokoh B dan pertemuan. Kalimat 3: apa yang menghalangi mereka (uang/keluarga/nilai). Kalimat 4: pertanyaan yang menggantung.',
    kata_kunci: ['romance', 'novel romantis bersih', 'kisah cinta', 'novela', 'romance realistis', 'clean romance']
  };

  GENRE.misteri_ringan = {
    id: 'misteri_ringan', versi: '1.0', nama: 'Misteri Ringan',
    deskripsi: 'Teka-teki sehari-hari tanpa kekerasan grafis: uang yang hilang, dokumen palsu, penipuan, rahasia keluarga. Petunjuk adil (fair-play), pembaca bisa menebak.',
    beat: [
      { id: 'kejanggalan', label: 'Kejanggalan', posisi: [0.0, 0.15], keterangan: 'Sesuatu tidak beres: uang hilang, dokumen aneh, orang berbohong.' },
      { id: 'terlibat', label: 'Protagonis terlibat', posisi: [0.05, 0.25], keterangan: 'Alasan pribadi kenapa protagonis harus mencari tahu.' },
      { id: 'penyelidikan', label: 'Penyelidikan', posisi: [0.2, 0.5], keterangan: 'Petunjuk dan tersangka; setiap bab memberi satu petunjuk nyata.' },
      { id: 'pembalikan', label: 'Pembalikan', posisi: [0.4, 0.65], keterangan: 'Dugaan utama ternyata keliru.' },
      { id: 'terpojok', label: 'Terpojok', posisi: [0.6, 0.85], keterangan: 'Protagonis dalam posisi terdesak (dituduh, kehilangan, diancam secara finansial).' },
      { id: 'pengungkapan', label: 'Pengungkapan', posisi: [0.75, 0.95], keterangan: 'Kebenaran terungkap lewat petunjuk yang sudah ditanam.' },
      { id: 'penutup', label: 'Penutup', posisi: [0.85, 1.0], keterangan: 'Konsekuensi dan pemulihan.' }
    ],
    palet_emosi: ['curiga', 'penasaran', 'cemas', 'terkejut', 'lega', 'puas', 'takut (ringan)', 'bimbang'],
    trope: [
      { id: 'uang_hilang', label: 'Uang yang hilang' }, { id: 'dokumen_palsu', label: 'Dokumen/surat palsu' },
      { id: 'penipuan_investasi', label: 'Penipuan investasi' }, { id: 'arisan_bermasalah', label: 'Arisan bermasalah' },
      { id: 'warisan_misterius', label: 'Warisan misterius' }, { id: 'identitas_dipinjam', label: 'Identitas yang dipinjam/dicuri' },
      { id: 'detektif_amatir', label: 'Detektif amatir (tetangga/kerabat)' }, { id: 'ruangan_terkunci', label: 'Teka-teki ruang/benda terkunci' }
    ],
    trope_terlarang: ['pembunuhan yang digambarkan', 'penyiksaan', 'pelaku ternyata orang yang tidak pernah muncul'],
    tempo: { kata_per_bab: [1700, 2400], adegan_per_bab: [2, 4] },
    pov_bawaan: 'orang_pertama', pov_diizinkan: ['orang_pertama', 'orang_ketiga_terbatas'],
    rasio_dialog: [0.25, 0.55],
    indra: ['detail dokumen (stempel, tanda tangan, tanggal)', 'jejak transaksi', 'suara dan kebiasaan orang', 'benda yang berpindah tempat'],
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

  // ------------------------------------------------------------------------
  // KONFIGURASI UMUM
  // ------------------------------------------------------------------------
  const KONFIG = {
    versi_aplikasi: '1.0.0',
    versi_prompt: 'P1.0',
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
      { id: 'kebaruan', label: 'Kesegaran/kebaruan dibanding judul pembanding' },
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
    peran_tokoh: ['protagonis', 'antagonis', 'deuteragonis', 'pendukung', 'mentor', 'figuran_penting']
  };

  const PAKET = { DNA, BAHASA, GENRE, KONFIG };
  if (typeof module !== 'undefined' && module.exports) module.exports = PAKET;
  else root.NOVELA_PAKET = PAKET;
})(typeof window !== 'undefined' ? window : globalThis);
