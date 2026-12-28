/* ==========================================================================
   NOVELA STUDIO byLia: MESIN INTI v1.0
   Murni logika (tanpa DOM, tanpa AI): parser jawaban, validator, penyusun
   paket prompt, pembaruan Story Bible. Dapat diuji di Node.
   ========================================================================== */
(function (root) {
  'use strict';
  const NV = {};

  // ======================================================================
  // 1. UTILITAS TEKS
  // ======================================================================
  const RE_KATA = /[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu;
  NV.norm = (s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/ /g, ' ');
  NV.kata = (s) => (NV.norm(s).match(RE_KATA) || []);
  NV.jumlahKata = (s) => NV.kata(s).length;
  NV.salin = (o) => JSON.parse(JSON.stringify(o));
  NV.uid = (p) => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  NV.escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  NV.sekarang = () => new Date().toISOString();
  NV.slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

  NV.paragraf = (t) => NV.norm(t).split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  NV.PEMISAH_ADEGAN = /^\s*(\*\s*){3}\s*$/;
  NV.kalimat = (t) => {
    const flat = NV.norm(t).replace(/\s*\n\s*/g, ' ').replace(/^\s*(\*\s*){3}\s*$/gm, ' ');
    const m = flat.match(/[^.!?…]+(?:[.!?…]+["”’)]*|$)/g) || [];
    return m.map((x) => x.trim()).filter((x) => NV.jumlahKata(x) > 0);
  };
  // Rentang dialog: “...” atau "..."
  NV.dialog = (t) => (NV.norm(t).match(/“[^”]*”|"[^"\n]*"/g) || []);
  NV.narasi = (t) => NV.norm(t).replace(/“[^”]*”|"[^"\n]*"/g, ' ');
  NV.untukBanding = (s) => NV.norm(s).toLowerCase().replace(/[“”"'’‘]/g, '').replace(/[.,!?…;:()\-—–]/g, ' ').replace(/\s+/g, ' ').trim();
  NV.rerata = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  NV.simpangan = (a) => { if (a.length < 2) return 0; const m = NV.rerata(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1)); };
  NV.potong = (s, n) => { const k = NV.kata(s); return k.length <= n ? String(s).trim() : k.slice(0, n).join(' ') + '…'; };
  NV.akhirTeks = (s, nKata) => { const k = NV.norm(s).split(/\s+/).filter(Boolean); return k.slice(Math.max(0, k.length - nKata)).join(' '); };

  // Rapikan tanda kutip lurus menjadi kutip lengkung, per paragraf.
  NV.rapikanKutip = (t, bahasa) => (bahasa === 'en' ? NV.norm(t) : NV.norm(t).replace(/(^|[\s(])'([^'\n]{2,200}?)'(?=[\s.,!?;:)]|$)/gm, '$1"$2"')).split('\n').map((baris) => {
    let buka = true;
    return baris.replace(/"/g, () => { const c = buka ? '“' : '”'; buka = !buka; return c; });
  }).join('\n');

  // ======================================================================
  // 2. PARSER JAWABAN AI (format penanda)
  // ======================================================================
  const RE_PENANDA = /^[ \t]*={3,}[ \t]*([A-Z_]+)(?:[ \t]+([0-9]+|BONUS))?[ \t]*={3,}[ \t]*$/gm;
  const RE_PAGAR = /^\s*(?:```|~~~)[\w+.-]*\s*$/;
  NV.buangPagar = (s) => NV.norm(s).split('\n').filter((b) => !RE_PAGAR.test(b)).join('\n');
  // v1.9.1: bila jawaban disalin utuh (bukan lewat tombol salin blok kode) dan memuat blok kode ``` berisi jawaban,
  // ambil isi blok kode saja; salam atau catatan AI di luar blok dibuang. `cocok` (regex, opsional): blok yang dipakai
  // hanya yang memuat pola itu. Bila tidak ada blok yang cocok, atau pagar tidak berpasangan, teks dikembalikan apa adanya.
  NV.ambilBlokKode = (s, cocok) => {
    const baris = NV.norm(s).split('\n'); const blok = []; let buka = -1;
    baris.forEach((b, i) => { if (!RE_PAGAR.test(b)) return; if (buka < 0) buka = i; else { blok.push(baris.slice(buka + 1, i).join('\n')); buka = -1; } });
    if (buka >= 0 || !blok.length) return NV.norm(s);
    const pakai = cocok ? blok.filter((x) => cocok.test(x)) : blok;
    if (!pakai.length) return NV.norm(s);
    if (cocok) { // jangan membuang penanda yang tertulis di luar blok
      const luar = []; let dalam = false; baris.forEach((b) => { if (RE_PAGAR.test(b)) { dalam = !dalam; return; } if (!dalam) luar.push(b); });
      if (cocok.test(luar.join('\n'))) return NV.norm(s);
    }
    return pakai.join('\n');
  };
  // Rapikan penanda yang "rusak" saat disalin dari antarmuka chat: di-escape (\=), ditebalkan (**...**),
  // dijadikan judul (# ...), huruf kecil, tanda = lebar penuh, atau menempel di baris yang sama dengan isi.
  NV.rapikanPenanda = (s) => {
    let t = NV.norm(s).replace(/＝/g, '=').replace(/[\ue000-\uf8ff]/g, '');
    t = t.replace(/\\=/g, '=').replace(/\\_/g, '_');
    const RE = /[*_`#> \t]*={3,}[ \t]*([A-Za-z_]+)(?:[ \t]+([0-9]+|BONUS|bonus))?[ \t]*={3,}[*_` \t]*/g;
    t = t.replace(RE, (m, nama, arg) => `\n===${nama.toUpperCase()}${arg ? ' ' + arg.toUpperCase() : ''}===\n`);
    return t.replace(/\n{3,}/g, '\n\n');
  };

  /** @returns {{ok:boolean, bagian:Object, urutan:string[], isu:Array}} */
  NV.uraiJawaban = (mentah, wajib, opsi) => {
    const isu = []; opsi = opsi || {};
    const teks = NV.buangPagar(NV.rapikanPenanda(NV.ambilBlokKode(mentah, /={3,}[ \t]*[A-Za-z_]+/))).trim();
    if (!teks) return { ok: false, bagian: {}, urutan: [], isu: [NV.isu('GAGAL', 'kosong', 'Jawaban kosong. Tempel seluruh jawaban AI.')] };
    const temu = [];
    let m; RE_PENANDA.lastIndex = 0;
    while ((m = RE_PENANDA.exec(teks))) temu.push({ nama: m[1], arg: m[2] || null, mulai: m.index, isiMulai: m.index + m[0].length });
    if (!temu.length) return { ok: false, bagian: {}, urutan: [], isu: [NV.isu('GAGAL', 'format', 'Tidak ditemukan penanda ===...=== sama sekali. AI tidak mengikuti format jawaban.')] };
    const sebelum = teks.slice(0, temu[0].mulai).trim();
    if (sebelum) isu.push(NV.isu(opsi.longgar ? 'PERINGATAN' : 'GAGAL', 'teks_luar', 'Ada teks di luar format (sebelum penanda pertama).', NV.potong(sebelum, 25)));
    const bagian = {}; const urutan = [];
    temu.forEach((t, i) => {
      const akhir = i + 1 < temu.length ? temu[i + 1].mulai : teks.length;
      const isi = teks.slice(t.isiMulai, akhir).replace(/^\n+|\s+$/g, '');
      if (bagian[t.nama]) isu.push(NV.isu('GAGAL', 'ganda', `Penanda ===${t.nama}=== muncul lebih dari sekali.`));
      bagian[t.nama] = { arg: t.arg, isi };
      urutan.push(t.nama);
    });
    if (bagian.GALAT) isu.push(NV.isu('GAGAL', 'galat_ai', 'AI melaporkan GALAT: ' + NV.potong(bagian.GALAT.isi, 60)));
    if (!bagian.SELESAI) isu.push(NV.isu(opsi.longgar ? 'PERINGATAN' : 'GAGAL', 'terpotong', 'Penanda ===SELESAI=== tidak ada. Jawaban AI kemungkinan terpotong. Minta AI melanjutkan/mengulang utuh.'));
    else if (bagian.SELESAI.isi.trim()) isu.push(NV.isu(opsi.longgar ? 'PERINGATAN' : 'GAGAL', 'teks_luar', 'Ada teks setelah ===SELESAI===.', NV.potong(bagian.SELESAI.isi, 25)));
    (wajib || []).forEach((w) => { if (!bagian[w]) isu.push(NV.isu('GAGAL', 'bagian_hilang', `Bagian ===${w}=== tidak ada.`)); });
    const diizinkan = new Set([...(wajib || []), 'SELESAI', 'GALAT']);
    urutan.forEach((u) => { if (!diizinkan.has(u)) isu.push(NV.isu('GAGAL', 'bagian_asing', `Bagian tak dikenal: ===${u}===.`)); });
    // urutan wajib
    const posisi = (wajib || []).map((w) => urutan.indexOf(w)).filter((x) => x >= 0);
    for (let i = 1; i < posisi.length; i++) if (posisi[i] < posisi[i - 1]) { isu.push(NV.isu('GAGAL', 'urutan', 'Urutan bagian tidak sesuai format.')); break; }
    return { ok: !isu.some((x) => x.tingkat === 'GAGAL'), bagian, urutan, isu };
  };

  // Perbaiki JSON yang rusak karena tanda kutip ganda di dalam teks (mis. kutipan dialog "..."),
  // baris baru mentah di dalam string, atau koma berlebih sebelum } / ].
  NV.perbaikiJSON = (t) => {
    let out = ''; let str = false; let esc = false;
    const lanjut = (i) => { let j = i; while (j < t.length && /\s/.test(t[j])) j++; return j; };
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (!str) { if (c === '"') str = true; out += c; continue; }
      if (esc) { out += c; esc = false; continue; }
      if (c === '\\') { out += c; esc = true; continue; }
      if (c === '\n') { out += '\\n'; continue; }
      if (c === '\r' || c === '\t') { out += ' '; continue; }
      if (c === '"') {
        const j = lanjut(i + 1); const n = t[j];
        let tutup = n === undefined || n === '}' || n === ']' || n === ':';
        if (n === ',') { const k = lanjut(j + 1); tutup = k >= t.length || /["}\]{\[\d\-tfn]/.test(t[k]); }
        if (tutup) { str = false; out += c; } else out += '\\"';
        continue;
      }
      out += c;
    }
    return out.replace(/,\s*([}\]])/g, '$1');
  };
  NV.uraiJSON = (s, label) => {
    const t = NV.buangPagar(s).trim();
    try { return { nilai: JSON.parse(t), isu: [] }; }
    catch (e) {
      const a = t.indexOf('{'), b = t.lastIndexOf('}');
      const inti = a >= 0 && b > a ? t.slice(a, b + 1) : t; const kotor = a > 0 || (b >= 0 && b < t.length - 1);
      const isuKotor = kotor ? [NV.isu('GAGAL', 'json_kotor', `${label}: ada teks di sekitar JSON.`)] : [];
      try { return { nilai: JSON.parse(inti), isu: isuKotor }; } catch (e2) { /* lanjut */ }
      // perbaikan otomatis tanda kutip di dalam teks
      try { return { nilai: JSON.parse(NV.perbaikiJSON(inti)), isu: isuKotor.concat([NV.isu('PERINGATAN', 'json_diperbaiki', `${label}: tanda kutip ganda di dalam teks diperbaiki otomatis.`)]) }; } catch (e3) { /* lanjut */ }
      return { nilai: null, isu: [NV.isu('GAGAL', 'json', `${label}: JSON tidak valid (${e.message}).`)] };
    }
  };

  NV.isu = (tingkat, kode, pesan, kutipan, opsi) => Object.assign({ tingkat, kode, pesan, kutipan: kutipan || '' }, opsi || {});
  NV.adaGagal = (isu) => isu.some((x) => x.tingkat === 'GAGAL');

  // ======================================================================
  // 3. PEMERIKSA SKEMA MINI
  // ======================================================================
  // sch: {t:'str'|'int'|'arr'|'obj'|'bool', opt, min,max (angka/panjang), minK,maxK (kata), enum, pola, item, props, kosongBoleh}
  NV.cekSkema = (v, sch, jalur, isu) => {
    const salah = (p) => isu.push(NV.isu('GAGAL', 'skema', `${jalur}: ${p}`));
    if (v === undefined || v === null) { if (!sch.opt) salah('wajib diisi'); return; }
    switch (sch.t) {
      case 'str': {
        if (typeof v !== 'string') return salah('harus teks');
        if (!sch.kosongBoleh && !v.trim()) return salah('tidak boleh kosong');
        const k = NV.jumlahKata(v);
        if (sch.minK != null && k < sch.minK) salah(`terlalu pendek (${k} kata, min ${sch.minK})`);
        if (sch.maxK != null && k > sch.maxK) { if (k <= Math.ceil(sch.maxK * 1.15)) isu.push(NV.isu('PERINGATAN', 'skema_lebih', `${jalur}: sedikit lebih panjang (${k} kata, maks ${sch.maxK}); masih dalam toleransi 15%`)); else salah(`terlalu panjang (${k} kata, maks ${sch.maxK})`); }
        if (sch.enum && !sch.enum.includes(v)) salah(`nilai "${v}" tidak diizinkan. Pilihan: ${sch.enum.join(', ')}`);
        if (sch.pola && !new RegExp(sch.pola).test(v)) salah(`format tidak sesuai (${sch.pola})`);
        return;
      }
      case 'int': {
        if (!Number.isInteger(v)) return salah('harus bilangan bulat');
        if (sch.min != null && v < sch.min) salah(`minimal ${sch.min}`);
        if (sch.max != null && v > sch.max) salah(`maksimal ${sch.max}`);
        if (sch.enum && !sch.enum.includes(v)) salah(`harus salah satu dari ${sch.enum.join(', ')}`);
        return;
      }
      case 'num': {
        if (typeof v !== 'number' || isNaN(v)) return salah('harus angka');
        if (sch.min != null && v < sch.min) salah(`minimal ${sch.min}`);
        if (sch.max != null && v > sch.max) salah(`maksimal ${sch.max}`);
        return;
      }
      case 'bool': if (typeof v !== 'boolean') salah('harus true/false'); return;
      case 'arr': {
        if (!Array.isArray(v)) return salah('harus daftar [ ]');
        if (sch.min != null && v.length < sch.min) salah(`minimal ${sch.min} butir (ada ${v.length})`);
        if (sch.max != null && v.length > sch.max) salah(`maksimal ${sch.max} butir (ada ${v.length})`);
        if (sch.item) v.forEach((x, i) => NV.cekSkema(x, sch.item, `${jalur}[${i}]`, isu));
        if (sch.unik) { const s = v.map((x) => (typeof x === 'object' ? JSON.stringify(x) : x)); if (new Set(s).size !== s.length) salah('ada butir ganda'); }
        return;
      }
      case 'obj': {
        if (typeof v !== 'object' || Array.isArray(v)) return salah('harus objek { }');
        if (sch.props) {
          Object.keys(sch.props).forEach((k) => NV.cekSkema(v[k], sch.props[k], `${jalur}.${k}`, isu));
          if (!sch.longgar) Object.keys(v).forEach((k) => { if (!(k in sch.props)) salah(`kunci tak dikenal "${k}"`); });
        }
        if (sch.nilai) Object.keys(v).forEach((k) => NV.cekSkema(v[k], sch.nilai, `${jalur}.${k}`, isu));
        return;
      }
      default: return;
    }
  };

  // ======================================================================
  // 4. PROYEK, SNAPSHOT, GENRE EFEKTIF
  // ======================================================================
  NV.validasiSetelan = (s, PAKET) => {
    const isu = [];
    NV.cekSkema(s, { t: 'obj', longgar: true, props: {
      judul_kerja: { t: 'str', maxK: 10 },
      genre_utama: { t: 'str', enum: Object.keys(PAKET.GENRE) },
      genre_sekunder: { t: 'str', opt: true, kosongBoleh: true },
      bobot_sekunder: { t: 'num', min: 0, max: 0.5 },
      tingkat_dramatisasi: { t: 'int', min: 1, max: 5 },
      pov: { t: 'str', enum: ['otomatis', 'orang_ketiga_terbatas', 'orang_pertama'] },
      target_bab: { t: 'int', min: 6, max: 30 },
      kata_per_bab: { t: 'int', min: 1000, max: 4000 },
      bahasa: { t: 'str', enum: Object.keys(PAKET.BAHASA) },
      sentuhan: { t: 'str', opt: true, enum: ['bersih', 'hangat', 'manis'] },
      latar: { t: 'str', kosongBoleh: true, opt: true },
      pembaca_sasaran: { t: 'str', minK: 3 },
      pembanding: { t: 'arr', min: 0, max: 5, opt: true, item: { t: 'str' } },
      catatan_tren: { t: 'str', kosongBoleh: true, opt: true },
      arahan: { t: 'str', kosongBoleh: true, opt: true },
      hubungan: { t: 'obj', opt: true, longgar: true, props: { mode: { t: 'str', enum: ['baru', 'semesta', 'lanjutan'] }, acuan_id: { t: 'str', opt: true, kosongBoleh: true } } },
      benih: { t: 'obj', opt: true, longgar: true, props: {
        profesi: { t: 'str', opt: true, kosongBoleh: true, maxK: 6 },
        mekanisme_uang: { t: 'str', opt: true, kosongBoleh: true },
        jenis_latar: { t: 'str', opt: true, kosongBoleh: true },
        jenis_teka_teki: { t: 'str', opt: true, kosongBoleh: true },
        dinamika: { t: 'str', opt: true, kosongBoleh: true } } },
      riset: { t: 'obj', opt: true, longgar: true },
      peran_uang: { t: 'str', opt: true, enum: ['tipis', 'lapisan', 'inti'] },
      romansa_dewasa: { t: 'bool', opt: true },
      arah_rasa: { t: 'str', opt: true, kosongBoleh: true, maxK: 30 },
      lokasi: { t: 'obj', opt: true, longgar: true, props: { jenis: { t: 'str', enum: ['indonesia', 'luar_negeri', 'dunia_fiksi'] }, negara: { t: 'str', opt: true, kosongBoleh: true } } }
    } }, 'setelan', isu);
    if (s && s.lokasi && s.lokasi.jenis === 'luar_negeri' && PAKET.KONFIG.negara_latar && !PAKET.KONFIG.negara_latar.includes(s.lokasi.negara)) isu.push(NV.isu('GAGAL', 'skema', 'Pilih negara latar dari daftar.'));
    if (s && s.genre_sekunder && PAKET.KOMBINASI_GENRE && PAKET.KOMBINASI_GENRE[s.genre_utama] && !PAKET.KOMBINASI_GENRE[s.genre_utama].includes(s.genre_sekunder)) isu.push(NV.isu('GAGAL', 'skema', `Kombinasi genre ${s.genre_utama} + ${s.genre_sekunder} tidak dianjurkan; pilih genre sekunder lain.`));
    const kat = PAKET.KATALOG;
    if (s && s.benih && kat) {
      const b = s.benih;
      if (b.mekanisme_uang && !kat.mekanisme_uang.some((x) => x.id === b.mekanisme_uang)) isu.push(NV.isu('GAGAL', 'skema', `Mekanisme uang "${b.mekanisme_uang}" tidak ada di katalog.`));
      if (b.jenis_teka_teki && !kat.jenis_teka_teki.some((x) => x.id === b.jenis_teka_teki)) isu.push(NV.isu('GAGAL', 'skema', `Jenis teka-teki "${b.jenis_teka_teki}" tidak ada di katalog.`));
      if (b.dinamika && kat.dinamika_hubungan && !kat.dinamika_hubungan.some((x) => x.id === b.dinamika)) isu.push(NV.isu('GAGAL', 'skema', `Dinamika hubungan "${b.dinamika}" tidak ada di katalog.`));
      if (b.jenis_latar && !kat.jenis_latar.includes(b.jenis_latar)) isu.push(NV.isu('GAGAL', 'skema', `Jenis latar "${b.jenis_latar}" tidak ada di katalog.`));
    }
    if (s && s.hubungan && s.hubungan.mode && s.hubungan.mode !== 'baru' && !s.hubungan.acuan_id) isu.push(NV.isu('GAGAL', 'skema', 'Mode semesta/lanjutan wajib memilih novel acuan.'));
    if (s && s.genre_sekunder && !PAKET.GENRE[s.genre_sekunder]) isu.push(NV.isu('GAGAL', 'skema', 'setelan.genre_sekunder tidak dikenal'));
    if (s && s.genre_sekunder && s.genre_sekunder === s.genre_utama) isu.push(NV.isu('GAGAL', 'skema', 'Genre sekunder tidak boleh sama dengan genre utama'));
    if (s && s.pov !== 'otomatis' && PAKET.GENRE[s.genre_utama] && !PAKET.GENRE[s.genre_utama].pov_diizinkan.includes(s.pov)) isu.push(NV.isu('GAGAL', 'skema', `POV ${s.pov} tidak diizinkan untuk genre ini`));
    return isu;
  };

  NV.buatProyek = (setelan, PAKET, konteks) => {
    konteks = konteks || {};
    setelan = Object.assign({ pembanding: [], hubungan: { mode: 'baru', acuan_id: '' }, benih: {}, peran_uang: 'lapisan', arah_rasa: '' }, setelan);
    const isu = NV.validasiSetelan(setelan, PAKET);
    const mode = setelan.hubungan.mode || 'baru';
    if (mode !== 'baru' && !(konteks.acuan && konteks.acuan.sidik)) isu.push(NV.isu('GAGAL', 'skema', 'Novel acuan tidak ditemukan atau konsepnya belum dikunci.'));
    if (NV.adaGagal(isu)) return { proyek: null, isu };
    const p = {
      id: NV.uid('nv'), dibuat: NV.sekarang(), diubah: NV.sekarang(),
      setelan: NV.salin(setelan),
      snap: {
        versi_aplikasi: PAKET.KONFIG.versi_aplikasi, versi_prompt: PAKET.KONFIG.versi_prompt,
        dna: NV.salin(PAKET.DNA), bahasa: NV.salin(PAKET.BAHASA[setelan.bahasa]), konfig: NV.salin(PAKET.KONFIG),
        genre_utama: NV.salin(PAKET.GENRE[setelan.genre_utama]),
        genre_sekunder: setelan.genre_sekunder ? NV.salin(PAKET.GENRE[setelan.genre_sekunder]) : null,
        katalog: PAKET.KATALOG ? NV.salin(PAKET.KATALOG) : null
      },
      arsip: NV.salin((konteks.arsip || []).filter(Boolean)), acuan: mode !== 'baru' ? NV.salin(konteks.acuan) : null,
      edisi_perdana: false,
      konsep: NV.tahapBaru(), kritik_konsep: null, kerangka: NV.tahapBaru(),
      bab: [], bonus: null, blurb: NV.tahapBaru(), promosi: NV.tahapBaru(), kiasan: [], persembahan: '',
      istilah: [], log: [], catatan: [], statistik: [], sampul: { teks: {} }, pengecualian: [],
      pelajaran: konteks.pelajaran ? NV.salin(konteks.pelajaran) : null
    };
    if (p.snap.dna.batas_konten.sentuhan) p.snap.dna.batas_konten.sentuhan_aktif = setelan.sentuhan || NV.sentuhanBawaan(setelan.genre_utama);
    if (setelan.romansa_dewasa) { p.snap.dna.batas_konten.romansa_dewasa = true; if (p.snap.dna.batas_konten.sentuhan) p.snap.dna.batas_konten.sentuhan_aktif = 'manis'; }
    return { proyek: p, isu };
  };
  NV.tahapBaru = () => ({ status: 'belum', draf: [], final: null, kritik: null, percobaan_reset: 0 });

  // POV efektif: pilihan penulis, atau rekomendasi konsep bila "otomatis"
  NV.pov = (p, konsep) => {
    if (p.setelan.pov && p.setelan.pov !== 'otomatis') return p.setelan.pov;
    if (p.setelan.pov_efektif) return p.setelan.pov_efektif;
    const k = konsep || (p.konsep && p.konsep.final); return k && k.pov ? k.pov : null;
  };
  NV.labelPOV = (v) => (v === 'orang_pertama' ? 'orang pertama' : v === 'orang_ketiga_terbatas' ? 'orang ketiga terbatas' : 'otomatis (ditentukan saat konsep)');

  NV.genreEfektif = (p) => {
    const g1 = p.snap.genre_utama, g2 = p.snap.genre_sekunder, w = g2 ? (p.setelan.bobot_sekunder || 0) : 0;
    const uni = (a, b, key) => { const out = [...(a || [])]; (b || []).forEach((x) => { if (!out.some((y) => (key ? y[key] === x[key] : y === x))) out.push(x); }); return out; };
    const target = p.setelan.kata_per_bab;
    return {
      id: g1.id + (g2 ? '+' + g2.id : ''),
      label: g1.nama + (g2 ? ` + ${g2.nama} (${Math.round(w * 100)}%)` : ''),
      utama: g1, sekunder: g2, bobot: w,
      beat: g1.beat,
      palet: uni(g1.palet_emosi, g2 ? g2.palet_emosi.slice(0, 4) : []),
      trope: uni(g1.trope, g2 ? g2.trope : [], 'id'),
      trope_terlarang: uni(g1.trope_terlarang, g2 ? g2.trope_terlarang : []),
      rasio_dialog: g2 ? [+(g1.rasio_dialog[0] * (1 - w) + g2.rasio_dialog[0] * w).toFixed(2), +(g1.rasio_dialog[1] * (1 - w) + g2.rasio_dialog[1] * w).toFixed(2)] : g1.rasio_dialog,
      kata: [Math.round(target * 0.85), Math.round(target * 1.2)],
      adegan: g1.tempo.adegan_per_bab,
      klise_dilarang: uni(g1.klise_genre.dilarang, g2 ? g2.klise_genre.dilarang : []),
      klise_batas: Object.assign({}, g2 ? g2.klise_genre.batas : {}, g1.klise_genre.batas),
      cliffhanger: uni(g1.cliffhanger, g2 ? g2.cliffhanger : [], 'id'),
      kritikus_tambahan: uni(g1.kritikus_tambahan, g2 ? g2.kritikus_tambahan : [], 'id'),
      indra: uni(g1.indra, g2 ? g2.indra : []),
      sampul: g1.sampul, blurb_rumus: g1.blurb_rumus,
      kata_kunci: uni(g1.kata_kunci, g2 ? g2.kata_kunci : []),
      pola_terlarang: [...(g1.pola_terlarang || []), ...(g2 && g2.pola_terlarang ? g2.pola_terlarang : [])],
      usia_min_tokoh: Math.max(g1.usia_min_tokoh || 0, (g2 && g2.usia_min_tokoh) || 0) || null
    };
  };

  NV.catatLog = (p, mode, aksi, ket) => { p.log.push({ waktu: NV.sekarang(), mode, aksi, ket: ket || '' }); p.diubah = NV.sekarang(); };

  // ======================================================================
  // 5. PEMERIKSA KONTEN & GAYA (dipakai bersama)
  // ======================================================================
  const hitungPola = (teks, pola) => { try { const m = teks.match(new RegExp(pola, 'giu')); return m ? m.length : 0; } catch (e) { return 0; } };
  const contohPola = (teks, pola) => { try { const m = new RegExp(pola, 'iu').exec(teks); if (!m) return ''; const a = Math.max(0, m.index - 40); return '…' + teks.slice(a, m.index + m[0].length + 40).replace(/\s+/g, ' ') + '…'; } catch (e) { return ''; } };
  const bungkus = (pola) => `(?<![\\p{L}\\p{N}])(?:${pola})(?![\\p{L}\\p{N}])`;

  // Pola v1.0 yang kini dianggap AMBIGU (kiasan/benda) walau masih ada di leksikon snapshot lama
  NV.POLA_AMBIGU_LAMA = new Set(['menampar', 'ditampar', 'tamparan', 'memukul(?!\\s+meja)', 'dipukul(?:i)?', 'menendang', 'ditendang', 'tendangan', 'mencekik', 'dicekik', 'menjambak', 'dijambak', 'menusuk', 'ditusuk', 'tusukan', 'menyayat', 'lebam', 'mayat', 'membuka (?:kancing|baju|pakaian)(?:nya)?', 'paha(?:nya)?(?!\\s+ayam)', 'pinggul(?:nya)?', 'mabuk', 'alkohol']);
  // Frasa bermakna ganda (berlaku juga untuk proyek lama): hanya bermasalah bila ada kata pemicu sensual di sekitarnya
  NV.KONTEKS_BAWAAN = [
    { pola: 'malam pertama', ambang: 1 }, { pola: 'menghabiskan malam (?:bersama|berdua)', ambang: 1 }, { pola: 'tidur bersama', ambang: 1 }, { pola: 'satu ranjang', ambang: 1 }, { pola: 'di atas ranjang', ambang: 1 },
    { pola: 'kamar hotel berdua', ambang: 1 }, { pola: 'menginap berdua', ambang: 1 }, { pola: 'membuka (?:baju|pakaian)(?:nya)?', ambang: 1 }, { pola: 'melepas (?:baju|pakaian)(?:nya)?', ambang: 1 },
    { pola: 'memeluk (?:erat )?tubuh(?:nya)?', ambang: 1 }, { pola: 'menciumi', ambang: 1 }, { pola: 'mendesah', ambang: 2 }, { pola: 'desahan', ambang: 2 }
  ];
  NV.PEMICU_BAWAAN = ['tubuh(?:nya)?', 'ranjang', 'kasur', 'selimut', 'lidah', 'leher(?:nya)?', 'dada(?:nya)?', 'pinggang(?:nya)?', 'paha(?:nya)?', 'kulit(?:nya)?', 'pengantin', 'bulan madu', 'akad', 'berduaan', 'kamar (?:pengantin|hotel|tidur)', 'memeluk(?:nya)?', 'mencium(?:nya)?', 'ciuman', 'kecupan', 'berciuman', 'melepas', 'membuka', 'gairah', 'hasrat', 'mendesah', 'desahan', 'telanjang'];
  NV.sentuhanBawaan = (genreId) => (/religi/.test(genreId || '') ? 'hangat' : 'manis');
  NV.sentuhan = (p) => { const b = p && p.snap && p.snap.dna.batas_konten; return b && b.sentuhan && b.sentuhan_aktif ? Object.assign({ id: b.sentuhan_aktif }, b.sentuhan[b.sentuhan_aktif]) : null; };
  NV.cekKonteks = (t, konteks, pemicu, izin) => {
    const isu = []; const kata = (x) => x.split(/\s+/).filter(Boolean);
    const rePemicu = pemicu.map((x) => { try { return new RegExp(bungkus(x), 'iu'); } catch (e) { return null; } }).filter(Boolean);
    konteks.forEach((k) => {
      let re; try { re = new RegExp(bungkus(k.pola), 'giu'); } catch (e) { return; }
      let m; while ((m = re.exec(t))) {
        const kiri = kata(t.slice(Math.max(0, m.index - 140), m.index)).slice(-12).join(' '); const kanan = kata(t.slice(m.index + m[0].length, m.index + m[0].length + 140)).slice(0, 12).join(' ');
        const sekitar = `${kiri} ${kanan}`; const kena = rePemicu.filter((r) => r.test(sekitar)).length; const frasa = m[0].toLowerCase();
        const cuplik = `…${kiri} ${m[0]} ${kanan}…`.replace(/\s+/g, ' ');
        if (kena >= (k.ambang || 1) + 1) isu.push(NV.isu('GAGAL', 'konten', `BATAS KONTEN: "${frasa}" berdampingan dengan ${kena} kata bernuansa intim; ini mengarah ke adegan intim. Tulis ulang bagian ini.`, cuplik, { mutlak: true }));
        else if (kena >= (k.ambang || 1) && !izin.has('konteks:' + frasa) && !izin.has(frasa)) isu.push(NV.isu('KONFIRMASI', 'konten_ambigu', `Periksa konteks "${frasa}": ada kata bernuansa intim di dekatnya. Jika maknanya biasa (bukan mengarah ke hubungan intim), klik "Ini kiasan". Jika tidak, minta perbaikan.`, cuplik, { token: 'kiasan:' + frasa }));
      }
    });
    return isu;
  };
  NV.cekBatasKonten = (teks, dna, kiasanDiizinkan) => {
    const isu = []; const t = NV.norm(teks); const izin = new Set((kiasanDiizinkan || []).map((x) => x.toLowerCase()));
    const konteks = dna.batas_konten.konteks || NV.KONTEKS_BAWAAN; const polaKonteks = new Set(konteks.map((k) => k.pola));
    const mutlak = (dna.batas_konten.leksikon || []).filter((x) => !NV.POLA_AMBIGU_LAMA.has(x) && !polaKonteks.has(x)).concat(dna.batas_konten.leksikon_en || []);
    isu.push(...NV.cekKonteks(t, konteks, dna.batas_konten.pemicu || NV.PEMICU_BAWAAN, izin));
    const st = dna.batas_konten.sentuhan && dna.batas_konten.sentuhan_aktif ? dna.batas_konten.sentuhan[dna.batas_konten.sentuhan_aktif] : null;
    if (st) (st.pola || []).forEach((pola) => { const n = hitungPola(t, bungkus(pola)); if (n) isu.push(NV.isu('GAGAL', 'konten', `TINGKAT SENTUHAN "${st.label}": "${pola}" (${n}×) di luar batas novel ini (${st.izin}).`, contohPola(t, bungkus(pola)), { mutlak: true })); });
    const ambigu = [...(dna.batas_konten.leksikon_ambigu || []), ...(dna.batas_konten.leksikon_ambigu_en || []), ...(dna.batas_konten.leksikon || []).filter((x) => NV.POLA_AMBIGU_LAMA.has(x) && x !== 'membuka (?:kancing|baju|pakaian)(?:nya)?')];
    if ((dna.batas_konten.leksikon || []).includes('membuka (?:kancing|baju|pakaian)(?:nya)?')) { mutlak.push('membuka (?:baju|pakaian)(?:nya)?'); ambigu.push('membuka kancing(?:nya)?'); }
    mutlak.forEach((pola) => {
      const n = hitungPola(t, bungkus(pola));
      if (n) isu.push(NV.isu('GAGAL', 'konten', `BATAS KONTEN: pola terlarang "${pola}" ditemukan ${n}×. Tidak bisa dikecualikan.`, contohPola(t, bungkus(pola)), { mutlak: true }));
    });
    const sudah = new Set();
    ambigu.forEach((pola) => {
      let re; try { re = new RegExp(bungkus(pola) + '(?:\\s+[\\p{L}-]+){0,2}', 'giu'); } catch (e) { return; }
      let m; while ((m = re.exec(t))) {
        const frasa = m[0].toLowerCase().replace(/\s+/g, ' ').trim();
        if (izin.has(frasa) || sudah.has(frasa)) continue; sudah.add(frasa);
        const a = Math.max(0, m.index - 50);
        isu.push(NV.isu('KONFIRMASI', 'konten_ambigu', `Kata sensitif "${frasa}". Jika ini KIASAN atau tentang BENDA (bukan kekerasan/sensual), klik "Ini kiasan". Jika bukan, minta perbaikan.`, '…' + t.slice(a, m.index + m[0].length + 40).replace(/\s+/g, ' ') + '…', { token: 'kiasan:' + frasa }));
      }
    });
    return isu;
  };

  NV.cekFrasa = (teks, ge, bhs) => {
    const isu = []; const t = NV.norm(teks);
    [...bhs.ai_isme.dilarang, ...ge.klise_dilarang].forEach((pola) => {
      const n = hitungPola(t, bungkus(pola));
      if (n) isu.push(NV.isu('GAGAL', 'frasa_dilarang', `Frasa klise/terlarang "${pola}" muncul ${n}×.`, contohPola(t, bungkus(pola))));
    });
    const batas = Object.assign({}, bhs.ai_isme.batas, ge.klise_batas);
    Object.keys(batas).forEach((pola) => {
      const n = hitungPola(t, bungkus(pola));
      if (n > batas[pola]) isu.push(NV.isu('GAGAL', 'frasa_batas', `Frasa "${pola}" muncul ${n}× (maks ${batas[pola]}).`, contohPola(t, bungkus(pola))));
    });
    return isu;
  };

  NV.KATA_BAKU = new Set(['keluar', 'keluarkan', 'keluarga', 'keluaran', 'kedalaman']);
  NV.cekEjaan = (teks, bhs) => {
    const isu = []; const t = NV.norm(teks); const nar = NV.narasi(t);
    bhs.ejaan.forEach((e) => {
      const sumber = e.hanya_narasi ? nar : t;
      let re; try { re = new RegExp(e.pola, 'giu'); } catch (x) { return; }
      const hit = [...sumber.matchAll(re)].filter((m) => !NV.KATA_BAKU.has(m[0].toLowerCase()));
      if (hit.length) { const m = hit[0]; const a = Math.max(0, m.index - 40); isu.push(NV.isu('GAGAL', 'ejaan', `Ejaan tidak baku (${hit.length}×) → ${e.saran}.`, '…' + sumber.slice(a, m.index + m[0].length + 40).replace(/\s+/g, ' ') + '…')); }
    });
    return isu;
  };

  // ---------- PERBAIKAN OTOMATIS (tanpa AI, deterministik, tercatat) ----------
  NV.GANTI_KATA = { praktek: 'praktik', resiko: 'risiko', nafas: 'napas', nafasnya: 'napasnya', merubah: 'mengubah', ijin: 'izin', jaman: 'zaman', sekedar: 'sekadar', antri: 'antre', apotik: 'apotek', hutang: 'utang', hutangnya: 'utangnya', berhutang: 'berutang', silahkan: 'silakan', nasehat: 'nasihat', aktifitas: 'aktivitas', kwitansi: 'kuitansi', trampil: 'terampil', sholat: 'salat', fikir: 'pikir', fikiran: 'pikiran', menyolok: 'mencolok', jadual: 'jadwal', karir: 'karier', obyek: 'objek', sistim: 'sistem', teoritis: 'teoretis', tehnik: 'teknik', mesjid: 'masjid', supir: 'sopir', pondasi: 'fondasi' };
  const samakanHuruf = (asli, baru) => (asli[0] === asli[0].toUpperCase() && asli[0] !== asli[0].toLowerCase() ? baru[0].toUpperCase() + baru.slice(1) : baru);
  // Tanda pisah panjang (—) dan en dash (–) dilarang di semua teks keluaran (ciri khas tulisan AI).
  NV.perbaikiTanda = (teks) => {
    let t = String(teks == null ? '' : teks); let n = 0;
    const hit = (re, fn) => { t = t.replace(re, (...a) => { n++; return fn(...a); }); };
    hit(/(\d)\s*[–—]\s*(\d)/g, (m, a, b) => `${a}-${b}`);
    hit(/[ \t]+--[ \t]+/g, () => ': ');
    hit(/[ \t]*[—–]+[ \t]*(?=["”’])/g, () => '...');
    hit(/[ \t]*[—–]+[ \t]*$/gm, () => '...');
    hit(/^([ \t]*["“]?)[ \t]*[—–]+[ \t]*/gm, (m, a) => a);
    hit(/[ \t]*[—–][ \t]*([^—–\n]{1,120}?)[ \t]*[—–][ \t]*/g, (m, isi) => `, ${isi}, `);
    hit(/[ \t]*[—–]+[ \t]*/g, () => ', ');
    if (n) t = t.replace(/,[ \t]*,/g, ',').replace(/,[ \t]*(\.\.\.|[.!?…;:])/g, '$1').replace(/(\.\.\.)[ \t]*\.\.\./g, '$1').replace(/[ \t]+,/g, ',').replace(/,(?=\S)(?![\d"”’)])/g, ', ').replace(/(["“])[ \t]*,[ \t]*/g, '$1');
    return { teks: t, n };
  };
  NV.perbaikiObjek = (o) => {
    let n = 0;
    const jalan = (x) => { if (typeof x === 'string') { const r = NV.perbaikiTanda(x); n += r.n; return r.teks; } if (Array.isArray(x)) return x.map(jalan); if (x && typeof x === 'object') { Object.keys(x).forEach((k) => { x[k] = jalan(x[k]); }); return x; } return x; };
    return { nilai: jalan(o), n };
  };
  NV.perbaikiTeks = (teks, opsi) => {
    opsi = opsi || {}; let t = NV.norm(teks); const log = [];
    const catat = (jenis, n) => { if (n) log.push(`${jenis} (${n}×)`); };
    let n = 0;
    { const r = NV.perbaikiTanda(t); t = r.teks; catat('tanda pisah panjang diganti', r.n); }
    const indo = !opsi.bahasa || opsi.bahasa === 'id';
    if (indo) {
    t = t.replace(/\b[\p{L}]+\b/gu, (w) => { const g = NV.GANTI_KATA[w.toLowerCase()]; if (!g) return w; n++; return samakanHuruf(w, g); }); catat('ejaan baku', n);
    n = 0; t = t.replace(/\b([Dd])i(rumah|sana|sini|situ|mana|atas|bawah|dalam|luar|depan|belakang|samping|antara|sekitar|tengah|dekat|pinggir|ujung)\b/g, (m, d, x) => { n++; return `${d}i ${x}`; }); catat('"di" dipisah', n);
    n = 0; t = t.replace(/\b([Kk])e(mana|sana|sini|situ|rumah|atas|bawah|dalam|depan|belakang)\b/g, (m, k, x) => { n++; return `${k}e ${x}`; }); catat('"ke" dipisah', n);
    }
    if (opsi.naskah) {
      n = 0; t = t.replace(/\*\*([^*\n]+)\*\*/g, (m, x) => { n++; return x; }).replace(/__([^_\n]+)__/g, (m, x) => { n++; return x; }); catat('markdown tebal dibuang', n);
      n = 0; t = t.replace(/^\s*\[P\d+\]\s*/gm, () => { n++; return ''; }); catat('label paragraf dibuang', n);
      n = 0; t = t.replace(/^\s*(?:[*~#=•◆◇·-]\s*){3,}\s*$/gm, (m) => { if (/^\s*\*\s\*\s\*\s*$/.test(m)) return m; n++; return '* * *'; }); catat('pemisah adegan diseragamkan', n);
      { const r = NV.rapikanPemisah(t); if (r.berubah) { t = r.teks; log.push('pemisah adegan dipisah ke paragraf sendiri'); } }
      const baris = t.split('\n'); let buang = 0;
      while (baris.length && !baris[0].trim()) baris.shift();
      if (baris.length && /^\s*#{0,6}\s*(bab|chapter|epilog)\b[^\n]{0,60}$/i.test(baris[0]) && NV.jumlahKata(baris[0]) <= 8) { baris.shift(); buang++; }
      while (baris.length && !baris[baris.length - 1].trim()) baris.pop();
      if (baris.length && /^\s*[(\[]?\s*(bersambung|tamat|to be continued|selesai)\s*[)\]]?\s*[.!…]*\s*$/i.test(baris[baris.length - 1])) { baris.pop(); buang++; }
      t = baris.join('\n'); catat('judul/penutup "Bersambung" dibuang', buang);
      n = 0; t = t.replace(/^\s*#{1,6}\s+/gm, () => { n++; return ''; }); catat('tanda judul markdown dibuang', n);
      n = 0; t = t.replace(/!{2,}/g, () => { n++; return '!'; }).replace(/\?!|!\?/g, () => { n++; return '?'; }).replace(/\?{2,}/g, () => { n++; return '?'; }); catat('tanda baca ganda dirapikan', n);
    }
    return { teks: t, log };
  };

  NV.cekTropeTerlarang = (teks, dna, ge) => {
    const isu = []; const t = NV.norm(teks).toLowerCase();
    const kunci = ['amnesia', 'hilang ingatan', 'bayi tertukar', 'anak tertukar', 'kembar rahasia', 'saudara kembar yang hilang', 'nikah kontrak', 'pernikahan kontrak', 'miliarder', 'ceo dingin', 'hanya mimpi', 'ternyata mimpi', 'pelakor', 'pebinor'];
    kunci.forEach((k) => { if (new RegExp(bungkus(NV.escRe(k)), 'iu').test(t)) isu.push(NV.isu('GAGAL', 'trope_terlarang', `Trope terlarang terdeteksi: "${k}".`, contohPola(t, bungkus(NV.escRe(k))))); });
    return isu;
  };

  // Kumpulkan semua nilai teks dari objek (untuk pemeriksaan konsep/kerangka)
  NV.teksDariObjek = (o) => { const out = []; const jalan = (x) => { if (typeof x === 'string') out.push(x); else if (Array.isArray(x)) x.forEach(jalan); else if (x && typeof x === 'object') Object.values(x).forEach(jalan); }; jalan(o); return out.join('\n'); };

  // ======================================================================
  // 6. KONSEP
  // ======================================================================
  NV.skemaKonsep = (p) => {
    const ge = NV.genreEfektif(p); const K = p.snap.konfig;
    const tokoh = { t: 'obj', props: {
      id: { t: 'str', pola: '^[a-z][a-z0-9_]{1,24}$' }, nama: { t: 'str', maxK: 4 }, sapaan: { t: 'arr', max: 4, item: { t: 'str', maxK: 3 }, opt: true },
      peran: { t: 'str', enum: K.peran_tokoh }, usia: { t: 'int', min: 3, max: 95 },
      keinginan: { t: 'str', minK: 4, maxK: 30 }, kebutuhan: { t: 'str', minK: 4, maxK: 30 }, luka: { t: 'str', minK: 4, maxK: 30 }, rahasia: { t: 'str', minK: 3, maxK: 30 },
      penanda_suara: { t: 'arr', min: 2, max: 4, item: { t: 'str', maxK: 15 } }, deskripsi_fisik: { t: 'str', maxK: 30 }
    } };
    return { t: 'obj', props: {
      judul: { t: 'str', maxK: 8 }, judul_alternatif: { t: 'arr', min: 2, max: 4, item: { t: 'str', maxK: 8 } },
      logline: { t: 'str', minK: 15, maxK: 45 }, janji_pembaca: { t: 'str', minK: 8, maxK: 40 },
      emosi_dijanjikan: { t: 'arr', min: 2, max: 4, unik: true, item: { t: 'str', enum: ge.palet } },
      trope_dipakai: { t: 'arr', min: 1, max: 3, unik: true, item: { t: 'str', enum: ge.trope.map((x) => x.id) } },
      tema: { t: 'str', maxK: 15 }, simpul_uang: { t: 'str', minK: 10, maxK: 50 },
      latar: { t: 'obj', props: { tempat: { t: 'str', maxK: 10 }, waktu: { t: 'str', maxK: 10 }, deskripsi: { t: 'str', minK: 10, maxK: 60 } } },
      hook_pembuka: { t: 'str', minK: 8, maxK: 40 }, titik_tengah: { t: 'str', minK: 8, maxK: 50 }, twist: { t: 'str', minK: 8, maxK: 50 }, akhir: { t: 'str', minK: 8, maxK: 50 }, punchline_akhir: { t: 'str', minK: 4, maxK: 40 },
      tingkat_dramatisasi: { t: 'int', enum: [p.setelan.tingkat_dramatisasi] },
      pov: { t: 'str', enum: ge.utama.pov_diizinkan, opt: p.setelan.pov !== 'otomatis' },
      pov_alasan: { t: 'str', minK: 5, maxK: 40, opt: p.setelan.pov !== 'otomatis' },
      tokoh: { t: 'arr', min: 3, max: 8, item: tokoh },
      ...(NV.v13(p) && NV.peranUang(p) === 'lapisan' ? { simpul_uang: NV.uangTipis(p) ? { t: 'str', kosongBoleh: true, opt: true, maxK: 40 } : { t: 'str', minK: 5, maxK: 40 } } : {}),
      ...(NV.v13(p) && NV.adaRomance(p) ? { dinamika_hubungan: { t: 'obj', props: {
        jenis: { t: 'str', enum: (p.snap.katalog.dinamika_hubungan || []).map((x) => x.id) },
        pasangan: { t: 'arr', min: 2, max: 2, unik: true, item: { t: 'str', pola: '^[a-z][a-z0-9_]{1,24}$' } },
        tarikan: { t: 'str', minK: 8, maxK: 40 }, halangan: { t: 'str', minK: 8, maxK: 40 },
        momen_kunci: { t: 'arr', min: 3, max: 6, item: { t: 'str', minK: 3, maxK: 25 } } } } } : {}),
      ...(NV.v15(p) ? { nama_tempat: { t: 'arr', min: 2, max: 10, unik: true, item: { t: 'str', maxK: 5 } } } : {}),
      ...(NV.v17(p) && NV.adaKomedi(p) ? { mesin_komedi: { t: 'str', minK: 8, maxK: 40 }, lelucon_berulang: { t: 'arr', min: 1, max: 2, item: { t: 'str', minK: 3, maxK: 25 } } } : {}),
      ...(NV.adaKatalog(p) ? {
        profesi_protagonis: { t: 'str', maxK: 6 },
        mekanisme_uang: NV.peranUang(p) === 'lapisan' ? { t: 'str', kosongBoleh: true, enum: ['', ...p.snap.katalog.mekanisme_uang.map((x) => x.id)] } : { t: 'str', enum: p.snap.katalog.mekanisme_uang.map((x) => x.id) },
        jenis_latar: { t: 'str', enum: p.snap.katalog.jenis_latar },
        jenis_teka_teki: { t: 'str', kosongBoleh: true, enum: ['', ...p.snap.katalog.jenis_teka_teki.map((x) => x.id)] }
      } : {})
    } };
  };

  NV.validasiKonsep = (p, mentah) => {
    const u = NV.uraiJawaban(mentah, ['KONSEP']);
    let isu = [...u.isu]; let konsep = null;
    if (u.bagian.KONSEP) {
      const j = NV.uraiJSON(u.bagian.KONSEP.isi, 'KONSEP'); isu = isu.concat(j.isu); konsep = j.nilai;
      if (konsep) {
        if (NV.adaKatalog(p)) konsep = NV.perbaikiObjek(konsep).nilai;
        if (NV.v13(p)) NV.rapikanKonsep(p, konsep).forEach((x) => isu.push(NV.isu('PERINGATAN', 'dirapikan', x)));
        const isuSkema = []; NV.cekSkema(konsep, NV.skemaKonsep(p), 'konsep', isuSkema);
        if (NV.v13(p)) isuSkema.forEach((x) => { const m = /terlalu panjang \((\d+) kata, maks (\d+)\)/.exec(x.pesan); if (x.tingkat === 'GAGAL' && m && +m[1] <= Math.ceil(+m[2] * 1.3)) { x.tingkat = 'PERINGATAN'; x.kode = 'skema_lebih'; } });
        isu.push(...isuSkema);
        const tk = Array.isArray(konsep.tokoh) ? konsep.tokoh : [];
        const prot = tk.filter((t) => t && t.peran === 'protagonis');
        if (prot.length !== 1) isu.push(NV.isu('GAGAL', 'tokoh', `Harus tepat 1 protagonis (ada ${prot.length}).`));
        const ids = tk.map((t) => t && t.id); if (new Set(ids).size !== ids.length) isu.push(NV.isu('GAGAL', 'tokoh', 'id tokoh ganda.'));
        const depan = tk.map((t) => t && t.nama ? t.nama.split(/\s+/)[0].toLowerCase() : '');
        if (new Set(depan).size !== depan.length) isu.push(NV.isu('GAGAL', 'tokoh', 'Nama depan tokoh harus berbeda satu sama lain (agar tidak tertukar).'));
        const semua = NV.teksDariObjek(konsep);
        isu = isu.concat(NV.cekBatasKonten(semua, p.snap.dna, p.kiasan), NV.cekTropeTerlarang(semua, p.snap.dna, NV.genreEfektif(p)));
        if (NV.adaKatalog(p)) isu = isu.concat(NV.cekKemiripan(p, konsep));
        if (NV.v13(p)) {
          const dh = konsep.dinamika_hubungan;
          if (dh && Array.isArray(dh.pasangan)) dh.pasangan.forEach((id) => { if (!ids.includes(id)) isu.push(NV.isu('GAGAL', 'poros_romance', `dinamika_hubungan.pasangan "${id}" bukan id tokoh.`)); });
          if (dh && Array.isArray(dh.pasangan) && prot.length === 1 && !dh.pasangan.includes(prot[0].id)) isu.push(NV.isu('GAGAL', 'poros_romance', 'Protagonis harus menjadi salah satu dari pasangan utama.'));
          isu = isu.concat(NV.cekDuniaKhusus(p, [konsep.profesi_protagonis, konsep.latar && konsep.latar.tempat, konsep.latar && konsep.latar.deskripsi, konsep.logline].join(' '), 'konsep'));
        }
        if (NV.v15(p)) {
          isu = isu.concat(NV.cekNamaTempat(konsep.nama_tempat, 'nama_tempat'));
          if (konsep.latar && typeof konsep.latar.tempat === 'string') isu = isu.concat(NV.cekNamaTempat(konsep.latar.tempat.split(/[,;/()]+/).map((x) => x.trim()).filter((x) => x && !NV.TEMPAT().negara.map(NV.normFrasa).includes(NV.normFrasa(x))), 'latar.tempat', { alay: false }));
          const umin = NV.genreEfektif(p).usia_min_tokoh;
          if (umin) tk.filter((t) => t && ['protagonis', 'deuteragonis', 'antagonis'].includes(t.peran) && Number.isInteger(t.usia) && t.usia < umin).forEach((t) => isu.push(NV.isu('GAGAL', 'usia_tokoh', `Genre ini mensyaratkan tokoh utama berusia minimal ${umin} tahun; "${t.nama}" ${t.usia} tahun.`)));
          const dh = konsep.dinamika_hubungan;
          if (dh && Array.isArray(dh.pasangan)) dh.pasangan.forEach((id) => { const t = tk.find((x) => x && x.id === id); if (t && Number.isInteger(t.usia) && t.usia < 18) isu.push(NV.isu('GAGAL', 'usia_tokoh', `Pasangan romance "${t.nama}" harus berusia minimal 18 tahun.`)); });
        }
      }
    }
    return { konsep, isu };
  };

  // ======================================================================
  // 6b. ARSIP KARYA, BENIH VARIASI, KEMIRIPAN, HUBUNGAN ANTARKARYA (v1.2)
  // ======================================================================
  NV.adaKatalog = (p) => !!(p && p.snap && p.snap.katalog);
  NV.versiAngka = (v) => parseFloat(String(v || '').replace(/^P/, '')) || 0;
  NV.v13 = (p) => NV.versiAngka(p && p.snap && p.snap.versi_prompt) >= 1.3;
  // Peran uang: 'lapisan' (bawaan v1.3) atau 'inti' (perilaku lama)
  NV.peranUang = (p) => (NV.v13(p) ? (((p.setelan && p.setelan.peran_uang) || 'lapisan') === 'inti' ? 'inti' : 'lapisan') : 'inti');
  NV.uangTipis = (p) => !!(p && p.setelan && p.setelan.peran_uang === 'tipis' && NV.v13(p));
  NV.GENRE_ROMANCE = ['romance_realistis', 'komedi_romantis', 'romansa_sejarah'];
  NV.adaRomance = (p) => !!(p && p.snap && ((p.snap.genre_utama && NV.GENRE_ROMANCE.includes(p.snap.genre_utama.id)) || (p.snap.genre_sekunder && NV.GENRE_ROMANCE.includes(p.snap.genre_sekunder.id))));
  NV.TEKA_UANG = new Set(['uang_hilang', 'dokumen_palsu', 'transaksi_aneh']);
  NV.labelDinamika = (kat, id) => { const m = kat && kat.dinamika_hubungan && kat.dinamika_hubungan.find((x) => x.id === id); return m ? m.label : (id || ''); };
  NV.normFrasa = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  NV.KATA_UMUM = new Set(('yang dan di ke dari untuk dengan pada dalam oleh atau tetapi namun karena agar supaya sebelum setelah sesudah ketika saat sambil hingga sampai bahwa jika kalau maka lalu kemudian juga pun hanya masih sudah belum akan bisa dapat harus wajib tidak tak bukan ada adalah ialah ini itu tersebut sang para seorang sebuah satu dua tiga empat lima enam tujuh delapan sembilan sepuluh puluh ratus ribu juta rupiah tahun bulan hari minggu lalu baru lama masa kini depan antara tentang terhadap demi bagi milik miliknya mereka kami kita dia ia nya aku kamu dirinya sendiri semua setiap seluruh banyak sedikit lebih kurang paling sangat terlalu mulai mencoba mencari menemukan menghadapi memilih membuat menjadi harus ikut kembali tetap terus selalu justru ternyata akhirnya diam diam keluarga rumah uang hati cinta rahasia masa kepercayaan jujur kejujuran hidup kehidupan perempuan lelaki laki pria wanita anak ibu ayah bapak kakak adik orang tua sebelum utang tabungan cicilan').split(' '));
  NV.kataIsi = (s) => {
    const out = new Set();
    NV.kata(NV.normFrasa(s)).forEach((w) => { let x = w.toLowerCase(); if (x.length > 6 && /nya$/.test(x)) x = x.slice(0, -3); if (x.length < 4 || NV.KATA_UMUM.has(x) || /^\d+$/.test(x)) return; out.add(x); });
    return out;
  };
  NV.jaccard = (a, b) => { if (!a.size || !b.size) return 0; let i = 0; a.forEach((x) => { if (b.has(x)) i++; }); return i / (a.size + b.size - i); };
  NV.teksInti = (x) => [x.logline, x.simpul_uang, x.twist, x.hook_pembuka || ''].join(' ');
  NV.labelMekanisme = (kat, id) => { const m = kat && kat.mekanisme_uang.find((x) => x.id === id); return m ? m.label : (id || ''); };
  NV.labelTekaTeki = (kat, id) => { const m = kat && kat.jenis_teka_teki.find((x) => x.id === id); return m ? m.label : (id || ''); };

  // Tebak profesi/mekanisme untuk karya lama (sebelum v1.2) dari teks konsepnya
  NV.tebakProfesi = (k, kat) => {
    if (!k || !kat) return '';
    const prot = (k.tokoh || []).find((t) => t.peran === 'protagonis') || {};
    const nama = (prot.nama || '').split(/\s+/)[0] || '';
    const teks = ' ' + NV.normFrasa([k.logline, k.hook_pembuka, prot.keinginan, prot.luka, prot.rahasia, prot.deskripsi_fisik].join(' ')) + ' ';
    const cocok = kat.profesi.filter((pr) => teks.includes(' ' + NV.normFrasa(pr) + ' '));
    if (!cocok.length) return '';
    if (nama) { const n = NV.normFrasa(nama); const dekat = cocok.find((pr) => new RegExp(`${NV.escRe(NV.normFrasa(pr))} ${NV.escRe(n)}|${NV.escRe(n)} (?:seorang |sang )?${NV.escRe(NV.normFrasa(pr))}`).test(teks)); if (dekat) return dekat; }
    return cocok[0];
  };
  NV.tebakMekanisme = (k, kat) => {
    if (!k || !kat) return '';
    const teks = ' ' + NV.normFrasa([k.logline, k.simpul_uang, k.twist, k.titik_tengah].join(' ')) + ' ';
    let best = ''; let skor = 0;
    kat.mekanisme_uang.forEach((m) => { const n = (m.kunci || []).filter((x) => teks.includes(' ' + NV.normFrasa(x) + ' ') || teks.includes(' ' + NV.normFrasa(x))).length; if (n > skor) { skor = n; best = m.id; } });
    return best;
  };

  NV.TROPE_KE_TEKA = { uang_hilang: 'uang_hilang', dokumen_palsu: 'dokumen_palsu', ruangan_terkunci: 'ruang_terkunci', identitas_dipinjam: 'identitas', warisan_misterius: 'warisan_tersembunyi' };
  NV.tebakTekaTeki = (k) => { const t = (k.trope_dipakai || []).find((x) => NV.TROPE_KE_TEKA[x]); return t ? NV.TROPE_KE_TEKA[t] : ''; };
  // Sidik karya: ringkasan identitas cerita untuk dibandingkan dengan konsep baru
  NV.sidikKarya = (p, kat, manual) => {
    const k = p && p.konsep && p.konsep.final; if (!k) return null; manual = manual || {};
    kat = kat || (p.snap && p.snap.katalog);
    return {
      id: p.id, sumber: 'proyek', judul: k.judul,
      tokoh: (k.tokoh || []).map((t) => ({ nama: t.nama, peran: t.peran, usia: t.usia })),
      profesi: manual.profesi || k.profesi_protagonis || NV.tebakProfesi(k, kat),
      mekanisme_uang: manual.mekanisme_uang || k.mekanisme_uang || NV.tebakMekanisme(k, kat),
      jenis_teka_teki: manual.jenis_teka_teki || k.jenis_teka_teki || NV.tebakTekaTeki(k),
      jenis_latar: k.jenis_latar || '', latar_tempat: k.latar ? k.latar.tempat : '',
      sampul: NV.sampulTercatat(p),
      trope: (k.trope_dipakai || []).slice(), logline: k.logline || '', simpul_uang: k.simpul_uang || '', twist: k.twist || '', hook_pembuka: k.hook_pembuka || ''
    };
  };
  NV.kumpulkanArsip = (daftarProyek, kat, manual, eksternal, kecualiId) => {
    manual = manual || {};
    const dariProyek = (daftarProyek || []).filter((x) => x && x.id !== kecualiId).map((x) => NV.sidikKarya(x, kat, manual[x.id])).filter(Boolean);
    const ids = new Set(dariProyek.map((x) => x.id));
    return dariProyek.concat((eksternal || []).filter((x) => x && !ids.has(x.id) && x.id !== kecualiId).map((x) => Object.assign({}, x, manual[x.id] || {})));
  };

  // Potret novel acuan (untuk mode semesta & lanjutan)
  NV.snapAcuan = (pa, kat, manual) => {
    const k = pa && pa.konsep && pa.konsep.final; if (!k) return null;
    const bab = (pa.bab || []).filter((b) => b && b.status === 'terkunci' && b.final);
    const kondisi = {}; bab.forEach((b) => Object.assign(kondisi, (b.final.ringkasan && b.final.ringkasan.kondisi_emosi) || {}));
    const fakta = []; bab.forEach((b) => ((b.final.ringkasan && b.final.ringkasan.fakta_baru) || []).forEach((f) => fakta.push(f)));
    const akhir = bab.length ? bab[bab.length - 1].final.ringkasan.ringkasan : '';
    return {
      sidik: NV.sidikKarya(pa, kat, manual), judul: k.judul, latar: NV.salin(k.latar), akhir: k.akhir || '', ringkasan_akhir: akhir || '',
      tokoh: (k.tokoh || []).map((t) => ({ id: t.id, nama: t.nama, sapaan: t.sapaan || [], peran: t.peran, usia: t.usia, deskripsi_fisik: t.deskripsi_fisik, penanda_suara: t.penanda_suara, kondisi_akhir: kondisi[t.id] || '' })),
      fakta: fakta.slice(-30)
    };
  };

  // Pilih benih acak dari katalog yang belum dipakai arsip (acak biasa, bukan AI)
  NV.acakBenih = (kat, arsip, opsi, rnd) => {
    rnd = rnd || Math.random; opsi = opsi || {};
    const pakai = (arr, kunci) => new Set((arsip || []).map((a) => NV.normFrasa(a[kunci])).filter(Boolean));
    const pilih = (arr) => (arr.length ? arr[Math.floor(rnd() * arr.length)] : '');
    const prof = pakai(arsip, 'profesi'); const mek = pakai(arsip, 'mekanisme_uang'); const lat = pakai(arsip, 'jenis_latar'); const tt = pakai(arsip, 'jenis_teka_teki');
    const sisa = (arr, set, f) => { const s2 = arr.filter((x) => !set.has(NV.normFrasa(f ? f(x) : x))); return s2.length ? s2 : arr; };
    return {
      profesi: pilih(sisa(kat.profesi, prof)),
      mekanisme_uang: opsi.inti === false ? '' : (pilih(sisa(kat.mekanisme_uang, mek, (x) => x.id)).id || ''),
      jenis_latar: pilih(sisa(kat.jenis_latar, lat)),
      jenis_teka_teki: opsi.misteri ? (pilih(sisa(kat.jenis_teka_teki.filter((x) => opsi.inti !== false || !NV.TEKA_UANG.has(x.id)), tt, (x) => x.id)).id || '') : '',
      dinamika: opsi.romance && kat.dinamika_hubungan ? pilih(kat.dinamika_hubungan).id : ''
    };
  };
  NV.adaMisteri = (genre1, genre2) => [genre1, genre2].some((g) => g && /misteri|horor/.test(g));

  NV.modeHubungan = (p) => ((p.setelan && p.setelan.hubungan && p.setelan.hubungan.mode) || 'baru');

  // Pemeriksa kemiripan konsep baru terhadap arsip + kepatuhan benih + aturan hubungan
  NV.cekKemiripan = (p, konsep) => {
    const isu = []; if (!konsep || !Array.isArray(konsep.tokoh)) return isu;
    const mode = NV.modeHubungan(p); const acuan = p.acuan; const acuanId = acuan && acuan.sidik ? acuan.sidik.id : null;
    const K = (p.snap.konfig && p.snap.konfig.kemiripan) || { batas_cerita: 0.2, maks_cameo: 2 };
    const daftar = (p.arsip || []).slice(); if (acuan && acuan.sidik && !daftar.some((a) => a.id === acuanId)) daftar.push(acuan.sidik);
    const kat = p.snap.katalog;
    const intiBaru = NV.kataIsi(NV.teksInti(konsep));
    const cameo = [];
    daftar.forEach((a) => {
      const iniAcuan = a.id === acuanId; const lbl = `"${a.judul}"`;
      // nama tokoh
      konsep.tokoh.forEach((t) => {
        if (!t || !t.nama) return; const dep = NV.normFrasa(t.nama.split(/\s+/)[0]); const leng = NV.normFrasa(t.nama);
        const lama = (a.tokoh || []).find((x) => NV.normFrasa(x.nama) === leng || NV.normFrasa((x.nama || '').split(/\s+/)[0]) === dep);
        if (!lama) return;
        if (iniAcuan && mode !== 'baru') {
          if (NV.normFrasa(lama.nama) !== leng) isu.push(NV.isu('GAGAL', 'kontinuitas_nama', `Tokoh "${t.nama}" tampaknya tokoh lama "${lama.nama}" dari ${lbl}; nama lengkap harus persis sama, atau pakai nama depan lain untuk tokoh baru.`));
          else if (mode === 'lanjutan' && Number.isInteger(t.usia) && Number.isInteger(lama.usia) && t.usia < lama.usia) isu.push(NV.isu('GAGAL', 'kontinuitas_usia', `Usia ${t.nama} (${t.usia}) lebih muda dari di ${lbl} (${lama.usia}).`));
          if (mode === 'semesta' && NV.normFrasa(lama.nama) === leng) cameo.push(t);
        } else isu.push(NV.isu('GAGAL', 'mirip_nama', `Nama tokoh "${t.nama}" sudah dipakai di karya ${lbl} (${lama.nama}). Pakai nama depan lain.`));
      });
      const lanjutAcuan = iniAcuan && mode === 'lanjutan'; const semestaAcuan = iniAcuan && mode === 'semesta';
      if (!lanjutAcuan && konsep.profesi_protagonis && a.profesi && NV.normFrasa(konsep.profesi_protagonis) === NV.normFrasa(a.profesi)) isu.push(NV.isu('GAGAL', 'mirip_profesi', `Profesi protagonis "${konsep.profesi_protagonis}" sama dengan karya ${lbl}.`));
      if (NV.peranUang(p) === 'inti' && konsep.mekanisme_uang && a.mekanisme_uang && konsep.mekanisme_uang === a.mekanisme_uang) isu.push(NV.isu('GAGAL', 'mirip_mekanisme', `Mekanisme uang "${NV.labelMekanisme(kat, konsep.mekanisme_uang)}" sudah dipakai di karya ${lbl}. Konflik uang wajib baru.`));
      if (!lanjutAcuan && !semestaAcuan && konsep.latar && a.latar_tempat && NV.normFrasa(konsep.latar.tempat) && NV.normFrasa(konsep.latar.tempat) === NV.normFrasa(a.latar_tempat)) isu.push(NV.isu('GAGAL', 'mirip_latar', `Latar "${konsep.latar.tempat}" sama dengan karya ${lbl}.`));
      if (!lanjutAcuan && Array.isArray(konsep.trope_dipakai) && konsep.trope_dipakai.length && (a.trope || []).length && konsep.trope_dipakai.slice().sort().join() === a.trope.slice().sort().join()) isu.push(NV.isu('GAGAL', 'mirip_trope', `Kombinasi trope sama persis dengan karya ${lbl}.`));
      if (konsep.judul && NV.normFrasa(konsep.judul) === NV.normFrasa(a.judul)) isu.push(NV.isu('GAGAL', 'mirip_judul', `Judul sama dengan karya ${lbl}.`));
      if (!lanjutAcuan) { const j = NV.jaccard(intiBaru, NV.kataIsi(NV.teksInti(a))); if (j >= K.batas_cerita) isu.push(NV.isu('GAGAL', 'mirip_cerita', `Inti cerita (logline, simpul uang, twist, hook) terlalu mirip dengan karya ${lbl}: kemiripan kata ${Math.round(j * 100)}% (batas ${Math.round(K.batas_cerita * 100)}%).`)); }
    });
    if (mode === 'semesta') {
      if (cameo.length > K.maks_cameo) isu.push(NV.isu('GAGAL', 'cameo', `Tokoh lama yang muncul ${cameo.length}; maksimal ${K.maks_cameo} di mode semesta.`));
      cameo.forEach((t) => { if (['protagonis', 'antagonis', 'deuteragonis'].includes(t.peran)) isu.push(NV.isu('GAGAL', 'cameo', `Tokoh lama "${t.nama}" hanya boleh sebagai pendukung/mentor/figuran_penting di mode semesta, bukan ${t.peran}.`)); });
    }
    // benih
    const b = p.setelan.benih || {};
    if (b.mekanisme_uang && NV.peranUang(p) === 'inti' && konsep.mekanisme_uang !== b.mekanisme_uang) isu.push(NV.isu('GAGAL', 'benih', `mekanisme_uang wajib "${b.mekanisme_uang}" (kunci pembeda proyek ini).`));
    if (b.profesi && konsep.profesi_protagonis) { const x = NV.normFrasa(konsep.profesi_protagonis), y = NV.normFrasa(b.profesi); if (!x.includes(y) && !y.includes(x)) isu.push(NV.isu('GAGAL', 'benih', `profesi_protagonis wajib "${b.profesi}" (kunci pembeda), bukan "${konsep.profesi_protagonis}".`)); }
    if (b.jenis_latar && konsep.jenis_latar && konsep.jenis_latar !== b.jenis_latar) isu.push(NV.isu('GAGAL', 'benih', `jenis_latar wajib "${b.jenis_latar}".`));
    if (b.jenis_teka_teki && konsep.jenis_teka_teki !== b.jenis_teka_teki) isu.push(NV.isu('GAGAL', 'benih', `jenis_teka_teki wajib "${b.jenis_teka_teki}".`));
    if (b.dinamika && konsep.dinamika_hubungan && konsep.dinamika_hubungan.jenis !== b.dinamika) isu.push(NV.isu('GAGAL', 'benih', `dinamika_hubungan.jenis wajib "${b.dinamika}".`));
    return isu;
  };

  // Dunia terlalu khusus (tambang, sawit, asuransi, ...) hanya boleh bila diminta di arah rasa
  NV.cekDuniaKhusus = (p, teks, lbl, arah, daftar) => {
    daftar = daftar || (p && p.snap && p.snap.konfig && p.snap.konfig.dunia_khusus) || []; arah = NV.normFrasa(arah != null ? arah : (p && p.setelan && p.setelan.arah_rasa) || '');
    const t = ' ' + NV.normFrasa(teks) + ' ';
    return daftar.filter((w) => t.includes(' ' + NV.normFrasa(w)) && !arah.includes(NV.normFrasa(w))).map((w) => NV.isu('GAGAL', 'tidak_relatable', `${lbl}: dunia "${w}" terlalu khusus untuk pembaca umum. Pakai latar/profesi yang akrab (kantor, kafe, kampus, keluarga, kota), atau tulis "${w}" di Arah rasa bila memang diinginkan.`));
  };

  // Blok prompt: arsip, hubungan, benih
  NV.blokArsip = (p) => {
    const mode = NV.modeHubungan(p); const kat = p.snap.katalog; const acuanId = p.acuan && p.acuan.sidik ? p.acuan.sidik.id : null;
    const daftar = (p.arsip || []).filter((a) => a.id !== acuanId);
    const baris = (a, i) => `${i + 1}. "${a.judul}" | protagonis: ${a.profesi || '?'} | tokoh: ${(a.tokoh || []).map((t) => t.nama).join(', ')} | latar: ${a.latar_tempat || '?'} | uang: ${NV.labelMekanisme(kat, a.mekanisme_uang) || '?'}${a.jenis_teka_teki ? ' | teka-teki: ' + NV.labelTekaTeki(kat, a.jenis_teka_teki) : ''} | trope: ${(a.trope || []).join(', ')}\n   Inti: ${a.logline}`;
    let out = '';
    if (daftar.length) out += `[KARYA byLia SEBELUMNYA: WAJIB BERBEDA]\n${daftar.map(baris).join('\n')}\nLarangan (diperiksa mesin, satu pelanggaran = DITOLAK):\n- Jangan memakai nama depan tokoh mana pun di atas.\n- Profesi protagonis, latar, mekanisme uang, dan kombinasi trope tidak boleh sama dengan karya di atas.\n- Inti cerita (logline, simpul uang, twist, hook) harus jelas berbeda; mesin menghitung kemiripan kata.`;
    if (mode === 'semesta' && p.acuan) {
      const a = p.acuan;
      out += `${out ? '\n\n' : ''}[SEMESTA YANG SAMA DENGAN "${a.judul}"]\nCerita baru ini berlangsung di semesta yang sama dengan novel byLia "${a.judul}" (latar: ${a.latar.tempat}; ${a.latar.deskripsi}).\nTokoh lama yang boleh muncul sebagai cameo:\n${a.tokoh.map((t) => `- ${t.nama} (${t.peran}, ${t.usia} th.): ${t.deskripsi_fisik}`).join('\n')}\nAturan:\n- Protagonis WAJIB tokoh baru; konflik uang WAJIB berbeda dari "${a.judul}" (${NV.labelMekanisme(kat, a.sidik.mekanisme_uang)}).\n- Maksimal ${(p.snap.konfig.kemiripan || {}).maks_cameo || 2} tokoh lama, hanya sebagai pendukung, mentor, atau figuran_penting. Nama lengkapnya harus persis sama.\n- Latar boleh sama atau bersebelahan. Jangan membocorkan akhir cerita "${a.judul}".`;
    }
    if (mode === 'lanjutan' && p.acuan) {
      const a = p.acuan;
      out += `${out ? '\n\n' : ''}[LANJUTAN (VOLUME BERIKUTNYA) DARI "${a.judul}"]\nAkhir cerita sebelumnya: ${a.akhir}\n${a.ringkasan_akhir ? 'Bab terakhir: ' + a.ringkasan_akhir + '\n' : ''}Tokoh dari volume sebelumnya (nama, peran, usia saat itu, keadaan akhir):\n${a.tokoh.map((t) => `- ${t.nama} (${t.peran}, ${t.usia} th.)${t.kondisi_akhir ? ': ' + t.kondisi_akhir : ''}`).join('\n')}\n${a.fakta.length ? 'Fakta yang sudah ditetapkan (tidak boleh dilanggar):\n' + a.fakta.map((f) => '- ' + f).join('\n') + '\n' : ''}Aturan:\n- Cerita berlangsung SETELAH akhir volume sebelumnya; konflik sebelumnya sudah tuntas, jangan diulang.\n- Konflik uang dan teka-teki WAJIB baru (bukan ${NV.labelMekanisme(kat, a.sidik.mekanisme_uang)}). Judul harus berbeda.\n- Tokoh lama memakai nama lengkap yang persis sama, usianya tidak boleh lebih muda, dan sifatnya konsisten.`;
    }
    return out;
  };
  NV.blokPeranUang = (p) => (NV.uangTipis(p) ? `[PERAN UANG: TIPIS]\nUang BUKAN bagian dari plot. Cukup muncul sebagai detail kehidupan yang realistis (gaji, ongkos, harga) bila wajar. Jangan membangun konflik, rahasia, atau teka-teki di sekitar uang. Isi simpul_uang dengan "" dan mekanisme_uang dengan "".${NV.adaRomance(p) ? ' Ruang cerita dipakai sepenuhnya untuk hubungan dua tokoh utama.' : ''}` : NV.peranUang(p) === 'lapisan'
    ? `[PERAN UANG: LAPISAN]\nPoros cerita adalah genre${NV.adaRomance(p) ? ' (hubungan dua tokoh utama)' : ''}, BUKAN uang. Uang cukup hadir sebagai lapisan realistis: kondisi finansial tokoh yang masuk akal dan sesekali memberi tekanan pada pilihan mereka. Jangan menjadikan audit, utang, asuransi, investasi, atau transaksi sebagai pusat cerita atau pusat teka-teki.`
    : '[PERAN UANG: INTI]\nKonflik utama cerita berakar pada uang dan keputusan finansial, dengan logika yang masuk akal.');
  NV.blokBenih = (p) => {
    const b = p.setelan.benih || {}; const kat = p.snap.katalog; if (!kat) return '';
    if (NV.v13(p)) {
      const L = [];
      if (NV.adaRomance(p)) L.push(b.dinamika ? `- Dinamika hubungan: ${NV.labelDinamika(kat, b.dinamika)} (isi dinamika_hubungan.jenis = "${b.dinamika}")` : `- Dinamika hubungan: pilih SATU id dari: ${kat.dinamika_hubungan.map((m) => `${m.id} (${m.label})`).join('; ')}`);
      L.push(b.profesi ? `- Profesi protagonis: ${b.profesi} (isi profesi_protagonis dengan ini)` : '- Profesi protagonis: bebas, akrab bagi pembaca, dan berbeda dari karya sebelumnya.');
      L.push(b.jenis_latar ? `- Jenis latar: ${b.jenis_latar} (isi jenis_latar = "${b.jenis_latar}")` : `- Jenis latar: pilih SATU dari: ${kat.jenis_latar.join('; ')}`);
      L.push(b.jenis_teka_teki ? `- Jenis rahasia/teka-teki: ${NV.labelTekaTeki(kat, b.jenis_teka_teki)} (isi jenis_teka_teki = "${b.jenis_teka_teki}")` : `- Jenis rahasia/teka-teki (isi "" bila cerita tanpa teka-teki): ${kat.jenis_teka_teki.filter((m) => NV.peranUang(p) === 'inti' || !NV.TEKA_UANG.has(m.id)).map((m) => m.id).join(', ')}`);
      if (NV.peranUang(p) === 'inti') L.push(b.mekanisme_uang ? `- Mekanisme uang: ${NV.labelMekanisme(kat, b.mekanisme_uang)} (isi mekanisme_uang = "${b.mekanisme_uang}")` : `- Mekanisme uang: pilih SATU id dari: ${kat.mekanisme_uang.map((m) => m.id).join(', ')}`);
      else L.push('- mekanisme_uang: isi "" (uang hanya lapisan).');
      return `[KUNCI PEMBEDA PROYEK INI: WAJIB DIPAKAI BILA DITENTUKAN]\n${L.join('\n')}`;
    }
    const ada = b.profesi || b.mekanisme_uang || b.jenis_latar || b.jenis_teka_teki;
    return `[KUNCI PEMBEDA PROYEK INI${ada ? ': WAJIB DIPAKAI' : ''}]\n${b.profesi ? `- Profesi protagonis: ${b.profesi} (isi profesi_protagonis dengan ini)\n` : '- Profesi protagonis: bebas, tetapi berbeda dari karya sebelumnya.\n'}${b.mekanisme_uang ? `- Mekanisme uang: ${NV.labelMekanisme(kat, b.mekanisme_uang)} (isi mekanisme_uang = "${b.mekanisme_uang}")\n` : `- Mekanisme uang: pilih SATU id dari: ${kat.mekanisme_uang.map((m) => m.id).join(', ')}\n`}${b.jenis_latar ? `- Jenis latar: ${b.jenis_latar} (isi jenis_latar = "${b.jenis_latar}")\n` : `- Jenis latar: pilih SATU dari: ${kat.jenis_latar.join('; ')}\n`}${b.jenis_teka_teki ? `- Jenis teka-teki: ${NV.labelTekaTeki(kat, b.jenis_teka_teki)} (isi jenis_teka_teki = "${b.jenis_teka_teki}")` : `- Jenis teka-teki (isi "" bila cerita tanpa teka-teki): ${kat.jenis_teka_teki.map((m) => m.id).join(', ')}`}`;
  };

  // ---------------- RISET PASAR (prompt untuk ChatGPT dengan penelusuran web) ----------------
  NV.trope2Genre = (PAKET, g1, g2) => { const out = []; [g1, g2].forEach((g) => { const G = PAKET.GENRE[g]; if (G) G.trope.forEach((t) => { if (!out.some((x) => x.id === t.id)) out.push(t); }); }); return out; };
  NV.romanceDi = (input) => [input.genre_utama, input.genre_sekunder].some((g) => ['romance_realistis', 'komedi_romantis', 'romansa_sejarah'].includes(g));
  NV.KRITERIA_RISET = [
    { id: 'premis', label: 'Kekuatan premis', a9: 'satu kalimat langsung membuat pembaca ingin tahu kelanjutannya', a6: 'premis jelas tetapi biasa' },
    { id: 'taruhan', label: 'Taruhan', a9: 'kehilangan yang nyata dan pribadi bila tokoh gagal', a6: 'taruhan samar atau hanya soal gengsi' },
    { id: 'mesin_konflik', label: 'Mesin konflik', a9: 'premis terus menghasilkan konflik baru sampai bab terakhir', a6: 'konflik habis di sepertiga cerita' },
    { id: 'keunikan', label: 'Keunikan', a9: 'sudut yang belum dipakai judul pembanding mana pun', a6: 'bisa ditukar dengan judul laris lain' },
    { id: 'daya_tarik', label: 'Daya tarik pasar', a9: 'trope yang sedang dicari, dengan bukti dari platform', a6: 'pasar ada tetapi tanpa bukti minat terkini' },
    { id: 'hook_bab1', label: 'Hook bab 1', a9: 'adegan pembuka yang konkret dan mengusik sudah terbayang', a6: 'bab 1 masih perkenalan' }
  ];
  NV.skorRiset = (a) => { const s = a && a.skor && typeof a.skor === 'object' ? NV.KRITERIA_RISET.map((k) => Number(a.skor[k.id])).filter((x) => x >= 1 && x <= 10) : []; return s.length ? Math.round((s.reduce((x, y) => x + y, 0) / s.length) * 10) / 10 : 0; };
  NV.skemaRiset = (PAKET, input) => {
    const kat = PAKET.KATALOG; const misteri = NV.adaMisteri(input.genre_utama, input.genre_sekunder); const inti = input.peran_uang === 'inti'; const rom = NV.romanceDi(input);
    const url = '^https?://[^\\s/]+\\.[^\\s]+$';
    const teka = kat.jenis_teka_teki.filter((x) => inti || !NV.TEKA_UANG.has(x.id)).map((x) => x.id);
    return { t: 'obj', props: {
      pembaca_sasaran: { t: 'str', minK: 8, maxK: 60 },
      pembanding: { t: 'arr', min: 2, max: 5, item: { t: 'obj', props: { judul: { t: 'str', maxK: 12 }, penulis: { t: 'str', maxK: 8, kosongBoleh: true, opt: true }, platform: { t: 'str', maxK: 8 }, alasan: { t: 'str', minK: 8, maxK: 40 }, tautan: { t: 'str', pola: url } } } },
      tren: { t: 'arr', min: 3, max: 6, item: { t: 'obj', props: { tren: { t: 'str', minK: 2, maxK: 30 }, bukti: { t: 'str', minK: 8, maxK: 40 }, tautan: { t: 'str', pola: url }, tanggal: { t: 'str', pola: '^\\d{4}-\\d{2}(-\\d{2})?$' } } } },
      jenuh: { t: 'arr', min: 2, max: 6, item: { t: 'str', maxK: 20 } },
      angle: { t: 'arr', min: 5, max: 5, item: { t: 'obj', props: {
        peran: { t: 'str', opt: true, kosongBoleh: true, enum: ['', 'aman', 'variasi', 'berani'] },
        skor: { t: 'obj', props: Object.fromEntries(NV.KRITERIA_RISET.map((k) => [k.id, { t: 'int', min: 1, max: 10 }])) },
        alasan_skor: { t: 'str', minK: 10, maxK: 70 }, kelemahan: { t: 'str', minK: 5, maxK: 35 }, bukti_pasar: { t: 'str', minK: 5, maxK: 40 },
        nama: { t: 'str', maxK: 6 }, premis: { t: 'str', minK: 15, maxK: 50 },
        dinamika: rom ? { t: 'str', enum: kat.dinamika_hubungan.map((x) => x.id) } : { t: 'str', opt: true, kosongBoleh: true },
        profesi_protagonis: { t: 'str', maxK: 6 },
        mekanisme_uang: inti ? { t: 'str', enum: kat.mekanisme_uang.map((x) => x.id) } : { t: 'str', opt: true, kosongBoleh: true, enum: ['', ...kat.mekanisme_uang.map((x) => x.id)] },
        lapisan_uang: { t: 'str', opt: true, kosongBoleh: true, maxK: 25 },
        jenis_latar: { t: 'str', enum: kat.jenis_latar }, latar: { t: 'str', maxK: 20 },
        jenis_teka_teki: { t: 'str', kosongBoleh: !misteri, enum: misteri ? teka : undefined, opt: !misteri },
        trope: { t: 'arr', min: 1, max: 3, unik: true, item: { t: 'str', enum: NV.trope2Genre(PAKET, input.genre_utama, input.genre_sekunder).map((x) => x.id) } },
        keunikan: { t: 'str', minK: 8, maxK: 40 }, arahan: { t: 'str', minK: 15, maxK: 60 } } } }
    } };
  };
  NV.promptRiset = (PAKET, input, arsip, acuan) => {
    const G1 = PAKET.GENRE[input.genre_utama]; const G2 = input.genre_sekunder ? PAKET.GENRE[input.genre_sekunder] : null; const kat = PAKET.KATALOG;
    const misteri = NV.adaMisteri(input.genre_utama, input.genre_sekunder); const b = PAKET.DNA.batas_konten; const inti = input.peran_uang === 'inti'; const rom = NV.romanceDi(input);
    const mode = (input.hubungan && input.hubungan.mode) || 'baru';
    const trope = NV.trope2Genre(PAKET, input.genre_utama, input.genre_sekunder);
    const teka = kat.jenis_teka_teki.filter((x) => inti || !NV.TEKA_UANG.has(x.id));
    const sekarang = new Date(); const bulan = sekarang.toISOString().slice(0, 7);
    const ars = (arsip || []).map((a, i) => `${i + 1}. "${a.judul}": protagonis ${a.profesi || '?'}; latar ${a.latar_tempat || '?'}; tokoh: ${(a.tokoh || []).map((t) => t.nama).join(', ')}; inti: ${NV.potong(a.logline, 30)}`).join('\n');
    const poros = rom ? 'hubungan dua tokoh utama (tarikan, chemistry, halangan, momen-momen yang membuat pembaca berdebar)' : misteri ? 'rahasia dan rasa penasaran' : 'ikatan dan konflik antartokoh';
    return `=== PROMPT RISET PASAR NOVELA STUDIO byLia ===
(Jalankan di ChatGPT dengan fitur penelusuran web AKTIF. Sebaiknya di chat sementara/tanpa memori agar tidak terpengaruh data pribadi.)

[PERAN]
Kamu adalah analis pasar fiksi digital Indonesia sekaligus editor akuisisi. Telusuri web secara mendalam dan terkini (12 bulan terakhir sampai ${bulan}) untuk merencanakan satu novel baru penulis byLia, lalu jawab HANYA dalam format di bagian akhir.

[RENCANA NOVELA]
- Genre utama: ${G1 ? G1.nama : input.genre_utama}${G2 ? `\n- Genre sekunder: ${G2.nama} (${Math.round((input.bobot_sekunder || 0) * 100)}%)` : ''}
- POROS CERITA: ${poros}. Genre adalah yang terpenting.
- Panjang: ${input.target_bab} bab × ±${input.kata_per_bab} kata (novel, tamat, bisa dibaca sekali duduk 1-3 jam)
- Bahasa Indonesia. Dijual per bab di platform bab berbayar (mis. KaryaKarsa) dan edisi lengkap (PDF/EPUB).
- Pena: byLia. Ciri khas: hangat, membumi, ${input.romansa_dewasa ? 'romansa dewasa yang berani dalam perasaan tetapi tanpa adegan seksual' : 'bersih tanpa konten dewasa'}. ${input.peran_uang === 'tipis' ? 'Uang BUKAN bagian dari cerita; cukup detail kehidupan yang realistis.' : inti ? 'Konflik utama berakar pada uang dan keputusan finansial yang realistis.' : 'Uang hanya LAPISAN realistis (kondisi tokoh), BUKAN pusat cerita dan bukan pusat teka-teki.'}
${input.arah_rasa ? `- Arah rasa yang diinginkan penulis: ${input.arah_rasa}\n` : ''}${mode !== 'baru' && acuan ? `- Hubungan: ${mode === 'semesta' ? 'semesta yang sama dengan' : 'lanjutan (volume berikutnya) dari'} "${acuan.judul}".\n` : ''}
[BATAS KONTEN MUTLAK]
Dilarang, eksplisit maupun tersirat: ${b.dilarang.join('; ')}. Hanya boleh disebut tanpa digambarkan: ${b.disebut_tidak_digambarkan.join('; ')}.

[CARA BERPIKIR, URUT]
1. Cari dulu apa yang sedang DICARI pembaca genre ini: trope, dinamika hubungan, jenis hook, dan suasana yang sedang naik di platform fiksi Indonesia.
2. Dari situ, susun premis cerita yang berporos pada ${poros}.
3. Baru tambahkan ${misteri ? 'unsur rahasia/teka-teki yang manusiawi (masa lalu, surat, identitas, orang yang menghilang, benda kenangan)' : 'konflik pendukung'}${inti ? ' dan konflik uang yang realistis.' : ', lalu (opsional) satu lapisan uang kecil yang realistis.'}
4. DEKAT DENGAN PEMBACA: latar, profesi, dan masalah harus akrab bagi pembaca sasaran (kehidupan kota, kantor, kafe, kampus, kos, keluarga, pernikahan, usaha kecil). JANGAN memakai dunia industri khusus (${(PAKET.KONFIG.dunia_khusus || []).join(', ')}) kecuali diminta di arah rasa. "Segar" berarti sudut pandang baru pada dunia yang familier, bukan dunia yang eksotis.

[YANG HARUS DITELUSURI DAN DISUSUN]
1. Judul pembanding: 2-5 judul fiksi Indonesia yang BENAR-BENAR sedang diminati di genre ini (KaryaKarsa, KBM App, Fizzo, NovelToon, Wattpad, Innovel, Google Play Buku, Gramedia Digital, atau ramai di BookTok/Instagram Indonesia), dengan platform, alasan laris yang spesifik, dan tautan bukti. JANGAN mengarang judul; bila ragu, jangan dimasukkan.
2. Pembaca sasaran: usia, situasi hidup, kebiasaan dan platform baca, sespesifik mungkin.
3. Tren: 3-6 trope/dinamika/format yang sedang naik, masing-masing dengan bukti, tautan, dan tanggal sumber (YYYY-MM atau YYYY-MM-DD).
4. Jenuh: 2-6 hal yang mulai membosankan pembaca genre ini.
5. Angle: TEPAT 5 ide yang benar-benar berbeda (profesi, latar, dinamika, dan mesin konflik berbeda), lalu NILAI masing-masing dengan ketat seperti editor akuisisi yang menolak 9 dari 10 naskah.
   - Untuk setiap ide: tulis dulu alasan_skor (penalaran singkat per kriteria), BARU skor 1-10 per kriteria.
   - Kriteria dan patokan (nilai 9 vs nilai 6):
${NV.KRITERIA_RISET.map((k) => `     • ${k.id} (${k.label}): 9 = ${k.a9}; 6 = ${k.a6}.`).join('\n')}
   - Kalibrasi: nilai 7 = layak terbit biasa. Paling banyak SATU ide boleh punya skor rata-rata 9 ke atas. Ide yang memakai trope jenuh atau mirip judul pembanding WAJIB dikurangi nilainya di keunikan.
   - kelemahan: kelemahan terbesar ide itu (wajib, jujur, tidak boleh "tidak ada").
   - bukti_pasar: bukti minat pembaca (judul, angka, atau tren) dari penelusuranmu.
   - Urutkan dari skor rata-rata tertinggi. peran (aman/variasi/berani) boleh diisi atau dikosongkan.
${ars ? `\n[KARYA byLia SEBELUMNYA: ANGLE WAJIB BERBEDA]\n${ars}\nJangan memakai profesi protagonis, latar, nama tokoh, atau inti cerita yang sama dengan karya di atas.\n` : ''}
[PILIHAN YANG SAH (tulis id persis)]
${rom ? `- dinamika: ${kat.dinamika_hubungan.map((m) => `${m.id} (${m.label})`).join('; ')}\n` : '- dinamika: isi ""\n'}- jenis_latar: ${kat.jenis_latar.join('; ')}
- trope: ${trope.map((t) => `${t.id} (${t.label})`).join('; ')}
${misteri ? `- jenis_teka_teki: ${teka.map((m) => `${m.id} (${m.label})`).join('; ')}` : '- jenis_teka_teki: isi "" (genre ini tanpa teka-teki)'}
${inti ? `- mekanisme_uang: ${kat.mekanisme_uang.map((m) => `${m.id} (${m.label})`).join('; ')}` : '- mekanisme_uang: isi "" (uang hanya lapisan). lapisan_uang: opsional, maks 25 kata, kondisi finansial kecil yang realistis.'}

[ATURAN JAWABAN]
- Tulis SELURUH jawaban di dalam SATU blok kode (\`\`\`), dimulai baris ===RISET=== dan diakhiri baris ===SELESAI===, supaya penulis bisa menyalinnya utuh dengan tombol salin blok kode. Jangan menulis apa pun di luar blok kode itu.
- Jika kamu memakai mode riset mendalam yang menghasilkan laporan, laporan boleh ada, tetapi AKHIRI dengan blok kode berformat di bawah.
- JSON valid dengan kutip lurus ". Tautan ditulis lengkap (https://...), satu tautan per isian, tanpa format markdown.
- Jangan memakai tanda pisah panjang (—) atau en dash (–).
- PENTING: dinamika, trope, jenis_teka_teki, dan jenis_latar adalah DAFTAR BERBEDA. Ambil id HANYA dari daftar masing-masing di [PILIHAN YANG SAH]. Trope maksimal 3.
- Batas panjang (hitungan kata): pembaca_sasaran 8-60; pembanding.judul maks 12; platform maks 8 (cukup nama platform); alasan 8-40; tren.tren 2-30; tren.bukti 8-40; jenuh maks 20 per butir; angle.nama maks 6; premis 15-50; profesi_protagonis maks 6; latar maks 20; keunikan 8-40; arahan 15-60; alasan_skor 10-70; kelemahan 5-35; bukti_pasar 5-40.

[FORMAT JAWABAN, WAJIB PERSIS]
===RISET===
{"pembaca_sasaran":"...","pembanding":[{"judul":"...","penulis":"...","platform":"...","alasan":"...","tautan":"https://..."}],"tren":[{"tren":"...","bukti":"...","tautan":"https://...","tanggal":"${bulan}"}],"jenuh":["..."],"angle":[{"peran":"","nama":"...","premis":"...","alasan_skor":"...","skor":{${NV.KRITERIA_RISET.map((k) => `"${k.id}":7`).join(',')}},"kelemahan":"...","bukti_pasar":"...","dinamika":"${rom ? kat.dinamika_hubungan[0].id : ''}","profesi_protagonis":"...","mekanisme_uang":"${inti ? kat.mekanisme_uang[0].id : ''}","lapisan_uang":"...","jenis_latar":"${kat.jenis_latar[0]}","latar":"...","jenis_teka_teki":"${misteri ? teka[0].id : ''}","trope":["${trope[0] ? trope[0].id : ''}"],"keunikan":"...","arahan":"..."}]}
===SELESAI===`;
  };
  // ---------------- PERAPIAN ISIAN PILIHAN (AI sering tertukar antardaftar) ----------------
  NV.ALIAS_DINAMIKA = { teman_jadi_cinta: 'teman_lama', rekan_kerja: 'rival_jadi_rekan', musuh_jadi_cinta: 'rival_jadi_rekan', dijodohkan_keluarga: 'dijodohkan', satu_atap_kerja: 'satu_proyek', bertemu_kembali: 'cinta_lama', beda_kelas: 'beda_dunia', kesempatan_kedua: 'kesempatan_kedua', tetangga_baru: 'tetangga_baru', jarak_jauh: 'jarak_jauh', pura_pura_pacaran: 'pura_pura_pacaran', cinta_diam_diam: 'cinta_diam_diam' };
  NV.ALIAS_TROPE = { rival_jadi_rekan: 'rekan_kerja', cinta_lama: 'bertemu_kembali', teman_lama: 'teman_jadi_cinta', dijodohkan: 'dijodohkan_keluarga', atasan_bawahan: 'rekan_kerja', satu_proyek: 'satu_atap_kerja', beda_dunia: 'beda_kelas', mantan_klien: 'bertemu_kembali', penolong_misterius: 'pengirim_anonim', surat_misterius: 'surat_lama', masa_lalu: 'rahasia_masa_lalu', orang_hilang_kabar: 'orang_menghilang', identitas: 'identitas_dipinjam', ruang_terkunci: 'ruangan_terkunci', warisan_tersembunyi: 'warisan_misterius', buku_harian: 'surat_lama', pesan_misterius: 'pengirim_anonim' };
  NV.ALIAS_TEKA = { surat_lama: 'surat_misterius', pengirim_anonim: 'surat_misterius', orang_menghilang: 'orang_hilang_kabar', rahasia_masa_lalu: 'masa_lalu', warisan_misterius: 'warisan_tersembunyi', identitas_dipinjam: 'identitas', ruangan_terkunci: 'ruang_terkunci', penolong_misterius: 'surat_misterius', foto_lama: 'rekaman_foto' };
  NV.slugId = (v) => NV.slug(String(v || '')).replace(/^_+|_+$/g, '');
  // Cocokkan nilai ke daftar sah: persis, lewat alias, lewat label, atau kosong. Mengembalikan [nilai, catatan]
  NV.cocokPilihan = (v, sah, alias, label, lbl) => {
    if (v == null || v === '') return ['', null];
    const x = NV.slugId(v); if (sah.includes(v)) return [v, null]; if (sah.includes(x)) return [x, null];
    if (alias && alias[x] && sah.includes(alias[x])) return [alias[x], `${lbl}: "${v}" diganti "${alias[x]}" (padanan terdekat).`];
    if (label) { const t = label.find((m) => NV.normFrasa(m.label) === NV.normFrasa(v) || NV.normFrasa(m.label).includes(NV.normFrasa(v))); if (t && NV.normFrasa(v).length > 3) return [t.id, `${lbl}: "${v}" dicocokkan ke "${t.id}".`]; }
    return ['', `${lbl}: "${v}" tidak ada di daftar, dikosongkan (bisa dipilih sendiri di formulir).`];
  };
  NV.rapikanTrope = (arr, sah, lbl, catat, cadangan) => {
    let out = []; (Array.isArray(arr) ? arr : (arr ? [arr] : [])).forEach((v) => { const [n, c] = NV.cocokPilihan(v, sah, NV.ALIAS_TROPE, null, lbl); if (c) catat.push(c); if (n && !out.includes(n)) out.push(n); });
    if (out.length > 3) { catat.push(`${lbl}: ${out.length} trope dipangkas menjadi 3.`); out = out.slice(0, 3); }
    if (!out.length && cadangan && sah.includes(cadangan)) { out = [cadangan]; catat.push(`${lbl}: trope diisi "${cadangan}" dari dinamika hubungan.`); }
    return out;
  };

  // Konsep: rapikan isian pilihan yang tertukar (v1.3). Mengembalikan catatan perbaikan.
  NV.rapikanKonsep = (p, k) => {
    const kat = p.snap.katalog; const catat = []; if (!kat || !k || typeof k !== 'object') return catat; let c;
    const ge = NV.genreEfektif(p);
    if (k.dinamika_hubungan && typeof k.dinamika_hubungan === 'object' && kat.dinamika_hubungan) { [k.dinamika_hubungan.jenis, c] = NV.cocokPilihan(k.dinamika_hubungan.jenis, kat.dinamika_hubungan.map((x) => x.id), NV.ALIAS_DINAMIKA, kat.dinamika_hubungan, 'dinamika_hubungan.jenis'); if (c) catat.push(c); if (!k.dinamika_hubungan.jenis && p.setelan.benih && p.setelan.benih.dinamika) { k.dinamika_hubungan.jenis = p.setelan.benih.dinamika; catat.push('dinamika_hubungan.jenis diisi dari kunci pembeda.'); } }
    if (typeof k.jenis_teka_teki === 'string' && k.jenis_teka_teki) { [k.jenis_teka_teki, c] = NV.cocokPilihan(k.jenis_teka_teki, kat.jenis_teka_teki.map((x) => x.id), NV.ALIAS_TEKA, kat.jenis_teka_teki, 'jenis_teka_teki'); if (c) catat.push(c); }
    if (typeof k.jenis_latar === 'string' && k.jenis_latar && !kat.jenis_latar.includes(k.jenis_latar)) { [k.jenis_latar, c] = NV.cocokPilihan(k.jenis_latar, kat.jenis_latar, null, kat.jenis_latar.map((x) => ({ id: x, label: x })), 'jenis_latar'); if (c) catat.push(c); if (!k.jenis_latar && p.setelan.benih && p.setelan.benih.jenis_latar) k.jenis_latar = p.setelan.benih.jenis_latar; }
    if (k.trope_dipakai) k.trope_dipakai = NV.rapikanTrope(k.trope_dipakai, ge.trope.map((x) => x.id), 'trope_dipakai', catat, k.dinamika_hubungan ? NV.ALIAS_TROPE[k.dinamika_hubungan.jenis] : '');
    if (Array.isArray(k.emosi_dijanjikan) && k.emosi_dijanjikan.length > 4) { k.emosi_dijanjikan = k.emosi_dijanjikan.slice(0, 4); catat.push('emosi_dijanjikan dipangkas menjadi 4.'); }
    if (Array.isArray(k.judul_alternatif) && k.judul_alternatif.length > 4) { k.judul_alternatif = k.judul_alternatif.slice(0, 4); catat.push('judul_alternatif dipangkas menjadi 4.'); }
    if (k.dinamika_hubungan && Array.isArray(k.dinamika_hubungan.momen_kunci) && k.dinamika_hubungan.momen_kunci.length > 6) { k.dinamika_hubungan.momen_kunci = k.dinamika_hubungan.momen_kunci.slice(0, 6); catat.push('momen_kunci dipangkas menjadi 6.'); }
    return catat;
  };

  // Bersihkan artefak antarmuka chat: penanda sitasi, tautan markdown [teks](url), <url>
  NV.bersihkanSitasi = (s) => String(s).replace(/[\ue000-\uf8ff]/g, '').replace(/【[^】]*】/g, '').replace(/\bcite(?:turn\d+\w*)+/g, '').replace(/\[([^\[\]\n]*)\]\((https?:\/\/[^)\s]+)\)/g, '$2').replace(/<(https?:\/\/[^>\s]+)>/g, '$1');
  // Ambil objek JSON terluar yang memuat kunci tertentu (bila AI tidak memakai penanda)
  NV.cariObjekJSON = (teks, kunci) => {
    const t = NV.buangPagar(teks); let i = t.indexOf('{');
    while (i >= 0) {
      let d = 0, str = false, esc = false;
      for (let j = i; j < t.length; j++) {
        const c = t[j];
        if (str) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') str = false; continue; }
        if (c === '"') str = true; else if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { const pot = t.slice(i, j + 1); if (pot.includes(`"${kunci}"`)) { try { return JSON.parse(pot); } catch (e) { /* lanjut */ } } break; } }
      }
      i = t.indexOf('{', i + 1);
    }
    return null;
  };
  // Pesan lanjutan bila AI menjawab dalam bentuk laporan biasa: minta ubah ke format baku
  NV.promptRisetFormat = (PAKET, input, arsip, acuan) => {
    const full = NV.promptRiset(PAKET, input, arsip, acuan); const i = full.indexOf('[PILIHAN YANG SAH');
    return `Terima kasih. Sekarang ubah SELURUH hasil risetmu di atas menjadi data terstruktur sesuai aturan di bawah. Jangan menambah penjelasan. Pakai hanya judul, tren, dan tautan yang memang sudah kamu temukan; bila ada isian yang kurang, telusuri lagi seperlunya.\n\n${full.slice(i)}`;
  };
  NV.validasiRiset = (PAKET, input, mentah, arsip, sekarang) => {
    const bersih = NV.bersihkanSitasi(mentah);
    const u = NV.uraiJawaban(bersih, ['RISET'], { longgar: true }); let isu = []; let r = null;
    if (u.bagian.RISET) {
      isu = [...u.isu];
      let j = NV.uraiJSON(u.bagian.RISET.isi, 'RISET');
      if (!j.nilai) { const o = NV.cariObjekJSON(u.bagian.RISET.isi, 'angle'); if (o) j = { nilai: o, isu: [] }; }
      j.isu.forEach((x) => { if (x.kode === 'json_kotor') x.tingkat = 'PERINGATAN'; });
      isu = isu.concat(j.isu); r = j.nilai;
    } else {
      r = NV.cariObjekJSON(bersih, 'angle');
      if (r) isu.push(NV.isu('PERINGATAN', 'format', 'Penanda ===RISET=== tidak ditemukan, tetapi data JSON riset berhasil diambil dari jawaban.'));
      else isu = [...u.isu, NV.isu('GAGAL', 'format_riset', 'Data riset (JSON berisi "angle") tidak ditemukan. Salin prompt "Ubah ke format" lalu kirim ke chat yang sama, kemudian tempel jawabannya di sini.')];
    }
    {
      if (r) {
        const o = NV.perbaikiObjek(r); r = o.nilai;
        // Riset hanyalah bahan isian formulir: semua yang bisa dirapikan dirapikan, sisanya cukup peringatan.
        const kat = PAKET.KATALOG; const catat = []; const rom = NV.romanceDi(input); const inti = input.peran_uang === 'inti';
        const tropeSah = NV.trope2Genre(PAKET, input.genre_utama, input.genre_sekunder).map((x) => x.id);
        if (r.angle && !Array.isArray(r.angle)) r.angle = [r.angle];
        r.angle = (Array.isArray(r.angle) ? r.angle : []).filter((a) => a && typeof a === 'object' && (a.premis || a.nama));
        r.angle.forEach((a) => { if (a.skor && typeof a.skor === 'object') NV.KRITERIA_RISET.forEach((k) => { const v = Math.round(Number(a.skor[k.id])); if (v >= 1 && v <= 10) a.skor[k.id] = v; }); a.total = NV.skorRiset(a); });
        r.angle.sort((x, y) => y.total - x.total);
        if (r.angle.length > 5) { catat.push(`${r.angle.length} angle dipangkas menjadi 5 (skor tertinggi).`); r.angle = r.angle.slice(0, 5); }
        if (r.angle.length && r.angle.length < 5) isu.push(NV.isu('PERINGATAN', 'riset_jumlah', `Hanya ${r.angle.length} ide; prompt meminta 5.`));
        r.angle.forEach((a, i) => { if (!a.total) isu.push(NV.isu('PERINGATAN', 'riset_skor', `angle[${i}] "${a.nama || ''}" tanpa skor lengkap.`)); if (!a.kelemahan || /^(tidak ada|-|none)$/i.test(String(a.kelemahan).trim())) isu.push(NV.isu('PERINGATAN', 'riset_kelemahan', `angle[${i}] "${a.nama || ''}" tidak menyebut kelemahan terbesar.`)); });
        if (r.angle.filter((a) => a.total >= 9).length > 1) isu.push(NV.isu('PERINGATAN', 'riset_kalibrasi', 'Lebih dari satu ide bernilai 9 ke atas; penilaian kemungkinan terlalu murah hati.'));
        r.angle.forEach((a, i) => {
          const L = `angle[${i}]`; let c;
          if (!a.nama) a.nama = NV.potong(a.premis, 5).replace(/…$/, '');
          if (!a.premis) a.premis = a.nama;
          [a.dinamika, c] = NV.cocokPilihan(a.dinamika, kat.dinamika_hubungan.map((x) => x.id), NV.ALIAS_DINAMIKA, kat.dinamika_hubungan, L + '.dinamika'); if (c) catat.push(c);
          if (!a.dinamika && rom) { const dariTrope = (Array.isArray(a.trope) ? a.trope : []).map((t) => NV.ALIAS_DINAMIKA[NV.slugId(t)] || (kat.dinamika_hubungan.some((x) => x.id === NV.slugId(t)) ? NV.slugId(t) : '')).find(Boolean); if (dariTrope) { a.dinamika = dariTrope; catat.push(`${L}.dinamika diisi "${dariTrope}" dari trope.`); } }
          [a.jenis_teka_teki, c] = NV.cocokPilihan(a.jenis_teka_teki, kat.jenis_teka_teki.map((x) => x.id), NV.ALIAS_TEKA, kat.jenis_teka_teki, L + '.jenis_teka_teki'); if (c) catat.push(c);
          [a.jenis_latar, c] = NV.cocokPilihan(a.jenis_latar, kat.jenis_latar, null, kat.jenis_latar.map((x) => ({ id: x, label: x })), L + '.jenis_latar'); if (c) catat.push(c);
          [a.mekanisme_uang, c] = NV.cocokPilihan(a.mekanisme_uang, kat.mekanisme_uang.map((x) => x.id), null, kat.mekanisme_uang, L + '.mekanisme_uang'); if (c && inti) catat.push(c);
          a.trope = NV.rapikanTrope(a.trope, tropeSah, L + '.trope', catat, NV.ALIAS_TROPE[a.dinamika] || a.dinamika);
          if (!['aman', 'variasi', 'berani'].includes(a.peran)) a.peran = r.angle.length <= 3 ? (['aman', 'variasi', 'berani'][i] || 'variasi') : '';
        });
        (r.pembanding || []).forEach((x) => { if (x && typeof x.tautan === 'string') x.tautan = x.tautan.trim().replace(/[).,;]+$/, ''); });
        catat.forEach((x) => isu.push(NV.isu('PERINGATAN', 'dirapikan', x)));
        if (!r.angle.length) isu.push(NV.isu('GAGAL', 'riset_angle', 'Tidak ada angle yang bisa dipakai. Kirim prompt "Ubah ke format" di chat yang sama.'));
        const isuSkema = []; NV.cekSkema(r, NV.skemaRiset(PAKET, input), 'riset', isuSkema);
        isuSkema.forEach((x) => { x.tingkat = 'PERINGATAN'; isu.push(x); });
        const kini = sekarang ? new Date(sekarang) : new Date();
        (r.tren || []).forEach((t, i) => { if (!t || !/^\d{4}-\d{2}/.test(t.tanggal || '')) return; const d = new Date(t.tanggal.length === 7 ? t.tanggal + '-01' : t.tanggal); const bln = (kini - d) / (30.44 * 864e5); if (bln > 18) isu.push(NV.isu('PERINGATAN', 'riset_lama', `tren[${i}] bersumber ${t.tanggal} (lebih dari 18 bulan lalu).`)); if (bln < -1) isu.push(NV.isu('GAGAL', 'riset_tanggal', `tren[${i}] bertanggal di masa depan (${t.tanggal}).`)); });
        const ang = Array.isArray(r.angle) ? r.angle.filter(Boolean) : [];
        if (input.peran_uang === 'inti' && new Set(ang.map((a) => a.mekanisme_uang)).size !== ang.length) isu.push(NV.isu('PERINGATAN', 'riset_angle', 'Setiap angle harus memakai mekanisme uang yang berbeda.'));
        if (ang.length === 3 && ang.every((a) => a.peran) && new Set(ang.map((a) => a.peran)).size !== 3) isu.push(NV.isu('PERINGATAN', 'riset_angle', 'Ketiga angle harus berperan berbeda: aman, variasi, dan berani.'));
        ang.forEach((g, i) => { NV.cekDuniaKhusus(null, [g.profesi_protagonis, g.latar, g.premis, g.lapisan_uang].join(' '), `angle[${i}]`, input.arah_rasa || '', PAKET.KONFIG.dunia_khusus).forEach((x) => { x.tingkat = 'PERINGATAN'; g.catatan = (g.catatan || []).concat(x.pesan); isu.push(x); }); });
        if (new Set(ang.map((a) => NV.normFrasa(a.profesi_protagonis))).size !== ang.length) isu.push(NV.isu('PERINGATAN', 'riset_angle', 'Setiap angle harus memakai profesi protagonis yang berbeda.'));
        (arsip || []).forEach((a) => ang.forEach((g, i) => {
          if (input.peran_uang === 'inti' && a.mekanisme_uang && g.mekanisme_uang === a.mekanisme_uang) isu.push(NV.isu('PERINGATAN', 'mirip_mekanisme', `angle[${i}] memakai mekanisme uang yang sama dengan "${a.judul}".`));
          if (a.profesi && NV.normFrasa(g.profesi_protagonis) === NV.normFrasa(a.profesi)) isu.push(NV.isu('PERINGATAN', 'mirip_profesi', `angle[${i}] memakai profesi protagonis yang sama dengan "${a.judul}".`));
        }));
        NV.cekBatasKonten(NV.teksDariObjek(r), PAKET.DNA, []).forEach((x) => { if (x.tingkat !== 'GAGAL') x.tingkat = 'PERINGATAN'; isu.push(x); });
      }
    }
    isu.forEach((x) => { if (x.kode === 'riset_tanggal') x.tingkat = 'PERINGATAN'; });
    return { riset: r, isu };
  };
  // Terapkan angle terpilih menjadi isian setelan proyek baru
  NV.setelanDariRiset = (r, idx) => {
    const a = r.angle[idx]; const pb = (r.pembanding || []).map((x) => `${x.judul}${x.platform ? ' (' + x.platform + ')' : ''}`);
    return {
      pembaca_sasaran: r.pembaca_sasaran, pembanding: pb.slice(0, 5),
      catatan_tren: (r.tren || []).map((t) => `${t.tren} (${t.tanggal})`).join('; ') + ((r.jenuh || []).length ? `. Hindari yang mulai jenuh: ${r.jenuh.join('; ')}` : ''),
      arahan: `Angle "${a.nama}" (${a.peran || '-'}): ${a.premis} Keunikan: ${a.keunikan} ${a.arahan}${a.lapisan_uang ? ` Lapisan uang: ${a.lapisan_uang}` : ''}${a.trope && a.trope.length ? ` Trope yang disarankan: ${a.trope.join(', ')}.` : ''}`,
      latar: a.latar,
      benih: { profesi: NV.kata(a.profesi_protagonis || '').slice(0, 6).join(' '), mekanisme_uang: a.mekanisme_uang || '', jenis_latar: a.jenis_latar, jenis_teka_teki: a.jenis_teka_teki || '', dinamika: a.dinamika || '' }
    };
  };

  // ======================================================================
  // 6c. v1.5: PEMISAH, KATA PUBLIK, AJAKAN, LOKASI FIKTIF, MUTU LINTAS NOVEL, BAHASA INGGRIS, ADAPTASI
  // ======================================================================
  NV.v15 = (p) => NV.versiAngka(p && p.snap && p.snap.versi_prompt) >= 1.5;
  NV.v16 = (p) => NV.versiAngka(p && p.snap && p.snap.versi_prompt) >= 1.6;
  NV.v17 = (p) => NV.versiAngka(p && p.snap && p.snap.versi_prompt) >= 1.7;
  NV.romansaDewasa = (p) => !!(p && p.snap && p.snap.dna && p.snap.dna.batas_konten && p.snap.dna.batas_konten.romansa_dewasa);
  NV.adaKomedi = (p) => !!(p && p.snap && ((p.snap.genre_utama && p.snap.genre_utama.id === 'komedi_romantis') || (p.snap.genre_sekunder && p.snap.genre_sekunder.id === 'komedi_romantis')));
  NV.romanceUtama = (p) => !!(p && p.snap && p.snap.genre_utama && NV.GENRE_ROMANCE.includes(p.snap.genre_utama.id));
  // Rubrik bergambar (v1.15): gambaran nilai 9 dan nilai 6 per aspek. Dipakai SAMA di prompt penulis dan prompt kritikus.
  NV.RUBRIK = {
    hook: ['Kalimat pertama langsung mengusik (tindakan, dialog, atau detail ganjil); dalam setengah halaman pembaca tahu apa yang dipertaruhkan.', 'Dibuka dengan suasana, cuaca, atau penjelasan; pertanyaan baru muncul setelah beberapa paragraf.'],
    emosi: ['Emosi sampai lewat tindakan kecil, benda, dan pilihan sulit; ada satu momen yang membuat dada sesak atau tersenyum tanpa emosi dinamai.', 'Emosi dinamai langsung ("ia sedih", "rasa cemas"); reaksi umum yang bisa terjadi pada siapa saja.'],
    logika: ['Setiap keputusan tokoh punya alasan yang terlihat; sebab-akibat rapat; tidak ada kebetulan yang menyelesaikan masalah.', 'Tokoh bertindak demi plot; ada lompatan yang tidak dijelaskan.'],
    konsistensi: ['Semua detail benda, tulisan, waktu, dan tempat cocok di dalam bab dan dengan bab sebelumnya; tokoh hanya tahu apa yang memang sudah ia ketahui.', 'Ada detail yang berubah antaradegan (isi kertas, letak benda, jam) atau tokoh tahu hal yang belum ia ketahui.'],
    gaya_suara: ['Detail konkret yang khas dan segar, ritme kalimat bervariasi, humor kering dari situasi; narasi terasa punya suara sendiri.', 'Kalimat aman dan umum, ritme seragam, deskripsi klise.'],
    dramatisasi: ['Ketegangan tumbuh dari situasi yang logis dengan reaksi proporsional; puncak emosi terasa layak.', 'Reaksi berlebihan, teriakan, atau air mata tanpa pemicu yang cukup.'],
    cliffhanger: ['Bab berhenti tepat di titik terkuat: pertanyaan baru, keputusan menggantung, pengungkapan, atau momen manis yang terputus; pembaca tidak tahan untuk tidak lanjut.', 'Bab ditutup dengan rangkuman, renungan, atau tokoh tidur.'],
    penasaran: ['Bab membuka pertanyaan yang lebih besar daripada yang dijawab; taruhan naik; pembaca merasa rugi bila berhenti.', 'Semua pertanyaan bab terjawab rapi; tidak ada yang mendorong lanjut.'],
    chemistry: ['Interaksi pasangan spesifik dan hanya cocok untuk mereka: saling sindir, perhatian kecil, jarak yang menyempit; pembaca berdebar.', 'Pasangan sekadar berada di adegan yang sama; dialognya bisa diucapkan siapa saja.'],
    rasa_romansa: ['Kerinduan terasa: tokoh memperhatikan detail kecil pasangan, menahan diri, nyaris bersentuhan; hubungan bergeser maju atau mundur di bab ini.', 'Romansa hanya disebut atau terjadi di latar; hubungan tidak bergerak.'],
    humor: ['Pembaca tertawa karena situasi dan karakter: salah paham yang logis, timing tepat, lelucon berulang yang berkembang.', 'Lelucon tempelan atau tokoh yang hanya disebut lucu.'],
    keadilan_petunjuk: ['Petunjuk ditanam terlihat tetapi tidak mencolok; jawaban terasa mengejutkan sekaligus adil.', 'Jawaban bergantung pada informasi yang disembunyikan dari pembaca.'],
    kebaruan: ['Premis punya satu sudut yang belum pernah dipakai pembanding maupun karya byLia sebelumnya.', 'Premis bisa ditukar dengan judul laris lain tanpa terasa bedanya.'],
    pasar: ['Pembaca sasaran langsung mengenali dirinya; trope yang dicari dipenuhi dengan cara segar.', 'Sasaran kabur atau trope dipakai apa adanya.'],
    tokoh: ['Keinginan tokoh utama bertabrakan dengan kebutuhan batinnya; luka dan rahasia mendorong pilihan, bukan hiasan.', 'Tokoh punya sifat tetapi tidak punya pertentangan batin.'],
    janji_pembaca: ['Janji emosi jelas sejak logline dan dibayar penuh di akhir.', 'Pembaca tidak tahu akan mendapat pengalaman apa.'],
    poros_genre: ['Poros genre menggerakkan setiap bab; halangan tumbuh dan dibayar di klimaks.', 'Poros genre hanya hadir di sebagian bab.']
  };
  NV.STANDAR_EDITOR = `[STANDAR EDITOR PROFESIONAL & PEMBACA (dipakai juga oleh kritikus)]
- Setiap adegan punya tujuan tokoh, hambatan, dan hasil yang mengubah keadaan.
- Keinginan (want) tokoh utama bertabrakan dengan kebutuhan batinnya (need); perubahan tokoh dibayar di klimaks.
- Taruhan naik dari bab ke bab; tidak ada bab yang hanya mengulang keadaan.
- Setiap janji dan setup di awal dibayar di akhir; tidak ada penyelesaian oleh kebetulan atau pihak luar.
- Trope genre dipenuhi dengan cara segar; solusi tidak tertebak sejak awal.
- Pembaca terikat pada tokoh sejak bab 1; imbalan emosi di klimaks benar-benar terasa.
- Sudut pandang disiplin; dialog punya makna tersirat; kalimat segar tanpa klise.`;
  NV.blokRubrik = (aspek) => aspek.filter((a) => a.id !== 'batas_konten').map((a) => { const r = NV.RUBRIK[a.id]; return `- ${a.id} (ambang ${a.min}): ${a.label}${r ? `\n   Nilai 9: ${r[0]}\n   Nilai 6: ${r[1]}` : ''}`; }).join('\n');
  NV.babGratis = (p) => { const g = p && p.rilis && Number.isInteger(p.rilis.gratis) ? p.rilis.gratis : 3; return Math.max(1, Math.min(g, (p && p.setelan && p.setelan.target_bab) || g)); };
  NV.ASPEK_GRATIS = ['hook', 'emosi', 'chemistry', 'cliffhanger', 'penasaran'];
  // Retensi bertahap: berapa persen pembaca bab sebelumnya yang lanjut
  NV.retensiBertahap = (baris) => { const b = (baris || []).filter((x) => x && Number.isFinite(+x.pembaca)).sort((x, y) => x.no - y.no); return b.slice(1).map((x, i) => ({ dari: b[i].no, ke: x.no, persen: b[i].pembaca ? Math.round((+x.pembaca / +b[i].pembaca) * 100) : null })); };
  NV.TEMPAT = () => {
    if (!root.NV_TEMPAT && typeof module !== 'undefined' && typeof require === 'function') { try { const t = require('./tempat.js'); if (t && t.nyata) root.NV_TEMPAT = t; } catch (e) { /* abaikan */ } }
    return root.NV_TEMPAT || { nyata: [], ambigu: [], negara: [] };
  };

  // Pemisah adegan selalu berdiri di paragraf sendiri
  NV.rapikanPemisah = (teks) => {
    const asal = String(teks == null ? '' : teks);
    // varian pemisah (- * *, * * -, ***, * *, • * *, ~ ~ ~) diseragamkan dulu menjadi * * *, juga bila menempel di tengah baris
    let t = asal.replace(/^[ \t]*(?:[*~#=•◆◇·\-–—][ \t]*){3,}$/gm, (m) => (/[*~#•◆◇·]/.test(m) ? '* * *' : m))
      .replace(/(^|[ \t\n])(?:[-–—•·~#][ \t]?)?\*[ \t]?\*(?:[ \t]?[*\-–—•·~#])?(?=[ \t\n]|$)/g, (m, a) => `${a}* * *`);
    t = t.replace(/[ \t]*\n?[ \t]*\*[ \t]?\*[ \t]?\*(?!\*)[ \t]*\n?[ \t]*/g, '\n\n* * *\n\n').replace(/\n{3,}/g, '\n\n');
    t = t.replace(/^\s*\n/, '');
    return { teks: t, berubah: t !== asal };
  };
  // Kata "novela" tidak dipakai di teks yang dibaca publik
  NV.gantiNovela = (s) => String(s).replace(/\bNOVELA\b/g, 'NOVEL').replace(/\bNovela\b/g, 'Novel').replace(/\bnovela\b/g, 'novel');
  NV.gantiNovelaTagar = (t) => String(t).replace(/NOVELA/g, 'NOVEL').replace(/Novela/g, 'Novel').replace(/novela/g, 'novel');
  // Tagar v1.6: maksimal 5, #novelbylia di depan; #NovelBersih diganti #RomanceManis bila tingkat sentuhan bukan "bersih"
  NV.rapikanTagar = (p, tg) => {
    const st = NV.v16(p) ? NV.sentuhan(p) : null;
    let d = (tg || []).map((x) => (st && st.id !== 'bersih' && /^#novelbersih$/i.test(x) ? '#RomanceManis' : x)); d = d.filter((x, i) => d.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);
    const inti = d.find((x) => /^#novelbylia$/i.test(x)) || '#novelbylia'; return [inti, ...d.filter((x) => !/^#novelbylia$/i.test(x))].slice(0, 5);
  };
  NV.perbaikiPublik = (o) => { const jalan = (x) => (typeof x === 'string' ? NV.gantiNovela(x) : Array.isArray(x) ? x.map(jalan) : x && typeof x === 'object' ? (Object.keys(x).forEach((k) => { x[k] = jalan(x[k]); }), x) : x); return jalan(o); };

  // Cara ajakan promosi: 'bio' (link di bio, bawaan) atau 'komen' (komentar lalu dikirimi lewat DM)
  NV.caraAjakan = (p) => (p.rilis && p.rilis.cara_ajakan) || 'bio';
  NV.POLA_AJAKAN_DM = /(?:\b(?:komen(?:tar)?(?:kan|in)?|comment)\b[^.!?\n]{0,40}\b(?:DM|kirim\w*|send|dapat(?:kan)?\s+(?:link|tautan)|dapet\s+link|get\s+the\s+link)\b|\bDM\b|\bdirect message\b|\binbox\b|\bkirim(?:kan|in)?\s+(?:link|tautan))/i;
  NV.blokAjakan = (p) => (NV.caraAjakan(p) === 'komen'
    ? '[AJAKAN]\nAjak pembaca berkomentar kata kunci tertentu untuk dikirimi tautan lewat DM. Jangan menyebut "link di bio".'
    : '[AJAKAN]\nSemua ajakan mengarah ke "link di bio". JANGAN meminta pembaca berkomentar untuk dikirimi tautan, dan JANGAN menjanjikan kirim tautan lewat DM.');

  // ---------- Lokasi & nama tempat fiktif ----------
  NV.lokasi = (p) => Object.assign({ jenis: 'indonesia', negara: '' }, (p && p.setelan && p.setelan.lokasi) || {});
  NV.cekNamaTempat = (daftar, label, opsi) => {
    opsi = opsi || {}; if (typeof daftar === 'string') daftar = [daftar];
    const isu = []; const T = NV.TEMPAT();
    const nyata = T.nyata.map(NV.normFrasa).filter(Boolean); const amb = T.ambigu.map(NV.normFrasa).filter(Boolean);
    (daftar || []).forEach((nama) => {
      if (typeof nama !== 'string' || !nama.trim()) return; const n = NV.normFrasa(nama); const pad = ` ${n} `;
      let hit = nyata.find((r) => n === r || pad.includes(` ${r} `));
      if (!hit) hit = amb.find((r) => n === r || new RegExp(`(?:^| )(?:kota|kabupaten|kab|provinsi) ${NV.escRe(r)}(?: |$)|(?:^| )${NV.escRe(r)} (?:city|regency)(?: |$)`).test(n));
      if (hit) isu.push(NV.isu('GAGAL', 'tempat_nyata', `${label}: "${nama}" memakai nama tempat nyata ("${hit}"). Semua nama tempat harus fiktif.`));
      const kata = nama.trim().split(/\s+/);
      if (opsi.alay !== false && (/\d/.test(nama) || /(\p{L})\1\1/iu.test(nama) || /[^\p{L}\s'’.&-]/u.test(nama) || /\p{Ll}\p{Lu}/u.test(nama) || kata.length > 5 || (nama.length > 4 && nama === nama.toUpperCase()))) isu.push(NV.isu('GAGAL', 'nama_alay', `${label}: "${nama}" tidak terdengar alami (angka, simbol, huruf berulang, kapital acak, atau terlalu panjang). Buat nama yang wajar dan mudah diucapkan.`));
    });
    return isu;
  };
  // Peringatan saja: nama tempat nyata yang muncul di naskah (nama negara pada latar luar negeri dibolehkan)
  NV.cekTempatNaskah = (p, naskah) => {
    const T = NV.TEMPAT(); const l = NV.lokasi(p); const low = ` ${NV.normFrasa(naskah)} `;
    const izin = new Set([...(T.negara || [])].map(NV.normFrasa));
    if (l.jenis !== 'indonesia') izin.add('indonesia');
    const hit = T.nyata.map(NV.normFrasa).filter((r) => r && r.length > 3 && !izin.has(r) && low.includes(` ${r} `));
    return hit.length ? [NV.isu('PERINGATAN', 'tempat_nyata', `Naskah menyebut nama tempat nyata: ${[...new Set(hit)].slice(0, 6).join(', ')}. Latar byLia memakai nama fiktif; ganti bila itu latar cerita.`)] : [];
  };
  NV.blokLokasi = (p) => {
    const l = NV.lokasi(p);
    const tempat = l.jenis === 'luar_negeri' ? `${l.negara || 'luar negeri'}, di kota atau daerah FIKTIF di negara itu (tokoh Indonesia yang merantau boleh dan disarankan)` : l.jenis === 'dunia_fiksi' ? 'dunia rekaan sepenuhnya (negeri dan kota fiktif dengan budaya dan aturan yang konsisten)' : 'Indonesia, di kota atau daerah FIKTIF';
    return `[LATAR & NAMA TEMPAT: FIKTIF]
- Lokasi: ${tempat}.
- SEMUA nama kota, kompleks, jalan, toko, kafe, sekolah, kantor, dan perusahaan WAJIB fiktif. Jangan memakai nama kota, kabupaten, provinsi, atau tempat terkenal yang nyata${l.jenis === 'luar_negeri' ? ' (nama negara boleh disebut)' : ''}. Mesin memeriksa.
- Nama harus terdengar alami seperti nama tempat sungguhan, mudah diucapkan, 1-4 kata, unik tetapi tidak lebay: tanpa angka, simbol, huruf berulang, ejaan dibuat-buat, atau kapital acak. Contoh gaya: Kompleks Taman Seruni, Kedai Teduh Pagi, Kota Larasmaya.
- Tulis semua nama tempat penting di isian nama_tempat (2-10 butir).${l.jenis === 'luar_negeri' ? '\n- Detail budaya, kebiasaan, musim, mata uang, dan sistem sehari-hari harus tepat untuk negara itu, tanpa menyebut institusi, merek, atau tempat nyata.' : ''}`;
  };

  // ---------- Mutu lintas bab & lintas novel ----------
  NV.kritikBab = (b) => (b && ((b.final && b.final.kritik) || (b.kritik && b.kritik.nilai))) || null;
  NV.SARAN_ASPEK = {
    hook: 'buka bab dengan aksi, dialog, atau detail yang mengusik; tutup dengan pertanyaan yang kuat',
    emosi: 'tunjukkan emosi lewat tindakan, benda, dan pilihan tokoh, bukan dengan menamai perasaan',
    logika: 'perjelas sebab-akibat dan alasan setiap keputusan tokoh',
    konsistensi: 'cocokkan setiap detail dengan Story Bible dan bab sebelumnya',
    gaya_suara: 'perbanyak detail konkret yang khas, variasikan ritme kalimat, beri humor kering dari situasi',
    dramatisasi: 'kurangi reaksi berlebihan; biarkan ketegangan tumbuh dari situasi yang logis',
    cliffhanger: 'akhiri bab dengan kalimat yang membuat pembaca ingin membuka bab berikutnya',
    chemistry: 'beri momen interaksi kecil yang spesifik antara pasangan utama',
    keadilan_petunjuk: 'tanam petunjuk secara adil dan terlihat, tanpa menyembunyikan informasi penting'
  };
  // Nama tokoh/tempat diganti "[nama]" agar pola seperti "lalu menatap [nama] dengan" tetap terhitung; angka dilewati
  NV.ngram = (teks, n, abaikan) => {
    const nama = abaikan.nama || new Set();
    const w = NV.kata(NV.untukBanding(teks)).map((x) => x.toLowerCase()).map((x) => (nama.has(x) ? '[nama]' : x)); const out = new Map();
    for (let i = 0; i + n <= w.length; i++) { const g = w.slice(i, i + n); if (g.some((x) => abaikan.has(x) || /^\d+$/.test(x)) || g.filter((x) => x === '[nama]').length > 1) continue; const k = g.join(' '); out.set(k, (out.get(k) || 0) + 1); }
    return out;
  };
  NV.abaikanUlang = (p) => {
    const s = new Set(); s.nama = new Set(); const umum = new Set((p.snap.bahasa.kapital_diizinkan || []).map((x) => String(x).toLowerCase()));
    (NV.namaDiizinkan ? [...NV.namaDiizinkan(p)] : []).forEach((x) => NV.kata(String(x).toLowerCase()).forEach((w) => { if (!umum.has(w) && w.length > 1) s.nama.add(w); }));
    [...(NV.KATA_ANGKA || [])].forEach((w) => s.add(w)); ['nomor', 'rupiah', 'ribu', 'juta'].forEach((w) => s.add(w)); return s;
  };
  NV.laporanMutu = (p) => {
    const bab = NV.pastikanBab(p).filter((b) => b.status === 'terkunci' && b.final);
    const skor = {}; const masalah = {};
    bab.forEach((b) => { const k = NV.kritikBab(b); if (!k) return; Object.entries(k.skor || {}).forEach(([a, v]) => { (skor[a] = skor[a] || []).push(v); }); (k.masalah || []).forEach((m) => { if (m && m.aspek) masalah[m.aspek] = (masalah[m.aspek] || 0) + 1; }); });
    const rata = Object.fromEntries(Object.entries(skor).map(([a, v]) => [a, Math.round((v.reduce((x, y) => x + y, 0) / v.length) * 100) / 100]));
    const minA = (id) => { const a = NV.aspekKritik(p, 'bab').find((x) => x.id === id); return a ? a.min : 7; };
    const lemah = Object.entries(rata).filter(([a, v]) => a !== 'batas_konten' && v < minA(a) + 0.6).sort((x, y) => x[1] - y[1]).map(([a, v]) => ({ id: a, rata: v }));
    const abaikan = NV.abaikanUlang(p); const total = new Map(); const sebaran = new Map();
    bab.forEach((b) => { NV.ngram(b.final.naskah, 4, abaikan).forEach((c, g) => { total.set(g, (total.get(g) || 0) + c); sebaran.set(g, (sebaran.get(g) || 0) + 1); }); });
    const henti = new Set(p.snap.bahasa.kata_henti || []);
    const frasa = [...total.entries()].filter(([g, c]) => c >= 5 && sebaran.get(g) >= 3 && g.split(' ').filter((x) => !henti.has(x)).length >= 2).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([g, c]) => ({ frasa: g, n: c, bab: sebaran.get(g) }));
    return { judul: (p.konsep.final || {}).judul, bab: bab.length, rata, lemah, frasa, masalah };
  };
  NV.pelajaranDari = (daftar, kecualiId) => {
    const laporan = (daftar || []).filter((x) => x && x.id !== kecualiId && x.konsep && x.konsep.final && (x.bab || []).filter((b) => b && b.status === 'terkunci').length >= 3).map(NV.laporanMutu);
    if (!laporan.length) return null;
    const kumpul = {}; laporan.forEach((l) => Object.entries(l.rata).forEach(([a, v]) => (kumpul[a] = kumpul[a] || []).push(v)));
    const rata = Object.fromEntries(Object.entries(kumpul).map(([a, v]) => [a, Math.round((v.reduce((x, y) => x + y, 0) / v.length) * 100) / 100]));
    const lemah = Object.entries(rata).filter(([a, v]) => a !== 'batas_konten' && v < 7.6).sort((x, y) => x[1] - y[1]).slice(0, 4).map(([a, v]) => ({ id: a, rata: v }));
    const frasa = []; laporan.forEach((l) => l.frasa.forEach((f) => { if (!frasa.some((x) => x.frasa === f.frasa)) frasa.push(f); }));
    return { dari: laporan.map((l) => l.judul), rata, lemah, frasa: frasa.sort((a, b) => b.n - a.n).slice(0, 15) };
  };
  // ---------- BANK PELAJARAN (v1.15): penolakan mesin + masalah editor + catatan manual dari SEMUA proyek ----------
  NV.KODE_TEKNIS = ['skema', 'kosong', 'markdown', 'teks_luar', 'urutan_tahap', 'urutan_bab', 'nomor_bab', 'kutipan_palsu', 'riset_tanggal', 'riset_angle'];
  NV.bankPelajaran = (daftar, catatanGlobal) => {
    const mesin = {}; const editor = {}; const catatan = [];
    (daftar || []).forEach((x) => {
      if (!x) return; const judul = (x.konsep && x.konsep.final && x.konsep.final.judul) || (x.setelan && x.setelan.judul_kerja) || '';
      const tahap = [x.konsep, x.kerangka, ...(x.bab || []), x.bonus].filter(Boolean);
      tahap.forEach((t) => (t.draf || []).forEach((d) => {
        (d.isu || []).filter((i) => i && i.tingkat === 'GAGAL' && !NV.KODE_TEKNIS.includes(i.kode)).forEach((i) => { const m = mesin[i.kode] = mesin[i.kode] || { n: 0, contoh: [] }; m.n++; if (m.contoh.length < 2 && !m.contoh.includes(i.pesan)) m.contoh.push(NV.potong(i.pesan, 30)); });
        const ms = d.kritik && d.kritik.nilai && Array.isArray(d.kritik.nilai.masalah) ? d.kritik.nilai.masalah : [];
        ms.filter((m) => m && m.aspek && m.aspek !== 'batas_konten').forEach((m) => { const e = editor[m.aspek] = editor[m.aspek] || { n: 0, contoh: [] }; e.n++; if (e.contoh.length < 2) e.contoh.push({ masalah: NV.potong(m.masalah || '', 20), kutipan: NV.potong(m.kutipan || '', 15), saran: NV.potong(m.saran || '', 20) }); });
      }));
      (x.catatan || []).forEach((c) => c && c.teks && catatan.push({ teks: NV.potong(c.teks, 40), waktu: c.waktu || '', sumber: judul }));
    });
    (catatanGlobal || []).forEach((c) => c && c.teks && catatan.push({ teks: NV.potong(c.teks, 40), waktu: c.waktu || '', sumber: 'Umum' }));
    const butir = [
      ...Object.entries(editor).map(([id, e]) => ({ jenis: 'editor', id, n: e.n, aturan: NV.SARAN_ASPEK[id] || `perkuat aspek ${id}`, contoh: e.contoh })),
      ...Object.entries(mesin).map(([id, m]) => ({ jenis: 'mesin', id, n: m.n, aturan: m.contoh[0], contoh: m.contoh }))
    ].sort((a, b) => b.n - a.n);
    return { butir: butir.slice(0, 5), catatan: catatan.sort((a, b) => b.waktu.localeCompare(a.waktu)).slice(0, 5), total: butir.length };
  };
  NV.blokBank = (p) => {
    const B = p.bank; if (!B || (!B.butir.length && !B.catatan.length)) return '';
    return `[BANK PELAJARAN: KESALAHAN YANG PALING SERING DITOLAK DI NASKAH byLia. JANGAN DIULANG]
${B.butir.map((b, i) => b.jenis === 'editor' ? `${i + 1}. ${b.id} (${b.n}× dicatat editor): ${b.aturan}.${b.contoh.map((c) => `\n   Contoh masalah: ${c.masalah}${c.kutipan ? ` (teks: "${c.kutipan}")` : ''}${c.saran ? `; perbaikan: ${c.saran}` : ''}.`).join('')}` : `${i + 1}. Aturan mesin "${b.id}" (${b.n}× ditolak): ${b.aturan}`).join('\n')}${B.catatan.length ? `\nCatatan penulis:\n${B.catatan.map((c) => `- ${c.teks}`).join('\n')}` : ''}`;
  };
  NV.blokPelajaran = (p) => {
    const bank = NV.blokBank(p); const L = p.pelajaran; if (!L || (!L.lemah.length && !L.frasa.length)) return bank;
    return `[CATATAN MUTU DARI NOVEL byLia SEBELUMNYA: PERBAIKI DI BAB INI]
${L.lemah.length ? `- Aspek yang sering hanya mencapai batas minimum: ${L.lemah.map((a) => `${a.id} (rata ${String(a.rata).replace('.', ',')})`).join(', ')}.\n${L.lemah.map((a) => `  • ${a.id}: ${NV.SARAN_ASPEK[a.id] || 'perkuat aspek ini'}.`).join('\n')}` : ''}
${L.frasa.length ? `- Frasa yang terlalu sering dipakai di novel sebelumnya, HINDARI atau ganti variasinya: ${L.frasa.slice(0, 10).map((f) => `"${f.frasa}"`).join(', ')}.` : ''}`.replace(/\n{2,}/g, '\n') + (bank ? '\n\n' + bank : '');
  };
  // Peringatan (tidak pernah menolak): frasa yang sudah sering dipakai di bab-bab sebelumnya
  NV.kataNamaDiri = (p, teks) => {
    const s = new Set(NV.abaikanUlang(p).nama); const umum = new Set((p.snap.bahasa.kapital_diizinkan || []).map((x) => String(x).toLowerCase()));
    (NV.norm(teks).match(/(?<=[\p{Ll},;][ \t]+)\p{Lu}\p{Ll}+(?:[ \t]+\p{Lu}\p{Ll}+)*/gu) || []).forEach((m) => m.split(/\s+/).forEach((x) => { const w = x.toLowerCase(); if (!umum.has(w) && w.length > 1) s.add(w); }));
    return s;
  };
  NV.cekUlangAntarbab = (p, n, naskah) => {
    if (!NV.v15(p) || n === 1) return [];
    const abaikan = NV.abaikanUlang(p); const henti = new Set(p.snap.bahasa.kata_henti || []);
    const lalu = new Map(); NV.pastikanBab(p).filter((b) => b.status === 'terkunci' && b.final && b.no !== n).forEach((b) => NV.ngram(b.final.naskah, 4, abaikan).forEach((c, g) => lalu.set(g, (lalu.get(g) || 0) + c)));
    const kini = NV.ngram(naskah, 4, abaikan);
    const pel = new Set(((p.pelajaran && p.pelajaran.frasa) || []).map((f) => f.frasa));
    const hit = [...kini.keys()].filter((g) => ((lalu.get(g) || 0) >= 3 || pel.has(g)) && g.split(' ').filter((x) => !henti.has(x)).length >= 2).slice(0, 5);
    return hit.length ? [NV.isu('PERINGATAN', 'ulang_antarbab', `Frasa ini sudah sering dipakai di bab/novel sebelumnya; variasikan bila memungkinkan: ${hit.map((g) => `"${g}"`).join(', ')}.`)] : [];
  };

  // ---------- Bahasa Inggris: pemeriksa ejaan berbasis kamus (Hunspell, dimuat antarmuka) ----------
  NV.SPELLER = null;
  NV.cekEjaInggris = (teks, abaikan) => {
    if (!NV.SPELLER) return [];
    const salah = new Set(); const ab = abaikan || new Set();
    (String(teks).match(/(?:^|[^\p{L}'’])([a-z][a-z'’]*[a-z]|[a-z])(?=$|[^\p{L}'’])/gu) || []).forEach((m) => {
      const w = m.replace(/^[^\p{L}]+/u, '').replace(/’/g, "'"); if (w.length < 2 || ab.has(w) || ab.has(w.replace(/'s$/, ''))) return;
      if (!NV.SPELLER.correct(w) && !NV.SPELLER.correct(w.replace(/'s$/, ''))) salah.add(w);
    });
    const d = [...salah]; if (!d.length) return [];
    return [NV.isu(d.length > 12 ? 'GAGAL' : 'PERINGATAN', 'ejaan_en', `Kata yang tidak dikenal kamus bahasa Inggris (${d.length}): ${d.slice(0, 15).join(', ')}${d.length > 15 ? ', ...' : ''}.`)];
  };
  NV.abaikanEja = (p) => { const s = new Set(); [...(NV.namaDiizinkan ? NV.namaDiizinkan(p) : [])].forEach((x) => NV.kata(String(x).toLowerCase()).forEach((w) => s.add(w))); ((p.glosarium && p.glosarium.final && p.glosarium.final.glosarium) || []).forEach((g) => NV.kata(String(g.asli || '').toLowerCase()).concat(NV.kata(String(g.en || '').toLowerCase())).forEach((w) => s.add(w))); (p.istilah || []).forEach((x) => s.add(String(x).toLowerCase().replace(/^istilah:/, ''))); return s; };

  // ---------- ADAPTASI ke bahasa lain (Mode A) ----------
  NV.adaptasi = (p) => p && p.mode === 'adaptasi';
  NV.judulBuku = (p) => (NV.adaptasi(p) && p.glosarium && p.glosarium.final && p.glosarium.final.judul) || (p.konsep.final && p.konsep.final.judul) || p.setelan.judul_kerja;
  NV.judulBab = (p, no) => { if (no === 'BONUS') return NV.adaptasi(p) ? 'Epilogue' : 'Epilog'; const g = NV.adaptasi(p) && p.glosarium && p.glosarium.final && p.glosarium.final.judul_bab; return (g && g[no - 1]) || (p.kerangka.final && p.kerangka.final.bab[no - 1] ? p.kerangka.final.bab[no - 1].judul : `Bab ${no}`); };
  NV.buatAdaptasi = (sumber, PAKET, opsi) => {
    opsi = opsi || {}; const isu = [];
    if (!sumber || !sumber.konsep || sumber.konsep.status !== 'terkunci' || !sumber.kerangka || sumber.kerangka.status !== 'terkunci') isu.push(NV.isu('GAGAL', 'adaptasi', 'Novel sumber belum lengkap (konsep dan kerangka harus terkunci).'));
    else if (!NV.pastikanBab(sumber).every((b) => b.status === 'terkunci' && b.final)) isu.push(NV.isu('GAGAL', 'adaptasi', 'Semua bab novel sumber harus terkunci.'));
    const bahasa = opsi.bahasa || 'en'; if (!PAKET.BAHASA[bahasa]) isu.push(NV.isu('GAGAL', 'adaptasi', `Bahasa "${bahasa}" tidak tersedia.`));
    if (NV.adaptasi(sumber)) isu.push(NV.isu('GAGAL', 'adaptasi', 'Tidak bisa mengadaptasi dari hasil adaptasi.'));
    if (NV.adaGagal(isu)) return { proyek: null, isu };
    const p = NV.salin(sumber);
    Object.assign(p, {
      id: NV.uid('nv'), dibuat: NV.sekarang(), diubah: NV.sekarang(), mode: 'adaptasi',
      sumber: { id: sumber.id, judul: sumber.konsep.final.judul, bahasa: sumber.snap.bahasa.id,
        bab: NV.pastikanBab(sumber).map((b) => ({ no: b.no, judul: sumber.kerangka.final.bab[b.no - 1].judul, naskah: b.final.naskah, ringkasan: NV.salin(b.final.ringkasan) })),
        bonus: sumber.bonus && sumber.bonus.status === 'terkunci' && sumber.bonus.final ? { naskah: sumber.bonus.final.naskah, ringkasan: NV.salin(sumber.bonus.final.ringkasan) } : null },
      glosarium: NV.tahapBaru(), bab: [], bonus: null, blurb: NV.tahapBaru(), promosi: NV.tahapBaru(), kiasan: [], pengecualian: [], log: [], catatan: [], statistik: [], rilis: {},
      edisi_perdana: false
    });
    p.setelan.bahasa = bahasa; p.setelan.judul_kerja = `${sumber.konsep.final.judul} (${PAKET.BAHASA[bahasa].nama})`;
    p.snap.bahasa = NV.salin(PAKET.BAHASA[bahasa]); p.snap.versi_aplikasi = PAKET.KONFIG.versi_aplikasi; p.snap.versi_prompt = PAKET.KONFIG.versi_prompt;
    p.snap.dna = Object.assign(NV.salin(PAKET.DNA), { gaya_suara: sumber.snap.dna.gaya_suara, dramatisasi: sumber.snap.dna.dramatisasi });
    if (p.sampul) { delete p.sampul.gambar_final; p.sampul.teks = Object.assign({}, p.sampul.teks, { judul: '', tagline: '' }); }
    NV.pastikanBab(p);
    NV.catatLog(p, 'Proyek', 'adaptasi', `dari "${sumber.konsep.final.judul}" ke ${PAKET.BAHASA[bahasa].nama}`);
    return { proyek: p, isu };
  };
  NV.skemaGlosarium = (p) => ({ t: 'obj', props: {
    judul: { t: 'str', maxK: 10 }, judul_alternatif: { t: 'arr', min: 1, max: 4, item: { t: 'str', maxK: 10 } }, tagline: { t: 'str', minK: 4, maxK: 20 },
    judul_bab: { t: 'arr', min: p.setelan.target_bab, max: p.setelan.target_bab, item: { t: 'str', maxK: 10 } },
    glosarium: { t: 'arr', min: 5, max: 80, item: { t: 'obj', props: { asli: { t: 'str', maxK: 6 }, en: { t: 'str', maxK: 8, kosongBoleh: true }, perlakuan: { t: 'str', enum: ['tetap', 'terjemahkan', 'tetap_dijelaskan'] }, catatan: { t: 'str', maxK: 25, opt: true, kosongBoleh: true } } } }
  } });
  NV.promptGlosarium = (p, perbaikan) => {
    const s = p.sumber; const k = p.konsep.final; const bhs = p.snap.bahasa;
    const contoh = s.bab.slice(0, 2).map((b) => `--- Bab ${b.no}: ${b.judul} ---\n${NV.potong(b.naskah, 600)}`).join('\n\n');
    return `${NV.kepala(p, 'GLOSARIUM ADAPTASI', perbaikan ? 'PERBAIKAN' : '')}

[PERAN]
Kamu adalah penerjemah sastra dan editor ${bhs.nama} yang berpengalaman mengadaptasi fiksi Indonesia untuk pembaca internasional. Sebelum adaptasi bab dimulai, kunci dulu judul dan glosarium agar seluruh buku konsisten.

[NOVEL SUMBER]
Judul: ${s.judul}
Logline: ${k.logline}
Tokoh: ${k.tokoh.map((t) => `${t.nama} (${t.peran}${(t.sapaan || []).length ? '; sapaan: ' + t.sapaan.join(', ') : ''})`).join(' | ')}
Latar: ${k.latar.tempat}, ${k.latar.waktu}
Judul bab sumber:
${s.bab.map((b) => `${b.no}. ${b.judul}`).join('\n')}

[CONTOH NASKAH (untuk menangkap istilah)]
${contoh}

[TUGAS]
1. judul: judul ${bhs.nama} yang menjual dan alami (bukan terjemahan kaku), maks 10 kata; judul_alternatif 1-4.
2. tagline: 4-20 kata dalam ${bhs.nama}.
3. judul_bab: TEPAT ${p.setelan.target_bab} judul bab dalam ${bhs.nama}, urut.
4. glosarium: 5-80 istilah dari naskah (nama tempat, sapaan, makanan, benda budaya, istilah uang/pekerjaan) dengan perlakuan:
   - "tetap": dipakai apa adanya (nama, sapaan seperti Bu/Pak/Mas/Mbak).
   - "tetap_dijelaskan": dipakai apa adanya dan dijelaskan lewat konteks saat pertama muncul (mis. kopi tubruk, arisan).
   - "terjemahkan": diterjemahkan, isi kolom en.
   Nama tokoh dan nama tempat SELALU "tetap". Uang tetap dalam rupiah.

${NV.blokAturanJawaban({ blokKode: true, awal: '===GLOSARIUM===' })}

[FORMAT JAWABAN: WAJIB PERSIS]
===GLOSARIUM===
{"judul":"...","judul_alternatif":["..."],"tagline":"...","judul_bab":["..."],"glosarium":[{"asli":"Bu","en":"","perlakuan":"tetap","catatan":"..."}]}
===SELESAI===${perbaikan ? '\n\n' + perbaikan : ''}`;
  };
  NV.validasiGlosarium = (p, mentah) => {
    const u = NV.uraiJawaban(mentah, ['GLOSARIUM']); let isu = [...u.isu]; let g = null;
    if (u.bagian.GLOSARIUM) {
      const j = NV.uraiJSON(u.bagian.GLOSARIUM.isi, 'GLOSARIUM'); isu = isu.concat(j.isu); g = j.nilai;
      if (g) {
        g = NV.perbaikiObjek(g).nilai; NV.cekSkema(g, NV.skemaGlosarium(p), 'glosarium', isu);
        const semua = NV.untukBanding(p.sumber.bab.map((b) => b.naskah).join(' ') + ' ' + (p.sumber.bonus ? p.sumber.bonus.naskah : ''));
        (g.glosarium || []).forEach((x) => { if (x && typeof x.asli === 'string' && !semua.includes(NV.untukBanding(x.asli))) isu.push(NV.isu('PERINGATAN', 'glosarium', `Istilah "${x.asli}" tidak ditemukan di naskah sumber.`)); if (x && x.perlakuan === 'terjemahkan' && !String(x.en || '').trim()) isu.push(NV.isu('GAGAL', 'glosarium', `Istilah "${x.asli}" diterjemahkan tetapi kolom en kosong.`)); });
        isu = isu.concat(NV.cekBatasKonten(NV.teksDariObjek(g), p.snap.dna, p.kiasan));
      }
    }
    return { glosarium: g, isu };
  };
  NV.STOP_ID = ['yang', 'dengan', 'tidak', 'sudah', 'karena', 'tetapi', 'juga', 'akan', 'kepada', 'untuk', 'dari', 'sangat', 'belum', 'kemudian', 'sambil', 'seperti', 'itu', 'ini', 'dan', 'atau', 'saja', 'lagi', 'masih', 'bisa'];
  NV.sumberBab = (p, n) => (n === 'BONUS' ? p.sumber.bonus : p.sumber.bab[n - 1]);
  NV.promptAdaptasiBab = (p, n, perbaikan) => {
    const s = NV.sumberBab(p, n); const bhs = p.snap.bahasa; const G = p.glosarium.final; const isBonus = n === 'BONUS';
    const sebelumnya = isBonus ? null : n > 1 && p.bab[n - 2] && p.bab[n - 2].final ? NV.potong(p.bab[n - 2].final.naskah.split('\n').filter(Boolean).slice(-3).join(' '), 80) : '';
    return `${NV.kepala(p, isBonus ? 'ADAPTASI EPILOG' : `ADAPTASI BAB ${n}/${p.setelan.target_bab}`, perbaikan ? 'PERBAIKAN' : '')}

[PERAN]
Kamu adalah penerjemah sastra yang mengadaptasi novel Indonesia byLia ke ${bhs.nama} untuk pembaca internasional. Hasilmu harus SETIA (tidak ada adegan, kejadian, dialog, atau detail yang hilang atau ditambah) dan ALAMI (terdengar seperti ditulis penulis berbahasa ibu ${bhs.nama}, bukan terjemahan kata per kata).

${NV.blokBahasa(p)}

${NV.blokKonten(p)}

[GAYA SUARA byLia (pertahankan)]
${garis(p.snap.dna.gaya_suara.aturan)}

[GLOSARIUM: WAJIB KONSISTEN]
Judul buku: ${G.judul}
${G.glosarium.map((x) => `- ${x.asli} → ${x.perlakuan === 'terjemahkan' ? x.en : x.asli + (x.perlakuan === 'tetap_dijelaskan' ? ' (tetap; jelaskan lewat konteks saat pertama muncul)' : ' (tetap)')}`).join('\n')}

[ATURAN ADAPTASI]
1. Pertahankan SEMUA adegan dan urutannya. Pemisah adegan tetap satu baris "* * *" dengan baris kosong di atas dan bawahnya (jumlahnya sama dengan sumber: ${(s.naskah.match(/^\s*\*\s\*\s\*\s*$/gm) || []).length}).
2. Pertahankan semua nama tokoh, nama tempat, angka, dan nominal uang (dalam rupiah).
3. Panjang wajar: sekitar ${Math.round(NV.jumlahKata(s.naskah) * 1.05)}-${Math.round(NV.jumlahKata(s.naskah) * 1.35)} kata.
4. Dialog memakai tanda kutip ganda lurus; tanda baca di dalam kutip.
5. Tidak ada kata bahasa Indonesia yang tertinggal selain yang ada di glosarium.
6. Jangan menulis judul bab, catatan penerjemah, atau komentar apa pun di naskah.
${sebelumnya ? `\n[AKHIR BAB SEBELUMNYA (versi ${bhs.nama}, untuk kesinambungan nada)]\n${sebelumnya}\n` : ''}
[NASKAH SUMBER: ${isBonus ? 'EPILOG' : 'BAB ' + n}]
${s.naskah}

${NV.blokAturanJawaban({ blokKode: true, awal: `===BAB ${n}===` })}

[FORMAT JAWABAN: WAJIB PERSIS]
\`\`\`text
===BAB ${n}===
===NASKAH===
(naskah ${bhs.nama})
===SELESAI===
\`\`\`${perbaikan ? '\n\n' + perbaikan : ''}`;
  };
  NV.validasiAdaptasiBab = (p, n, mentah) => {
    const isu = []; const bhs = p.snap.bahasa; const s = NV.sumberBab(p, n);
    const u = NV.uraiJawaban(mentah, ['BAB', 'NASKAH']); isu.push(...u.isu);
    if (u.bagian.BAB && String(u.bagian.BAB.arg) !== String(n)) isu.push(NV.isu('GAGAL', 'nomor_bab', `Penanda ===BAB ${u.bagian.BAB.arg}=== tidak sesuai, seharusnya ===BAB ${n}===.`));
    const pb = u.bagian.NASKAH ? NV.perbaikiTeks(u.bagian.NASKAH.isi, { naskah: true, bahasa: bhs.id }) : { teks: '', log: [] };
    const naskah = pb.teks.trim(); let an = null;
    if (naskah) {
      an = NV.analisisNaskah(naskah, bhs);
      const pemisah = (t) => (t.match(/^\s*\*\s\*\s\*\s*$/gm) || []).length;
      const ps = pemisah(NV.rapikanPemisah(s.naskah).teks);
      if (pemisah(naskah) !== ps) isu.push(NV.isu('GAGAL', 'adegan', `Jumlah pemisah adegan ${pemisah(naskah)}; sumber punya ${ps}. Jangan menggabung atau menambah adegan.`));
      const ks = NV.jumlahKata(s.naskah); const rasio = an.kata / Math.max(1, ks);
      if (rasio < 0.85 || rasio > 1.8) isu.push(NV.isu('GAGAL', 'kesetiaan', `Panjang ${an.kata} kata (rasio ${rasio.toFixed(2)} terhadap sumber ${ks} kata). Kemungkinan ada bagian yang hilang atau ditambah.`));
      else if (rasio < 0.95 || rasio > 1.6) isu.push(NV.isu('PERINGATAN', 'kesetiaan', `Rasio panjang ${rasio.toFixed(2)} terhadap sumber; periksa apakah ada bagian yang terlewat.`));
      const parS = NV.norm(s.naskah).split(/\n\s*\n/).filter((x) => x.trim()).length; const parE = NV.norm(naskah).split(/\n\s*\n/).filter((x) => x.trim()).length;
      if (parE < parS * 0.7 || parE > parS * 1.4) isu.push(NV.isu('PERINGATAN', 'kesetiaan', `Jumlah paragraf ${parE}, sumber ${parS}.`));
      const nb = NV.untukBanding(naskah);
      p.konsep.final.tokoh.forEach((t) => { const dep = t.nama.split(/\s+/)[0]; if (NV.untukBanding(s.naskah).includes(NV.untukBanding(dep)) && !nb.includes(NV.untukBanding(dep))) isu.push(NV.isu('GAGAL', 'kesetiaan', `Tokoh "${dep}" muncul di sumber tetapi tidak ada di hasil adaptasi.`)); });
      (s.naskah.match(/\d[\d.,]*/g) || []).filter((x) => x.replace(/\D/g, '').length >= 2).forEach((x) => { if (!naskah.includes(x) && !naskah.includes(x.replace(/\./g, ','))) isu.push(NV.isu('PERINGATAN', 'kesetiaan', `Angka "${x}" dari sumber tidak ditemukan; pastikan tidak hilang.`)); });
      const glos = new Set(((p.glosarium.final || {}).glosarium || []).map((g) => NV.normFrasa(g.asli)));
      const sisa = NV.kata(NV.narasi(naskah) + ' ' + naskah).map((w) => w.toLowerCase()).filter((w) => NV.STOP_ID.includes(w) && !glos.has(w));
      if (sisa.length >= 5) isu.push(NV.isu('GAGAL', 'sisa_bahasa', `Masih ada ${sisa.length} kata bahasa Indonesia (${[...new Set(sisa)].slice(0, 6).join(', ')}).`));
      else if (sisa.length) isu.push(NV.isu('PERINGATAN', 'sisa_bahasa', `Ada kata bahasa Indonesia yang tertinggal: ${[...new Set(sisa)].join(', ')}.`));
      const dlg = (t) => (t.match(/["“]/g) || []).length; const dS = dlg(s.naskah), dE = dlg(naskah);
      if (dS > 6 && (dE < dS * 0.7 || dE > dS * 1.3)) isu.push(NV.isu('PERINGATAN', 'kesetiaan', `Jumlah tanda kutip dialog ${dE}, sumber ${dS}; periksa dialog yang hilang.`));
      if (/[—–]/.test(naskah)) isu.push(NV.isu('GAGAL', 'tanda_pisah', 'Masih ada tanda pisah panjang (—/–).'));
      isu.push(...NV.cekEjaan(naskah, bhs), ...NV.cekBatasKonten(naskah, p.snap.dna, p.kiasan), ...NV.cekEjaInggris(naskah, NV.abaikanEja(p)));
      bhs.ai_isme.dilarang.forEach((pola) => { const c = hitungPola(naskah, bungkus(pola)); if (c) isu.push(NV.isu('GAGAL', 'frasa_dilarang', `Frasa klise "${pola}" (${c}×).`, contohPola(naskah, bungkus(pola)))); });
      if (an.kalimat_panjang.length > 3) isu.push(NV.isu('PERINGATAN', 'kalimat_panjang', `${an.kalimat_panjang.length} kalimat lebih dari ${bhs.statistik.kalimat_maks_kata} kata.`));
    } else isu.push(NV.isu('GAGAL', 'kosong', 'Naskah kosong.'));
    return { naskah, ringkasan: s ? NV.salin(s.ringkasan) : null, analisis: an, perbaikan: pb.log, isu };
  };
  NV.ASPEK_ADAPTASI = [
    { id: 'kesetiaan', label: 'Kesetiaan pada naskah sumber (tidak ada yang hilang, ditambah, atau berubah makna)' },
    { id: 'kefasihan', label: 'Kefasihan: terdengar alami seperti ditulis penulis berbahasa ibu' },
    { id: 'tata_bahasa', label: 'Tata bahasa, ejaan, dan tanda baca yang tepat' },
    { id: 'gaya_suara', label: 'Gaya suara byLia tetap terasa' },
    { id: 'konsistensi', label: 'Konsistensi istilah dengan glosarium' },
    { id: 'batas_konten', label: 'Kepatuhan batas konten (harus 10)', min: 10 }
  ];

  // ======================================================================
  // 7. KRITIKUS (konsep & bab)
  // ======================================================================
  NV.aspekKritik = (p, jenis, nBab) => {
    const K = p.snap.konfig; const ge = NV.genreEfektif(p);
    const dasar = jenis === 'konsep' ? K.kritikus_konsep : K.kritikus;
    if (jenis !== 'konsep' && NV.adaptasi(p)) return NV.ASPEK_ADAPTASI.map((a) => ({ id: a.id, label: a.label, min: a.min || dasar.skor_min }));
    let aspek = dasar.aspek.map((a) => ({ id: a.id, label: a.label, min: a.min || dasar.skor_min }));
    if (jenis === 'konsep' && NV.peranUang(p) === 'lapisan') aspek = aspek.map((a) => (a.id === 'simpul_uang' ? { id: 'poros_genre', label: NV.adaRomance(p) ? 'Kekuatan poros romance: tarikan, chemistry, dan halangan pasangan utama' : 'Kekuatan poros genre (bukan uang)', min: dasar.skor_min } : a));
    if (jenis !== 'konsep') ge.kritikus_tambahan.forEach((a) => aspek.push({ id: a.id, label: a.label, min: a.min || dasar.skor_min }));
    if (NV.v16(p) && jenis === 'bab' && typeof nBab === 'number' && nBab <= NV.babGratis(p)) {
      if (!aspek.some((a) => a.id === 'penasaran')) aspek.push({ id: 'penasaran', label: 'Rasa penasaran: pembaca merasa rugi bila tidak membuka bab berikutnya (pertanyaan terbuka, taruhan naik, akhir yang menggantung)', min: 7 });
      if (NV.adaRomance(p) && !aspek.some((a) => a.id === 'chemistry')) aspek.push({ id: 'chemistry', label: 'Chemistry dan getaran pasangan utama', min: 7 });
      aspek = aspek.map((a) => (NV.ASPEK_GRATIS.includes(a.id) ? Object.assign({}, a, { min: Math.max(8, a.min), lunak: a.min || 7 }) : a));
    }
    // v1.15: hook & akhir bab kuat di SEMUA bab; romance & komedi romantis berambang 8 (ambang lunak 7 setelah satu perbaikan)
    if (NV.v17(p) && jenis === 'bab' && !NV.adaptasi(p)) {
      const N = p.setelan.target_bab; const nomor = typeof nBab === 'number';
      if (NV.romanceUtama(p) && !aspek.some((a) => a.id === 'rasa_romansa')) aspek.push({ id: 'rasa_romansa', label: 'Rasa romansa dan kerinduan: hubungan pasangan utama terasa dan bergerak', min: 7 });
      if (NV.adaRomance(p) && !aspek.some((a) => a.id === 'chemistry')) aspek.push({ id: 'chemistry', label: 'Chemistry dan getaran pasangan utama', min: 7 });
      aspek = aspek.map((a) => (a.id === 'chemistry' ? Object.assign({}, a, { label: 'Chemistry dan getaran pasangan utama' }) : a));
      if (NV.uangTipis(p)) aspek = aspek.map((a) => (a.id === 'logika' ? Object.assign({}, a, { label: 'Logika tokoh dan sebab-akibat (logika uang hanya dinilai bila uang muncul)' }) : a));
      const naik = new Set([...(nomor ? ['hook'] : []), ...(nomor && nBab < N ? ['cliffhanger'] : []), ...(NV.romanceUtama(p) ? ['rasa_romansa', 'chemistry'] : []), ...(NV.adaKomedi(p) ? ['humor', 'chemistry'] : [])]);
      aspek = aspek.map((a) => (naik.has(a.id) && a.min < 8 ? Object.assign({}, a, { min: 8, lunak: a.lunak || a.min || 7 }) : a));
    }
    if (NV.v15(p) && NV.lokasi(p).jenis === 'luar_negeri' && !aspek.some((a) => a.id === 'ketepatan_latar')) aspek.push({ id: 'ketepatan_latar', label: `Ketepatan latar ${NV.lokasi(p).negara || 'luar negeri'}: budaya, kebiasaan, musim, dan sistem sehari-hari terasa tepat dan wajar`, min: dasar.skor_min });
    if (p.snap.bahasa.id === 'en' && jenis !== 'konsep' && !aspek.some((a) => a.id === 'kefasihan')) aspek.push({ id: 'kefasihan', label: 'Fluency: reads like natural, idiomatic American English written by a native novelist', min: dasar.skor_min });
    return aspek;
  };

  // v1.14: isian kritikus yang kepanjangan dipangkas (bukan ditolak); kutipan tetap berupa awalan yang utuh
  NV.pangkasKritik = (nilai, isu) => {
    const pangkas = (o, k, maks, lbl) => { if (o && typeof o[k] === 'string' && NV.kata(o[k]).length > maks) { o[k] = NV.kata(o[k]).length > maks ? o[k].split(/\s+/).slice(0, maks).join(' ') : o[k]; isu.push(NV.isu('INFO', 'dipangkas', `${lbl} dipangkas menjadi ${maks} kata.`)); } };
    pangkas(nilai, 'catatan_editor', 80, 'catatan_editor');
    if (nilai.bukti && typeof nilai.bukti === 'object') Object.keys(nilai.bukti).forEach((k) => pangkas(nilai.bukti, k, 40, 'bukti ' + k));
    if (Array.isArray(nilai.masalah)) nilai.masalah.forEach((m, i) => { pangkas(m, 'kutipan', 40, `masalah ${i + 1} kutipan`); pangkas(m, 'masalah', 40, `masalah ${i + 1}`); pangkas(m, 'saran', 50, `saran ${i + 1}`); });
  };
  // Bukti kritikus: daftar digabung, batas_konten tanpa pelanggaran boleh kosong.
  NV.TANPA_PELANGGARAN = 'tidak ada pelanggaran';
  NV.rapikanBukti = (nilai, aspek, isu) => {
    if (!nilai || typeof nilai !== 'object') return;
    if (!nilai.bukti || typeof nilai.bukti !== 'object' || Array.isArray(nilai.bukti)) return;
    const b = nilai.bukti;
    Object.keys(b).forEach((k) => {
      if (Array.isArray(b[k])) { b[k] = b[k].filter((x) => typeof x === 'string' && x.trim()).join(' '); isu.push(NV.isu('INFO', 'dirapikan', `Bukti ${k} berupa daftar, digabung menjadi satu teks.`)); }
      else if (typeof b[k] === 'number') b[k] = String(b[k]);
    });
    if (aspek.some((a) => a.id === 'batas_konten')) {
      const v = b.batas_konten;
      if (v == null || (typeof v === 'string' && (!v.trim() || /^(tidak ada|tak ada|none|n\/a|-|aman|bersih|no violation)/i.test(v.trim()))) || (typeof v === 'object')) b.batas_konten = NV.TANPA_PELANGGARAN;
    }
  };
  NV.cocokKutipan = (sumberNorm, k) => {
    const nk = NV.untukBanding(k); if (!nk) return 'persis'; if (sumberNorm.includes(nk)) return 'persis';
    const ada = (frag) => { const f = NV.untukBanding(frag); return !f || NV.kata(f).length < 2 || sumberNorm.includes(f); };
    const pot = String(k).split(/\s*(?:…|\.{3,})\s*|(?<=[.!?])\s+|\s*;\s*/).filter((x) => x && x.trim());
    if (pot.length > 1 && pot.every(ada) && pot.some((x) => NV.kata(NV.untukBanding(x)).length >= 3)) return 'potongan';
    const w = nk.split(' '); if (w.length >= 6) {
      const sb = ` ${sumberNorm} `;
      for (let i = 0; i < w.length; i++) {
        const L = w.slice(0, i).join(' '), R = w.slice(i + 1).join(' ');
        if (sb.includes(` ${[L, R].filter(Boolean).join(' ')} `)) return 'mirip';
        if (new RegExp(`(?:^| )${NV.escRe(L)}${L ? ' ' : ''}\\S+${R ? ' ' : ''}${NV.escRe(R)}(?: |$)`).test(sb)) return 'mirip';
      }
    }
    return 'palsu';
  };
  // Prompt pendek untuk percakapan kritikus yang SAMA: perbaiki format saja, tidak menilai ulang dari nol
  NV.promptPerbaikiKritik = (p, key) => {
    const d = NV.drafTerakhir(NV.tahap(p, key)); const k = d && d.kritik; if (!k) return '';
    const masalah = (k.isu || []).filter((x) => x.tingkat === 'GAGAL' || (x.tingkat === 'PERINGATAN' && ['kutipan_palsu', 'kritik_tanpa_alasan'].includes(x.kode)));
    return `PERBAIKI FORMAT PENILAIANMU (jangan menilai ulang dari nol). Mesin menemukan masalah berikut:
${masalah.map((x, i) => `${i + 1}. ${x.pesan}${x.kutipan ? `\n   Teks yang bermasalah: "${NV.potong(x.kutipan, 40)}"` : ''}`).join('\n') || '1. Format jawaban tidak terbaca.'}

Cara memperbaiki:
- Kutipan yang tidak ada di naskah: ganti dengan SATU kalimat (atau 4-40 kata berurutan dari satu kalimat) yang disalin huruf demi huruf dari naskah. Jangan menggabung kalimat, jangan memakai "…".
- Aspek bernilai di bawah 8 tanpa butir masalah: tambahkan butir masalah untuk aspek itu.
- Skor tetap sama kecuali perbaikan di atas memang mengubah penilaianmu.

${NV.blokAturanJawaban({ blokKode: true, awal: '===NILAI===' })}

[FORMAT JAWABAN: WAJIB PERSIS]
===NILAI===
(JSON penilaian lengkap yang sudah diperbaiki, dengan kunci yang sama: skor, bukti, masalah, catatan_editor)
===SELESAI===`;
  };
  NV.validasiKritik = (p, jenis, mentah, teksSumber, nBab) => {
    const u = NV.uraiJawaban(mentah, ['NILAI']);
    let isu = [...u.isu]; let nilai = null; let lulus = false; const gagalAspek = [];
    if (u.bagian.NILAI) {
      const j = NV.uraiJSON(u.bagian.NILAI.isi, 'NILAI'); isu = isu.concat(j.isu); nilai = j.nilai;
      if (nilai) {
        NV.pangkasKritik(nilai, isu);
        const aspek = NV.aspekKritik(p, jenis, nBab);
        NV.rapikanBukti(nilai, aspek, isu);
        const props = {}; aspek.forEach((a) => (props[a.id] = { t: 'int', min: 1, max: 10 }));
        const propsB = {}; aspek.forEach((a) => (propsB[a.id] = a.id === 'batas_konten' ? { t: 'str', maxK: 40 } : { t: 'str', minK: 4, maxK: 40 }));
        NV.cekSkema(nilai, { t: 'obj', props: {
          skor: { t: 'obj', props }, bukti: { t: 'obj', props: propsB },
          masalah: { t: 'arr', max: 12, item: { t: 'obj', props: { aspek: { t: 'str', enum: aspek.map((a) => a.id) }, kutipan: { t: 'str', minK: 2, maxK: 40 }, masalah: { t: 'str', minK: 1, maxK: 40 }, saran: { t: 'str', minK: 1, maxK: 50 } } } },
          catatan_editor: { t: 'str', maxK: 80 }
        } }, 'nilai', isu);
        // Kutipan: persis / gabungan potongan yang semuanya ada / beda satu kata = diterima (peringatan); karangan = ditandai.
        // Penilaian baru dibatalkan bila kutipan karangan lebih dari 2 (kritikus tidak membaca naskah dengan sungguh-sungguh).
        const sumber = NV.untukBanding(teksSumber); const palsu = [];
        const cekKutip = (k, lbl) => {
          if (typeof k !== 'string' || !k.trim()) return; const c = NV.cocokKutipan(sumber, k);
          if (c === 'potongan') isu.push(NV.isu('INFO', 'kutipan_gabungan', `Kutipan ${lbl} digabung dari beberapa bagian naskah; semua bagiannya ada, jadi diterima.`, k));
          else if (c === 'mirip') isu.push(NV.isu('PERINGATAN', 'kutipan_mirip', `Kutipan ${lbl} berbeda satu kata dari naskah; diterima.`, k));
          else if (c === 'palsu') palsu.push({ k, lbl });
        };
        if (nilai.bukti) Object.keys(nilai.bukti).forEach((k) => { if (!(k === 'batas_konten' && nilai.bukti[k] === NV.TANPA_PELANGGARAN)) cekKutip(nilai.bukti[k], 'bukti ' + k); });
        if (Array.isArray(nilai.masalah)) nilai.masalah.forEach((m, i) => m && cekKutip(m.kutipan, 'masalah ' + (i + 1)));
        palsu.forEach((x) => isu.push(NV.isu(palsu.length > 2 ? 'GAGAL' : 'PERINGATAN', 'kutipan_palsu', palsu.length > 2 ? `Kritikus mengutip teks yang TIDAK ADA di naskah (${x.lbl}). Terlalu banyak kutipan karangan (${palsu.length}); pakai "Minta kritikus memperbaiki format".` : `Kutipan ${x.lbl} tidak ditemukan di naskah; bagian ini diabaikan, penilaian tetap sah.`, x.k)));
        if (nilai.skor) aspek.forEach((a) => {
          const s = nilai.skor[a.id];
          if (Number.isInteger(s) && s < a.min) gagalAspek.push({ id: a.id, label: a.label, skor: s, min: a.min, lunak: a.lunak || null });
          if (Number.isInteger(s) && s < 8 && !(nilai.masalah || []).some((m) => m && m.aspek === a.id)) isu.push(NV.isu('PERINGATAN', 'kritik_tanpa_alasan', `Aspek "${a.id}" diberi ${s} tetapi tidak ada butir masalah untuknya.`));
        });
        lulus = !NV.adaGagal(isu) && gagalAspek.length === 0;
      }
    }
    const sahFormat = !NV.adaGagal(isu);
    return { nilai, isu, sahFormat, lulus, gagalAspek };
  };

  // ======================================================================
  // 8. KERANGKA
  // ======================================================================
  // Mesin penasaran (v1.6): setiap bab membuka pertanyaan; bab gratis membuka lebih banyak daripada menjawab; bab gratis terakhir menyisakan pertanyaan besar untuk bab berbayar
  // Target bab (v1.6): rubrik yang SAMA dengan yang dipakai kritikus, ditulis di prompt penulis
  NV.blokTargetBab = (p, n) => {
    const r = NV.rencanaBab(p, n); const G = NV.babGratis(p); const N = p.setelan.target_bab; const gratis = n <= G; const k = p.konsep.final;
    const aspek = NV.aspekKritik(p, 'bab', n).filter((a) => a.id !== 'batas_konten');
    const semuaQ = {}; (p.kerangka.final.bab || []).forEach((b) => (b.pertanyaan_dibuka || []).forEach((q) => { semuaQ[q.id] = q.teks; }));
    const buka = (r.pertanyaan_dibuka || []).map((q) => `${q.id}: ${q.teks}`); const jawab = (r.pertanyaan_dijawab || []).map((id) => `${id}: ${semuaQ[id] || ''}`);
    const pasangan = k.dinamika_hubungan ? k.dinamika_hubungan.pasangan.map((id) => (k.tokoh.find((t) => t.id === id) || {}).nama).join(' & ') : '';
    return `
[TARGET BAB ${n}: RUBRIK YANG SAMA DIPAKAI KRITIKUS]
${NV.v17(p) ? `Setiap bab (bukan hanya bab gratis) dinilai dengan rubrik ini. Targetkan gambaran NILAI 9 di setiap aspek, bukan sekadar ambang.${gratis ? ` Ini bab GRATIS ${n} dari ${G}: di sinilah pembaca memutuskan lanjut, dan di akhir Bab ${G} memutuskan membeli.` : ''}` : gratis ? `Ini bab GRATIS ${n} dari ${G}. Di sinilah pembaca memutuskan lanjut atau berhenti, dan di akhir Bab ${G} memutuskan membeli. Ambang kritikus untuk hook, emosi, chemistry, cliffhanger, dan rasa penasaran: 8.` : 'Ambang kritikus: 7 untuk setiap aspek.'}
${NV.v17(p) ? NV.blokRubrik(aspek) : aspek.map((a) => `- ${a.id} (ambang ${a.min}): ${a.label}`).join('\n')}
Cara mencapainya:
- Kalimat pertama: aksi, dialog, atau detail yang mengusik. JANGAN membuka dengan cuaca, bangun tidur, atau deskripsi panjang.${n === 1 && pasangan ? `
- ${pasangan} bertemu di bab ini dan ada satu getaran kecil di antara mereka.` : ''}
${buka.length ? `- Buka pertanyaan ini lewat kejadian (jangan dijelaskan): ${buka.join(' | ')}` : ''}
${jawab.length ? `- Jawab (sebagian boleh) pertanyaan ini: ${jawab.join(' | ')}. Setiap jawaban memunculkan pertanyaan baru.` : ''}
${r.momen_hubungan ? `- Momen getaran wajib: ${r.momen_hubungan}. Tulis lewat emosinya: ragu, debar, canggung, makna; bukan sensasi fisik.` : ''}
${gratis ? `- Paragraf terakhir: berhenti tepat di titik paling menegangkan atau paling manis; jangan menutup dengan rangkuman atau renungan.${n === G && G < N ? ' Ini bab gratis terakhir: akhiri pada belokan terbesar sejauh ini.' : ''}` : ''}
- Emosi kuat bukan berarti lebay: naikkan rasa penasaran dan keterikatan pada tokoh, bukan tragedi berlebihan.${NV.v17(p) && n < N ? `\n- Akhir bab: jenis "${r.cliffhanger}". Berhenti tepat di titik terkuat; kalimat terakhir pendek dan menggantung; jangan menutup dengan rangkuman, renungan, atau tokoh tidur.` : ''}${NV.v17(p) && NV.adaRomance(p) ? `\n- ROMANSA (poros cerita): minimal separuh adegan bab ini berisi interaksi ${pasangan || 'pasangan utama'}. Teknik kerinduan: tokoh memperhatikan detail kecil pasangannya, menahan diri, nyaris bersentuhan, saling sindir yang manis; hubungan harus bergeser (maju atau mundur) di akhir bab.` : ''}${NV.v17(p) && NV.adaKomedi(p) ? `\n- KOMEDI ROMANTIS (tidak nanggung): adegan komedi andalan bab ini: ${r.adegan_komedi || 'satu situasi lucu yang lahir dari karakter'}. Kelucuan dari situasi dan karakter (salah paham yang logis, timing, lelucon berulang yang berkembang), bukan lelucon tempelan; saling sindir minimal sepertiga dialog; pembaca tertawa lalu berdebar di adegan yang sama.${(p.konsep.final.lelucon_berulang || []).length ? ` Lelucon berulang: ${p.konsep.final.lelucon_berulang.join('; ')}.` : ''}` : ''}${NV.v17(p) ? '\n' + NV.blokDaftarPeriksa(p, n) : ''}`.replace(/\n{2,}/g, '\n');
  };
  NV.blokDaftarPeriksa = (p, n) => `[DAFTAR PERIKSA SEBELUM MENJAWAB: periksa diam-diam, perbaiki, lalu tulis HANYA naskah final]
1. Kalimat pertama mengusik; tidak dibuka dengan cuaca, bangun tidur, atau penjelasan.
2. Setiap adegan punya tujuan tokoh, hambatan, dan hasil yang mengubah keadaan.
3. Semua detail benda, tulisan, waktu, dan tempat konsisten DI DALAM bab ini dan dengan fakta di Story Bible (contoh: isi kertas yang ditulis di adegan dua sama dengan yang terbaca di adegan tiga).
4. Emosi ditunjukkan lewat tindakan, gestur, dan dialog; tidak dinamai langsung.
5. Tidak ada frasa klise terlarang, tanda pisah panjang, nama orang/tempat baru, judul bab, atau catatan.
6. Pemisah adegan "* * *" di baris sendiri; jumlah adegan sesuai rencana.
7. ${n === 'BONUS' || n === p.setelan.target_bab ? 'Penutup terasa tuntas dan hangat; imbalan emosi dibayar.' : 'Akhir bab berhenti di titik terkuat sesuai jenis cliffhanger yang direncanakan.'}
8. Setiap aspek rubrik mencapai gambaran nilai 9.`;
  // Peringatan saja (tidak menolak): pembuka, penutup, dan kehadiran pasangan di bab gratis
  NV.cekBabGratis = (p, n, naskah) => {
    if (!NV.v16(p) || typeof n !== 'number' || n > NV.babGratis(p)) return [];
    const isu = []; const par = NV.norm(naskah).split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x && !/^(\*\s*){3}$/.test(x));
    if (!par.length) return isu;
    const awal = par[0].split(/(?<=[.!?…])\s+/)[0] || '';
    if (/^(?:pagi|siang|sore|malam|hari) itu\b|^(?:matahari|langit|hujan|udara|angin|mentari|cahaya pagi)\b|^(?:\p{L}+\s+)?(?:terbangun|bangun tidur)/iu.test(awal)) isu.push(NV.isu('PERINGATAN', 'hook_pembuka', 'Kalimat pertama dibuka dengan cuaca/waktu/bangun tidur. Untuk bab gratis, pertimbangkan pembuka berupa aksi, dialog, atau detail yang mengusik.', NV.potong(awal, 20)));
    const akhir = par[par.length - 1];
    if (NV.jumlahKata(akhir) > 70) isu.push(NV.isu('PERINGATAN', 'cliffhanger', 'Paragraf terakhir panjang (lebih dari 70 kata). Akhir bab gratis lebih kuat bila pendek dan menggantung.'));
    const k = p.konsep.final; if (k.dinamika_hubungan) { const nb = NV.untukBanding(naskah); const tak = k.dinamika_hubungan.pasangan.map((id) => k.tokoh.find((t) => t.id === id)).filter((t) => t && !nb.includes(NV.untukBanding(t.nama.split(/\s+/)[0]))); if (tak.length) isu.push(NV.isu('PERINGATAN', 'poros_romance', `Pasangan utama tidak muncul di bab gratis ini: ${tak.map((t) => t.nama).join(', ')}.`)); }
    return isu;
  };
  NV.cekMesinPenasaran = (p, bab) => {
    const isu = []; const N = bab.length; const G = NV.babGratis(p); const dibuka = {}; const dijawab = {};
    bab.forEach((b) => {
      (b.pertanyaan_dibuka || []).forEach((q) => { if (!q || !q.id) return; if (dibuka[q.id]) isu.push(NV.isu('GAGAL', 'penasaran', `Pertanyaan ${q.id} dibuka dua kali.`)); else dibuka[q.id] = b.no; });
      (b.pertanyaan_dijawab || []).forEach((id) => { if (!dibuka[id]) isu.push(NV.isu('GAGAL', 'penasaran', `Bab ${b.no} menjawab ${id} yang belum pernah dibuka.`)); else if (dijawab[id]) isu.push(NV.isu('PERINGATAN', 'penasaran', `${id} dijawab dua kali.`)); else dijawab[id] = b.no; });
    });
    const nBuka = (b) => (b.pertanyaan_dibuka || []).length; const nJawab = (b) => (b.pertanyaan_dijawab || []).length;
    if (nBuka(bab[0]) < 2) isu.push(NV.isu('GAGAL', 'penasaran', 'Bab 1 harus membuka minimal 2 pertanyaan yang membuat pembaca ingin lanjut.'));
    bab.slice(0, G).forEach((b) => { if (nBuka(b) < 1) isu.push(NV.isu('GAGAL', 'penasaran', `Bab gratis ${b.no} harus membuka minimal 1 pertanyaan baru.`)); else if (nJawab(b) >= nBuka(b) && b.no > 1) isu.push(NV.isu('PERINGATAN', 'penasaran', `Bab gratis ${b.no} menjawab ${nJawab(b)} pertanyaan dan hanya membuka ${nBuka(b)}. Prinsipnya: jawab satu, buka dua.`)); });
    if (G < N) {
      const gantung = Object.keys(dibuka).filter((id) => dibuka[id] <= G && (!dijawab[id] || dijawab[id] > G));
      if (!gantung.length) isu.push(NV.isu('GAGAL', 'penasaran', `Pada akhir Bab ${G} (bab gratis terakhir) harus ada pertanyaan besar yang baru terjawab di bab berbayar.`));
      if (!(bab[G - 1].pertanyaan_dibuka || []).length) isu.push(NV.isu('PERINGATAN', 'penasaran', `Bab ${G} sebaiknya membuka pertanyaan terbesar sejauh ini tepat sebelum bab berbayar.`));
    }
    const belum = Object.keys(dibuka).filter((id) => !dijawab[id]); if (belum.length) isu.push(NV.isu('PERINGATAN', 'penasaran', `Pertanyaan yang tidak pernah terjawab: ${belum.join(', ')}.`));
    bab.slice(0, N - 1).forEach((b) => { if (!String(b.teaser_lanjut || '').trim()) isu.push(NV.isu('PERINGATAN', 'teaser', `Bab ${b.no}: teaser_lanjut kosong.`)); });
    return isu;
  };
  NV.cekPorosRomance = (p, konsep, bab) => {
    const isu = []; if (!(NV.v17(p) && NV.romanceUtama(p) && konsep && konsep.dinamika_hubungan)) return isu;
            const nama = konsep.dinamika_hubungan.pasangan.map((id) => (konsep.tokoh.find((t) => t.id === id) || {}).nama).filter(Boolean).map((x) => NV.untukBanding(x.split(/\s+/)[0]));
            const semua = bab.flatMap((b) => b.adegan || []); const berdua = semua.filter((a) => nama.length === 2 && nama.every((x) => NV.untukBanding(a).includes(x))).length; const rasio = semua.length ? berdua / semua.length : 0;
            if (rasio < 0.25) isu.push(NV.isu('GAGAL', 'poros_romance', `Hanya ${Math.round(rasio * 100)}% adegan berisi interaksi pasangan utama (minimal 40%; sebut nama keduanya di adegan itu).`));
            else if (rasio < 0.4) isu.push(NV.isu('PERINGATAN', 'poros_romance', `${Math.round(rasio * 100)}% adegan berisi interaksi pasangan utama; targetnya minimal 40%.`));
              return isu;
  };
  NV.validasiKerangka = (p, mentah) => {
    const u = NV.uraiJawaban(mentah, ['KERANGKA']);
    let isu = [...u.isu]; let kr = null;
    const konsep = p.konsep.final; const ge = NV.genreEfektif(p); const N = p.setelan.target_bab;
    if (!konsep) return { kerangka: null, isu: [NV.isu('GAGAL', 'urutan_tahap', 'Konsep belum dikunci.')] };
    const idsTokoh = konsep.tokoh.map((t) => t.id);
    const prot = konsep.tokoh.find((t) => t.peran === 'protagonis').id;
    if (u.bagian.KERANGKA) {
      const j = NV.uraiJSON(u.bagian.KERANGKA.isi, 'KERANGKA'); isu = isu.concat(j.isu); kr = j.nilai;
      if (kr && NV.adaKatalog(p)) kr = NV.perbaikiObjek(kr).nilai;
      if (kr) {
        const itemBab = { t: 'obj', props: {
          no: { t: 'int', min: 1, max: N }, judul: { t: 'str', maxK: 6 }, beat: { t: 'str', enum: ge.beat.map((b) => b.id) },
          rencana: { t: 'str', minK: 30, maxK: 90 },
          pergeseran_nilai: { t: 'obj', props: { dari: { t: 'str', maxK: 4 }, ke: { t: 'str', maxK: 4 } } },
          intensitas: { t: 'int', min: 1, max: 10 }, emosi_utama: { t: 'str', enum: ge.palet },
          tokoh_hadir: { t: 'arr', min: 1, max: 6, unik: true, item: { t: 'str', enum: idsTokoh } },
          pov: { t: 'str', enum: idsTokoh },
          setup_baru: { t: 'arr', max: 3, item: { t: 'obj', props: { id: { t: 'str', pola: '^S[0-9]{1,2}$' }, deskripsi: { t: 'str', minK: 4, maxK: 30 } } } },
          bayaran: { t: 'arr', max: 3, unik: true, item: { t: 'str', pola: '^S[0-9]{1,2}$' } },
          simpul_uang: { t: 'bool' },
          adegan: { t: 'arr', min: ge.adegan[0], max: ge.adegan[1], item: { t: 'str', minK: 4, maxK: 30 }, opt: p.snap.versi_prompt === 'P1.0' },
          cliffhanger: { t: 'str', enum: [...ge.cliffhanger.map((c) => c.id), 'penutup'] },
          ...(NV.v16(p) ? {
            pertanyaan_dibuka: { t: 'arr', max: 4, item: { t: 'obj', props: { id: { t: 'str', pola: '^Q[0-9]{1,2}$' }, teks: { t: 'str', minK: 3, maxK: 25 } } } },
            pertanyaan_dijawab: { t: 'arr', max: 4, unik: true, item: { t: 'str', pola: '^Q[0-9]{1,2}$' } },
            teaser_lanjut: { t: 'str', maxK: 30, kosongBoleh: true },
            ...(konsep.dinamika_hubungan ? { momen_hubungan: { t: 'str', minK: 3, maxK: 30 } } : {})
          } : {}),
          ...(NV.v17(p) && NV.adaKomedi(p) ? { adegan_komedi: { t: 'str', minK: 4, maxK: 30 } } : {})
        } };
        NV.cekSkema(kr, { t: 'obj', props: { jumlah_bab: { t: 'int', enum: [N] }, bab: { t: 'arr', min: N, max: N, item: itemBab } } }, 'kerangka', isu);
        const bab = Array.isArray(kr.bab) ? kr.bab.filter(Boolean) : [];
        if (!NV.adaGagal(isu) && bab.length === N) {
          // urutan nomor
          bab.forEach((b, i) => { if (b.no !== i + 1) isu.push(NV.isu('GAGAL', 'urutan_bab', `Bab ke-${i + 1} bernomor ${b.no}.`)); });
          // beat: semua muncul, urut, posisi sesuai jendela
          let posTerakhir = -1;
          ge.beat.forEach((bt) => {
            const idx = bab.findIndex((b) => b.beat === bt.id);
            if (idx < 0) { isu.push(NV.isu('GAGAL', 'beat', `Beat "${bt.label}" tidak ada di kerangka.`)); return; }
            if (idx < posTerakhir) isu.push(NV.isu('GAGAL', 'beat', `Beat "${bt.label}" muncul sebelum beat sebelumnya.`));
            posTerakhir = Math.max(posTerakhir, idx);
            const rel = N === 1 ? 0 : idx / (N - 1);
            const tol = 1 / N;
            if (rel < bt.posisi[0] - tol || rel > bt.posisi[1] + tol) isu.push(NV.isu('GAGAL', 'beat_posisi', `Beat "${bt.label}" ada di bab ${idx + 1}, seharusnya sekitar ${Math.round(bt.posisi[0] * 100)}-${Math.round(bt.posisi[1] * 100)}% cerita (bab ${Math.max(1, Math.round(bt.posisi[0] * (N - 1)) + 1)}-${Math.round(bt.posisi[1] * (N - 1)) + 1}).`));
          });
          // kurva intensitas
          const ints = bab.map((b) => b.intensitas);
          if (NV.simpangan(ints) < 1.2) isu.push(NV.isu('GAGAL', 'kurva', `Kurva intensitas terlalu datar (simpangan ${NV.simpangan(ints).toFixed(2)}, min 1,2).`));
          const maks = Math.max(...ints); const idxMaks = ints.lastIndexOf(maks);
          if (idxMaks < Math.floor(N * 0.6)) isu.push(NV.isu('GAGAL', 'kurva', `Puncak intensitas (${maks}) ada di bab ${idxMaks + 1}; klimaks harus di 40% akhir cerita.`));
          if (ints[0] < 4) isu.push(NV.isu('GAGAL', 'kurva', 'Bab 1 harus berintensitas minimal 4 (hook).'));
          for (let i = 2; i < N; i++) if (ints[i] === ints[i - 1] && ints[i] === ints[i - 2]) isu.push(NV.isu('GAGAL', 'kurva', `Tiga bab berturut-turut (bab ${i - 1}-${i + 1}) berintensitas sama.`));
          // pergeseran nilai
          bab.forEach((b) => { if (b.pergeseran_nilai && NV.untukBanding(b.pergeseran_nilai.dari) === NV.untukBanding(b.pergeseran_nilai.ke)) isu.push(NV.isu('GAGAL', 'pergeseran', `Bab ${b.no}: pergeseran nilai tidak berubah.`)); });
          // POV
          bab.forEach((b) => {
            if (!b.tokoh_hadir.includes(b.pov)) isu.push(NV.isu('GAGAL', 'pov', `Bab ${b.no}: tokoh POV tidak ada di tokoh_hadir.`));
            if (NV.pov(p) === 'orang_pertama' && b.pov !== prot) isu.push(NV.isu('GAGAL', 'pov', `Bab ${b.no}: POV orang pertama harus selalu protagonis.`));
          });
          // tokoh
          const hadirProt = bab.filter((b) => b.tokoh_hadir.includes(prot)).length;
          if (hadirProt < Math.ceil(N * 0.8)) isu.push(NV.isu('GAGAL', 'tokoh', `Protagonis hanya hadir di ${hadirProt}/${N} bab (min 80%).`));
          idsTokoh.forEach((id) => { if (!bab.some((b) => b.tokoh_hadir.includes(id))) isu.push(NV.isu('GAGAL', 'tokoh', `Tokoh "${id}" tidak pernah hadir.`)); });
          // setup–bayaran
          const tanam = {};
          bab.forEach((b) => {
            (b.setup_baru || []).forEach((s) => { if (tanam[s.id]) isu.push(NV.isu('GAGAL', 'setup', `Setup ${s.id} ditanam dua kali.`)); tanam[s.id] = { bab: b.no, dibayar: null, deskripsi: s.deskripsi }; });
            (b.bayaran || []).forEach((sid) => {
              if (!tanam[sid]) isu.push(NV.isu('GAGAL', 'setup', `Bab ${b.no} melunasi ${sid} yang belum ditanam.`));
              else if (tanam[sid].bab === b.no) isu.push(NV.isu('GAGAL', 'setup', `Setup ${sid} ditanam dan dilunasi di bab yang sama.`));
              else if (tanam[sid].dibayar) isu.push(NV.isu('GAGAL', 'setup', `Setup ${sid} dilunasi dua kali.`));
              else tanam[sid].dibayar = b.no;
            });
          });
          const jmlSetup = Object.keys(tanam).length;
          if (jmlSetup < 3) isu.push(NV.isu('GAGAL', 'setup', `Minimal 3 setup (janji) dalam cerita; ada ${jmlSetup}.`));
          Object.keys(tanam).forEach((sid) => { if (!tanam[sid].dibayar) isu.push(NV.isu('GAGAL', 'setup', `Setup ${sid} tidak pernah dilunasi.`)); });
          // simpul uang
          const su = bab.filter((b) => b.simpul_uang).length; const minSU = NV.minSimpulUang(p);
          if (su < minSU) isu.push(NV.isu('GAGAL', 'simpul_uang', `Simpul uang hanya bergerak di ${su} bab (min ${minSU}).`));
          const dh = konsep.dinamika_hubungan;
          if (NV.v13(p) && dh && Array.isArray(dh.pasangan) && dh.pasangan.length === 2) {
            const bersama = bab.filter((b) => b && Array.isArray(b.tokoh_hadir) && dh.pasangan.every((id) => b.tokoh_hadir.includes(id))).length; const minB = Math.ceil(N * 0.6);
            if (bersama < minB) isu.push(NV.isu('GAGAL', 'poros_romance', `Pasangan utama hanya tampil bersama di ${bersama} bab (min ${minB}). Romance butuh mereka sering berinteraksi.`));
          }
          // cliffhanger
          bab.forEach((b, i) => {
            if (i === N - 1 && b.cliffhanger !== 'penutup') isu.push(NV.isu('GAGAL', 'cliffhanger', 'Bab terakhir harus berakhir "penutup".'));
            if (i < N - 1 && b.cliffhanger === 'penutup') isu.push(NV.isu('GAGAL', 'cliffhanger', `Bab ${b.no} bukan bab terakhir, tidak boleh "penutup".`));
          });
          for (let i = 1; i < N - 1; i++) if (bab[i].cliffhanger === bab[i - 1].cliffhanger && bab[i].cliffhanger === (bab[i + 1] || {}).cliffhanger) isu.push(NV.isu('GAGAL', 'cliffhanger', `Jenis cliffhanger sama tiga kali berturut-turut (bab ${i}-${i + 2}).`));
          if (NV.v16(p)) isu.push(...NV.cekMesinPenasaran(p, bab));
          if (NV.v17(p)) isu.push(...NV.cekPorosRomance(p, konsep, bab));
          // judul bab unik
          const jdl = bab.map((b) => NV.untukBanding(b.judul)); if (new Set(jdl).size !== jdl.length) isu.push(NV.isu('GAGAL', 'judul', 'Ada judul bab yang sama.'));
        }
        const semua = NV.teksDariObjek(kr);
        isu = isu.concat(NV.cekBatasKonten(semua, p.snap.dna, p.kiasan), NV.cekTropeTerlarang(semua, p.snap.dna, ge));
      }
    }
    return { kerangka: kr, isu };
  };

  NV.minSimpulUang = (p) => (NV.uangTipis(p) ? 0 : NV.peranUang(p) === 'lapisan' ? 2 : Math.max(3, Math.ceil(p.setelan.target_bab / 3)));
  NV.bukuJanji = (p) => {
    // Status setup berdasarkan kerangka + bab yang sudah dikunci
    const kr = p.kerangka.final; if (!kr) return [];
    const out = [];
    kr.bab.forEach((b) => (b.setup_baru || []).forEach((s) => out.push({ id: s.id, deskripsi: s.deskripsi, bab_tanam: b.no, bab_bayar: null, ditanam: false, dibayar: false })));
    kr.bab.forEach((b) => (b.bayaran || []).forEach((sid) => { const s = out.find((x) => x.id === sid); if (s) s.bab_bayar = b.no; }));
    p.bab.forEach((bb) => { if (bb && bb.status === 'terkunci' && bb.final) {
      (bb.final.ringkasan.setup_ditanam || []).forEach((sid) => { const s = out.find((x) => x.id === sid); if (s) s.ditanam = true; });
      (bb.final.ringkasan.bayaran_dilunasi || []).forEach((sid) => { const s = out.find((x) => x.id === sid); if (s) s.dibayar = true; });
    } });
    return out;
  };

  // ======================================================================
  // 9. BAB
  // ======================================================================
  NV.babBaru = (no) => ({ no, status: 'belum', draf: [], final: null, kritik: null, percobaan_reset: 0, gerbang_dibaca: false });
  NV.pastikanBab = (p) => { const N = p.setelan.target_bab; for (let i = 0; i < N; i++) if (!p.bab[i]) p.bab[i] = NV.babBaru(i + 1); return p.bab; };
  NV.rencanaBab = (p, n) => {
    if (n === 'BONUS') return { no: 'BONUS', judul: 'Epilog', beat: 'bonus', rencana: 'Epilog bonus untuk edisi lengkap: memperlihatkan kehidupan tokoh beberapa waktu setelah akhir cerita, menegaskan perubahan dan harga yang telah dibayar, memberi rasa hangat dan tuntas tanpa membuka konflik baru.', pergeseran_nilai: { dari: 'tuntas', ke: 'damai' }, intensitas: 3, emosi_utama: NV.genreEfektif(p).palet[0], tokoh_hadir: p.konsep.final.tokoh.filter((t) => t.peran === 'protagonis' || t.peran === 'deuteragonis').map((t) => t.id), pov: p.konsep.final.tokoh.find((t) => t.peran === 'protagonis').id, setup_baru: [], bayaran: [], simpul_uang: true, cliffhanger: 'penutup' };
    return p.kerangka.final.bab[n - 1];
  };
  NV.rentangKataBab = (p, n) => (n === 'BONUS' ? [600, 1200] : NV.genreEfektif(p).kata);

  // Catatan internal (bukan naskah) dirapikan otomatis, tidak ditolak.
  NV.potongKalimat = (t, maks) => { const w = String(t).trim().split(/\s+/); if (w.length <= maks) return String(t).trim(); const pot = w.slice(0, maks).join(' '); const i = Math.max(pot.lastIndexOf('. '), pot.lastIndexOf('! '), pot.lastIndexOf('? ')); return i > pot.length * 0.5 ? pot.slice(0, i + 1) : pot.replace(/[,;:]?$/, '.'); };
  NV.rapikanRingkasan = (r, isu) => {
    if (!r || typeof r !== 'object') return;
    if (typeof r.ringkasan === 'string' && NV.kata(r.ringkasan).length > 150) { const n0 = NV.kata(r.ringkasan).length; r.ringkasan = NV.potongKalimat(r.ringkasan, 150); isu.push(NV.isu('INFO', 'dirapikan', `Ringkasan ${n0} kata dipangkas otomatis menjadi ${NV.kata(r.ringkasan).length} kata.`)); }
    const lim = { fakta_baru: [10, 25], peristiwa_kunci: [6, 25], pengetahuan_baru: [8, 0], setup_ditanam: [3, 0], bayaran_dilunasi: [3, 0] };
    Object.entries(lim).forEach(([k, [maks, kw]]) => {
      if (!Array.isArray(r[k])) return;
      if (r[k].length > maks) { isu.push(NV.isu('INFO', 'dirapikan', `${k}: ${r[k].length} butir, disimpan ${maks} butir pertama.`)); r[k] = r[k].slice(0, maks); }
      if (kw) r[k] = r[k].map((x) => (typeof x === 'string' && NV.kata(x).length > kw ? NV.potongKalimat(x, kw) : x));
    });
    if (typeof r.kalimat_penutup === 'string' && NV.kata(r.kalimat_penutup).length > 60) r.kalimat_penutup = NV.potongKalimat(r.kalimat_penutup, 60);
  };
  NV.skemaRingkasan = (p, n) => {
    const ge = NV.genreEfektif(p); const ids = p.konsep.final.tokoh.map((t) => t.id);
    return { t: 'obj', props: {
      ringkasan: { t: 'str', minK: 40, maxK: 150 },
      peristiwa_kunci: { t: 'arr', min: 2, max: 6, item: { t: 'str', maxK: 25 } },
      pengetahuan_baru: { t: 'arr', max: 8, item: { t: 'obj', props: { tokoh: { t: 'str', enum: ids }, fakta: { t: 'str', minK: 3, maxK: 30 } } } },
      kondisi_emosi: { t: 'obj', nilai: { t: 'str', maxK: 8 } },
      setup_ditanam: { t: 'arr', max: 3, item: { t: 'str' } }, bayaran_dilunasi: { t: 'arr', max: 3, item: { t: 'str' } },
      fakta_baru: { t: 'arr', max: 10, item: { t: 'str', maxK: 25 } },
      jenis_cliffhanger: { t: 'str', enum: [...ge.cliffhanger.map((c) => c.id), 'penutup'] },
      kalimat_penutup: { t: 'str', maxK: 60 }
    } };
  };

  NV.namaDiizinkan = (p) => {
    const s = new Set();
    const tambah = (x) => NV.kata(x).forEach((k) => s.add(k.toLowerCase()));
    (p.konsep.final ? p.konsep.final.tokoh : []).forEach((t) => { tambah(t.nama); (t.sapaan || []).forEach(tambah); });
    if (p.konsep.final && p.konsep.final.latar) tambah(p.konsep.final.latar.tempat);
    if (p.konsep.final && Array.isArray(p.konsep.final.nama_tempat)) p.konsep.final.nama_tempat.forEach(tambah);
    if (p.glosarium && p.glosarium.final) (p.glosarium.final.glosarium || []).forEach((g) => { tambah(g.asli || ''); tambah(g.en || ''); });
    if (p.acuan) { (p.acuan.tokoh || []).forEach((t) => { tambah(t.nama); (t.sapaan || []).forEach(tambah); }); if (p.acuan.latar) tambah(p.acuan.latar.tempat); }
    (p.istilah || []).forEach(tambah);
    p.snap.bahasa.kapital_diizinkan.forEach(tambah);
    return s;
  };

  NV.cekNamaBaru = (p, teks) => {
    const izin = NV.namaDiizinkan(p); const t = NV.norm(teks); const temuan = {};
    const re = /\p{Lu}[\p{L}]+(?:[-'’]\p{L}+)*/gu; let m;
    while ((m = re.exec(t))) {
      // cari karakter non-spasi sebelumnya
      let i = m.index - 1; while (i >= 0 && /[ \t]/.test(t[i])) i--;
      const prev = i >= 0 ? t[i] : '\n';
      if (/[.!?…“”"‘’'(—–:\n\-*]/.test(prev)) continue; // awal kalimat / awal dialog
      const k = m[0];
      if (izin.has(k.toLowerCase())) continue;
      if (/^\p{Lu}{2,}$/u.test(k)) continue; // singkatan ditangani pemeriksa kapital
      temuan[k] = (temuan[k] || 0) + 1;
    }
    return Object.keys(temuan).map((k) => NV.isu('KONFIRMASI', 'nama_baru', `Kata berhuruf kapital tak terdaftar: "${k}" (${temuan[k]}×). Jika ini nama/istilah sah, klik "Izinkan". Jika bukan, minta perbaikan.`, k, { token: k }));
  };

  NV.analisisNaskah = (teks, bhs) => {
    const t = NV.norm(teks);
    const par = NV.paragraf(t).filter((x) => !NV.PEMISAH_ADEGAN.test(x));
    const kal = NV.kalimat(t); const pk = kal.map(NV.jumlahKata);
    const totalKata = NV.jumlahKata(t);
    const dlg = NV.dialog(t); const charDlg = dlg.join('').length; const charTot = t.replace(/\s+/g, ' ').length || 1;
    const nar = NV.narasi(t); const katNar = NV.kata(nar).map((k) => k.toLowerCase());
    const adegan = t.split('\n').filter((b) => NV.PEMISAH_ADEGAN.test(b)).length + 1;
    return {
      kata: totalKata, paragraf: par.length, kalimat: kal.length, rerata_kalimat: NV.rerata(pk), simpangan_kalimat: NV.simpangan(pk),
      kalimat_panjang: kal.filter((k) => NV.jumlahKata(k) > bhs.statistik.kalimat_maks_kata), rasio_dialog: charDlg / charTot,
      seru: (t.match(/!/g) || []).length, adegan, par,
      narasi_kata: katNar.length, aku_narasi: katNar.filter((k) => k === (bhs.id === 'en' ? 'i' : 'aku')).length, saya_narasi: bhs.id === 'en' ? 0 : katNar.filter((k) => k === 'saya').length
    };
  };

  NV.KATA_ANGKA = new Set('nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas belas puluh ratus ribu juta miliar triliun seratus seribu sejuta setengah rupiah persen rp ke-'.split(' '));
  NV.frasaAngka = (g) => g.filter((w) => NV.KATA_ANGKA.has(w) || /\d/.test(w)).length >= 2;
  NV.cekNgram = (teks, bhs, n, batas, abaikan) => {
    const henti = new Set(bhs.kata_henti); const k = NV.kata(teks).map((x) => x.toLowerCase()); const hit = {};
    for (let i = 0; i + n <= k.length; i++) { const g = k.slice(i, i + n); if (g.every((w) => henti.has(w)) || NV.frasaAngka(g)) continue; const key = g.join(' '); if (abaikan && abaikan.has(key)) continue; hit[key] = (hit[key] || 0) + 1; }
    return Object.keys(hit).filter((key) => hit[key] >= batas).map((key) => ({ frasa: key, n: hit[key] }));
  };

  NV.SINGKATAN_DASAR = ['KPR', 'PPh', 'PPN', 'SPT', 'THR', 'PHK', 'BPJS', 'OJK', 'ATM', 'QRIS', 'CEO', 'HRD', 'CCTV', 'NIK', 'KTP', 'NPWP', 'BPKB', 'STNK', 'SHM', 'PBB', 'UMKM', 'BUMN', 'ASN', 'PNS', 'RSUD', 'IGD', 'ICU', 'PDAM', 'PLN', 'SPBU', 'BBM', 'KRL', 'MRT', 'LRT', 'UAS', 'UTS', 'IPK', 'KKN', 'SKS', 'KUA', 'KPK', 'DPR', 'DPRD', 'SOP', 'RAB', 'PDF', 'WIB', 'WITA', 'WIT'];
  NV.cekPolaGenre = (teks, ge) => {
    const isu = []; const t = NV.norm(teks);
    (ge.pola_terlarang || []).forEach((x) => { const n = hitungPola(t, x.pola); if (n) isu.push(NV.isu('GAGAL', 'pola_genre', `${x.pesan} (${n}×)`, contohPola(t, x.pola))); });
    return isu;
  };
  // Teks kanon (nama benda/fakta resmi) yang wajar berulang lintas bab
  NV.teksKanon = (p) => {
    const k = p.konsep.final || {}; const kr = p.kerangka.final || { bab: [] };
    const bagian = [k.simpul_uang, k.latar && k.latar.deskripsi, ...(k.tokoh || []).map((t) => [t.nama, t.deskripsi_fisik, t.rahasia, t.luka].join('. '))];
    kr.bab.forEach((b) => (b.setup_baru || []).forEach((x) => bagian.push(x.deskripsi)));
    (p.bab || []).forEach((b) => { if (b && b.final && b.final.ringkasan) (b.final.ringkasan.fakta_baru || []).forEach((f) => bagian.push(f)); });
    return bagian.filter(Boolean).join('\n');
  };

  NV.validasiBab = (p, n, mentah) => {
    const isu = []; const ge = NV.genreEfektif(p); const bhs = p.snap.bahasa; const dna = p.snap.dna;
    const u = NV.uraiJawaban(mentah, ['BAB', 'NASKAH', 'RINGKASAN']);
    isu.push(...u.isu);
    const rencana = NV.rencanaBab(p, n);
    if (u.bagian.BAB && String(u.bagian.BAB.arg) !== String(n)) isu.push(NV.isu('GAGAL', 'nomor_bab', `Penanda ===BAB ${u.bagian.BAB.arg}=== tidak sesuai, seharusnya ===BAB ${n}===.`));
    if (u.bagian.BAB && u.bagian.BAB.isi.trim()) isu.push(NV.isu('GAGAL', 'teks_luar', 'Ada teks di antara ===BAB=== dan ===NASKAH===.'));
    const pb = u.bagian.NASKAH ? NV.perbaikiTeks(u.bagian.NASKAH.isi, { naskah: true, bahasa: p.snap.bahasa.id }) : { teks: '', log: [] };
    const naskah = pb.teks.trim(); const perbaikan = pb.log;
    if (/[—–]/.test(naskah)) isu.push(NV.isu('GAGAL', 'tanda_pisah', 'Masih ada tanda pisah panjang (—/–) di naskah; ganti dengan koma, titik, atau elipsis.'));
    let ringkasan = null; let an = null;
    if (naskah) {
      an = NV.analisisNaskah(naskah, bhs);
      const [kMin, kMax] = NV.rentangKataBab(p, n);
      if (an.kata < kMin || an.kata > Math.round(kMax * 1.1)) isu.push(NV.isu('GAGAL', 'panjang', `Panjang naskah ${an.kata} kata; harus ${kMin}-${kMax}${an.kata > kMax ? ` (toleransi sampai ${Math.round(kMax * 1.1)})` : ''}.`));
      else if (an.kata > kMax) isu.push(NV.isu('PERINGATAN', 'panjang_lebih', `Naskah ${an.kata} kata, sedikit melebihi ${kMax} (masih dalam toleransi 10%).`));
      if (n !== 'BONUS') {
        if (Array.isArray(rencana.adegan) && rencana.adegan.length) { if (an.adegan !== rencana.adegan.length) isu.push(NV.isu('GAGAL', 'adegan', `Jumlah adegan ${an.adegan}; rencana bab ini ${rencana.adegan.length} adegan. Pisahkan adegan dengan baris "* * *" (harus ada ${rencana.adegan.length - 1} pemisah).`)); }
        else if (an.adegan < ge.adegan[0] || an.adegan > ge.adegan[1]) isu.push(NV.isu('GAGAL', 'adegan', `Jumlah adegan ${an.adegan} (dipisah "* * *"); harus ${ge.adegan[0]}-${ge.adegan[1]}.`));
      }
      // markdown & judul
      if (/\*\*|__|^#{1,6}\s|^\s*[-•]\s+\S|^\s*\d+\.\s+\S/m.test(naskah.replace(/^\s*(\*\s*){3}\s*$/gm, ''))) isu.push(NV.isu('GAGAL', 'markdown', 'Naskah mengandung markdown/daftar (**, #, -, 1.). Prosa harus bersih.'));
      if (/^\s*(bab|chapter|epilog)\b/i.test(naskah)) isu.push(NV.isu('GAGAL', 'judul_dalam_naskah', 'Naskah diawali judul/nomor bab. Judul ditambahkan dashboard, jangan ditulis.'));
      // pembuka lemah
      const awal = NV.untukBanding(naskah.slice(0, 60));
      bhs.pembuka_lemah.forEach((pl) => { if (awal.startsWith(pl)) isu.push(NV.isu('GAGAL', 'pembuka', `Kalimat pertama dimulai dengan pembuka klise "${pl}".`, NV.potong(naskah, 15))); });
      // paragraf
      if (an.par.length && NV.jumlahKata(an.par[0]) > bhs.statistik.paragraf_pertama_maks_kata) isu.push(NV.isu('GAGAL', 'paragraf_pertama', `Paragraf pertama ${NV.jumlahKata(an.par[0])} kata (maks ${bhs.statistik.paragraf_pertama_maks_kata}).`));
      an.par.forEach((pr) => { if (!/^[“"]/.test(pr) && NV.jumlahKata(pr) > bhs.statistik.paragraf_narasi_maks_kata) isu.push(NV.isu('GAGAL', 'paragraf_panjang', `Paragraf narasi ${NV.jumlahKata(pr)} kata (maks ${bhs.statistik.paragraf_narasi_maks_kata}).`, NV.potong(pr, 12))); });
      // kalimat
      const [rMin, rMax] = bhs.statistik.rerata_kalimat;
      if (an.rerata_kalimat < rMin || an.rerata_kalimat > rMax) isu.push(NV.isu('GAGAL', 'ritme', `Rerata panjang kalimat ${an.rerata_kalimat.toFixed(1)} kata (harus ${rMin}-${rMax}).`));
      if (an.simpangan_kalimat < bhs.statistik.simpangan_kalimat_min) isu.push(NV.isu('GAGAL', 'ritme', `Variasi panjang kalimat terlalu rendah (${an.simpangan_kalimat.toFixed(1)}, min ${bhs.statistik.simpangan_kalimat_min}). Prosa terasa monoton.`));
      if (an.kalimat_panjang.length > 2) isu.push(NV.isu('GAGAL', 'kalimat_panjang', `${an.kalimat_panjang.length} kalimat lebih dari ${bhs.statistik.kalimat_maks_kata} kata (maks 2).`, NV.potong(an.kalimat_panjang[0], 15)));
      else if (an.kalimat_panjang.length) isu.push(NV.isu('PERINGATAN', 'kalimat_panjang', `${an.kalimat_panjang.length} kalimat panjang (>${bhs.statistik.kalimat_maks_kata} kata).`, NV.potong(an.kalimat_panjang[0], 15)));
      // dialog
      if (n !== 'BONUS') { const [dMin, dMax] = ge.rasio_dialog; if (an.rasio_dialog < dMin || an.rasio_dialog > dMax) isu.push(NV.isu('GAGAL', 'dialog', `Rasio dialog ${(an.rasio_dialog * 100).toFixed(0)}% (harus ${Math.round(dMin * 100)}-${Math.round(dMax * 100)}%).`)); }
      // keseimbangan kutip
      NV.norm(naskah).split('\n').forEach((b, i) => {
        const lurus = (b.match(/"/g) || []).length; const buka = (b.match(/“/g) || []).length; const tutup = (b.match(/”/g) || []).length;
        if (lurus % 2 === 1 || buka !== tutup) isu.push(NV.isu('GAGAL', 'kutip', `Tanda kutip dialog tidak seimbang di baris ${i + 1}.`, NV.potong(b, 12)));
      });
      // dramatisasi
      const lvl = p.snap.dna.dramatisasi[String(p.setelan.tingkat_dramatisasi)];
      const seru1000 = an.seru / Math.max(1, an.kata) * 1000;
      if (seru1000 > lvl.seru_per_1000) isu.push(NV.isu('GAGAL', 'lebay', `Tanda seru ${an.seru}× (${seru1000.toFixed(1)}/1000 kata; maks ${lvl.seru_per_1000} untuk level "${lvl.label}").`));
      if (/!!|\?!|!\?|\?\?/.test(naskah)) isu.push(NV.isu('GAGAL', 'lebay', 'Ada "!!", "?!", "!?", atau "??".'));
      const singk = new Set([...(bhs.kapital_diizinkan || []), ...(bhs.singkatan || []), ...NV.SINGKATAN_DASAR]);
      const kapital = [...naskah.matchAll(/\b\p{Lu}{3,}\b(\s*!)?/gu)].filter((m) => !singk.has(m[0].replace(/\s*!$/, '')) && (m[0].replace(/\s*!$/, '').length >= 5 || m[1])).map((m) => m[0].replace(/\s*!$/, ''));
      if (kapital.length) isu.push(NV.isu('GAGAL', 'lebay', `Kata kapital semua untuk teriakan: ${[...new Set(kapital)].slice(0, 5).join(', ')}.`));
      // POV
      const n1000 = (x) => x / Math.max(1, an.narasi_kata) * 1000;
      if (NV.pov(p) === 'orang_ketiga_terbatas' && n1000(an.aku_narasi + an.saya_narasi) > 2) isu.push(NV.isu('GAGAL', 'pov', `POV orang ketiga, tetapi "${bhs.id === 'en' ? 'I' : 'aku/saya'}" muncul ${an.aku_narasi + an.saya_narasi}× di narasi (di luar dialog). Pikiran tokoh jangan ditulis sebagai "aku" di narasi.`));
      if (NV.pov(p) === 'orang_pertama') {
        if (n1000(an.aku_narasi) < 8) isu.push(NV.isu('GAGAL', 'pov', `POV orang pertama, tetapi "${bhs.id === 'en' ? 'I' : 'aku'}" di narasi hanya ${an.aku_narasi}×.`));
        if (an.saya_narasi > 2) isu.push(NV.isu('GAGAL', 'pov', `Narasi orang pertama harus memakai "aku", bukan "saya" (${an.saya_narasi}×).`));
      }
      // tokoh hadir
      const tk = p.konsep.final.tokoh; const low = NV.untukBanding(naskah);
      (rencana.tokoh_hadir || []).forEach((id) => {
        const t = tk.find((x) => x.id === id); if (!t) return;
        const kandidat = [t.nama.split(/\s+/)[0], ...(t.sapaan || [])].map(NV.untukBanding).filter(Boolean);
        const ada = kandidat.some((c) => new RegExp(bungkus(NV.escRe(c)), 'iu').test(low));
        if (!ada && !(NV.pov(p) === 'orang_pertama' && id === rencana.pov)) isu.push(NV.isu('GAGAL', 'tokoh_hadir', `Tokoh "${t.nama}" seharusnya hadir di bab ini tetapi tidak disebut.`));
      });
      // nama baru
      isu.push(...NV.cekNamaBaru(p, naskah));
      // frasa, ejaan, konten
      isu.push(...NV.cekFrasa(naskah, ge, bhs), ...NV.cekEjaan(naskah, bhs), ...NV.cekBatasKonten(naskah, dna, p.kiasan), ...NV.cekTropeTerlarang(naskah, dna, ge), ...NV.cekPolaGenre(naskah, ge));
      // pengulangan dalam bab
      const ulang = NV.cekNgram(naskah, bhs, 4, 4);
      if (ulang.length) isu.push(NV.isu('GAGAL', 'pengulangan', `Frasa berulang ≥4×: ${ulang.slice(0, 5).map((x) => `"${x.frasa}" (${x.n}×)`).join(', ')}.`));
      // pengulangan lintas bab
      const sebelumnya = p.bab.filter((b) => b && b.status === 'terkunci' && b.final && b.no !== n).map((b) => b.final.naskah).join('\n');
      if (sebelumnya) {
        const kanon = new Set(NV.cekNgram(NV.teksKanon(p), bhs, 6, 1).map((x) => x.frasa));
        const g6 = new Set(NV.cekNgram(sebelumnya, bhs, 6, 1, kanon).map((x) => x.frasa));
        // rangkaian yang memuat nama tokoh/tempat/istilah (dari konsep, atau kata berhuruf kapital di tengah kalimat) tidak dihitung
        const nama = NV.kataNamaDiri(p, naskah + '\n' + sebelumnya);
        const sama = NV.cekNgram(naskah, bhs, 6, 1, kanon).filter((x) => g6.has(x.frasa) && !NV.kata(String(x.frasa).toLowerCase()).some((w) => nama.has(w)));
        if (sama.length > 10) isu.push(NV.isu('GAGAL', 'daur_ulang', `${sama.length} frasa 6-kata sama persis dengan bab sebelumnya (maks 10). Contoh: "${sama.slice(0, 3).map((x) => x.frasa).join('", "')}".`));
        else if (sama.length > 3) isu.push(NV.isu('PERINGATAN', 'daur_ulang', `${sama.length} frasa 6-kata sama dengan bab sebelumnya.`, sama[0].frasa));
      }
      isu.push(...NV.cekUlangAntarbab(p, n, naskah), ...NV.cekBabGratis(p, n, naskah), ...NV.cekNamaEmosi(naskah, bhs));
      if (bhs.id === 'en') isu.push(...NV.cekEjaInggris(naskah, NV.abaikanEja(p)));
      if (NV.v15(p)) isu.push(...NV.cekTempatNaskah(p, naskah));
    } else if (!u.bagian.NASKAH) { /* sudah dicatat */ } else isu.push(NV.isu('GAGAL', 'kosong', 'Naskah kosong.'));

    // RINGKASAN
    if (u.bagian.RINGKASAN) {
      const j = NV.uraiJSON(u.bagian.RINGKASAN.isi, 'RINGKASAN'); isu.push(...j.isu); ringkasan = j.nilai;
      if (ringkasan) {
        NV.rapikanRingkasan(ringkasan, isu);
        NV.cekSkema(ringkasan, NV.skemaRingkasan(p, n), 'ringkasan', isu);
        const ids = p.konsep.final.tokoh.map((t) => t.id);
        if (ringkasan.kondisi_emosi && typeof ringkasan.kondisi_emosi === 'object') {
          Object.keys(ringkasan.kondisi_emosi).forEach((k) => { if (!ids.includes(k)) isu.push(NV.isu('GAGAL', 'ringkasan', `kondisi_emosi memakai id tokoh tak dikenal "${k}".`)); });
          if (!(rencana.pov in ringkasan.kondisi_emosi)) isu.push(NV.isu('GAGAL', 'ringkasan', 'kondisi_emosi wajib memuat tokoh POV.'));
        }
        const samaHimp = (a, b) => JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort());
        if (!samaHimp(ringkasan.setup_ditanam, (rencana.setup_baru || []).map((s) => s.id))) isu.push(NV.isu('GAGAL', 'setup', `setup_ditanam ${JSON.stringify(ringkasan.setup_ditanam)} tidak sesuai rencana ${JSON.stringify((rencana.setup_baru || []).map((s) => s.id))}.`));
        if (!samaHimp(ringkasan.bayaran_dilunasi, rencana.bayaran)) isu.push(NV.isu('GAGAL', 'setup', `bayaran_dilunasi ${JSON.stringify(ringkasan.bayaran_dilunasi)} tidak sesuai rencana ${JSON.stringify(rencana.bayaran || [])}.`));
        if (ringkasan.jenis_cliffhanger && ringkasan.jenis_cliffhanger !== rencana.cliffhanger) isu.push(NV.isu('GAGAL', 'cliffhanger', `Jenis akhir bab "${ringkasan.jenis_cliffhanger}" tidak sesuai rencana "${rencana.cliffhanger}".`));
        if (naskah && ringkasan.kalimat_penutup) {
          const kal = NV.kalimat(naskah); const akhir = NV.untukBanding(kal.slice(-2).join(' ')); const kp = NV.untukBanding(NV.perbaikiTeks(ringkasan.kalimat_penutup, { naskah: true, bahasa: bhs.id }).teks);
          if (!kp || !akhir.includes(kp)) isu.push(NV.isu('GAGAL', 'kalimat_penutup', 'kalimat_penutup di RINGKASAN tidak sama dengan kalimat terakhir naskah. (Mesin memakai ini untuk memastikan ringkasan sesuai naskah.)', ringkasan.kalimat_penutup));
        }
        isu.push(...NV.cekBatasKonten(NV.teksDariObjek(ringkasan), dna, p.kiasan));
      }
    }
    return { naskah, ringkasan, perbaikan, analisis: an ? Object.assign({}, an, { par: undefined, kalimat_panjang: an.kalimat_panjang.length }) : null, isu };
  };

  // ======================================================================
  // 10. BLURB
  // ======================================================================
  NV.validasiBlurb = (p, mentah) => {
    const u = NV.uraiJawaban(mentah, ['BLURB']); let isu = [...u.isu]; let b = null; const perbaikan = [];
    const ge = NV.genreEfektif(p);
    if (u.bagian.BLURB) {
      const j = NV.uraiJSON(u.bagian.BLURB.isi, 'BLURB'); isu = isu.concat(j.isu); b = j.nilai;
      if (b && typeof b === 'object') { ['tagline', 'blurb_pendek', 'blurb_panjang', 'sinopsis', 'catatan_penulis'].forEach((k) => { if (typeof b[k] === 'string') { const r = NV.perbaikiTeks(b[k], { bahasa: p.snap.bahasa.id }); b[k] = r.teks; perbaikan.push(...r.log.map((x) => k + ': ' + x)); } }); const sb = JSON.stringify(b); NV.perbaikiPublik(b); if (JSON.stringify(b) !== sb) perbaikan.push('kata "novela" diganti "novel"'); }
      if (b) {
        NV.cekSkema(b, { t: 'obj', props: {
          tagline: { t: 'str', minK: 3, maxK: 12 }, blurb_pendek: { t: 'str', minK: 25, maxK: 60 }, blurb_panjang: { t: 'str', minK: 80, maxK: 160 },
          sinopsis: { t: 'str', minK: 120, maxK: 260 }, kata_kunci: { t: 'arr', min: 5, max: 10, unik: true, item: { t: 'str', maxK: 4 } },
          catatan_penulis: { t: 'str', minK: 40, maxK: 120 }
        } }, 'blurb', isu);
        const promo = [b.tagline, b.blurb_pendek, b.blurb_panjang].join('\n');
        isu = isu.concat(NV.cekPolaGenre(NV.teksDariObjek(b), ge), NV.cekBatasKonten(NV.teksDariObjek(b), p.snap.dna, p.kiasan), NV.cekFrasa(promo, ge, p.snap.bahasa), NV.cekEjaan(NV.teksDariObjek(b), p.snap.bahasa));
        // bocoran twist / akhir
        const k = p.konsep.final; const promoK = NV.kata(NV.untukBanding(promo));
        [['twist', k.twist], ['akhir', k.akhir]].forEach(([lbl, s]) => {
          const kk = NV.kata(NV.untukBanding(s)); const henti = new Set(p.snap.bahasa.kata_henti);
          for (let i = 0; i + 4 <= kk.length; i++) { const g = kk.slice(i, i + 4); if (g.filter((w) => !henti.has(w)).length < 2) continue; const frasa = g.join(' '); if (promoK.join(' ').includes(frasa)) { isu.push(NV.isu('GAGAL', 'spoiler', `Blurb/tagline membocorkan ${lbl}: "${frasa}".`)); break; } }
        });
      }
    }
    return { blurb: b, isu, perbaikan };
  };

  // ======================================================================
  // 10b. PAKET PROMOSI
  // ======================================================================
  NV.skemaPromosi = (p) => {
    const N = p.setelan.target_bab;
    return { t: 'obj', props: {
      hook: { t: 'str', minK: 6, maxK: 25 }, premis: { t: 'str', minK: 15, maxK: 45 },
      kutipan: { t: 'arr', min: 3, max: 5, item: { t: 'obj', props: { bab: { t: 'int', min: 1, max: N }, teks: { t: 'str', minK: 8, maxK: 45 } } } },
      cta: { t: 'str', minK: 4, maxK: 20 }, caption_ig: { t: 'str', minK: 50, maxK: 150 },
      threads: { t: 'arr', min: 3, max: 6, item: { t: 'str', minK: 10, maxK: 70 } }, caption_tiktok: { t: 'str', minK: 10, maxK: 40 },
      tagar: { t: 'arr', min: NV.v16(p) ? 3 : 5, max: NV.v16(p) ? 5 : 15, unik: true, item: { t: 'str', pola: '^#[A-Za-z0-9_]{2,40}$' } },
      teaser_bab: { t: 'arr', min: N, max: N, item: { t: 'obj', props: { bab: { t: 'int', min: 1, max: N }, kutipan: { t: 'str', minK: 8, maxK: 45 }, caption: { t: 'str', minK: 8, maxK: 35 } } } },
      teaser_epilog: { t: 'obj', opt: !NV.perluTeaserEpilog(p), props: { kutipan: { t: 'str', minK: 8, maxK: 35 }, caption: { t: 'str', minK: 8, maxK: 35 } } }
    } };
  };
  NV.perluTeaserEpilog = (p) => !!(NV.adaKatalog(p) && p.bonus && p.bonus.status === 'terkunci' && p.bonus.final);
  NV.validasiPromosi = (p, mentah) => {
    const u = NV.uraiJawaban(mentah, ['PROMOSI']); let isu = [...u.isu]; let pr = null; const ge = NV.genreEfektif(p);
    if (u.bagian.PROMOSI) {
      const j = NV.uraiJSON(u.bagian.PROMOSI.isi, 'PROMOSI'); isu = isu.concat(j.isu); pr = j.nilai;
      if (pr && typeof pr === 'object') { const tg = pr.tagar; pr = NV.perbaikiObjek(pr).nilai; const kut = (pr.kutipan || []).map((x) => x && x.teks); const tb = (pr.teaser_bab || []).map((x) => x && x.kutipan); const te = pr.teaser_epilog && pr.teaser_epilog.kutipan; NV.perbaikiPublik(pr); (pr.kutipan || []).forEach((x, i) => { if (x) x.teks = kut[i]; }); (pr.teaser_bab || []).forEach((x, i) => { if (x) x.kutipan = tb[i]; }); if (pr.teaser_epilog) pr.teaser_epilog.kutipan = te; if (tg) pr.tagar = Array.isArray(tg) ? NV.rapikanTagar(p, tg.map(NV.gantiNovelaTagar)) : tg; }
      if (pr) {
        NV.cekSkema(pr, NV.skemaPromosi(p), 'promosi', isu);
        if (pr.teaser_epilog && typeof pr.teaser_epilog.kutipan === 'string') { const nb = p.bonus && p.bonus.final ? NV.untukBanding(p.bonus.final.naskah) : ''; if (!nb.includes(NV.untukBanding(pr.teaser_epilog.kutipan))) isu.push(NV.isu('GAGAL', 'kutipan_palsu', 'teaser_epilog: kutipan tidak ditemukan persis di epilog.', pr.teaser_epilog.kutipan)); }
        const naskahBab = (n) => { const b = p.bab[n - 1]; return b && b.final ? NV.untukBanding(b.final.naskah) : ''; };
        const cekK = (teks, bab, lbl) => { if (typeof teks === 'string' && Number.isInteger(bab) && !naskahBab(bab).includes(NV.untukBanding(teks))) isu.push(NV.isu('GAGAL', 'kutipan_palsu', `${lbl}: kutipan tidak ditemukan persis di Bab ${bab}.`, teks)); };
        (pr.kutipan || []).forEach((k, i) => k && cekK(k.teks, k.bab, `kutipan[${i}]`));
        (pr.teaser_bab || []).forEach((k, i) => { if (!k) return; cekK(k.kutipan, k.bab, `teaser_bab[${i}]`); if (k.bab !== i + 1) isu.push(NV.isu('GAGAL', 'urutan', `teaser_bab[${i}] harus untuk Bab ${i + 1}.`)); });
        const promo = [pr.hook, pr.premis, pr.cta, pr.caption_ig, pr.caption_tiktok, ...(pr.threads || []), ...(pr.teaser_bab || []).map((x) => x && x.caption), pr.teaser_epilog && pr.teaser_epilog.caption].filter((x) => typeof x === 'string').join('\n');
        isu = isu.concat(NV.cekBatasKonten(NV.teksDariObjek(pr), p.snap.dna, p.kiasan), NV.cekPolaGenre(NV.teksDariObjek(pr), ge), NV.cekEjaan(promo, p.snap.bahasa));
        p.snap.bahasa.ai_isme.dilarang.forEach((pola) => { if (hitungPola(promo, bungkus(pola))) isu.push(NV.isu('GAGAL', 'frasa_dilarang', `Frasa klise "${pola}" di materi promosi.`)); });
        if (NV.caraAjakan(p) === 'bio') { const ajak = [pr.cta, pr.caption_ig, pr.caption_tiktok, ...(pr.threads || []), ...(pr.teaser_bab || []).map((x) => x && x.caption), pr.teaser_epilog && pr.teaser_epilog.caption].filter((x) => typeof x === 'string'); const m = ajak.find((x) => NV.POLA_AJAKAN_DM.test(x)); if (m) isu.push(NV.isu('PERINGATAN', 'ajakan', 'Ajakan meminta komentar/DM, padahal cara ajakan yang dipilih "link di bio". Sesuaikan bila perlu (bisa diubah di tab Promosi).', NV.potong(m, 15))); }
        const k = p.konsep.final; const henti = new Set(p.snap.bahasa.kata_henti); const promoK = NV.kata(NV.untukBanding(promo)).join(' ');
        [['twist', k.twist], ['akhir', k.akhir]].forEach(([lbl, x]) => { const kk = NV.kata(NV.untukBanding(x)); for (let i = 0; i + 4 <= kk.length; i++) { const g = kk.slice(i, i + 4); if (g.filter((w) => !henti.has(w)).length < 2) continue; if (promoK.includes(g.join(' '))) { isu.push(NV.isu('GAGAL', 'spoiler', `Materi promosi membocorkan ${lbl}: "${g.join(' ')}".`)); break; } } });
      }
    }
    return { promosi: pr, isu };
  };
  NV.promptPromosi = (p, perbaikan) => {
    const k = p.konsep.final; const b = p.blurb.final || {}; const N = p.setelan.target_bab; const dna = p.snap.dna;
    const babTeks = p.bab.filter((x) => x && x.final).map((x) => `--- BAB ${x.no}: ${NV.judulBab(p, x.no)} ---\n${x.final.naskah}`).join('\n\n');
    return `${NV.kepala(p, 'PAKET PROMOSI', perbaikan ? 'PERBAIKAN' : '')}

[PERAN]
Kamu adalah pemasar konten buku digital untuk Instagram, Threads, dan TikTok. Buat materi promosi novel "${NV.judulBuku(p)}" karya ${dna.pen_name} (${dna.handle}). Tujuan: membuat orang penasaran dan membaca, tanpa membocorkan twist maupun akhir cerita.

[DATA]
Logline: ${k.logline}
Tagline: ${b.tagline || '-'}
Blurb pendek: ${b.blurb_pendek || '-'}
Pembaca sasaran: ${p.setelan.pembaca_sasaran}
${NV.v15(p) ? NV.blokAjakan(p) : 'Tautan toko: ' + dna.tautan_toko}

${NV.blokKonten(p)}

[ATURAN: DIPERIKSA MESIN]
- hook 6-25 kata (slide pertama carousel, membuat berhenti menggulir).
- premis 15-45 kata (slide kedua).
- kutipan: 3-5 kutipan TERBAIK dari naskah, masing-masing 8-45 kata, DISALIN PERSIS dari bab yang disebut (mesin memeriksa). Pilih kalimat yang kuat berdiri sendiri, bukan spoiler.
- cta 4-20 kata (ajakan membaca/membeli${NV.caraAjakan(p) === 'bio' ? '; arahkan ke "link di bio"' : ''}).
- Sebut karya ini "novel", jangan "novela".
- caption_ig 50-150 kata, hangat, suara byLia, diakhiri ajakan.
- threads: 3-6 unggahan berurutan (utas), masing-masing 10-70 kata.
- caption_tiktok 10-40 kata.
${NV.v16(p) ? `- tagar 3-5 saja (lebih dari 5 dipotong otomatis), format #KataTanpaSpasi, wajib #novelbylia.${NV.sentuhan(p) && NV.sentuhan(p).id !== 'bersih' ? ' Jangan memakai #NovelBersih; untuk romance pakai #RomanceManis.' : ''}` : '- tagar 5-15, format #KataTanpaSpasi.'}
- teaser_bab: TEPAT ${N} butir, urut Bab 1..${N}. Tiap butir: kutipan 8-45 kata yang DISALIN PERSIS dari bab itu + caption 8-35 kata. Untuk bab-bab akhir, pilih kutipan yang tidak membocorkan akhir.
${NV.perluTeaserEpilog(p) ? '- teaser_epilog: kutipan 8-35 kata yang DISALIN PERSIS dari epilog + caption 8-35 kata. Jangan membocorkan akhir cerita utama.\n' : ''}- DILARANG membocorkan twist dan akhir cerita.
- DILARANG memakai tanda pisah panjang (—) atau en dash (–).

[NASKAH (sumber kutipan)]
${babTeks}${NV.perluTeaserEpilog(p) ? `\n\n--- EPILOG ---\n${p.bonus.final.naskah}` : ''}

${NV.blokAturanJawaban({ blokKode: true, awal: '===PROMOSI===' })}

[FORMAT JAWABAN: WAJIB PERSIS]
===PROMOSI===
{"hook":"...","premis":"...","kutipan":[{"bab":1,"teks":"..."}],"cta":"...","caption_ig":"...","threads":["...","..."],"caption_tiktok":"...","tagar":["#novelbylia"],"teaser_bab":[{"bab":1,"kutipan":"...","caption":"..."}]${NV.perluTeaserEpilog(p) ? ',"teaser_epilog":{"kutipan":"...","caption":"..."}' : ''}}
===SELESAI===${perbaikan || ''}`;
  };

  // ======================================================================
  // 11. PAKET GENRE BARU
  // ======================================================================
  NV.skemaPaketGenre = () => ({ t: 'obj', props: {
    id: { t: 'str', pola: '^[a-z][a-z0-9_]{2,30}$' }, versi: { t: 'str', pola: '^[0-9]+\\.[0-9]+$' }, nama: { t: 'str', maxK: 5 }, deskripsi: { t: 'str', minK: 10, maxK: 60 },
    beat: { t: 'arr', min: 5, max: 9, item: { t: 'obj', props: { id: { t: 'str', pola: '^[a-z][a-z0-9_]{1,30}$' }, label: { t: 'str', maxK: 8 }, posisi: { t: 'arr', min: 2, max: 2, item: { t: 'num', min: 0, max: 1 } }, keterangan: { t: 'str', maxK: 30 } } } },
    palet_emosi: { t: 'arr', min: 5, max: 10, unik: true, item: { t: 'str', maxK: 3 } },
    trope: { t: 'arr', min: 4, max: 12, item: { t: 'obj', props: { id: { t: 'str', pola: '^[a-z][a-z0-9_]{1,30}$' }, label: { t: 'str', maxK: 10 } } } },
    trope_terlarang: { t: 'arr', min: 1, max: 10, item: { t: 'str' } },
    tempo: { t: 'obj', props: { kata_per_bab: { t: 'arr', min: 2, max: 2, item: { t: 'int', min: 800, max: 5000 } }, adegan_per_bab: { t: 'arr', min: 2, max: 2, item: { t: 'int', min: 1, max: 8 } } } },
    pov_bawaan: { t: 'str', enum: ['orang_ketiga_terbatas', 'orang_pertama'] }, pov_diizinkan: { t: 'arr', min: 1, max: 2, item: { t: 'str', enum: ['orang_ketiga_terbatas', 'orang_pertama'] } },
    rasio_dialog: { t: 'arr', min: 2, max: 2, item: { t: 'num', min: 0, max: 1 } },
    indra: { t: 'arr', min: 2, max: 8, item: { t: 'str' } },
    klise_genre: { t: 'obj', props: { dilarang: { t: 'arr', max: 20, item: { t: 'str' } }, batas: { t: 'obj', nilai: { t: 'int', min: 0, max: 10 } } } },
    cliffhanger: { t: 'arr', min: 4, max: 8, item: { t: 'obj', props: { id: { t: 'str', pola: '^[a-z][a-z0-9_]{1,30}$' }, label: { t: 'str', maxK: 10 } } } },
    kritikus_tambahan: { t: 'arr', min: 1, max: 3, item: { t: 'obj', props: { id: { t: 'str', pola: '^[a-z][a-z0-9_]{1,30}$' }, label: { t: 'str', maxK: 15 }, min: { t: 'int', min: 5, max: 10 } } } },
    sampul: { t: 'obj', props: { gaya: { t: 'str' }, palet: { t: 'arr', min: 3, max: 5, item: { t: 'str', pola: '^#[0-9A-Fa-f]{6}$' } }, font_judul: { t: 'str', enum: ['DM Serif Display', 'Playfair Display', 'Lora', 'Inter', 'Cormorant Garamond', 'Libre Baskerville', 'Abril Fatface', 'Cinzel', 'Josefin Sans', 'Montserrat', 'Dancing Script'] }, font_sub: { t: 'str', enum: ['DM Serif Display', 'Playfair Display', 'Lora', 'Inter'] }, prompt_ilustrasi: { t: 'str', minK: 20 } } },
    blurb_rumus: { t: 'str', minK: 10 }, kata_kunci: { t: 'arr', min: 4, max: 10, item: { t: 'str' } },
    pola_terlarang: { t: 'arr', opt: true, max: 10, item: { t: 'obj', props: { pola: { t: 'str' }, pesan: { t: 'str', minK: 3 } } } },
    usia_min_tokoh: { t: 'int', opt: true, min: 0, max: 99 }
  } });
  NV.validasiPaketGenre = (obj, PAKET, sumberMentah) => {
    let isu = []; let pk = obj;
    if (sumberMentah != null) {
      const u = NV.uraiJawaban(sumberMentah, ['PAKET_GENRE']); isu = isu.concat(u.isu);
      if (u.bagian.PAKET_GENRE) { const j = NV.uraiJSON(u.bagian.PAKET_GENRE.isi, 'PAKET_GENRE'); isu = isu.concat(j.isu); pk = j.nilai; }
    }
    if (pk) {
      NV.cekSkema(pk, NV.skemaPaketGenre(), 'paket', isu);
      if (Array.isArray(pk.beat)) pk.beat.forEach((b, i) => { if (b && Array.isArray(b.posisi) && b.posisi[0] > b.posisi[1]) isu.push(NV.isu('GAGAL', 'skema', `beat[${i}].posisi terbalik`)); });
      if (Array.isArray(pk.beat) && pk.beat.length && pk.beat[pk.beat.length - 1].posisi && pk.beat[pk.beat.length - 1].posisi[1] < 1) isu.push(NV.isu('GAGAL', 'skema', 'Beat terakhir harus mencapai posisi 1.0'));
      if (pk.pov_diizinkan && pk.pov_bawaan && !pk.pov_diizinkan.includes(pk.pov_bawaan)) isu.push(NV.isu('GAGAL', 'skema', 'pov_bawaan harus ada di pov_diizinkan'));
      if (pk.id && PAKET && PAKET.GENRE[pk.id] && sumberMentah != null) isu.push(NV.isu('KONFIRMASI', 'id_ada', `Paket "${pk.id}" sudah ada; menyimpan akan membuat versi baru (versi lama tetap dipakai proyek lama).`));
      (pk.klise_genre && pk.klise_genre.dilarang || []).forEach((x) => { try { new RegExp(x); } catch (e) { isu.push(NV.isu('GAGAL', 'skema', `Pola klise tidak valid: ${x}`)); } });
      (pk.pola_terlarang || []).forEach((x) => { try { new RegExp(x && x.pola, 'iu'); } catch (e) { isu.push(NV.isu('GAGAL', 'skema', `pola_terlarang tidak valid: ${x && x.pola}`)); } });
      isu = isu.concat(NV.cekBatasKonten(NV.teksDariObjek({ a: pk.deskripsi, b: pk.trope, c: pk.sampul && pk.sampul.prompt_ilustrasi }), PAKET.DNA));
    }
    return { paket: pk, isu };
  };

  // ======================================================================
  // 12. PENYUSUN PAKET PROMPT
  // ======================================================================
  const garis = (arr, awalan) => (arr || []).map((x) => `${awalan || '- '}${x}`).join('\n');
  NV.kepala = (p, mode, ekstra) => {
    const ge = NV.genreEfektif(p);
    return `=== PAKET PROMPT NOVELA STUDIO byLia ===\nID proyek: ${p.id} | MODE: ${mode}${ekstra ? ' | ' + ekstra : ''}\nVersi prompt ${p.snap.versi_prompt} | Genre ${p.snap.genre_utama.id}@${p.snap.genre_utama.versi}${p.snap.genre_sekunder ? ' + ' + p.snap.genre_sekunder.id + '@' + p.snap.genre_sekunder.versi + ' (' + Math.round(p.setelan.bobot_sekunder * 100) + '%)' : ''} | Bahasa ${p.snap.bahasa.id}@${p.snap.bahasa.versi}\n(${ge.label})${p.snap.bahasa.id !== 'id' ? `\n[BAHASA KELUARAN: ${p.snap.bahasa.nama.toUpperCase()}]\nInstruksi ini berbahasa Indonesia, tetapi SEMUA teks cerita dan teks untuk pembaca (judul, logline, isian konsep, naskah, ringkasan, blurb, promosi) WAJIB ditulis dalam ${p.snap.bahasa.nama}. Nama kunci JSON, id, dan penanda ===...=== tetap persis seperti contoh.` : ''}`;
  };
  NV.blokDNA = (p) => {
    const d = p.snap.dna;
    return `[DNA PENULIS byLia]\n${garis(d.pilar)}\nGaya suara:\n${garis(d.gaya_suara.aturan)}${d.semesta_bersama.aktif && d.semesta_bersama.elemen ? `\nSemesta bersama (munculkan sebagai cameo kecil yang wajar): ${d.semesta_bersama.elemen}` : ''}`;
  };
  NV.blokKonten = (p) => {
    const b = p.snap.dna.batas_konten;
    const st = NV.sentuhan(p);
    return `[BATAS KONTEN: MUTLAK, MENGALAHKAN SEMUA ATURAN LAIN]${NV.romansaDewasa(p) ? `\n[ROMANSA DEWASA: AKTIF]\nBoleh: ketertarikan yang diakui terang-terangan dalam batin dan dialog (ingin mencium, menahan diri, salah tingkah karena tatapan); imajinasi dan kerinduan (membayangkan dipeluk, dicium, atau hidup bersama); ciuman yang lebih emosional dan boleh lebih dari sekali; tema dewasa (pernikahan, cemburu, godaan, luka lama); pasangan menikah tidur sekamar cukup disebut tanpa adegan apa pun.\nTetap DILARANG: adegan intim tersirat atau fade-to-black, imajinasi seksual, deskripsi tubuh atau sensasi fisik.` : ''}${st ? `\n[TINGKAT SENTUHAN: ${st.label.toUpperCase()}]\nSentuhan romantis yang boleh: ${st.izin}. Hanya antara tokoh berusia minimal 18 tahun. Yang tetap mutlak dilarang: adegan seksual, apa pun yang mengarah ke sana (termasuk fade-to-black), dan deskripsi sensual.` : ''}\nBoleh:\n${garis(b.boleh)}\nBoleh DISEBUT tetapi TIDAK BOLEH DIGAMBARKAN (tanpa adegan, cukup sebagai fakta):\n${garis(b.disebut_tidak_digambarkan)}\nDILARANG, baik eksplisit maupun tersirat/sindiran:\n${garis(b.dilarang)}\nSatu pelanggaran saja membuat naskah DITOLAK OTOMATIS oleh mesin.`;
  };
  NV.blokGenre = (p) => {
    const ge = NV.genreEfektif(p); const lvl = p.snap.dna.dramatisasi[String(p.setelan.tingkat_dramatisasi)];
    return `[GENRE: ${ge.label}]\n${ge.utama.deskripsi}${ge.sekunder ? `\nUnsur sekunder (${Math.round(ge.bobot * 100)}%): ${ge.sekunder.deskripsi}` : ''}\nPalet emosi yang boleh dipakai: ${ge.palet.join(', ')}\nDetail indrawi khas: ${ge.indra.join('; ')}\nTrope terlarang: ${[...p.snap.dna.trope_terlarang_global, ...ge.trope_terlarang].join('; ')}\n\n[TINGKAT DRAMATISASI: ${p.setelan.tingkat_dramatisasi}: ${lvl.label}]\n${garis(lvl.aturan)}\n- Tanda seru maksimal ${lvl.seru_per_1000} per 1000 kata. Dilarang "!!", "?!", "!?", "??", dan kata berhuruf kapital semua untuk teriakan.\n- Tidak lebay: tidak ada kebetulan beruntun, tidak ada tokoh jahat tanpa motif, tidak ada reaksi berlebihan.`;
  };
  NV.blokBahasa = (p) => `[BAHASA: ${p.snap.bahasa.nama}]\n${garis(p.snap.bahasa.instruksi)}`;
  NV.blokPasar = (p) => {
    const s = p.setelan;
    const pb = (s.pembanding || []).filter(Boolean);
    return `[PASAR]\nPembaca sasaran: ${s.pembaca_sasaran}${pb.length ? `\nJudul pembanding yang sedang diminati (dari riset penulis): ${pb.join('; ')}` : ''}${s.catatan_tren ? `\nCatatan tren: ${s.catatan_tren}` : ''}${s.arah_rasa ? `\nArah rasa yang diinginkan penulis: ${s.arah_rasa}` : ''}${s.arahan ? `\nArahan khusus penulis: ${s.arahan}` : ''}${s.latar ? `\nLatar yang diminta: ${s.latar}` : NV.v15(p) ? '' : '\nLatar: bebas (kota nyata di Indonesia, kota fiktif, atau tanpa nama kota), pilih yang paling melayani cerita.'}`;
  };
  NV.blokAturanJawaban = (opsi) => {
    const kode = opsi && opsi.blokKode;
    const bungkus = kode ? `- Tulis SELURUH jawaban di dalam SATU blok kode: baris pertama tepat \`\`\`text, baris terakhir tepat \`\`\`. Isi blok dimulai baris ${opsi.awal || 'penanda pertama'} dan diakhiri baris ===SELESAI===, supaya penulis bisa menyalinnya utuh dengan tombol salin di pojok kanan atas blok kode. Jangan menulis apa pun di luar blok kode itu (tanpa salam, penjelasan, atau catatan).\n- Di dalam blok kode tulis teks polos persis seperti format: penanda ===...=== di baris sendiri, pemisah adegan tetap satu baris * * *, dialog tetap memakai tanda kutip ganda, tanpa markdown (tanpa **, #, _miring_), dan tanpa \`\`\` lain di tengah jawaban.` : '- Jawab HANYA dengan format di bawah. Tidak boleh ada salam, penjelasan, catatan, atau teks apa pun di luar penanda.\n- Jangan bungkus jawaban dengan \`\`\`.';
    return `[ATURAN JAWABAN]\n${bungkus}\n- JSON harus valid (kutip lurus "). Di dalam nilai teks JSON (termasuk kutipan dialog dari naskah), JANGAN memakai tanda kutip ganda; ganti dengan kutip tunggal (\'), mis. \'Aku pergi,\' katanya.\n- Jika ada data yang kurang sehingga tugas mustahil dikerjakan sesuai aturan, jawab hanya${kode ? ' (tetap di dalam blok kode)' : ''}:\n===GALAT===\n(alasan singkat)\n===SELESAI===`;
  };

  NV.promptKonsep = (p, perbaikan) => {
    const ge = NV.genreEfektif(p); const s = p.setelan;
    const contohTokoh = '{"id":"rina","nama":"Rina Kartika","sapaan":["Rin","Mbak Rina"],"peran":"protagonis","usia":34,"keinginan":"...","kebutuhan":"...","luka":"...","rahasia":"...","penanda_suara":["...","..."],"deskripsi_fisik":"..."}';
    return `${NV.kepala(p, 'KONSEP', perbaikan ? 'PERBAIKAN' : '')}

[PERAN]
Kamu adalah pengembang cerita (story developer) untuk penulis novel byLia. Tugasmu menyusun KONSEP novel ${s.target_bab} bab × ±${s.kata_per_bab} kata yang benar-benar berpotensi laris, emosional, logis, dan tidak lebay.

${NV.blokPasar(p)}

${NV.blokDNA(p)}

${NV.blokKonten(p)}

${NV.blokGenre(p)}
${NV.v13(p) ? `\n${NV.blokPeranUang(p)}\n` : ''}${NV.adaKatalog(p) ? `\n${[NV.blokArsip(p), NV.blokBenih(p)].filter(Boolean).join('\n\n')}\n` : ''}${NV.v15(p) ? `\n${NV.blokLokasi(p)}\n` : ''}${NV.genreEfektif(p).usia_min_tokoh ? `\n[USIA TOKOH]\nSemua tokoh utama (protagonis, deuteragonis, antagonis, dan pasangan romance) berusia minimal ${NV.genreEfektif(p).usia_min_tokoh} tahun: mahasiswa atau pekerja muda. Jangan menulis label usia di judul atau blurb.\n` : ''}${NV.v13(p) ? `\n[DEKAT DENGAN PEMBACA]\nLatar, profesi, dan masalah harus akrab bagi pembaca sasaran (kehidupan kota, kantor, kafe, kampus, kos, keluarga, pernikahan). Hindari dunia industri khusus (${(p.snap.konfig.dunia_khusus || []).join(', ')}) kecuali diminta di arahan.\n` : ''}
[ISI KONSEP YANG DIMINTA]
- Judul yang menjual (maks 8 kata) + 2-4 judul alternatif.
- Logline 15-45 kata: tokoh, keinginan, halangan, taruhan.
- Janji pembaca: emosi dan pengalaman yang dijanjikan buku ini.
- emosi_dijanjikan: 2-4 dari palet: ${ge.palet.join(', ')}.
- trope_dipakai: 1-3 id dari: ${ge.trope.map((t) => `${t.id} (${t.label})`).join('; ')}.
${NV.uangTipis(p) ? '- simpul_uang: isi "" (uang hanya detail kehidupan, bukan plot).' : NV.peranUang(p) === 'lapisan' ? '- simpul_uang (5-40 kata): lapisan uang yang realistis, yaitu kondisi atau tekanan finansial yang menempel pada tokoh dan ikut memengaruhi pilihannya. BUKAN poros cerita.' : '- simpul_uang: konflik uang yang realistis dan logis (angka/mekanisme masuk akal).'}
${NV.v13(p) && NV.adaRomance(p) ? '- dinamika_hubungan (POROS CERITA): jenis (id dari kunci pembeda), pasangan [id protagonis, id tokoh pasangannya], tarikan (apa yang membuat keduanya saling tertarik, 8-40 kata), halangan (apa yang menghalangi, bukan uang semata, 8-40 kata), momen_kunci (3-6 momen hubungan yang berkesan dan bersih, masing-masing 3-25 kata).\n' : ''}- latar: tempat, waktu, deskripsi singkat.${NV.v15(p) ? '\n- nama_tempat: 2-10 nama tempat fiktif penting (kota/daerah, kompleks, kafe, kantor, sekolah) sesuai aturan LATAR & NAMA TEMPAT.' : ''}
- hook_pembuka, titik_tengah, twist (harus bisa ditebak dari petunjuk yang adil), akhir (tuntas), punchline_akhir (kalimat/ide penutup yang membekas).
- tingkat_dramatisasi: ${s.tingkat_dramatisasi} (tulis angka ini persis).
- 3-8 tokoh. Tepat 1 protagonis. Nama depan tiap tokoh berbeda. id huruf kecil tanpa spasi. peran dari: ${p.snap.konfig.peran_tokoh.join(', ')}. Antagonis wajib punya motif yang bisa dipahami.
${NV.adaKatalog(p) ? `- profesi_protagonis (maks 6 kata), mekanisme_uang (id${NV.peranUang(p) === 'lapisan' ? ' atau ""' : ''}), jenis_latar (persis dari daftar), jenis_teka_teki (id atau "") sesuai KUNCI PEMBEDA di atas.\n` : ''}${p.setelan.pov === 'otomatis' ? `- pov: pilih sudut pandang terbaik untuk cerita ini dari: ${ge.utama.pov_diizinkan.join(' atau ')} (orang_pertama = tokoh utama bercerita dengan "aku"; orang_ketiga_terbatas = narasi "ia"/nama, mengikuti satu tokoh per bab). Isi pov_alasan 5-40 kata.` : ''}${NV.v17(p) && NV.adaKomedi(p) ? '\n- mesin_komedi (8-40 kata): sumber lucu yang TERUS menghasilkan situasi sepanjang cerita (mis. dua tokoh terpaksa pura-pura pacaran, kebohongan kecil yang terus membesar). Pasangan utama punya gaya bercanda yang kontras.\n- lelucon_berulang: 1-2 lelucon berulang (running gag, masing-masing 3-25 kata) yang berkembang dan dibayar tuntas di akhir.' : ''}${NV.v17(p) && NV.romanceUtama(p) ? '\n- ROMANCE ADALAH POROS: logline, tarikan, halangan, titik_tengah (pengakuan atau ciuman pertama), dan akhir harus tentang hubungan pasangan utama; konflik lain hanya mempersulit hubungan itu.' : ''}
${NV.v17(p) ? `
${NV.STANDAR_EDITOR}

[RUBRIK KONSEP: SAMA DENGAN YANG DIPAKAI KRITIKUS; TARGETKAN NILAI 9]
${NV.blokRubrik(NV.aspekKritik(p, 'konsep'))}
Sebelum menjawab, periksa diam-diam setiap aspek terhadap gambaran nilai 9, perbaiki, lalu tulis hanya konsep final.
` : ''}
[BATAS PANJANG PER ISIAN: DIPERIKSA MESIN, HITUNG KATA]
${NV.daftarBatas(NV.skemaKonsep(p))}

${NV.blokAturanJawaban({ blokKode: true, awal: '===KONSEP===' })}

[FORMAT JAWABAN: WAJIB PERSIS]
===KONSEP===
{"judul":"...","judul_alternatif":["...","..."],"logline":"...","janji_pembaca":"...","emosi_dijanjikan":["...","..."],"trope_dipakai":["..."],"tema":"...","simpul_uang":"...","latar":{"tempat":"...","waktu":"...","deskripsi":"..."},${NV.v15(p) ? '"nama_tempat":["...","..."],' : ''}"${NV.v17(p) && NV.adaKomedi(p) ? 'mesin_komedi":"...","lelucon_berulang":["..."],"' : ''}hook_pembuka":"...","titik_tengah":"...","twist":"...","akhir":"...","punchline_akhir":"...","tingkat_dramatisasi":${s.tingkat_dramatisasi},${p.setelan.pov === 'otomatis' ? '"pov":"...","pov_alasan":"...",' : ''}${NV.v13(p) && NV.adaRomance(p) ? '"dinamika_hubungan":{"jenis":"...","pasangan":["rina","..."],"tarikan":"...","halangan":"...","momen_kunci":["...","...","..."]},' : ''}${NV.adaKatalog(p) ? `"profesi_protagonis":"...","mekanisme_uang":"${NV.peranUang(p) === 'lapisan' ? '' : '...'}","jenis_latar":"...","jenis_teka_teki":"",` : ''}"tokoh":[${contohTokoh}]}
===SELESAI===
(JSON valid, satu objek, tanda kutip lurus ", tanpa komentar.)${perbaikan || ''}`;
  };

  NV.daftarBatas = (sch, awalan) => {
    const out = [];
    const jalan = (x, nama) => {
      if (!x) return;
      if (x.t === 'str' && (x.minK != null || x.maxK != null)) out.push(`- ${nama}: ${x.minK != null ? x.minK + '-' : 'maks '}${x.maxK != null ? x.maxK : '∞'} kata`);
      if (x.t === 'arr' && x.item) { if (x.min != null || x.max != null) out.push(`- ${nama}: ${x.min || 0}-${x.max} butir`); jalan(x.item, nama + '[ ]'); }
      if (x.t === 'obj' && x.props) Object.keys(x.props).forEach((k) => jalan(x.props[k], nama ? nama + '.' + k : k));
    };
    jalan(sch, awalan || ''); return out.join('\n');
  };
  NV.lokasiParagraf = (naskah, kutipan) => {
    const par = NV.norm(naskah).split(/\n\s*\n/); const k = NV.untukBanding(String(kutipan || '').replace(/…/g, ' ')).split(' ').filter(Boolean);
    if (k.length < 3) return -1;
    const kunci = k.slice(Math.floor(k.length / 2) - 1, Math.floor(k.length / 2) + 3).join(' ');
    return par.findIndex((x) => NV.untukBanding(x).includes(kunci));
  };
  NV.blokPerbaikan = (isu, kritik, drafMentah, label, d) => {
    if (d && d.hasil && d.hasil.naskah) return NV.blokPerbaikanBab(isu, kritik, d, label);
    const daftar = isu.filter((x) => x.tingkat !== 'PERINGATAN').map((x, i) => `${i + 1}. [${x.kode}] ${x.pesan}${x.kutipan ? ` | kutipan: "${x.kutipan}"` : ''}`);
    const dk = kritik && kritik.nilai && Array.isArray(kritik.nilai.masalah) ? kritik.nilai.masalah.map((m, i) => `${i + 1}. [${m.aspek}] "${m.kutipan}" → ${m.masalah}. Saran: ${m.saran}`) : [];
    const ga = kritik && kritik.gagalAspek && kritik.gagalAspek.length ? `Aspek di bawah ambang: ${kritik.gagalAspek.map((a) => `${a.id} ${a.skor}/${a.min}`).join(', ')}` : '';
    return `\n\n[PERBAIKAN WAJIB]\nDraf ${label} sebelumnya DITOLAK. Tulis ULANG secara UTUH dengan format yang sama, perbaiki SEMUA masalah di bawah, pertahankan bagian yang sudah baik, dan JANGAN menimbulkan pelanggaran baru.\n${daftar.length ? 'Masalah dari pemeriksa mesin:\n' + daftar.join('\n') : ''}${dk.length ? '\nMasalah dari editor:\n' + dk.join('\n') : ''}${ga ? '\n' + ga : ''}\n\n[DRAF SEBELUMNYA: UNTUK DIPERBAIKI]\n${NV.buangPagar(drafMentah || "").trim()}`;
  };

  NV.blokPerbaikanBab = (isu, kritik, d, label) => {
    const naskah = d.hasil.naskah; const par = NV.norm(naskah).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
    const lbl = (k) => { const i = NV.lokasiParagraf(naskah, k); return i >= 0 ? ` [paragraf P${i + 1}]` : ''; };
    const daftar = isu.filter((x) => x.tingkat !== 'PERINGATAN').map((x, i) => `${i + 1}. [${x.kode}] ${x.pesan}${x.kutipan ? ` | kutipan: "${x.kutipan}"${lbl(x.kutipan)}` : ''}`);
    const dk = kritik && kritik.nilai && Array.isArray(kritik.nilai.masalah) ? kritik.nilai.masalah.map((m, i) => `${i + 1}. [${m.aspek}] "${m.kutipan}"${lbl(m.kutipan)} → ${m.masalah}. Saran: ${m.saran}`) : [];
    const ga = kritik && kritik.gagalAspek && kritik.gagalAspek.length ? `Aspek di bawah ambang: ${kritik.gagalAspek.map((a) => `${a.id} ${a.skor}/${a.min}`).join(', ')}` : '';
    return `\n\n[PERBAIKAN TERARAH: WAJIB]
Draf ${label} sebelumnya DITOLAK. Tulis ulang bab secara UTUH dalam format yang sama, dengan cara berikut:
- Perbaiki HANYA paragraf yang disebut (P1, P2, ...) dan hal yang memang bersifat menyeluruh (panjang total, jumlah adegan/pemisah * * *, POV, dialog).
- Paragraf lain SALIN ULANG PERSIS tanpa perubahan, agar tidak muncul kesalahan baru.
- JANGAN menulis label [P1], [P2], dst. di jawaban.
- Sesuaikan RINGKASAN (terutama kalimat_penutup) dengan naskah yang baru.
${daftar.length ? 'Masalah dari pemeriksa mesin:\n' + daftar.join('\n') : ''}${dk.length ? '\nMasalah dari editor:\n' + dk.join('\n') : ''}${ga ? '\n' + ga : ''}

[NASKAH SEBELUMNYA: berlabel paragraf]
${par.map((x, i) => `[P${i + 1}] ${x}`).join('\n\n')}

[RINGKASAN SEBELUMNYA]
${JSON.stringify(d.hasil.ringkasan || {})}`;
  };

  NV.promptKritikKonsep = (p, konsep) => {
    const aspek = NV.aspekKritik(p, 'konsep');
    return `!!! BUKA PERCAKAPAN BARU sebelum menempel prompt ini (kritikus harus netral). !!!

${NV.kepala(p, 'KRITIKUS KONSEP')}

[PERAN]
Kamu adalah editor akuisisi senior penerbit digital yang KERAS dan jujur. Nilai konsep novel di bawah untuk dijual ke pembaca sasaran. Skor 1-10 (7 = layak terbit, 9-10 = sangat menjual). Jangan murah hati.

${NV.blokPasar(p)}

${NV.blokKonten(p)}

[ASPEK PENILAIAN]
${NV.v17(p) ? NV.blokRubrik(aspek) + '\n' + aspek.filter((a) => a.id === 'batas_konten').map((a) => `- ${a.id}: ${a.label} (ambang ${a.min})`).join('') : aspek.map((a) => `- ${a.id}: ${a.label} (ambang ${a.min})`).join('\n')}

[ATURAN PENILAIAN]
- Cara mengutip: salin SATU kalimat utuh (atau sebagian dari SATU kalimat) dari SATU tempat, huruf demi huruf. JANGAN menggabung kalimat dari tempat berbeda, JANGAN memakai "..." atau "…" untuk memendekkan, JANGAN memperbaiki ejaan atau tanda baca. Kalimat terlalu panjang? Ambil 4-40 kata berurutan dari kalimat itu.
- Panjang isian: masalah maks 40 kata, saran maks 50 kata, catatan_editor maks 80 kata.
- "bukti" berisi KUTIPAN PERSIS (4-40 kata, disalin tanpa diubah) dari teks konsep yang mendasari skor tiap aspek (untuk batas_konten boleh "tidak ada pelanggaran"; selalu teks, bukan null atau daftar). Mesin akan memeriksa bahwa kutipan benar-benar ada.
- Setiap aspek dengan skor < 8 WAJIB punya minimal satu butir di "masalah" (kutipan persis, masalahnya, saran konkret).
- batas_konten = 10 hanya jika tidak ada pelanggaran sama sekali.

[KONSEP YANG DINILAI]
${JSON.stringify(konsep || p.konsep.final, null, 1)}

${NV.blokAturanJawaban({ blokKode: true, awal: '===NILAI===' })}

[FORMAT JAWABAN: WAJIB PERSIS]
===NILAI===
{"skor":{${aspek.map((a) => `"${a.id}":0`).join(',')}},"bukti":{${aspek.map((a) => `"${a.id}":"kutipan persis"`).join(',')}},"masalah":[{"aspek":"...","kutipan":"kutipan persis","masalah":"...","saran":"..."}],"catatan_editor":"..."}
===SELESAI===`;
  };

  NV.promptKerangka = (p, perbaikan) => {
    const ge = NV.genreEfektif(p); const N = p.setelan.target_bab; const k = p.konsep.final;
    const jendela = ge.beat.map((b) => `- ${b.id}: ${b.label}: ${b.keterangan} Letak: bab ${Math.max(1, Math.round(b.posisi[0] * (N - 1)) + 1)}-${Math.round(b.posisi[1] * (N - 1)) + 1}.`).join('\n');
    return `${NV.kepala(p, 'KERANGKA', perbaikan ? 'PERBAIKAN' : '')}

[PERAN]
Kamu adalah arsitek plot. Susun kerangka TEPAT ${N} bab untuk konsep yang sudah dikunci di bawah. Kerangka ini akan dikunci dan dipatuhi bab demi bab.

[KONSEP TERKUNCI]
${JSON.stringify(k, null, 1)}

${NV.blokGenre(p)}

${NV.blokKonten(p)}

[STRUKTUR BEAT WAJIB: urut, setiap beat muncul minimal sekali]
${jendela}
(Beat yang sama boleh berlangsung beberapa bab berturut-turut.)

[ATURAN KERANGKA: DIPERIKSA MESIN]
1. jumlah_bab = ${N}; bab bernomor 1..${N} berurutan.
2. Tiap bab: judul (maks 6 kata, unik), beat (id di atas), rencana 30-90 kata (apa yang terjadi, konkret), pergeseran_nilai {dari, ke} yang berbeda (maks 4 kata), intensitas 1-10, emosi_utama dari palet, tokoh_hadir (id), pov (id, harus ada di tokoh_hadir${NV.pov(p) === 'orang_pertama' ? '; POV orang pertama = selalu protagonis' : ''}), setup_baru, bayaran, simpul_uang (true jika konflik uang bergerak di bab ini), cliffhanger.
3. Kurva intensitas: bab 1 ≥ 4; tidak datar (bervariasi); puncak tertinggi di 40% akhir; tidak boleh tiga bab berturut-turut berintensitas sama.
4. Janji (setup) dan bayaran: minimal 3 setup sepanjang cerita, id S1, S2, ... Setiap setup ditanam sekali dan dilunasi tepat sekali di bab SETELAHNYA. Semua setup lunas sebelum cerita selesai.
5. Protagonis hadir di minimal 80% bab. Setiap tokoh di konsep hadir minimal sekali.
6. simpul_uang = true di minimal ${NV.minSimpulUang(p)} bab${NV.peranUang(p) === 'lapisan' ? ' (uang hanya lapisan; jangan jadikan pusat bab)' : ''}.${NV.v13(p) && k.dinamika_hubungan ? `\n6b. ROMANCE ADALAH POROS: pasangan ${k.dinamika_hubungan.pasangan.join(' & ')} tampil bersama di minimal ${Math.ceil(N * 0.6)} bab. pergeseran_nilai tiap bab sebaiknya menyangkut hubungan mereka. Momen kunci (${k.dinamika_hubungan.momen_kunci.length}) tersebar di kerangka.` : ''}
7. cliffhanger dari: ${ge.cliffhanger.map((c) => `${c.id} (${c.label})`).join('; ')}. Bab ${N} wajib "penutup"; bab lain tidak boleh "penutup". Jangan pakai jenis yang sama tiga kali berturut-turut.
8. adegan: ${ge.adegan[0]}-${ge.adegan[1]} butir per bab, masing-masing 4-30 kata, berurutan (apa yang terjadi di adegan itu). Naskah bab nanti WAJIB punya jumlah adegan yang sama persis.
9. Batas panjang isian: judul ≤6 kata; rencana 30-90 kata; dari/ke ≤4 kata; deskripsi setup 4-30 kata.${NV.v16(p) ? `
10. MESIN PENASARAN. Bab 1-${NV.babGratis(p)} GRATIS; pembaca memutuskan membeli di akhir Bab ${NV.babGratis(p)}.
   - pertanyaan_dibuka: [{id:"Q1", teks 3-25 kata}] pertanyaan yang membuat pembaca ingin lanjut (siapa, kenapa, apa yang akan terjadi pada hubungan mereka). pertanyaan_dijawab: id yang terjawab di bab itu.
   - Bab 1 membuka minimal 2 pertanyaan. Setiap bab gratis membuka minimal 1 dan membuka lebih banyak daripada menjawab (jawab satu, buka dua).
   - Bab ${NV.babGratis(p)} ditutup pada belokan terbesar sejauh ini; minimal satu pertanyaan dari bab gratis baru terjawab SETELAH Bab ${NV.babGratis(p)}.
   - teaser_lanjut: 6-25 kata, satu kalimat penasaran tentang bab BERIKUTNYA tanpa membocorkan jawaban (kosong untuk bab terakhir).${k.dinamika_hubungan ? `
11. ROMANCE ADALAH POROS, genre lain menumpang. momen_hubungan (3-30 kata) wajib di SETIAP bab: satu momen getaran yang spesifik antara ${k.dinamika_hubungan.pasangan.join(' & ')} (tatapan yang tertahan, jarak yang menyempit, sentuhan pertama, pengakuan, atau ciuman sesuai tingkat sentuhan), bukan sekadar "mereka bersama". Bab 1 sudah mempertemukan keduanya dengan satu getaran kecil. Petunjuk misteri atau konflik lain harus ikut menggerakkan hubungan mereka.` : ''}` : ''}${NV.v17(p) ? `
12. HOOK & AKHIR BAB: setiap bab (bukan hanya bab gratis) dibuka dengan hook dan ditutup menggantung; variasikan jenis cliffhanger (pertanyaan, pengungkapan, keputusan, bahaya, momen manis terputus).${NV.romanceUtama(p) && k.dinamika_hubungan ? `
13. ROMANCE UTAMA: minimal 40% dari seluruh adegan (isian "adegan") berisi interaksi ${k.dinamika_hubungan.pasangan.map((id) => (k.tokoh.find((t) => t.id === id) || {}).nama || id).join(' & ')} dan menyebut nama keduanya. Beat romance wajib hadir berurutan: bertemu, tertarik, tarik-ulur, sentuhan pertama, pengakuan atau ciuman di titik tengah, retak, gestur besar.` : ''}${NV.adaKomedi(p) ? `
14. KOMEDI ROMANTIS: adegan_komedi (4-30 kata) wajib di setiap bab: satu adegan komedi andalan yang lahir dari mesin komedi (${k.mesin_komedi || 'lihat konsep'}). Lelucon berulang muncul berkembang dan dibayar di bab-bab akhir. Salah paham harus logis, bukan kebetulan.` : ''}

${NV.STANDAR_EDITOR}
Sebelum menjawab, periksa diam-diam kerangka terhadap standar di atas, perbaiki, lalu tulis hanya kerangka final.` : ''}

${NV.blokAturanJawaban({ blokKode: true, awal: '===KERANGKA===' })}

[FORMAT JAWABAN: WAJIB PERSIS]
===KERANGKA===
{"jumlah_bab":${N},"bab":[{"no":1,"judul":"...","beat":"${ge.beat[0].id}","rencana":"...","pergeseran_nilai":{"dari":"...","ke":"..."},"intensitas":5,"emosi_utama":"${ge.palet[0]}","tokoh_hadir":["${k.tokoh[0].id}"],"pov":"${k.tokoh.find((t) => t.peran === 'protagonis').id}","setup_baru":[{"id":"S1","deskripsi":"..."}],"bayaran":[],"simpul_uang":true,"adegan":["...","..."],${NV.v17(p) && NV.adaKomedi(p) ? '"adegan_komedi":"...",' : ''}${NV.v16(p) ? `"pertanyaan_dibuka":[{"id":"Q1","teks":"..."},{"id":"Q2","teks":"..."}],"pertanyaan_dijawab":[],"teaser_lanjut":"...",${k.dinamika_hubungan ? '"momen_hubungan":"...",' : ''}` : ''}"cliffhanger":"${ge.cliffhanger[0].id}"}]}
===SELESAI===
(JSON valid; array "bab" berisi tepat ${N} objek.)${perbaikan || ''}`;
  };

  // Batas praktis kotak ketik Gemini (web) sekitar 32.000 karakter.
  NV.BATAS_TEMPEL = 30000;
  NV.blokStoryBible = (p, n) => {
    const k = p.konsep.final; const r = NV.rencanaBab(p, n);
    const ids = new Set([...(r.tokoh_hadir || []), r.pov]);
    const terkunci = p.bab.filter((b) => b && b.status === 'terkunci' && b.final && (n === 'BONUS' || b.no < n));
    const emosi = {}; const tahu = {};
    terkunci.forEach((b) => {
      Object.assign(emosi, b.final.ringkasan.kondisi_emosi || {});
      (b.final.ringkasan.pengetahuan_baru || []).forEach((x) => { (tahu[x.tokoh] = tahu[x.tokoh] || []).push(`(bab ${b.no}) ${x.fakta}`); });
    });
    Object.keys(tahu).forEach((id) => { if (tahu[id].length > 6) tahu[id] = tahu[id].slice(-6); });
    const fakta = []; terkunci.forEach((b) => (b.final.ringkasan.fakta_baru || []).forEach((f) => fakta.push(`(bab ${b.no}) ${f}`)));
    if (NV.v17(p) && fakta.length) fakta.unshift('(WAJIB COCOK: detail benda, tulisan, angka, dan tempat di bawah ini tidak boleh berubah)');
    const hadir = k.tokoh.filter((t) => ids.has(t.id)).map((t) => `- ${t.nama} [id: ${t.id}], ${t.peran}, ${t.usia} th.${t.sapaan && t.sapaan.length ? ' Sapaan: ' + t.sapaan.join(', ') + '.' : ''}\n  Keinginan: ${t.keinginan} | Kebutuhan: ${t.kebutuhan} | Luka: ${t.luka}\n  Rahasia (JANGAN diungkap kecuali rencana bab ini memintanya): ${t.rahasia}\n  Penanda suara: ${t.penanda_suara.join('; ')} | Fisik: ${t.deskripsi_fisik}\n  Kondisi emosi terakhir: ${emosi[t.id] || '(awal cerita)'}\n  Yang SUDAH diketahui tokoh ini: ${(tahu[t.id] || ['(belum ada catatan)']).join(' / ')}`).join('\n');
    const lain = k.tokoh.filter((t) => !ids.has(t.id)).map((t) => `${t.nama} (${t.peran})`).join(', ');
    const janji = NV.bukuJanji(p).filter((s) => s.ditanam && !s.dibayar).map((s) => `- ${s.id}: ${s.deskripsi} (ditanam bab ${s.bab_tanam}, dilunasi bab ${s.bab_bayar})`).join('\n');
    // ringkasan bertingkat
    const jauhB = terkunci.slice(0, Math.max(0, terkunci.length - 2)); const jauh = jauhB.map((b, i) => `- Bab ${b.no}: ${NV.potong(b.final.ringkasan.ringkasan, i < jauhB.length - 6 ? 12 : 30)}`).join('\n');
    const dekat = terkunci.slice(-2).map((b) => `- Bab ${b.no} (${p.kerangka.final.bab[b.no - 1].judul}): ${b.final.ringkasan.ringkasan}\n  Peristiwa kunci: ${b.final.ringkasan.peristiwa_kunci.join('; ')}`).join('\n');
    const terakhir = terkunci[terkunci.length - 1];
    const ac = p.acuan && NV.modeHubungan(p) !== 'baru' ? p.acuan : null;
    const blokAcuan = ac ? `\n[${NV.modeHubungan(p) === 'lanjutan' ? 'VOLUME SEBELUMNYA' : 'SEMESTA YANG SAMA'}: "${ac.judul}"]\nTokoh lama (nama persis, sifat konsisten): ${ac.tokoh.map((t) => `${t.nama} (${t.peran})`).join(', ')}\n${NV.modeHubungan(p) === 'lanjutan' && ac.fakta.length ? 'Fakta volume sebelumnya (jangan dilanggar):\n' + ac.fakta.slice(-15).map((f) => '- ' + f).join('\n') + '\n' : ''}` : '';
    return `[STORY BIBLE: SATU-SATUNYA SUMBER FAKTA]
Judul: ${k.judul} | Tema: ${k.tema}
Logline: ${k.logline}
Latar: ${k.latar.tempat}, ${k.latar.waktu}. ${k.latar.deskripsi}
${k.simpul_uang ? `Simpul uang: ${k.simpul_uang}\n` : ''}Janji pembaca: ${k.janji_pembaca}${k.dinamika_hubungan ? `\nPOROS HUBUNGAN (utamakan di setiap bab): ${k.dinamika_hubungan.pasangan.map((id) => (k.tokoh.find((t) => t.id === id) || {}).nama || id).join(' & ')}. Tarikan: ${k.dinamika_hubungan.tarikan} Halangan: ${k.dinamika_hubungan.halangan}` : ''}${NV.v13(p) && NV.peranUang(p) === 'lapisan' ? '\nUang hanya lapisan: jangan jadikan pusat adegan.' : ''}${blokAcuan}

Tokoh yang hadir di bab ini:
${hadir}
Tokoh lain (boleh disebut namanya, jangan muncul berbicara di bab ini): ${lain || '-'}
DILARANG membuat nama orang, tempat, atau merek baru. Figuran cukup tanpa nama (mis. "seorang kasir", "petugas bank").
${fakta.length ? 'Fakta yang sudah ditetapkan di bab-bab sebelumnya (jangan dilanggar):\n' + fakta.map((f) => '- ' + f).join('\n') : ''}

Janji (setup) yang sudah ditanam dan belum dilunasi: jaga tetap konsisten:
${janji || '- (tidak ada)'}

[RINGKASAN CERITA SEJAUH INI]
${terkunci.length ? (jauh ? jauh + '\n' : '') + dekat : '(Ini bab pertama.)'}
${terakhir ? `\n[AKHIR BAB ${terakhir.no}: lanjutkan dengan mulus, jangan diulang]\n…${NV.akhirTeks(terakhir.final.naskah, 180)}` : ''}`;
  };

  NV.promptBab = (p, n, perbaikan) => {
    const ge = NV.genreEfektif(p); const bhs = p.snap.bahasa; const r = NV.rencanaBab(p, n); const N = p.setelan.target_bab;
    const [kMin, kMax] = NV.rentangKataBab(p, n); const k = p.konsep.final;
    const pov = k.tokoh.find((t) => t.id === r.pov);
    const isBonus = n === 'BONUS';
    const setupTxt = (r.setup_baru || []).map((s) => `${s.id}: ${s.deskripsi}`).join('; ') || '(tidak ada)';
    const bayarTxt = (r.bayaran || []).map((sid) => { const s = NV.bukuJanji(p).find((x) => x.id === sid); return `${sid}: ${s ? s.deskripsi : ''}`; }).join('; ') || '(tidak ada)';
    const ch = r.cliffhanger === 'penutup' ? 'PENUTUP: akhiri cerita dengan tuntas dan membekas' + (k.punchline_akhir && !isBonus ? ` (arah punchline: ${k.punchline_akhir})` : '') : `CLIFFHANGER jenis "${r.cliffhanger}" (${(ge.cliffhanger.find((c) => c.id === r.cliffhanger) || {}).label}): kalimat terakhir harus membuat pembaca ingin membuka bab berikutnya`;
    const batas = Object.assign({}, bhs.ai_isme.batas, ge.klise_batas);
    return `${NV.kepala(p, isBonus ? 'BAB BONUS (EPILOG)' : `BAB ${n}/${N}`, perbaikan ? 'PERBAIKAN' : '')}

[PERAN]
Kamu adalah byLia, penulis novel profesional. Tulis ${isBonus ? 'EPILOG BONUS' : `BAB ${n} dari ${N}`} novel "${k.judul}". Patuhi semua aturan; naskahmu akan diperiksa mesin baris demi baris, lalu dinilai editor.

${NV.blokDNA(p)}

${NV.blokKonten(p)}

${NV.blokGenre(p)}

${NV.blokBahasa(p)}
${NV.blokPelajaran(p) ? '\n' + NV.blokPelajaran(p) + '\n' : ''}${NV.v15(p) ? '\n[NAMA TEMPAT]\nPakai nama tempat fiktif dari Story Bible (' + (k.nama_tempat || [k.latar.tempat]).join(', ') + '). Jika butuh tempat baru yang kecil (warung, gang), beri nama fiktif yang wajar; jangan memakai nama kota atau tempat nyata.\n' : ''}
${NV.blokStoryBible(p, n)}

[RENCANA ${isBonus ? 'EPILOG' : 'BAB ' + n}: WAJIB DIPATUHI]
Judul bab (JANGAN ditulis di naskah): ${r.judul}
Beat: ${r.beat}${!isBonus ? ': ' + (ge.beat.find((b) => b.id === r.beat) || {}).keterangan : ''}
Rencana: ${r.rencana}
Pergeseran nilai: dari "${r.pergeseran_nilai.dari}" ke "${r.pergeseran_nilai.ke}" (harus terasa jelas di akhir bab)
Intensitas: ${r.intensitas}/10 | Emosi utama: ${r.emosi_utama}
POV: ${pov.nama}, ${NV.pov(p) === 'orang_pertama' ? 'orang pertama ("aku" di narasi)' : 'orang ketiga terbatas (narasi "dia/ia"/nama; tidak ada "aku/saya" di narasi: pikiran tokoh ditulis tidak langsung)'}
Tokoh hadir: ${r.tokoh_hadir.map((id) => (k.tokoh.find((t) => t.id === id) || {}).nama).join(', ')} (semua wajib disebut/muncul)
Simpul uang bergerak di bab ini: ${r.simpul_uang ? 'YA: tunjukkan secara konkret' : 'tidak wajib'}
${Array.isArray(r.adegan) && r.adegan.length ? `Rencana adegan (WAJIB ${r.adegan.length} adegan, dipisah ${r.adegan.length - 1} baris "* * *"; anggaran ±${Math.round(((kMin + kMax) / 2) / r.adegan.length)} kata per adegan):\n${r.adegan.map((a, i) => `  Adegan ${i + 1}: ${a}`).join('\n')}\n` : ''}Tanam setup (halus, jangan dijelaskan ke pembaca): ${setupTxt}
Lunasi setup (buat pembaca merasakan "oh, itu dia!"): ${bayarTxt}
Akhir bab: ${ch}
${NV.v16(p) && !isBonus ? NV.blokTargetBab(p, n) + '\n' : ''}${NV.v17(p) && isBonus ? '\n' + NV.blokDaftarPeriksa(p, 'BONUS') + '\n' : ''}
[ATURAN TEKNIS: DIPERIKSA MESIN, SATU PELANGGARAN = DITOLAK]
1. Panjang naskah ${kMin}-${kMax} kata: targetkan sekitar ${Math.round((kMin + kMax) / 2 / 100) * 100} kata dan JANGAN melebihi ${kMax}.
2. ${isBonus ? 'Boleh 1-2 adegan.' : `${ge.adegan[0]}-${ge.adegan[1]} adegan.`} Pisahkan adegan dengan satu baris berisi tepat: * * *
3. Kalimat pertama TIDAK boleh diawali: ${bhs.pembuka_lemah.join(', ')}. Buka dengan aksi, dialog, atau detail yang mengusik.
4. Paragraf pertama maks ${bhs.statistik.paragraf_pertama_maks_kata} kata. Paragraf narasi maks ${bhs.statistik.paragraf_narasi_maks_kata} kata. Kalimat maks ${bhs.statistik.kalimat_maks_kata} kata. Rerata panjang kalimat ${bhs.statistik.rerata_kalimat[0]}-${bhs.statistik.rerata_kalimat[1]} kata, dengan variasi pendek–panjang.
5. ${isBonus ? 'Dialog secukupnya.' : `Dialog ${Math.round(ge.rasio_dialog[0] * 100)}-${Math.round(ge.rasio_dialog[1] * 100)}% dari teks.`} Setiap dialog dibuka dan ditutup tanda kutip ganda.
6. Frasa DILARANG total: ${[...bhs.ai_isme.dilarang, ...ge.klise_dilarang].map((x) => x.replace(/\(\?:[^)]*\)\??/g, '').replace(/\\\.\?\$|\\/g, '')).join(' | ')}.
7. Frasa DIBATASI per bab: ${Object.keys(batas).map((x) => `"${x.replace(/\(\?:[^)]*\)\??/g, '')}" maks ${batas[x]}×`).join(', ')}.
8. ${bhs.id === 'en' ? 'American English spelling throughout (color, realize, traveled, gray, mom); correct a/an; no doubled words; straight double quotes for dialogue.' : 'Ejaan baku: di/ke dipisah (di mana, ke sana), utang (bukan hutang), napas, risiko, praktik, izin, zaman, sekadar, antre, silakan, nasihat, aktivitas, karier, salat, sopir, masjid, mengubah (bukan merubah).'}
9. Huruf kapital di tengah kalimat HANYA untuk nama terdaftar (${[...k.tokoh.flatMap((t) => [t.nama, ...(t.sapaan || [])]), k.latar.tempat, ...(k.nama_tempat || []), ...(p.istilah || [])].join(', ')}), sapaan umum (Ibu, Bapak, Mas, Mbak, dll.), nama hari/bulan, dan singkatan umum (RT, KTP, ATM, dll.). Jangan menciptakan nama baru.
10. Tanpa markdown (tanpa **, #, daftar), tanpa judul bab, tanpa kata "Bersambung"/"Tamat".
11. Tidak ada frasa 4 kata yang diulang 4 kali atau lebih. Jangan menyalin kalimat dari bab sebelumnya.

[RINGKASAN UNTUK MESIN: diisi setelah naskah]
- ringkasan: 40-150 kata, apa yang terjadi di bab ini.
- peristiwa_kunci: 2-6 butir.
- pengetahuan_baru: siapa (id tokoh) mengetahui fakta apa di bab ini.
- kondisi_emosi: {id_tokoh: emosi singkat} untuk tokoh yang hadir; WAJIB memuat "${r.pov}".
- fakta_baru: fakta permanen baru yang harus dijaga di bab berikutnya: angka, keputusan, dan DETAIL BENDA KONKRET (isi tulisan, letak benda, siapa memegang apa, jam, nama tempat).
- setup_ditanam: TEPAT ${JSON.stringify((r.setup_baru || []).map((s) => s.id))}
- bayaran_dilunasi: TEPAT ${JSON.stringify(r.bayaran || [])}
- jenis_cliffhanger: TEPAT "${r.cliffhanger}"
- kalimat_penutup: salin PERSIS kalimat terakhir naskahmu.
Batas panjang: ringkasan 40-150 kata; fakta_baru maksimal 10 butir; tiap peristiwa_kunci dan fakta_baru maks 25 kata; tiap fakta pengetahuan maks 30 kata; tiap kondisi emosi maks 8 kata; kalimat_penutup maks 60 kata (jadi kalimat terakhir naskah jangan terlalu panjang).

[DAFTAR PERIKSA SEBELUM MENJAWAB: periksa sendiri, JANGAN tulis daftar ini di jawaban]
□ Jumlah kata naskah ${kMin}-${kMax} (hitung kira-kira; jika lebih, padatkan narasi).
□ ${isBonus ? 'Adegan 1-2.' : Array.isArray(r.adegan) && r.adegan.length ? `Tepat ${r.adegan.length} adegan dengan ${r.adegan.length - 1} baris "* * *".` : `${ge.adegan[0]}-${ge.adegan[1]} adegan dipisah "* * *".`}
□ Kalimat pertama tidak diawali pembuka terlarang; paragraf pertama ≤ ${bhs.statistik.paragraf_pertama_maks_kata} kata.
□ Tidak ada frasa dilarang; frasa dibatasi tidak melebihi batas; tidak ada nominal uang/frasa yang diulang-ulang secara berlebihan.
□ POV konsisten; semua tokoh hadir disebut; tidak ada nama baru.
□ Batas konten dipatuhi, termasuk kiasan yang bisa disalahpahami.
□ setup_ditanam, bayaran_dilunasi, jenis_cliffhanger persis sesuai rencana; kalimat_penutup = kalimat terakhir naskah.
□ JSON RINGKASAN valid; jawaban diakhiri ===SELESAI===; seluruh jawaban ada di dalam satu blok kode \`\`\`text.

${NV.blokAturanJawaban({ blokKode: true, awal: `===BAB ${n}===` })}

[FORMAT JAWABAN: WAJIB PERSIS]
\`\`\`text
===BAB ${n}===
===NASKAH===
(paragraf adegan 1)

* * *

(paragraf adegan 2, dst.)
===RINGKASAN===
{"ringkasan":"...","peristiwa_kunci":["...","..."],"pengetahuan_baru":[{"tokoh":"${r.pov}","fakta":"..."}],"kondisi_emosi":{"${r.pov}":"..."},"fakta_baru":["..."],"setup_ditanam":${JSON.stringify((r.setup_baru || []).map((s) => s.id))},"bayaran_dilunasi":${JSON.stringify(r.bayaran || [])},"jenis_cliffhanger":"${r.cliffhanger}","kalimat_penutup":"..."}
===SELESAI===
\`\`\`${perbaikan || ''}`;
  };

  NV.promptKritikAdaptasi = (p, n, naskah) => {
    const s = NV.sumberBab(p, n); const aspek = NV.aspekKritik(p, 'bab'); const bhs = p.snap.bahasa; const G = p.glosarium.final;
    return `!!! BUKA PERCAKAPAN BARU sebelum menempel prompt ini (editor harus netral, bukan penerjemahnya). !!!

${NV.kepala(p, n === 'BONUS' ? 'KRITIKUS ADAPTASI EPILOG' : `KRITIKUS ADAPTASI BAB ${n}`)}

[PERAN]
Kamu adalah editor sastra ${bhs.nama} berbahasa ibu sekaligus pemeriksa terjemahan Indonesia → ${bhs.nama}. Bandingkan HASIL ADAPTASI dengan NASKAH SUMBER. Skor 1-10: 7 = layak terbit, 8 = kuat. Jangan murah hati.

[GLOSARIUM YANG DISEPAKATI]
${G.glosarium.map((x) => `- ${x.asli} → ${x.perlakuan === 'terjemahkan' ? x.en : x.asli + ' (tetap)'}`).join('\n')}

${NV.blokKonten(p)}

[ASPEK PENILAIAN]
${NV.v17(p) ? NV.blokRubrik(aspek) + '\n' + aspek.filter((a) => a.id === 'batas_konten').map((a) => `- ${a.id}: ${a.label} (ambang ${a.min})`).join('') : aspek.map((a) => `- ${a.id}: ${a.label} (ambang ${a.min})`).join('\n')}

[ATURAN PENILAIAN]
- Cara mengutip: salin SATU kalimat utuh (atau sebagian dari SATU kalimat) dari SATU tempat, huruf demi huruf. JANGAN menggabung kalimat dari tempat berbeda, JANGAN memakai "..." atau "…" untuk memendekkan, JANGAN memperbaiki ejaan atau tanda baca. Kalimat terlalu panjang? Ambil 4-40 kata berurutan dari kalimat itu.
- Panjang isian: masalah maks 40 kata, saran maks 50 kata, catatan_editor maks 80 kata.
- "bukti": untuk SETIAP aspek, KUTIPAN PERSIS 4-40 kata dari HASIL ADAPTASI (bukan dari sumber); untuk batas_konten boleh "tidak ada pelanggaran". Mesin memeriksa kutipan.
- Setiap aspek dengan skor < 8 WAJIB punya minimal satu butir "masalah" (kutipan persis dari hasil adaptasi, masalah, saran konkret).
- kesetiaan rendah jika ada kalimat, detail, atau makna sumber yang hilang, ditambah, atau berubah.
- kefasihan rendah jika terasa seperti terjemahan kata per kata, kaku, atau tidak idiomatis.
- batas_konten = 10 hanya jika tidak ada pelanggaran sama sekali.

[NASKAH SUMBER (Indonesia)]
${s.naskah}

[HASIL ADAPTASI YANG DINILAI (${bhs.nama})]
${naskah}

${NV.blokAturanJawaban({ blokKode: true, awal: '===NILAI===' })}

[FORMAT JAWABAN: WAJIB PERSIS]
===NILAI===
{"skor":{${aspek.map((a) => `"${a.id}":0`).join(',')}},"bukti":{${aspek.map((a) => `"${a.id}":"kutipan persis"`).join(',')}},"masalah":[{"aspek":"...","kutipan":"kutipan persis","masalah":"...","saran":"..."}],"catatan_editor":"..."}
===SELESAI===`;
  };
  NV.promptKritikBab = (p, n, naskah) => {
    if (NV.adaptasi(p)) return NV.promptKritikAdaptasi(p, n, naskah);
    const r = NV.rencanaBab(p, n); const k = p.konsep.final; const ge = NV.genreEfektif(p); const aspek = NV.aspekKritik(p, 'bab', n);
    const lvl = p.snap.dna.dramatisasi[String(p.setelan.tingkat_dramatisasi)];
    const sebelumnya = p.bab.filter((b) => b && b.status === 'terkunci' && b.final && (n === 'BONUS' || b.no < n)).slice(-3).map((b) => `- Bab ${b.no}: ${b.final.ringkasan.ringkasan}`).join('\n');
    return `!!! BUKA PERCAKAPAN BARU sebelum menempel prompt ini (editor harus netral, bukan penulisnya). !!!

${NV.kepala(p, n === 'BONUS' ? 'KRITIKUS EPILOG' : `KRITIKUS BAB ${n}`)}

[PERAN]
Kamu adalah editor fiksi senior yang KERAS dan jujur untuk penerbit digital. Nilai naskah ${n === 'BONUS' ? 'epilog' : 'bab ' + n} di bawah. Skor 1-10: 7 = layak terbit, 8 = kuat, 9-10 = istimewa. Jangan murah hati; pembaca membayar untuk bab ini.

[ACUAN]
Judul: ${k.judul} | Genre: ${ge.label} | Tingkat dramatisasi: ${p.setelan.tingkat_dramatisasi} (${lvl.label})
Gaya suara byLia:
${garis(p.snap.dna.gaya_suara.aturan)}
Palet emosi genre: ${ge.palet.join(', ')}
Rencana bab: ${r.rencana}
Pergeseran nilai yang harus terjadi: "${r.pergeseran_nilai.dari}" → "${r.pergeseran_nilai.ke}" | Emosi utama: ${r.emosi_utama} | Akhir: ${r.cliffhanger}
Tokoh hadir: ${r.tokoh_hadir.map((id) => { const t = k.tokoh.find((x) => x.id === id); return t ? `${t.nama} (penanda suara: ${t.penanda_suara.join('; ')})` : id; }).join(' | ')}
Bab-bab sebelumnya:
${sebelumnya || '(ini bab pertama)'}

${NV.blokKonten(p)}

[ASPEK PENILAIAN]
${NV.v17(p) ? NV.blokRubrik(aspek) + '\n' + aspek.filter((a) => a.id === 'batas_konten').map((a) => `- ${a.id}: ${a.label} (ambang ${a.min})`).join('') : aspek.map((a) => `- ${a.id}: ${a.label} (ambang ${a.min})`).join('\n')}

[ATURAN PENILAIAN]
- Cara mengutip: salin SATU kalimat utuh (atau sebagian dari SATU kalimat) dari SATU tempat, huruf demi huruf. JANGAN menggabung kalimat dari tempat berbeda, JANGAN memakai "..." atau "…" untuk memendekkan, JANGAN memperbaiki ejaan atau tanda baca. Kalimat terlalu panjang? Ambil 4-40 kata berurutan dari kalimat itu.
- Panjang isian: masalah maks 40 kata, saran maks 50 kata, catatan_editor maks 80 kata.
- "bukti": untuk SETIAP aspek, KUTIPAN PERSIS 4-40 kata dari naskah (salin tanpa mengubah satu huruf pun). Untuk batas_konten: kutip kalimat pelanggarannya, atau tulis persis "tidak ada pelanggaran" bila aman. Selalu berupa teks, bukan null atau daftar. Mesin memeriksa kutipan; kutipan karangan = penilaianmu ditolak.
- Setiap aspek dengan skor < 8 WAJIB punya minimal satu butir "masalah" (kutipan persis, masalah, saran konkret yang bisa dikerjakan penulis).
- batas_konten = 10 hanya jika tidak ada pelanggaran sama sekali, termasuk yang tersirat.
- Nilai "dramatisasi" rendah jika ada reaksi berlebihan, kebetulan, atau melodrama.

[NASKAH YANG DINILAI]
${naskah}

${NV.blokAturanJawaban({ blokKode: true, awal: '===NILAI===' })}

[FORMAT JAWABAN: WAJIB PERSIS]
===NILAI===
{"skor":{${aspek.map((a) => `"${a.id}":0`).join(',')}},"bukti":{${aspek.map((a) => `"${a.id}":"kutipan persis"`).join(',')}},"masalah":[{"aspek":"...","kutipan":"kutipan persis","masalah":"...","saran":"..."}],"catatan_editor":"..."}
===SELESAI===`;
  };

  NV.promptBlurb = (p, perbaikan) => {
    const ge = NV.genreEfektif(p); const k = p.konsep.final;
    const ringkas = p.bab.filter((b) => b && b.final).map((b) => `- Bab ${b.no}: ${b.final.ringkasan.ringkasan}`).join('\n');
    return `${NV.kepala(p, 'BLURB & METADATA', perbaikan ? 'PERBAIKAN' : '')}

[PERAN]
Kamu adalah copywriter buku digital. Tulis materi penjualan untuk novel "${NV.judulBuku(p)}" karya byLia.

[DATA CERITA]
Logline: ${k.logline}
Janji pembaca: ${k.janji_pembaca}
Pembaca sasaran: ${p.setelan.pembaca_sasaran}
Ringkasan bab:
${ringkas}

[RUMUS BLURB GENRE]
${ge.blurb_rumus}

${NV.blokKonten(p)}

[ATURAN]
- tagline 3-12 kata. blurb_pendek 25-60 kata (untuk kartu promosi). blurb_panjang 80-160 kata (untuk halaman toko).
- Sebut karya ini "novel", jangan "novela".${NV.adaptasi(p) ? ' Ini edisi ' + p.snap.bahasa.nama + ': tulis BARU untuk pembaca internasional, bukan terjemahan blurb lama. Tagline boleh memakai: ' + ((p.glosarium.final || {}).tagline || '') + '.' : ''}
- Blurb dan tagline TIDAK BOLEH membocorkan twist maupun akhir cerita.
- sinopsis 120-260 kata: seluruh alur termasuk akhir (untuk pengajuan ke platform, bukan untuk pembaca).
- kata_kunci 5-10 frasa pencarian (maks 4 kata), contoh arah: ${ge.kata_kunci.join(', ')}.
- catatan_penulis 40-120 kata: suara byLia, hangat, menjelaskan kenapa cerita ini ditulis (tanpa membocorkan akhir).
- Hindari klise: ${p.snap.bahasa.ai_isme.dilarang.slice(0, 12).map((x) => x.replace(/\(\?:[^)]*\)\??/g, '')).join(' | ')}.

${NV.blokAturanJawaban({ blokKode: true, awal: '===BLURB===' })}

[FORMAT JAWABAN: WAJIB PERSIS]
===BLURB===
{"tagline":"...","blurb_pendek":"...","blurb_panjang":"...","sinopsis":"...","kata_kunci":["..."],"catatan_penulis":"..."}
===SELESAI===${perbaikan || ''}`;
  };

  // ---------------- SAMPUL: konsep visual bervariasi (v1.4) ----------------
  NV.KAT_GLOBAL = null; // diisi antarmuka dengan katalog terbaru (untuk proyek lama tanpa katalog sampul)
  NV.katSampul = (p) => ((p && p.snap && p.snap.katalog && p.snap.katalog.sampul) ? p.snap.katalog : NV.KAT_GLOBAL);
  NV.rndBenih = (str) => { let x = 2166136261; for (const ch of String(str)) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; };
  NV.KOMPOSISI_BERDUA = ['dua_dari_belakang', 'dua_sisi_terpisah', 'bayangan_panjang'];
  // Simbol yang relevan dengan cerita: momen kunci hubungan, jenis rahasia, tema
  NV.kandidatSimbol = (p) => {
    const k = (p.konsep && p.konsep.final) || {}; const kat = NV.katSampul(p) || p.snap.katalog; const out = [];
    if (k.dinamika_hubungan) (k.dinamika_hubungan.momen_kunci || []).forEach((m) => out.push(m));
    if (k.jenis_teka_teki && kat) out.push(NV.labelTekaTeki(kat, k.jenis_teka_teki));
    if (k.tema) out.push(`benda kecil yang mewakili tema "${k.tema}"`);
    if (!out.length && k.hook_pembuka) out.push(`benda dari adegan pembuka: ${NV.potong(k.hook_pembuka, 15)}`);
    return out;
  };
  // Sampul karya lama tanpa konsep tercatat: tebak dari gaya bawaan genre lama
  NV.sampulTercatat = (p) => {
    const sk = p && p.sampul && p.sampul.konsep; if (sk && sk.gaya) return { gaya: sk.gaya, komposisi: sk.komposisi, palet: sk.palet || '' };
    const g = p && p.snap && p.snap.genre_utama && p.snap.genre_utama.id;
    return { gaya: g === 'romance_realistis' ? 'flat_pastel' : g === 'slice_of_life' ? 'cat_air' : g === 'misteri_ringan' ? 'garis_blok' : 'digital_lembut', komposisi: g === 'romance_realistis' ? 'dua_dari_belakang' : 'benda_tunggal', palet: '' };
  };
  NV.acakKonsepSampul = (p, rnd, hindari) => {
    const kat = NV.katSampul(p); if (!kat || !kat.sampul) return null; rnd = rnd || Math.random; hindari = hindari || [];
    const K = kat.sampul; const pilih = (arr) => arr[Math.floor(rnd() * arr.length)];
    const dipakai = (p.arsip || []).map((a) => a.sampul).filter(Boolean).concat(hindari);
    const berdua = NV.adaRomance(p);
    const komp = K.komposisi.filter((x) => (berdua || !NV.KOMPOSISI_BERDUA.includes(x.id)) && !dipakai.some((d) => d.komposisi === x.id));
    const gaya = K.gaya.filter((x) => !dipakai.some((d) => d.gaya === x.id));
    const pal = kat.palet.filter((x) => !dipakai.some((d) => d.palet === x.id));
    const sim = NV.kandidatSimbol(p);
    const kp = pilih(komp.length ? komp : K.komposisi); const sdt = K.sudut.filter((x) => !kp.sudut || kp.sudut.includes(x.id));
    return { komposisi: kp.id, gaya: pilih(gaya.length ? gaya : K.gaya).id, cahaya: pilih(K.cahaya).id, sudut: pilih(sdt.length ? sdt : K.sudut).id, palet: pilih(pal.length ? pal : kat.palet).id, simbol: sim.length ? pilih(sim) : '' };
  };
  // n varian yang saling berbeda gaya dan komposisinya
  NV.variasiSampul = (p, n, rnd) => {
    const out = []; let coba = 0; rnd = rnd || Math.random;
    while (out.length < (n || 3) && coba++ < 60) { const v = NV.acakKonsepSampul(p, rnd, out); if (!v) break; if (!out.some((o) => o.gaya === v.gaya || o.komposisi === v.komposisi)) out.push(v); }
    return out;
  };
  NV.konsepSampul = (p) => (p.sampul && p.sampul.konsep && p.sampul.konsep.gaya ? p.sampul.konsep : NV.acakKonsepSampul(p, NV.rndBenih(p.id || 'x')));
  NV.itemSampul = (kat, jenis, id) => { const arr = jenis === 'palet' ? kat.palet : kat.sampul[jenis]; return arr.find((x) => x.id === id) || arr[0]; };
  NV.promptSampul = (p, konsep) => {
    const k = p.konsep.final; const ge = NV.genreEfektif(p); const kat = NV.katSampul(p); konsep = konsep || NV.konsepSampul(p);
    if (!kat || !konsep) return `Buat SATU gambar ilustrasi sampul novel, rasio potret 5:8.\n\nGaya: ${ge.sampul.prompt_ilustrasi}\nInti cerita: ${k.logline}`;
    const it = (j) => NV.itemSampul(kat, j, konsep[j]);
    const pal = konsep.palet ? it('palet') : { label: 'bawaan genre', warna: ge.sampul.palet }; const dh = k.dinamika_hubungan;
    const lalu = (p.arsip || []).filter((a) => a.sampul).map((a) => `- "${a.judul}": gaya ${NV.itemSampul(kat, 'gaya', a.sampul.gaya).label}, komposisi ${NV.itemSampul(kat, 'komposisi', a.sampul.komposisi).label}`).join('\n');
    return `Buat SATU gambar ilustrasi sampul novel, rasio potret 5:8 (misalnya 1600×2560).

[KONSEP VISUAL (ikuti persis)]
- Gaya: ${it('gaya').prompt}.
- Komposisi: ${it('komposisi').prompt}.
- Cahaya dan suasana: ${it('cahaya').prompt}.
- Sudut pandang: ${it('sudut').prompt}.
- Palet warna "${pal.label}": ${pal.warna.join(', ')} (boleh memakai nuansa turunannya).
${konsep.simbol ? `- Benda/simbol utama: ${konsep.simbol}.\n` : ''}
[ISI CERITA (untuk suasana; JANGAN ditulis di gambar)]
- Genre: ${p.snap.genre_utama.nama}${p.snap.genre_sekunder ? ' + ' + p.snap.genre_sekunder.nama : ''}
- Inti: ${k.logline}
- Latar: ${k.latar.tempat}, ${k.latar.waktu}. ${NV.potong(k.latar.deskripsi, 30)}
- Suasana emosi: ${(k.emosi_dijanjikan || []).join(', ')}${dh ? `\n- Hubungan utama: ${dh.tarikan}` : ''}
${lalu ? `\n[HARUS BERBEDA DARI SAMPUL byLia SEBELUMNYA]\n${lalu}\nJangan meniru gaya, komposisi, maupun suasana sampul di atas.\n` : ''}
WAJIB:
- TANPA teks, huruf, angka, logo, atau tanda tangan apa pun di gambar (judul ditambahkan terpisah).
- Sisakan area yang tenang (tidak ramai detail) untuk judul, di bagian atas atau bawah gambar.
- Sosok manusia (bila ada) berpakaian sopan, tanpa wajah close-up, tanpa bersentuhan selain bergandengan tangan.
- Tidak ada orang nyata, figur publik, atau merek.
- Aman untuk semua umur: tanpa kekerasan, darah, senjata, makhluk menyeramkan, atau sugesti dewasa.`;
  };

  NV.promptPaketGenre = (PAKET, namaGenre, catatan) => {
    const contoh = PAKET.GENRE.drama_keluarga;
    return `=== PAKET PROMPT NOVELA STUDIO byLia ===
MODE: PAKET GENRE BARU | Versi prompt ${PAKET.KONFIG.versi_prompt}

[PERAN]
Kamu adalah editor genre berpengalaman di pasar novel digital Indonesia. Susun PAKET GENRE untuk genre: "${namaGenre}".${catatan ? `\nCatatan penulis: ${catatan}` : ''}

[BATAS KONTEN byLia: MUTLAK]
${garis(PAKET.DNA.batas_konten.dilarang)}
Paket genre tidak boleh mengarahkan cerita ke hal di atas, baik eksplisit maupun tersirat.

[ATURAN]
- Ikuti struktur dan jenis data CONTOH di bawah persis (kunci yang sama, tipe yang sama).
- id huruf kecil_garis_bawah. versi "1.0". beat 5-9 butir, posisi [awal, akhir] antara 0 dan 1, beat terakhir berakhir di 1.
- palet_emosi 5-10 kata (maks 3 kata per butir). trope 4-12. cliffhanger 4-8. kritikus_tambahan 1-3 (min 5-10).
- klise_genre.dilarang: frasa klise khas genre ini dalam huruf kecil. klise_genre.batas: {"frasa": maks_kemunculan_per_bab}.
- sampul.palet 3-5 warna hex #RRGGBB. font_judul/font_sub salah satu dari: DM Serif Display, Playfair Display, Lora, Inter.
- Semua teks dalam bahasa Indonesia.

[CONTOH (paket drama_keluarga)]
${JSON.stringify(contoh)}

[ATURAN JAWABAN]
Jawab HANYA dengan format berikut, tanpa teks lain, tanpa \`\`\`.

[FORMAT JAWABAN: WAJIB PERSIS]
===PAKET_GENRE===
{ ...JSON paket genre... }
===SELESAI===`;
  };

  // ======================================================================
  // 13. PENGUNGKAPAN AI
  // ======================================================================
  NV.pernyataanAI = (p, gaya) => {
    const adaSampulAI = !!(p.sampul && p.sampul.ilustrasi && p.sampul.mode !== 'tipografi' && p.sampul.ilustrasi_ai === true);
    if (gaya === 'singkat') return `Karya ini disusun dengan bantuan AI generatif (Gemini) di bawah arahan, parameter, dan kurasi penulis.${adaSampulAI ? ' Ilustrasi sampul dibuat dengan AI.' : ''}`;
    const nBab = p.bab.filter((b) => b && b.status === 'terkunci').length;
    const nDraf = p.bab.reduce((s, b) => s + (b ? b.draf.length : 0), 0);
    return `Pernyataan penggunaan AI: "${p.konsep.final ? p.konsep.final.judul : p.setelan.judul_kerja}" (byLia)
• Konsep, kerangka, dan naskah ${nBab} bab ditulis oleh AI generatif (Google Gemini) berdasarkan paket instruksi rinci, parameter cerita, dan batas konten yang ditetapkan penulis melalui Novela Studio.
• Setiap bab diperiksa oleh pemeriksa otomatis berbasis aturan (konsistensi, bahasa, batas konten) dan dinilai editor AI terpisah; total ${nDraf} draf diproses sebelum ${nBab} bab dikunci.
• Penulis menentukan premis pasar, menyetujui konsep dan kerangka, serta membaca dan menyetujui bab pembuka dan penutup.
${adaSampulAI ? '• Ilustrasi sampul dibuat dengan AI (Gemini); tata letak dan teks sampul disusun penulis.\n' : ''}• Blurb dan materi promosi disusun dengan bantuan AI.`;
  };

  // ======================================================================
  // 14. STATISTIK PASAR
  // ======================================================================
  NV.analisisStatistik = (baris) => {
    const b = (baris || []).filter((x) => x && Number.isFinite(+x.pembaca));
    if (!b.length) return { retensi: [], penurunan_terbesar: null };
    const awal = +b[0].pembaca || 1;
    const retensi = b.map((x) => ({ no: x.no, pembaca: +x.pembaca, beli: +x.beli || 0, retensi: +x.pembaca / awal }));
    let turun = null;
    for (let i = 1; i < retensi.length; i++) { const d = retensi[i - 1].pembaca ? 1 - retensi[i].pembaca / retensi[i - 1].pembaca : 0; if (!turun || d > turun.turun) turun = { dari: retensi[i - 1].no, ke: retensi[i].no, turun: d }; }
    return { retensi, penurunan_terbesar: turun };
  };

  NV.ringkasStatus = (p) => {
    const N = p.setelan.target_bab; const kunci = p.bab.filter((b) => b && b.status === 'terkunci').length;
    return { konsep: p.konsep.status, kerangka: p.kerangka.status, bab: `${kunci}/${N}`, siap_produksi: kunci === N, blurb: p.blurb.status, promosi: p.promosi ? p.promosi.status : 'belum' };
  };


  // ======================================================================
  // 15. MESIN STATUS TAHAP (konsep, kerangka, bab n, BONUS, blurb)
  // ======================================================================
  NV.KODE_BISA_DIKECUALIKAN = new Set(['panjang', 'adegan', 'paragraf_pertama', 'paragraf_panjang', 'ritme', 'kalimat_panjang', 'dialog', 'lebay', 'frasa_batas', 'frasa_dilarang', 'pengulangan', 'daur_ulang', 'pembuka', 'ejaan', 'kurva', 'beat_posisi', 'judul']);
  NV.perluKritik = (key) => key === 'konsep' || key === 'BONUS' || typeof key === 'number';
  // Tahap tambahan (v1.9): modul lain mendaftarkan tahap di sini, mis. 'rekap' (promosi novel tamat, js/tamat.js)
  NV.EKSTRA = NV.EKSTRA || {};
  NV.labelTahap = (key) => (NV.EKSTRA[key] ? NV.EKSTRA[key].label : key === 'glosarium' ? 'Glosarium & judul' : key === 'konsep' ? 'Konsep' : key === 'kerangka' ? 'Kerangka' : key === 'blurb' ? 'Blurb & metadata' : key === 'promosi' ? 'Paket promosi' : key === 'BONUS' ? 'Epilog bonus' : `Bab ${key}`);
  NV.tahap = (p, key) => {
    if (key === 'konsep') return p.konsep; if (key === 'kerangka') return p.kerangka; if (key === 'blurb') return p.blurb;
    if (key === 'glosarium') { if (!p.glosarium) p.glosarium = NV.tahapBaru(); return p.glosarium; }
    if (key === 'promosi') { if (!p.promosi) p.promosi = NV.tahapBaru(); return p.promosi; }
    if (NV.EKSTRA[key]) { if (!p[key]) p[key] = NV.tahapBaru(); return p[key]; }
    if (key === 'BONUS') { if (!p.bonus) p.bonus = Object.assign(NV.babBaru('BONUS'), {}); return p.bonus; }
    NV.pastikanBab(p); return p.bab[key - 1];
  };
  NV.drafAktif = (t) => t.draf.slice(t.percobaan_reset || 0);
  NV.drafTerakhir = (t) => t.draf[t.draf.length - 1] || null;

  NV.syaratTahap = (p, key) => {
    if (NV.EKSTRA[key]) return NV.EKSTRA[key].syarat(p);
    if (NV.adaptasi(p)) {
      if (key === 'glosarium') return null;
      if (key === 'konsep' || key === 'kerangka') return 'Konsep dan kerangka mengikuti novel sumber.';
      const g = !p.glosarium || p.glosarium.status !== 'terkunci';
      if (typeof key === 'number') { if (g) return 'Kunci glosarium & judul terlebih dahulu.'; if (key > 1) { const prev = p.bab[key - 2]; if (!prev || prev.status !== 'terkunci') return `Kunci Bab ${key - 1} terlebih dahulu.`; } return null; }
      if (key === 'BONUS' && !p.sumber.bonus) return 'Novel sumber tidak memiliki epilog bonus.';
    }
    if (key === 'glosarium') return 'Tahap glosarium hanya untuk proyek adaptasi.';
    if (key === 'konsep') return null;
    if (key === 'kerangka') return p.konsep.status === 'terkunci' ? null : 'Kunci konsep terlebih dahulu.';
    if (typeof key === 'number') {
      if (p.kerangka.status !== 'terkunci') return 'Kunci kerangka terlebih dahulu.';
      if (key > 1) { const prev = p.bab[key - 2]; if (!prev || prev.status !== 'terkunci') return `Kunci Bab ${key - 1} terlebih dahulu.`; }
      return null;
    }
    const semua = p.kerangka.status === 'terkunci' && NV.pastikanBab(p).every((b) => b.status === 'terkunci');
    if (key === 'BONUS' || key === 'blurb') return semua ? null : 'Semua bab harus terkunci terlebih dahulu.';
    if (key === 'promosi') return !semua ? 'Semua bab harus terkunci terlebih dahulu.' : p.blurb.status !== 'terkunci' ? 'Kunci Blurb & metadata terlebih dahulu.' : null;
    return null;
  };

  NV.validasiTahap = (p, key, mentah) => {
    if (NV.EKSTRA[key]) { const r = NV.EKSTRA[key].validasi(p, mentah); return { hasil: r.hasil ? { [key]: r.hasil } : null, isu: r.isu }; }
    if (key === 'glosarium') { const r = NV.validasiGlosarium(p, mentah); return { hasil: r.glosarium ? { glosarium: r.glosarium } : null, isu: r.isu }; }
    if (NV.adaptasi(p) && (typeof key === 'number' || key === 'BONUS')) { const r = NV.validasiAdaptasiBab(p, key, mentah); return { hasil: r.naskah ? { naskah: r.naskah, ringkasan: r.ringkasan, analisis: r.analisis ? Object.assign({}, r.analisis, { par: undefined, kalimat_panjang: r.analisis.kalimat_panjang.length }) : null, perbaikan: r.perbaikan } : null, isu: r.isu }; }
    if (key === 'konsep') { const r = NV.validasiKonsep(p, mentah); return { hasil: r.konsep ? { konsep: r.konsep } : null, isu: r.isu }; }
    if (key === 'kerangka') { const r = NV.validasiKerangka(p, mentah); return { hasil: r.kerangka ? { kerangka: r.kerangka } : null, isu: r.isu }; }
    if (key === 'blurb') { const r = NV.validasiBlurb(p, mentah); return { hasil: r.blurb ? { blurb: r.blurb, perbaikan: r.perbaikan } : null, isu: r.isu }; }
    if (key === 'promosi') { const r = NV.validasiPromosi(p, mentah); return { hasil: r.promosi ? { promosi: r.promosi } : null, isu: r.isu }; }
    const r = NV.validasiBab(p, key, mentah); return { hasil: r.naskah ? { naskah: r.naskah, ringkasan: r.ringkasan, analisis: r.analisis, perbaikan: r.perbaikan } : null, isu: r.isu };
  };

  NV.tentukanStatus = (p, key, t, isu) => {
    const batas = 1 + p.snap.konfig.batas_percobaan;
    if (NV.adaGagal(isu)) return NV.drafAktif(t).length >= batas ? 'macet' : 'gagal';
    if (isu.some((x) => x.tingkat === 'KONFIRMASI')) return 'konfirmasi';
    return NV.perluKritik(key) ? 'menunggu_kritik' : 'lulus';
  };

  // ---------- PERBAIKAN RINGAN (v1.8): untuk bab yang sudah LULUS kritikus tetapi editor masih mencatat masalah ----------
  NV.masalahEditor = (t) => { const d = t && NV.drafTerakhir(t); return (d && d.kritik && d.kritik.nilai && Array.isArray(d.kritik.nilai.masalah)) ? d.kritik.nilai.masalah.filter((m) => m && m.aspek) : []; };
  NV.ASPEK_FAKTA = ['logika', 'konsistensi', 'kesetiaan'];
  NV.masalahFakta = (t) => { const d = t && NV.drafTerakhir(t); if (!d || d.ringan) return []; return NV.masalahEditor(t).filter((m) => NV.ASPEK_FAKTA.includes(m.aspek)); };
  NV.kemiripanNaskah = (lama, baru) => {
    const g = (x) => { const w = NV.kata(NV.untukBanding(x)); const s = new Set(); for (let i = 0; i + 3 <= w.length; i++) s.add(w.slice(i, i + 3).join(' ')); return s; };
    const a = g(lama), b = g(baru); if (!a.size) return 1; let sama = 0; a.forEach((x) => { if (b.has(x)) sama++; }); return sama / a.size;
  };
  NV.promptPerbaikanRingan = (p, key) => {
    const t = NV.tahap(p, key); const d = NV.drafTerakhir(t); const masalah = NV.masalahEditor(t); const label = key === 'BONUS' ? 'EPILOG' : `BAB ${key}`;
    return `${NV.kepala(p, `PERBAIKAN RINGAN ${label}`)}

[TUGAS]
Bab ini sudah LULUS penilaian editor. Perbaiki HANYA masalah di bawah ini. Semua kalimat lain harus tetap SAMA PERSIS, kata demi kata. Jangan menambah adegan, jangan memotong, jangan menulis ulang bagian yang tidak disebut. Mesin menolak jika perubahan terlalu besar.

[MASALAH DARI EDITOR]
${masalah.map((m, i) => `${i + 1}. (${m.aspek}) ${m.masalah}\n   Kutipan: "${m.kutipan}"\n   Saran: ${m.saran}`).join('\n')}

[ATURAN]
- Bila dua masalah saling terkait (misalnya detail yang sama di dua adegan), perbaiki dengan SATU versi fakta yang konsisten di seluruh bab.
- Tunjukkan emosi lewat tindakan, gestur, atau dialog; jangan menamai emosi.
- Pemisah adegan: satu baris "* * *" dengan baris kosong di atas dan bawahnya.
- Tanpa tanda pisah panjang (—/–). Tanpa judul bab, catatan, atau komentar.

[NASKAH SAAT INI]
${d.hasil.naskah}

${NV.blokAturanJawaban({ blokKode: true, awal: `===BAB ${key}===` })}

[FORMAT JAWABAN: WAJIB PERSIS]
\`\`\`text
===BAB ${key}===
===NASKAH===
(naskah lengkap yang sudah diperbaiki)
===SELESAI===
\`\`\``;
  };
  // input = jawaban Gemini (sumber 'gemini') atau naskah hasil sunting langsung (sumber 'manual'). Tidak pernah mengubah status bila ditolak.
  NV.terimaPerbaikanRingan = (p, key, input, opsi) => {
    opsi = opsi || {}; const t = NV.tahap(p, key);
    if (t.status !== 'lulus') return { ok: false, pesan: 'Perbaikan ringan hanya untuk bab berstatus LULUS (belum dikunci).' };
    const lama = NV.drafTerakhir(t); let naskah = input;
    if (opsi.sumber !== 'manual') {
      const u = NV.uraiJawaban(input, ['BAB', 'NASKAH']); if (!u.bagian.NASKAH) return { ok: false, pesan: 'Penanda ===NASKAH=== tidak ditemukan.', isu: u.isu };
      if (u.bagian.BAB && String(u.bagian.BAB.arg) !== String(key)) return { ok: false, pesan: `Penanda ===BAB ${u.bagian.BAB.arg}=== tidak sesuai.` };
      naskah = u.bagian.NASKAH.isi;
    }
    naskah = String(naskah || '').trim(); if (!naskah) return { ok: false, pesan: 'Naskah kosong.' };
    const mentah = NV.adaptasi(p) ? `===BAB ${key}===\n===NASKAH===\n${naskah}\n===SELESAI===` : `===BAB ${key}===\n===NASKAH===\n${naskah}\n===RINGKASAN===\n${JSON.stringify(lama.hasil.ringkasan)}\n===SELESAI===`;
    const v = NV.validasiTahap(p, key, mentah); const isu = v.isu.slice();
    if (v.hasil) { const mirip = NV.kemiripanNaskah(lama.hasil.naskah, v.hasil.naskah); if (mirip < 0.8) isu.push(NV.isu('GAGAL', 'perubahan_besar', `Perubahan terlalu besar untuk perbaikan ringan (${Math.round(mirip * 100)}% naskah lama tetap sama; minimal 80%). Tempel sebagai draf baru lewat alur biasa agar dinilai ulang kritikus.`)); }
    if (isu.some((x) => x.tingkat === 'GAGAL' || x.tingkat === 'KONFIRMASI')) return { ok: false, pesan: 'Perbaikan ditolak; naskah lama tetap dipakai.', isu };
    const d = { waktu: NV.sekarang(), mentah: NV.norm(mentah), hasil: v.hasil, isu, kritik: lama.kritik ? NV.salin(lama.kritik) : null, ringan: { sumber: opsi.sumber || 'gemini', dari_draf: t.draf.length, masalah: NV.masalahEditor(t).length } };
    t.draf.push(d); t.kritik = d.kritik; t.status = 'lulus';
    NV.catatLog(p, NV.labelTahap(key), 'perbaikan_ringan', `${d.ringan.sumber}: ${d.ringan.masalah} masalah editor ditangani`);
    return { ok: true, draf: d, isu };
  };
  // 5. Peringatan: emosi yang dinamai langsung di narasi (gaya byLia menunjukkan lewat tindakan)
  NV.EMOSI = 'marah|malu|takut|cemas|sedih|bahagia|senang|lega|kecewa|canggung|gugup|bersalah|rindu|haru|debar(?:an)?|gelisah|panik|cemburu|kesal|bingung|ragu|hangat|sesak|perih|getir|bangga|sungkan|risau';
  NV.cekNamaEmosi = (naskah, bhs) => {
    if (bhs && bhs.id === 'en') return [];
    const nar = NV.narasi(naskah); const E = NV.EMOSI;
    const re = new RegExp(`\\b(?:(?:rasa|perasaan)\\s+(?:${E})\\b|merasa\\s+(?:sangat\\s+|begitu\\s+|agak\\s+)?(?:${E})\\b|(?:${E})\\s+(?:bercampur|berbaur|beradu)\\s+(?:dengan\\s+)?(?:rasa\\s+)?(?:${E})\\b|(?:${E}),\\s*(?:${E}),?\\s+(?:dan|sekaligus)\\s+(?:${E})\\b)`, 'giu');
    const hit = nar.match(re) || []; if (hit.length < 3) return [];
    return [NV.isu('PERINGATAN', 'nama_emosi', `Emosi dinamai langsung ${hit.length}× di narasi. Gaya byLia menunjukkan emosi lewat tindakan, gestur, atau dialog.`, hit.slice(0, 3).join(' | '))];
  };
  NV.terimaDraf = (p, key, mentah) => {
    const syarat = NV.syaratTahap(p, key); if (syarat) return { ok: false, pesan: syarat };
    const t = NV.tahap(p, key);
    if (t.status === 'terkunci') return { ok: false, pesan: `${NV.labelTahap(key)} sudah terkunci.` };
    const v = NV.validasiTahap(p, key, mentah);
    const d = { waktu: NV.sekarang(), mentah: NV.norm(mentah), hasil: v.hasil, isu: v.isu, kritik: null };
    t.draf.push(d); t.kritik = null;
    t.status = NV.tentukanStatus(p, key, t, v.isu);
    NV.catatLog(p, NV.labelTahap(key), 'tempel_draf', `draf #${t.draf.length}: ${t.status} (${v.isu.filter((x) => x.tingkat === 'GAGAL').length} gagal)`);
    return { ok: true, status: t.status, draf: d };
  };

  NV.validasiUlang = (p, key) => {
    const t = NV.tahap(p, key); const d = NV.drafTerakhir(t); if (!d || t.status === 'terkunci') return null;
    const v = NV.validasiTahap(p, key, d.mentah); d.hasil = v.hasil; d.isu = v.isu;
    t.status = NV.tentukanStatus(p, key, t, v.isu); return t.status;
  };

  NV.izinkanKiasan = (p, key, frasa) => {
    p.kiasan = p.kiasan || []; if (!p.kiasan.includes(frasa)) p.kiasan.push(frasa);
    NV.catatLog(p, NV.labelTahap(key), 'izinkan_kiasan', frasa);
    return NV.validasiUlang(p, key);
  };
  NV.izinkanIstilah = (p, key, token) => {
    if (!p.istilah.includes(token)) p.istilah.push(token);
    NV.catatLog(p, NV.labelTahap(key), 'izinkan_istilah', token);
    return NV.validasiUlang(p, key);
  };

  NV.teksSumberKritik = (p, key) => {
    const d = NV.drafTerakhir(NV.tahap(p, key)); if (!d || !d.hasil) return '';
    return key === 'konsep' ? JSON.stringify(d.hasil.konsep, null, 1) : d.hasil.naskah;
  };

  NV.hanyaMasalahGaya = (d) => !!(d && d.hasil && !d.isu.some((x) => (x.tingkat === 'GAGAL' && !NV.KODE_BISA_DIKECUALIKAN.has(x.kode)) || x.tingkat === 'KONFIRMASI'));
  NV.terimaKritik = (p, key, mentah) => {
    const t = NV.tahap(p, key);
    const macetGaya = t.status === 'macet' && NV.perluKritik(key) && NV.hanyaMasalahGaya(NV.drafTerakhir(t));
    if (t.status !== 'menunggu_kritik' && !macetGaya) return { ok: false, pesan: 'Tahap ini tidak sedang menunggu penilaian kritikus.' };
    if (macetGaya) { const r0 = NV.validasiKritik(p, key === 'konsep' ? 'konsep' : 'bab', mentah, NV.teksSumberKritik(p, key), key); NV.drafTerakhir(t).kritik = r0; t.kritik = r0; NV.catatLog(p, NV.labelTahap(key), 'kritik_saat_macet', r0.sahFormat ? 'sah' : 'tidak sah'); return { ok: true, status: t.status, kritik: r0 }; }
    const r = NV.validasiKritik(p, key === 'konsep' ? 'konsep' : 'bab', mentah, NV.teksSumberKritik(p, key), key);
    const d = NV.drafTerakhir(t); d.kritik = r; t.kritik = r;
    // Ambang tinggi bab gratis: setelah minimal satu perbaikan, skor di antara ambang biasa dan ambang tinggi cukup menjadi peringatan (tidak macet)
    if (r.sahFormat && !r.lulus && r.gagalAspek.length && r.gagalAspek.every((g) => g.lunak && g.skor >= g.lunak) && !NV.adaGagal(r.isu) && NV.drafAktif(t).length >= 2) {
      r.lulus = true; r.isu.push(NV.isu('PERINGATAN', 'ambang_bab_gratis', `Bab gratis belum mencapai ambang 8 di: ${r.gagalAspek.map((g) => `${g.id} (${g.skor})`).join(', ')}. Tetap boleh dikunci; pertimbangkan perbaikan terarah sekali lagi.`)); r.gagalAspek = [];
    }
    if (!r.sahFormat) { NV.catatLog(p, NV.labelTahap(key), 'kritik_tidak_sah', r.isu.filter((x) => x.tingkat === 'GAGAL').length + ' masalah'); return { ok: true, status: t.status, kritik: r }; }
    if (r.lulus) t.status = 'lulus';
    else t.status = NV.drafAktif(t).length >= 1 + p.snap.konfig.batas_percobaan ? 'macet' : 'kritik_gagal';
    NV.catatLog(p, NV.labelTahap(key), 'kritik', `${t.status}; skor ${JSON.stringify(r.nilai && r.nilai.skor)}`);
    return { ok: true, status: t.status, kritik: r };
  };

  NV.perluGerbang = (p, key) => key === 1 || key === p.setelan.target_bab;

  NV.kunci = (p, key, opsi) => {
    opsi = opsi || {}; const t = NV.tahap(p, key);
    if (t.status !== 'lulus') return { ok: false, pesan: 'Hanya tahap berstatus LULUS yang bisa dikunci.' };
    if (typeof key === 'number' && NV.perluGerbang(p, key) && !opsi.dibaca) return { ok: false, pesan: `Gerbang penulis: Bab ${key} wajib dibaca dan disetujui sebelum dikunci.` };
    const d = NV.drafTerakhir(t);
    if (key === 'glosarium') { t.final = NV.salin(d.hasil.glosarium); p.setelan.judul_kerja = t.final.judul; if (p.sampul) { p.sampul.teks = Object.assign({}, p.sampul.teks, { judul: t.final.judul, tagline: t.final.tagline }); } }
    else if (key === 'konsep') { t.final = NV.salin(d.hasil.konsep); p.kritik_konsep = d.kritik ? NV.salin(d.kritik.nilai) : null; if (p.setelan.pov === 'otomatis') p.setelan.pov_efektif = t.final.pov || NV.genreEfektif(p).utama.pov_bawaan; }
    else if (key === 'kerangka') { t.final = NV.salin(d.hasil.kerangka); NV.pastikanBab(p); }
    else if (key === 'blurb') t.final = NV.salin(d.hasil.blurb);
    else if (key === 'promosi') t.final = NV.salin(d.hasil.promosi);
    else if (NV.EKSTRA[key]) t.final = NV.salin(d.hasil[key]);
    else { t.final = { naskah: NV.rapikanKutip(d.hasil.naskah, p.snap.bahasa.id), ringkasan: NV.salin(d.hasil.ringkasan), analisis: d.hasil.analisis, kritik: d.kritik ? NV.salin(d.kritik.nilai) : null }; t.gerbang_dibaca = !!opsi.dibaca; }
    t.status = 'terkunci';
    NV.catatLog(p, NV.labelTahap(key), 'kunci', opsi.dibaca ? 'dibaca & disetujui penulis' : '');
    return { ok: true };
  };

  NV.bisaBukaKunci = (p, key) => {
    const t = NV.tahap(p, key); if (t.status !== 'terkunci') return false;
    if (key === 'konsep') return p.kerangka.draf.length === 0;
    if (key === 'kerangka') return p.bab.every((b) => !b || b.draf.length === 0);
    if (typeof key === 'number') { const next = p.bab[key]; return (!next || next.draf.length === 0) && (!p.bonus || p.bonus.draf.length === 0) && p.blurb.draf.length === 0; }
    return true;
  };
  NV.bukaKunci = (p, key, alasan) => {
    if (!NV.bisaBukaKunci(p, key)) return { ok: false, pesan: 'Tidak bisa dibuka: tahap sesudahnya sudah berjalan.' };
    const t = NV.tahap(p, key); t.status = NV.drafTerakhir(t) ? 'lulus' : 'belum'; t.final = null; t.gerbang_dibaca = false;
    if (key === 'konsep' && p.setelan.pov === 'otomatis') delete p.setelan.pov_efektif;
    NV.catatLog(p, NV.labelTahap(key), 'buka_kunci', alasan || ''); return { ok: true };
  };

  NV.ulangDariAwal = (p, key, alasan) => {
    const t = NV.tahap(p, key); if (t.status === 'terkunci') return { ok: false, pesan: 'Tahap terkunci.' };
    t.percobaan_reset = t.draf.length; t.status = 'belum'; t.kritik = null;
    NV.catatLog(p, NV.labelTahap(key), 'ulang_dari_awal', alasan || ''); return { ok: true };
  };

  NV.bisaDikecualikan = (p, key) => {
    const t = NV.tahap(p, key); const d = NV.drafTerakhir(t);
    if (!d || !d.hasil || t.status !== 'macet') return { bisa: false, alasan: 'Pengecualian hanya tersedia setelah batas percobaan habis (status MACET).' };
    const keras = d.isu.filter((x) => x.tingkat === 'GAGAL' && !NV.KODE_BISA_DIKECUALIKAN.has(x.kode));
    if (keras.length) return { bisa: false, alasan: 'Masih ada pelanggaran yang tidak bisa dikecualikan: ' + [...new Set(keras.map((x) => x.kode))].join(', ') };
    if (d.isu.some((x) => x.tingkat === 'KONFIRMASI')) return { bisa: false, alasan: 'Selesaikan konfirmasi nama/istilah dulu.' };
    if (NV.perluKritik(key) && !(d.kritik && d.kritik.sahFormat)) return { bisa: false, alasan: 'Penilaian kritikus yang sah diperlukan dulu.' };
    if (d.kritik && d.kritik.nilai && d.kritik.nilai.skor && d.kritik.nilai.skor.batas_konten !== 10) return { bisa: false, alasan: 'Skor batas konten dari kritikus bukan 10.' };
    return { bisa: true };
  };
  NV.kecualikan = (p, key, alasan) => {
    const c = NV.bisaDikecualikan(p, key); if (!c.bisa) return { ok: false, pesan: c.alasan };
    if (!alasan || NV.jumlahKata(alasan) < 3) return { ok: false, pesan: 'Tulis alasan pengecualian (minimal 3 kata).' };
    const t = NV.tahap(p, key); const d = NV.drafTerakhir(t);
    p.pengecualian.push({ waktu: NV.sekarang(), tahap: NV.labelTahap(key), alasan, isu: d.isu.filter((x) => x.tingkat === 'GAGAL').map((x) => x.kode), kritik: d.kritik ? d.kritik.gagalAspek : [] });
    p.catatan.push({ waktu: NV.sekarang(), teks: `[Pengecualian ${NV.labelTahap(key)}] ${alasan}`, jenis: 'pengecualian' });
    t.status = 'lulus'; NV.catatLog(p, NV.labelTahap(key), 'pengecualian', alasan); return { ok: true };
  };

  NV.promptUntuk = (p, key) => {
    const syarat = NV.syaratTahap(p, key); if (syarat) return { jenis: 'terkunci_syarat', teks: '', pesan: syarat };
    const t = NV.tahap(p, key); const d = NV.drafTerakhir(t);
    const buat = (perb) => key === 'glosarium' ? NV.promptGlosarium(p, perb) : NV.adaptasi(p) && (typeof key === 'number' || key === 'BONUS') ? NV.promptAdaptasiBab(p, key, perb) : key === 'konsep' ? NV.promptKonsep(p, perb) : key === 'kerangka' ? NV.promptKerangka(p, perb) : key === 'blurb' ? NV.promptBlurb(p, perb) : key === 'promosi' ? NV.promptPromosi(p, perb) : NV.EKSTRA[key] ? NV.EKSTRA[key].prompt(p, perb) : NV.promptBab(p, key, perb);
    if (t.status === 'belum') return { jenis: 'awal', teks: buat('') };
    if (t.status === 'gagal' || t.status === 'kritik_gagal') return { jenis: 'perbaikan', teks: buat(NV.blokPerbaikan(d.isu, d.kritik, d.mentah, NV.labelTahap(key), d)) };
    if (t.status === 'menunggu_kritik') return { jenis: 'kritik', teks: key === 'konsep' ? NV.promptKritikKonsep(p, d.hasil.konsep) : NV.promptKritikBab(p, key, d.hasil.naskah) };
    if (t.status === 'macet') {
      const gaya = NV.perluKritik(key) ? NV.hanyaMasalahGaya(d) : !!(d && d.hasil && !d.isu.some((x) => x.tingkat === 'GAGAL' && !NV.KODE_BISA_DIKECUALIKAN.has(x.kode)));
      if (gaya && NV.perluKritik(key) && !(d.kritik && d.kritik.sahFormat)) return { jenis: 'kritik', teks: key === 'konsep' ? NV.promptKritikKonsep(p, d.hasil.konsep) : NV.promptKritikBab(p, key, d.hasil.naskah), pesan: 'Batas percobaan habis dan masalah yang tersisa hanya soal gaya. Jalankan kritikus untuk draf ini; setelah itu Anda bisa "Kecualikan dengan alasan" atau "Ulangi dari awal".' };
      return { jenis: 'macet', teks: '', pesan: gaya ? 'Batas percobaan habis. Masalah tersisa hanya soal gaya: pilih "Kecualikan dengan alasan" atau "Ulangi dari awal".' : 'Batas percobaan habis dan masih ada pelanggaran keras. Pilih "Ulangi dari awal".' };
    }
    if (t.status === 'konfirmasi') return { jenis: 'konfirmasi', teks: buat(NV.blokPerbaikan(d.isu, null, d.mentah, NV.labelTahap(key), d)), pesan: 'Ada nama/istilah atau kata sensitif yang perlu dikonfirmasi. Klik "Izinkan"/"Ini kiasan" jika sah, atau pakai prompt perbaikan ini.' };
    if (t.status === 'lulus') return { jenis: 'lulus', teks: '', pesan: 'Lulus. Silakan kunci.' };
    return { jenis: 'selesai', teks: '' };
  };

  NV.cekKelengkapanAkhir = (p) => {
    const isu = [];
    NV.pastikanBab(p).forEach((b) => { if (b.status !== 'terkunci') isu.push(NV.isu('GAGAL', 'bab', `Bab ${b.no} belum terkunci.`)); });
    NV.bukuJanji(p).forEach((s) => { if (!s.ditanam) isu.push(NV.isu('GAGAL', 'janji', `Setup ${s.id} belum ditanam.`)); if (!s.dibayar) isu.push(NV.isu('GAGAL', 'janji', `Setup ${s.id} belum dilunasi.`)); });
    if (p.blurb.status !== 'terkunci') isu.push(NV.isu('GAGAL', 'blurb', 'Blurb & metadata belum dikunci.'));
    if (!p.sampul || !p.sampul.gambar_final) isu.push(NV.isu('PERINGATAN', 'sampul', 'Sampul final belum dibuat (akan memakai sampul tipografi otomatis).'));
    if (!p.promosi || p.promosi.status !== 'terkunci') isu.push(NV.isu('PERINGATAN', 'promosi', 'Paket promosi belum dikunci (paket lengkap akan tanpa materi promosi).'));
    return isu;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = NV;
  else root.NV = NV;
})(typeof window !== 'undefined' ? window : globalThis);
