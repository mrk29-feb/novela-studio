/* ==========================================================================
   NOVELA STUDIO: MODUL BRIEF RUANG ANALIS (format baku v1.2-v1.4)
   Modul tambahan. Tidak mengubah tahapan menulis yang sudah ada.
   - Menerima BRIEF-INTEL v1.2 dan POLA-INTEL v1, memvalidasi, mencocokkan novel
   - Merakit bahan promosi dari naskah (tanpa AI): kutipan, teaser, caption, kartu
   - Menyusun TRAILER-NOVEL v1.1 (brief 00xA) dan LAPOR-INTEL v1.2
   Bagian murni (urai, validasi, rakit teks) dapat diuji di Node.
   ========================================================================== */
(function (root) {
  'use strict';
  const NV = root.NV || (typeof require === 'function' ? require('./core.js') : null);
  const B = {};
  const FORMAT_SAH = ['carousel', 'reels', 'reels-sudut', 'story', 'threads', 'video'];
  const VERSI_SAH = ['1.2', '1.3', '1.4'];
  const BATAS_KARAKTER = { threads: 500, story: 220, reels: 2200, 'reels-sudut': 2200, video: 2200, carousel: 2200 };
  const isu = (tingkat, kode, pesan) => ({ tingkat, kode, pesan });
  const kosong = (v) => v == null || String(v).trim() === '' || String(v).trim() === '-';
  const bersihNilai = (v) => (kosong(v) ? '' : String(v).trim());

  // ---------------------------------------------------------------- URAI
  // Mengambil semua blok ===NAMA vX=== ... ===AKHIR-...=== dari teks tempelan
  B.blok = (teks) => {
    const out = []; const re = /===\s*([A-Z-]+)\s+v([\d.]+)\s*===([\s\S]*?)===\s*AKHIR-([A-Z]+)\s*===/g; let m;
    while ((m = re.exec(String(teks || '')))) out.push({ jenis: m[1].trim(), versi: m[2], isi: m[3], mulai: m.index });
    return out;
  };
  // Baris "KUNCI: nilai"; kolom berulang (EPISODE, POSTING) disimpan sebagai daftar
  B.uraiKolom = (isi, berulang) => {
    const o = {}; let kunciAkhir = null;
    String(isi).split('\n').forEach((baris) => {
      const m = baris.match(/^\s*([A-Z_]+)\s*:\s?(.*)$/);
      if (m) {
        const k = m[1]; const v = m[2].replace(/\s+\((?:segmen|bawaan|khusus|opsional|revisi)[^)]*\)\s*$/i, '').trim(); kunciAkhir = k;
        if ((berulang || []).includes(k)) (o[k] = o[k] || []).push(v); else o[k] = v;
      } else if (kunciAkhir && baris.trim() && !/^\s*\(/.test(baris)) {
        if (Array.isArray(o[kunciAkhir])) o[kunciAkhir][o[kunciAkhir].length - 1] += '\n' + baris.trim(); else o[kunciAkhir] += '\n' + baris.trim();
      }
    });
    return o;
  };
  B.uraiRentang = (s) => { const m = String(s || '').match(/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/); if (!m) return null; const a = +m[1], b = m[2] ? +m[2] : a; return a <= b ? [a, b] : null; };
  B.uraiBrief = (teks) => {
    const semua = B.blok(teks); const bb = semua.find((x) => x.jenis === 'BRIEF-INTEL');
    if (!bb) return { brief: null, isu: [isu('GAGAL', 'format', 'Tidak ditemukan blok ===BRIEF-INTEL v1.2=== ... ===AKHIR-BRIEF===.')] };
    const k = B.uraiKolom(bb.isi, ['EPISODE']); const daftar = [];
    if (!VERSI_SAH.includes(bb.versi)) daftar.push(isu('PERINGATAN', 'versi', `Versi brief ${bb.versi}; dashboard mengenal format baku v${VERSI_SAH.join(', v')}.`));
    const novel = String(k.NOVEL || '').split('|').map((x) => x.trim());
    const episode = (k.EPISODE || []).map((baris, i) => {
      const c = baris.split('|').map((x) => x.trim());
      const fm = bersihNilai(c[4]).toLowerCase().split(/\s*;\s*/).filter((x) => x && x !== '-');
      return { no: +c[0] || i + 1, tanggal: bersihNilai(c[1]), hook: bersihNilai(c[2]), isi: bersihNilai(c[3]), format: fm.join('; '), formats: fm, kolom: c.length };
    });
    const kk = bersihNilai(k.KATA_KUNCI).toUpperCase();
    const brief = {
      id: bersihNilai(k.ID), tanggal: bersihNilai(k.TANGGAL), segmen: bersihNilai(k.SEGMEN).toLowerCase(), peran: bersihNilai(k.PERAN).toLowerCase(), sisi: bersihNilai(k.SISI).toLowerCase(),
      kampanye: bersihNilai(k.KAMPANYE), tujuan: bersihNilai(k.TUJUAN),
      novel: { judul: bersihNilai(novel[0]), platform: bersihNilai(novel[1]), tautan: bersihNilai(novel[2]) },
      novel_id: bersihNilai(k.NOVEL_ID).toUpperCase(), status_novel: bersihNilai(k.STATUS_NOVEL).toLowerCase(),
      bab_sumber: B.uraiRentang(k.BAB_SUMBER), bab_sumber_teks: bersihNilai(k.BAB_SUMBER), batas_bab: kosong(k.BATAS_BAB) ? null : +k.BATAS_BAB,
      pola: bersihNilai(k.POLA), format: bersihNilai(k.FORMAT).toLowerCase().split(/\s*[;,]\s*/).filter(Boolean), episode,
      cta: bersihNilai(k.CTA), kata_kunci: kk, kode_promo: bersihNilai(k.KODE_PROMO).toUpperCase(), cara_ajakan: (bersihNilai(k.CARA_AJAKAN).toLowerCase() || (kk ? 'dm' : 'bio')),
      jam: bersihNilai(k.JAM), ukur: bersihNilai(k.UKUR).split(/\s*;\s*/).filter(Boolean), hindari: bersihNilai(k.HINDARI).split(/\s*;\s*/).filter(Boolean),
      mentah: String(teks).slice(bb.mulai, bb.mulai + bb.isi.length + 60), versi: bb.versi
    };
    brief.id_dasar = brief.id.replace(/-r\d+$/i, ''); brief.revisi = (brief.id.match(/-r(\d+)$/i) || [])[1] ? +brief.id.match(/-r(\d+)$/i)[1] : 1;
    brief.trailer = /A$/i.test(brief.id_dasar);
    return { brief, isu: daftar };
  };
  B.uraiPola = (teks) => B.blok(teks).filter((x) => x.jenis === 'POLA-INTEL').map((x) => { const k = B.uraiKolom(x.isi); return { kode: bersihNilai(k.KODE).toUpperCase(), nama: bersihNilai(k.NAMA), berlaku: bersihNilai(k.BERLAKU).split(/\s*;\s*/).filter(Boolean), aturan: bersihNilai(k.ATURAN), contoh: bersihNilai(k.CONTOH) }; }).filter((x) => x.kode);

  // ---------------------------------------------------------------- NOVEL
  B.judul = (p) => (p.konsep && p.konsep.final ? (NV.judulBuku ? NV.judulBuku(p) : p.konsep.final.judul) : p.setelan.judul_kerja);
  B.siap = (p) => !!(p && p.konsep && p.konsep.status === 'terkunci' && p.kerangka && p.kerangka.status === 'terkunci' && NV.pastikanBab(p).every((b) => b.status === 'terkunci' && b.final) && p.blurb && p.blurb.status === 'terkunci');
  B.cariNovel = (brief, daftar) => {
    const id = brief.novel_id; const j = NV.normFrasa(brief.novel.judul);
    const urut = (d) => d.slice().sort((x, y) => (B.siap(y) - B.siap(x)) || ((NV.adaptasi && NV.adaptasi(x) ? 1 : 0) - (NV.adaptasi && NV.adaptasi(y) ? 1 : 0)));
    return urut((daftar || []).filter((p) => id && p.novel_id === id))[0] || urut((daftar || []).filter((p) => p.konsep && p.konsep.final && j && NV.normFrasa(B.judul(p)) === j))[0] || null;
  };

  // ---------------------------------------------------------------- VALIDASI
  B.validasi = (brief, daftarProyek, riwayat) => {
    const out = []; const g = (kode, pesan) => out.push(isu('GAGAL', kode, pesan)); const w = (kode, pesan) => out.push(isu('PERINGATAN', kode, pesan));
    if (!/^\d{3}[AB]?(?:-r\d+)?$/i.test(brief.id)) g('id', `ID "${brief.id}" tidak sesuai aturan (mis. 003, 005A, 003-r2).`);
    if (/B$/i.test(brief.id_dasar)) g('segmen', `Brief ${brief.id} (akhiran B) untuk ruang komik. Novela Studio menyiapkan pasangannya, ${brief.id_dasar.replace(/B$/i, 'A')}.`);
    if (brief.segmen !== 'novel') g('segmen', `SEGMEN "${brief.segmen || '-'}" bukan untuk Novela Studio (harus novel).`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(brief.tanggal)) g('tanggal', 'TANGGAL harus berformat YYYY-MM-DD.');
    if (!['hiburan', 'jembatan', 'jualan'].includes(brief.peran)) g('peran', 'PERAN harus hiburan, jembatan, atau jualan.');
    if (brief.sisi && !['pipit', 'kos'].includes(brief.sisi)) g('sisi', 'SISI harus pipit, kos, atau "-".');
    if (!brief.novel.judul) g('novel', 'Kolom NOVEL kosong. Novela Studio butuh naskah sebagai bahan.');
    if (!/^[A-Z0-9]{2,16}$/.test(brief.novel_id)) g('novel_id', 'NOVEL_ID wajib: huruf besar/angka tanpa spasi (mis. BLOKC).');
    if (!['siap', 'tayang'].includes(brief.status_novel)) g('status', 'STATUS_NOVEL harus siap atau tayang.');
    if (!brief.bab_sumber) g('bab_sumber', 'BAB_SUMBER harus berupa angka atau rentang (mis. 1-3).');
    if (!Number.isInteger(brief.batas_bab) || brief.batas_bab < 1) g('batas_bab', 'BATAS_BAB harus angka.');
    if (brief.bab_sumber && Number.isInteger(brief.batas_bab) && brief.bab_sumber[1] > brief.batas_bab) g('batas_bab', `BAB_SUMBER (${brief.bab_sumber_teks}) melewati BATAS_BAB ${brief.batas_bab}.`);
    if (!brief.format.length || brief.format.some((f) => !FORMAT_SAH.includes(f))) g('format', `FORMAT harus kombinasi dari: ${FORMAT_SAH.join('; ')}.`);
    if (!brief.episode.length) g('episode', 'Minimal satu baris EPISODE.');
    brief.episode.forEach((e) => {
      if (e.kolom > 5) g('episode', `EPISODE ${e.no}: terlalu banyak kolom; jangan memakai "|" di dalam teks.`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.tanggal)) g('episode', `EPISODE ${e.no}: tanggal harus YYYY-MM-DD.`);
      if (!e.hook) g('episode', `EPISODE ${e.no}: hook kosong.`);
      (e.formats || []).forEach((f) => { if (!brief.format.includes(f)) g('episode', `EPISODE ${e.no}: format "${f}" tidak ada di kolom FORMAT.`); });
    });
    if (new Set(brief.episode.map((e) => e.no)).size !== brief.episode.length) g('episode', 'Nomor EPISODE ganda.');
    if (!brief.cta) g('cta', 'CTA kosong.');
    if (brief.kode_promo && !/^[A-Z0-9-]{2,24}$/.test(brief.kode_promo)) g('kode_promo', 'KODE_PROMO harus huruf besar/angka tanpa spasi, atau "-".');
    if (brief.kata_kunci && !/^[A-Z0-9]+$/.test(brief.kata_kunci)) g('kata_kunci', 'KATA_KUNCI harus satu kata huruf besar tanpa spasi.');
    if (brief.kata_kunci && brief.novel_id && brief.kata_kunci !== brief.novel_id) w('kata_kunci', `Untuk novel, KATA_KUNCI seharusnya sama dengan NOVEL_ID (${brief.novel_id}).`);
    if (!['bio', 'dm'].includes(brief.cara_ajakan)) g('cara_ajakan', 'CARA_AJAKAN harus bio atau dm.');
    if (brief.peran === 'jembatan' && !brief.kata_kunci) g('kata_kunci', 'Peran jembatan wajib punya KATA_KUNCI (ukuran utamanya komentar kata kunci).');
    if (brief.peran === 'jualan' && !brief.novel.tautan) g('tautan', 'Peran jualan wajib punya tautan di kolom NOVEL.');
    if (brief.status_novel === 'tayang' && !brief.novel.tautan) g('tautan', 'Novel berstatus tayang wajib punya tautan.');
    if (brief.peran === 'jualan' && brief.status_novel === 'siap') w('peran', 'Novel belum tayang; ajakan jualan diganti "segera tayang".');
    // novel di dashboard
    const p = B.cariNovel(brief, daftarProyek);
    if (brief.novel.judul && !p) g('novel', `Novel "${brief.novel.judul}" (${brief.novel_id || '-'}) tidak ditemukan di dashboard.`);
    if (p) {
      if (!B.siap(p)) g('novel', `"${B.judul(p)}" belum siap: konsep, kerangka, semua bab, dan blurb harus terkunci.`);
      const N = p.setelan.target_bab;
      if (Number.isInteger(brief.batas_bab) && brief.batas_bab > N) g('batas_bab', `BATAS_BAB ${brief.batas_bab} melebihi jumlah bab (${N}).`);
      if (p.novel_id && brief.novel_id && p.novel_id !== brief.novel_id) w('novel_id', `Novel ini tercatat dengan NOVEL_ID ${p.novel_id}, brief memakai ${brief.novel_id}.`);
      const teks = brief.episode.map((e) => `${e.hook} ${e.isi}`).join(' ') + ' ' + brief.cta;
      const boc = B.cekBocoran(p, teks, brief.batas_bab || NV.babGratis(p)); if (boc.length) w('bocoran', `Hook/isi menyebut hal yang baru muncul setelah Bab ${brief.batas_bab}: ${boc.join(', ')}.`);
      const kon = NV.cekBatasKonten(teks, p.snap.dna, []); if (kon.some((x) => x.tingkat === 'GAGAL')) g('konten', 'Hook/isi/CTA melanggar batas konten.');
      brief.episode.forEach((e) => { if (!B.lolosPromo(`${e.hook} ${e.isi}`, 'bersih')) w('konten_promo', `EPISODE ${e.no}: hook/isi menyebut sentuhan romantis; promosi di akun bersama sebaiknya memakai momen "nyaris" saja.`); });
    }
    // riwayat ID
    const ada = (riwayat || []).find((r) => r.id === brief.id);
    if (ada) g('id', `ID ${brief.id} sudah pernah diterima. Untuk perubahan, Ruang Analis menerbitkan ${brief.id_dasar}-r${(ada.brief.revisi || 1) + 1}.`);
    if (brief.revisi > 1 && !(riwayat || []).some((r) => r.brief.id_dasar === brief.id_dasar)) w('id', `Revisi ${brief.id} diterima tanpa brief asal ${brief.id_dasar} di riwayat.`);
    return { proyek: p, isu: out };
  };

  // ---------------------------------------------------------------- BOCORAN & SARINGAN SENTUHAN
  // Nama/istilah berhuruf kapital yang pertama kali muncul SETELAH batas bab
  const MEMO = new WeakMap();
  B.kataSetelah = (p, batas) => {
    let m = MEMO.get(p); if (!m) { m = {}; MEMO.set(p, m); }
    const kunci = `${batas}|${p.diubah || ''}`; if (!m[kunci]) m[kunci] = B.hitungKataSetelah(p, batas); return m[kunci];
  };
  B.hitungKataSetelah = (p, batas) => {
    // hanya kata berhuruf kapital di TENGAH kalimat (nama/istilah), dan yang tidak pernah muncul berhuruf kecil
    const kenal = new Set(); const baru = new Set(); const kecil = new Set();
    const kap = (t) => (NV.norm(t).match(/[\p{Ll},;]\s+(\p{Lu}\p{Ll}{2,})/gu) || []).map((x) => x.replace(/^[^\p{Lu}]+/u, ''));
    NV.pastikanBab(p).forEach((b) => { if (!b.final) return; (b.final.naskah.match(/(?:^|[^\p{L}])(\p{Ll}{3,})/gu) || []).forEach((w) => kecil.add(w.replace(/^[^\p{L}]+/u, ''))); });
    NV.pastikanBab(p).forEach((b) => { if (!b.final) return; kap(b.final.naskah).filter((w) => !kecil.has(w.toLowerCase())).forEach((w) => { if (b.no <= batas) kenal.add(w); else if (!kenal.has(w)) baru.add(w); }); });
    if (p.konsep && p.konsep.final) kap(JSON.stringify({ l: p.konsep.final.logline })).forEach((w) => baru.delete(w));
    const umum = new Set((p.snap.bahasa.kapital_diizinkan || []).concat(['Bab', 'Ibu', 'Bapak', 'Pak', 'Bu', 'Mas', 'Mbak', 'Tuhan', 'Allah']));
    return [...baru].filter((w) => !umum.has(w) && !kenal.has(w));
  };
  B.cekBocoran = (p, teks, batas) => { const set = B.kataSetelah(p, batas); if (!set.length) return []; const t = ` ${NV.norm(teks)} `; return set.filter((w) => t.includes(w) && new RegExp(`[^\\p{L}]${NV.escRe(w)}[^\\p{L}]`, 'u').test(t)).slice(0, 6); };
  // Tingkat promosi: grid/carousel/reels = bersih; threads/story dengan SISI kos = hangat. Ciuman tidak pernah dipajang.
  B.tingkatPromo = (brief, format) => (['threads', 'story'].includes(format) && brief.sisi === 'kos' ? 'hangat' : 'bersih');
  B.POLA_PROMO_BERSIH = ['memeluk', 'pelukan', 'dekapan', 'mendekap', 'merangkul', 'kecup', 'cium', 'hug', 'kiss', 'embrace'];
  const REPEM = {};
  B.regexPemicu = (tingkat) => (REPEM[tingkat] = REPEM[tingkat] || (NV.PEMICU_BAWAAN || []).filter((x) => tingkat !== 'hangat' || !/^(?:memeluk|melepas|membuka)/.test(x)).map((x) => { try { return new RegExp(`(?:^|\\s)${x}(?=\\s|$)`, 'iu'); } catch (e) { return null; } }).filter(Boolean));
  B.lolosPromo = (kalimat, tingkat) => {
    const t = NV.untukBanding(kalimat);
    if (/\b(?:cium|ciuman|berciuman|mencium|kecup|mengecup|kecupan|kiss\w*|bibir|lips)\b/.test(t)) return false;
    if (tingkat === 'bersih' && new RegExp(`\\b(?:${B.POLA_PROMO_BERSIH.join('|')})\\w*`).test(t)) return false;
    return !B.regexPemicu(tingkat).some((r) => r.test(t));
  };

  // ---------------------------------------------------------------- BAHAN DARI NASKAH
  // Kandidat kutipan: kalimat asli 8-35 kata dari bab sumber, lolos saringan, belum dipakai brief lain
  B.kandidatKutipan = (p, brief, format, dipakai, maks) => {
    const [a, z] = brief.bab_sumber; const tingkat = B.tingkatPromo(brief, format); const sudah = new Set((dipakai || []).map(NV.untukBanding)); const semua = [];
    NV.pastikanBab(p).filter((b) => b.no >= a && b.no <= z && b.final).forEach((b) => {
      const kal = NV.kalimat(NV.norm(b.final.naskah).replace(/^\s*\*\s\*\s\*\s*$/gm, '')); const n = kal.length;
      kal.forEach((k, i) => {
        const x = k.trim(); const kata = NV.jumlahKata(x); if (kata < 8 || kata > 35) return;
        if (sudah.has(NV.untukBanding(x)) || !B.lolosPromo(x, tingkat)) return;
        if (B.cekBocoran(p, x, brief.batas_bab).length) return;
        let skor = 0; if (/\?["”]?$/.test(x)) skor += 3; if (/^["“]/.test(x)) skor += 2; if (i >= n * 0.85) skor += 2; if (i <= 3) skor += 1; if (kata >= 10 && kata <= 24) skor += 1;
        semua.push({ bab: b.no, teks: x.replace(/^["“]\s*/, '').replace(/\s*["”]$/, ''), skor, urut: i });
      });
    });
    semua.sort((x, y) => y.skor - x.skor || x.bab - y.bab);
    const pilih = []; const perBab = {};
    const cap = Math.max(2, Math.ceil((maks || 5) / Math.max(1, z - a + 1))); for (const k of semua) { if ((perBab[k.bab] || 0) >= cap) continue; pilih.push(k); perBab[k.bab] = (perBab[k.bab] || 0) + 1; if (pilih.length >= (maks || 5)) break; }
    return pilih;
  };
  B.teaserBab = (p, no) => {
    const kr = p.kerangka.final && p.kerangka.final.bab[no - 1]; if (kr && kr.teaser_lanjut) return NV.gantiNovela(kr.teaser_lanjut);
    const pr = p.promosi && p.promosi.final; const t = pr && (pr.teaser_bab || []).find((x) => x.bab === no + 1); return t ? NV.gantiNovela(t.caption) : '';
  };
  // Pertanyaan trailer: dibuka di bab sumber dan terjawab paling lambat di BATAS_BAB
  B.pertanyaanTrailer = (p, brief) => {
    const bab = (p.kerangka.final && p.kerangka.final.bab) || []; const dibuka = {}; const dijawab = {};
    bab.forEach((b) => { (b.pertanyaan_dibuka || []).forEach((q) => { dibuka[q.id] = { bab: b.no, teks: q.teks }; }); (b.pertanyaan_dijawab || []).forEach((id) => { if (!dijawab[id]) dijawab[id] = b.no; }); });
    const cocok = Object.entries(dibuka).filter(([id, q]) => q.bab >= brief.bab_sumber[0] && q.bab <= brief.bab_sumber[1] && dijawab[id] && dijawab[id] <= brief.batas_bab).sort((x, y) => dijawab[y[0]] - dijawab[x[0]]);
    if (cocok.length) return { teks: cocok[0][1].teks.replace(/\??$/, '?'), terjawab: dijawab[cocok[0][0]], sumber: 'kerangka' };
    // novel lama (tanpa mesin penasaran): kalimat tanya penutup bab sumber yang terjawab di bab berikutnya (masih <= BATAS_BAB)
    const kand = NV.pastikanBab(p).filter((b) => b.final && b.no >= brief.bab_sumber[0] && b.no < brief.batas_bab).reverse();
    for (const b of kand) { const kal = NV.kalimat(b.final.naskah); const tanya = kal.slice(-4).reverse().find((k) => /\?["”]?$/.test(k.trim()) && NV.jumlahKata(k) <= 40); if (tanya) return { teks: tanya.trim().replace(/^["“]\s*/, '').replace(/\s*["”]$/, ''), terjawab: b.no + 1, sumber: 'penutup_bab' }; }
    return { teks: '', terjawab: brief.batas_bab, sumber: 'kosong' };
  };
  B.adeganKunci = (p, brief) => {
    const bab = ((p.kerangka.final && p.kerangka.final.bab) || []).filter((b) => b.no >= brief.bab_sumber[0] && b.no <= brief.bab_sumber[1]);
    const b = bab.slice().sort((x, y) => (y.intensitas || 0) - (x.intensitas || 0))[0]; if (!b) return '';
    const kal = NV.kalimat(b.rencana || ''); let s = ''; for (const k of kal) { if (NV.jumlahKata(s + ' ' + k) > 35) break; s = (s + ' ' + k).trim(); }
    return `${NV.gantiNovela(s || NV.potong(b.rencana, 35))} (Bab ${b.no})`;
  };

  // ---------------------------------------------------------------- RAKIT TEKS
  B.handle = (p) => p.snap.dna.handle || '@littlefindsbylia';
  B.barisAjakan = (p, brief) => {
    if (brief.status_novel === 'siap' || !brief.novel.tautan) return `Segera tayang. Ikuti ${B.handle(p)} supaya tidak ketinggalan.${brief.kata_kunci ? ` Komen ${brief.kata_kunci} kalau penasaran.` : ''}`;
    const kode = brief.kode_promo ? ` Pakai kode ${brief.kode_promo}.` : '';
    if (brief.kata_kunci && brief.cara_ajakan === 'dm') return `Komen ${brief.kata_kunci}, tautan bacanya kukirim lewat DM.${kode}`;
    if (brief.kata_kunci) return `Komen ${brief.kata_kunci} kalau penasaran. Tautan baca ada di bio.${kode}`;
    return `Tautan baca ada di bio.${kode}`;
  };
  B.tagar = (p) => { const pr = p.promosi && p.promosi.final; const t = pr && pr.tagar ? NV.rapikanTagar(p, pr.tagar.map(NV.gantiNovelaTagar)) : ['#novelbylia']; return t.slice(0, 5).join(' '); };
  B.formatEpisode = (brief, e) => ((e.formats && e.formats.length) ? e.formats : e.format ? e.format.split(/\s*;\s*/) : brief.format);
  B.caption = (p, brief, e, format, kutipan) => {
    const ajak = B.barisAjakan(p, brief); const cta = NV.gantiNovela(brief.cta); const k = kutipan ? `"${kutipan.teks.replace(/^["“]|["”]$/g, '')}"` : '';
    let t;
    if (format === 'threads') t = [e.hook, e.isi, k, `${cta} ${ajak}`].filter(Boolean).join('\n\n');
    else if (format === 'story') t = [e.hook, ajak].filter(Boolean).join('\n');
    else t = [e.hook, e.isi, k ? `${k} (Bab ${kutipan.bab})` : '', `${cta}\n${ajak}`, B.tagar(p)].filter(Boolean).join('\n\n');
    t = NV.gantiNovela(NV.perbaikiTanda(t).teks);
    const batas = BATAS_KARAKTER[format]; const peringatan = t.length > batas ? `Caption ${format} ${t.length} karakter (batas ${batas}).` : '';
    return { teks: t, panjang: t.length, batas, peringatan };
  };
  B.teksLayar = (p, brief, e, kutipan) => [e.hook, kutipan ? `"${kutipan.teks.replace(/^["“]|["”]$/g, '')}"` : e.isi, brief.kata_kunci ? `Komen ${brief.kata_kunci}` : 'Link di bio'].filter(Boolean);
  B.trailer = (p, brief, kutipan, ubah) => {
    ubah = ubah || {}; const q = B.pertanyaanTrailer(p, brief);
    const f = {
      ID: brief.id, NOVEL: `${B.judul(p)} | ${brief.novel.platform || '-'} | ${brief.novel.tautan || '-'}`, NOVEL_ID: brief.novel_id,
      KONFLIK: ubah.KONFLIK || NV.gantiNovela(p.konsep.final.logline), ADEGAN: ubah.ADEGAN || B.adeganKunci(p, brief),
      KUTIPAN: ubah.KUTIPAN || (kutipan ? kutipan.teks : ''), PERTANYAAN: ubah.PERTANYAAN || q.teks, TERJAWAB_DI: `Bab ${ubah.TERJAWAB || q.terjawab}`
    };
    const isu2 = [];
    if (f.KUTIPAN && !NV.pastikanBab(p).some((b) => b.final && b.no <= brief.batas_bab && NV.untukBanding(b.final.naskah).includes(NV.untukBanding(f.KUTIPAN)))) isu2.push(isu('GAGAL', 'kutipan', 'KUTIPAN tidak ditemukan persis di naskah sampai BATAS_BAB.'));
    if (!f.PERTANYAAN) isu2.push(isu('GAGAL', 'pertanyaan', 'PERTANYAAN kosong; isi manual.'));
    if (+String(f.TERJAWAB_DI).replace(/\D/g, '') > brief.batas_bab) isu2.push(isu('GAGAL', 'terjawab', 'TERJAWAB_DI melewati BATAS_BAB.'));
    const boc = B.cekBocoran(p, [f.KONFLIK, f.ADEGAN, f.PERTANYAAN].join(' '), brief.batas_bab); if (boc.length) isu2.push(isu('PERINGATAN', 'bocoran', `Kemungkinan bocoran setelah Bab ${brief.batas_bab}: ${boc.join(', ')}.`));
    Object.keys(f).forEach((k) => { f[k] = String(f[k]).replace(/\|/g, '/').replace(/\n+/g, ' ').trim(); });
    f.NOVEL = `${B.judul(p).replace(/\|/g, '/')} | ${brief.novel.platform || '-'} | ${brief.novel.tautan || '-'}`;
    const teks = ['===TRAILER-NOVEL v1.1===', ...Object.entries(f).map(([k, v]) => `${k}: ${NV.perbaikiTanda(v).teks}`), '===AKHIR-TRAILER==='].join('\n');
    return { teks, kolom: f, isu: isu2, sumber_pertanyaan: q.sumber };
  };
  // LAPOR-INTEL v1.2: data umum + satu blok per posting yang sudah terbit
  B.METRIK = ['TAYANGAN', 'JANGKAUAN', 'SIMPAN', 'BAGIKAN', 'KOMENTAR_KATA_KUNCI', 'KUNJUNGAN_PROFIL', 'KLIK_TAUTAN', 'PENGIKUT_BARU'];
  B.pembacaPerBab = (p) => { const s = (p && p.statistik || []).filter((x) => x && Number.isFinite(+x.pembaca)).sort((a, b) => a.no - b.no); return s.length ? s.map((x) => +x.pembaca).join(',') : '-'; };
  B.lapor = (r, p, data) => {
    data = data || {}; const v = (x) => (x == null || x === '' ? '-' : String(x).replace(/\|/g, '/'));
    const baris = ['===LAPOR-INTEL v1.2===', `ID: ${r.id}`, `TANGGAL_DATA: ${v(data.tanggal_data)}`, `WAKTU_UKUR: ${v(data.waktu_ukur)}`,
      `BAB_TERBIT: ${v(data.bab_terbit)}`, `PEMBACA_PER_BAB: ${p ? B.pembacaPerBab(p) : '-'}`, `PENJUALAN: ${v(data.penjualan_jumlah)} | ${v(data.penjualan_nominal)}`, `CATATAN: ${v(data.catatan)}`];
    (r.posting || []).filter((x) => x.terbit).forEach((x) => {
      baris.push(`POSTING: ${x.no} | ${v(x.tanggal)} | ${v(x.platform)} | ${v(x.tautan)}`);
      B.METRIK.forEach((m) => baris.push(`${m}: ${v((x.metrik || {})[m])}`));
    });
    baris.push('===AKHIR-LAPOR==='); return baris.join('\n');
  };
  // Rekaman riwayat
  B.rekam = (brief, p) => ({
    id: brief.id, brief, proyek_id: p ? p.id : null, status: 'diterima', diterima: new Date().toISOString(),
    pilihan: {}, trailer_ubah: {},
    posting: brief.episode.flatMap((e) => B.formatEpisode(brief, e).map((f) => ({ kunci: `${e.no}-${f}`, no: e.no, platform: f, tanggal: e.tanggal, terbit: false, tautan: '', metrik: {} }))),
    lapor: {}
  });
  B.STATUS = ['diterima', 'disiapkan', 'terbit', 'dilaporkan'];
  B.kutipanDipakai = (riwayat, kecualiId) => (riwayat || []).filter((r) => r.id !== kecualiId).flatMap((r) => Object.values(r.pilihan || {}).map((x) => x && x.teks).filter(Boolean));

  // ---------------------------------------------------------------- GAMBAR & ZIP (peramban)
  B.paletVarian = (p, kunci) => {
    const PK = root.NOVELA_PAKET || root.PAKET; const daftar = (PK && PK.KATALOG && PK.KATALOG.palet) || []; if (!daftar.length) return null;
    const asal = p.sampul && p.sampul.konsep && p.sampul.konsep.palet; const pilihan = daftar.filter((x) => x.id !== asal);
    let hsh = 0; String(kunci).split('').forEach((c) => { hsh = (hsh * 31 + c.charCodeAt(0)) >>> 0; }); return pilihan[hsh % pilihan.length].warna.slice();
  };
  B.denganPalet = (p, warna) => (warna ? Object.assign({}, p, { sampul: Object.assign({}, p.sampul || {}, { palet_kustom: warna }) }) : p);
  B.gambarPosting = async (p, brief, e, format, kutipan) => {
    const E = root.NVEkspor; const pv = B.denganPalet(p, B.paletVarian(p, `${brief.id}-${e.no}-${format}`)); const pal = E.palet(pv);
    const judul = (p.sampul && p.sampul.teks && p.sampul.teks.judul ? p.sampul.teks.judul.replace(/\s*\n\s*/g, ' ') : '') || B.judul(p);
    const kut = kutipan ? kutipan.teks : ''; const ajak = B.barisAjakan(p, brief); const out = [];
    const kartu = async (nama, w, h, o) => out.push({ nama, kanvas: await E.kartuTeks(pv, w, h, o) });
    if (format === 'story') {
      await kartu('01-hook.png', 1080, 1920, { label: judul, teks: e.hook, judulGaya: true, miring: false, ukuran: 0.07 });
      if (kut) await kartu('02-kutipan.png', 1080, 1920, { label: `Bab ${kutipan.bab}`, teks: kut, kutip: true, latar: pal[0] });
      await kartu('03-ajakan.png', 1080, 1920, { label: judul, teks: NV.gantiNovela(brief.cta), ukuran: 0.06, subteks: ajak, sampulMini: true });
    } else if (format === 'reels' || format === 'video') {
      // reels = cuplikan (Bapak memotong video sendiri); dashboard menyiapkan sampul + teks layar
      await kartu(`sampul-${format}.png`, 1080, 1920, { label: judul, teks: e.hook, judulGaya: true, miring: false, ukuran: 0.075, latar: pal[2] });
    } else if (format === 'reels-sudut') {
      // reels-sudut = gambar baru: rangkaian bingkai 9:16 untuk disusun menjadi reels
      await kartu('01-hook.png', 1080, 1920, { label: judul, teks: e.hook, judulGaya: true, miring: false, ukuran: 0.075 });
      if (e.isi) await kartu('02-isi.png', 1080, 1920, { label: 'Tentang cerita ini', teks: e.isi, ukuran: 0.05, latar: pal[0] });
      if (kut) await kartu('03-kutipan.png', 1080, 1920, { label: `Bab ${kutipan.bab}`, teks: kut, kutip: true, latar: pal[2] });
      await kartu('04-ajakan.png', 1080, 1920, { label: judul, teks: NV.gantiNovela(brief.cta), ukuran: 0.06, subteks: ajak, sampulMini: true });
    } else if (format === 'carousel') {
      await kartu('01-hook.png', 1080, 1350, { label: judul, teks: e.hook, judulGaya: true, miring: false, ukuran: 0.075, petunjuk: 'Geser →' });
      if (e.isi) await kartu('02-isi.png', 1080, 1350, { label: 'Tentang cerita ini', teks: e.isi, ukuran: 0.052, petunjuk: 'Geser →', latar: pal[0] });
      if (kut) await kartu('03-kutipan.png', 1080, 1350, { label: `Bab ${kutipan.bab}`, teks: kut, kutip: true, petunjuk: 'Geser →' });
      const tz = B.teaserBab(p, Math.min(brief.batas_bab, brief.bab_sumber[1]) - 1);
      if (tz && !B.cekBocoran(p, tz, brief.batas_bab).length && B.lolosPromo(tz, 'bersih')) await kartu('04-teaser.png', 1080, 1350, { label: 'Yang menunggu di bab berikutnya', teks: tz, ukuran: 0.048, latar: pal[0], petunjuk: 'Geser →' });
      await kartu('05-ajakan.png', 1080, 1350, { label: judul, teks: NV.gantiNovela(brief.cta), judulGaya: true, miring: false, ukuran: 0.06, subteks: ajak, sampulMini: true });
    } else if (kut) {
      await kartu('kutipan.png', 1080, 1350, { label: `${judul} · Bab ${kutipan.bab}`, teks: kut, kutip: true, latar: pal[2] });
    }
    return out;
  };
  B.zip = async (r, p) => {
    const brief = r.brief; const zip = new root.JSZip(); const akar = zip.folder(`brief-${brief.id}`); const pad = (n) => String(n).padStart(2, '0');
    const kandidat = {}; const dipakai = [];
    for (const ps of r.posting) {
      const e = brief.episode.find((x) => x.no === ps.no); const pil = (r.pilihan || {})[ps.kunci];
      const kut = pil || (kandidat[ps.platform] = kandidat[ps.platform] || B.kandidatKutipan(p, brief, ps.platform, dipakai, 8)).find((k) => !dipakai.includes(k.teks)) || null;
      if (kut) dipakai.push(kut.teks);
      const d = akar.folder(`ep${pad(ps.no)}-${ps.platform}`); const cap = B.caption(p, brief, e, ps.platform, kut);
      d.file('caption.txt', cap.teks + '\n');
      if (['reels', 'reels-sudut', 'video'].includes(ps.platform)) d.file('teks-layar.txt', B.teksLayar(p, brief, e, kut).join('\n') + '\n');
      for (const g of await B.gambarPosting(p, brief, e, ps.platform, kut)) d.file(g.nama, await new Promise((res) => g.kanvas.toBlob(res, 'image/png')));
    }
    if (brief.trailer) akar.file('trailer-novel.txt', B.trailer(p, brief, (r.pilihan || {}).trailer || null, r.trailer_ubah).teks + '\n');
    akar.file('BACA-DULU.txt', [`BRIEF ${brief.id} · ${brief.kampanye}`, `Tujuan: ${brief.tujuan}`, `Novel: ${B.judul(p)} (${brief.novel_id}) · status ${brief.status_novel}`, `Peran: ${brief.peran}${brief.sisi ? ' · sisi ' + brief.sisi : ''} · Pola: ${brief.pola}${brief.kode_promo ? ' · Kode promo: ' + brief.kode_promo : ''}`, `Jam terbit: ${brief.jam || '-'} · Ukur: ${brief.ukur.join('; ') || '-'}`, `Hindari: ${brief.hindari.join('; ') || '-'} · Tidak ada bocoran setelah Bab ${brief.batas_bab}.`, '', 'Satu folder = satu posting (episode + platform). Salin caption.txt; unggah gambar sesuai urutan nomor.', 'Setelah terbit, tandai di dashboard (tab Brief), lalu isi angka untuk LAPOR-INTEL.'].join('\n') + '\n');
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  };

  root.NVBrief = B;
  if (typeof module !== 'undefined') module.exports = B;
})(typeof window !== 'undefined' ? window : globalThis);
