/* Novela Studio byLia: promosi novel tamat (v1.9).
 * Tahap tambahan 'rekap': Gemini menulis rangkuman cerita sampai kira-kira pertengahan
 * (carousel feed, story untuk sorotan IG, naskah reels 20-30 detik); dashboard memeriksa
 * bocoran, batas konten, dan format, lalu merakit gambar & teks siap unggah tanpa AI.
 */
(function (root) {
  'use strict';
  const NV = root.NV || (typeof require === 'function' ? require('./core.js') : null);
  const E = root.NVEkspor || null; const B = root.NVBrief || (typeof require === 'function' ? (() => { try { return require('./brief.js'); } catch (e) { return null; } })() : null);
  const T = {};
  const KEY = 'rekap';

  // ---------------------------------------------------------------- SETELAN
  T.rilis = (p) => p.rilis || (p.rilis = { mulai: '', pola: '7', gratis: NV.babGratis(p), terbit: {}, tautan_lengkap: '' });
  T.batas = (p) => { const N = p.setelan.target_bab; const r = p.rilis || {}; const b = Number.isInteger(r.rekap_batas) ? r.rekap_batas : Math.ceil(N / 2); return Math.max(1, Math.min(N - 1, b)); };
  T.namaSorotan = (p) => { const r = p.rilis || {}; if (r.nama_sorotan) return r.nama_sorotan; const j = NV.judulBuku(p); if (j.length <= 15) return j; const kata = j.split(/\s+/).filter((w) => /^\p{Lu}/u.test(w)); return (kata[kata.length - 1] || j).slice(0, 15); };
  T.urlKK = (p) => ((p.rilis || {}).url_karyakarsa || '').trim();
  T.urlGPB = (p) => ((p.rilis || {}).url_gpb || '').trim();
  const rapiUrl = (u) => String(u || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  T.tamat = (p) => { const r = p.rilis || {}; const N = p.setelan.target_bab; return !!(r.terbit && r.terbit[N]) || !!r.tamat; };

  T.syarat = (p) => {
    const semua = p.kerangka && p.kerangka.status === 'terkunci' && NV.pastikanBab(p).every((b) => b.status === 'terkunci' && b.final);
    if (!semua) return 'Semua bab harus terkunci terlebih dahulu.';
    if (!p.blurb || p.blurb.status !== 'terkunci') return 'Kunci Blurb & metadata terlebih dahulu.';
    return null;
  };

  // Pertanyaan dari mesin penasaran yang sudah dibuka sampai batas tetapi belum dijawab (boleh diajukan, tidak boleh dijawab)
  T.pertanyaanTerbuka = (p, batas) => {
    const kr = p.kerangka && p.kerangka.final; if (!kr || !Array.isArray(kr.bab)) return [];
    const buka = {}; const jawab = new Set();
    kr.bab.forEach((b) => { if (b.no > batas) return; (b.pertanyaan_dibuka || []).forEach((q) => { if (q && q.id) buka[q.id] = q.teks; }); (b.pertanyaan_dijawab || []).forEach((id) => jawab.add(id)); });
    return Object.keys(buka).filter((id) => !jawab.has(id)).map((id) => ({ id, teks: buka[id] }));
  };
  T.ringkasanBab = (p, n) => { const b = p.bab[n - 1]; const r = b && b.final && b.final.ringkasan; const kr = p.kerangka.final && p.kerangka.final.bab ? p.kerangka.final.bab[n - 1] : null; if (r && r.ringkasan) return `${r.ringkasan}${Array.isArray(r.peristiwa_kunci) && r.peristiwa_kunci.length ? ' Peristiwa: ' + r.peristiwa_kunci.join('; ') + '.' : ''}`; return kr ? kr.rencana || '' : ''; };

  // ---------------------------------------------------------------- SKEMA & PROMPT
  T.skema = (p) => {
    const Bt = T.batas(p);
    return { t: 'obj', props: {
      hook: { t: 'str', minK: 6, maxK: 15 },
      carousel: { t: 'arr', min: 5, max: 7, item: { t: 'obj', props: { judul: { t: 'str', minK: 1, maxK: 6 }, isi: { t: 'str', minK: 12, maxK: 45 } } } },
      pertanyaan: { t: 'str', minK: 6, maxK: 20 },
      kutipan: { t: 'arr', min: 0, max: 2, item: { t: 'obj', props: { bab: { t: 'int', min: 1, max: Bt }, teks: { t: 'str', minK: 8, maxK: 35 } } } },
      story: { t: 'arr', min: 5, max: 8, item: { t: 'str', minK: 5, maxK: 28 } },
      reels: { t: 'obj', props: { adegan: { t: 'arr', min: 5, max: 8, item: { t: 'obj', props: { detik: { t: 'int', min: 2, max: 7 }, visual: { t: 'str', minK: 5, maxK: 25 }, teks_layar: { t: 'str', minK: 2, maxK: 10 }, narasi: { t: 'str', maxK: 22, kosongBoleh: true } } } } } },
      caption_feed: { t: 'str', minK: 50, maxK: 150 },
      caption_reels: { t: 'str', minK: 15, maxK: 60 },
      tagar: { t: 'arr', min: 3, max: 5, unik: true, item: { t: 'str', pola: '^#[A-Za-z0-9_]{2,40}$' } }
    } };
  };

  T.prompt = (p, perbaikan) => {
    const k = p.konsep.final; const b = p.blurb.final || {}; const N = p.setelan.target_bab; const Bt = T.batas(p); const G = NV.babGratis(p); const dna = p.snap.dna;
    const tokoh = (k.tokoh || []).filter((t) => ['protagonis', 'deuteragonis'].includes(t.peran)).map((t) => `${t.nama} (${t.peran}, ${t.usia} th)`).join('; ');
    const tanya = T.pertanyaanTerbuka(p, Bt);
    const ring = Array.from({ length: Bt }, (_, i) => `Bab ${i + 1} (${NV.judulBab(p, i + 1)}): ${T.ringkasanBab(p, i + 1)}`).join('\n');
    const naskah = Array.from({ length: Bt }, (_, i) => `--- BAB ${i + 1}: ${NV.judulBab(p, i + 1)} ---\n${p.bab[i].final.naskah}`).join('\n\n');
    const baca = [`KaryaKarsa (per bab, Bab 1-${G} gratis)`, T.urlGPB(p) ? 'Google Play Books (edisi lengkap)' : ''].filter(Boolean).join(' dan ');
    return `${NV.kepala(p, 'PROMOSI NOVEL TAMAT', perbaikan ? 'PERBAIKAN' : '')}

[PERAN]
Kamu adalah pemasar konten buku digital untuk Instagram. Novel "${NV.judulBuku(p)}" karya ${dna.pen_name} (${dna.handle}) SUDAH TAMAT (${N} bab). Buat materi rangkuman untuk orang yang belum pernah membaca: carousel feed, rangkaian story untuk sorotan (highlight) Instagram, dan naskah reels 20-30 detik. Tujuan: membuat orang penasaran lalu mulai membaca dari Bab 1.

[BATAS CERITA: DIPERIKSA MESIN]
- Rangkum HANYA sampai akhir Bab ${Bt}. Apa pun yang terjadi setelah Bab ${Bt} tidak boleh disebut, disinggung, atau ditebak.
- DILARANG membocorkan twist, jawaban misteri, akhir cerita, dan nasib akhir hubungan tokoh utama.
- Boleh mengajukan pertanyaan yang belum terjawab, tetapi JANGAN menjawabnya.
- Sentuhan romantis tidak dipajang: tanpa ciuman; pelukan sebaiknya tidak disebut (akun dipakai bersama konten keluarga).

[DATA]
Logline: ${k.logline}
Tagline: ${b.tagline || '-'}
Blurb pendek: ${b.blurb_pendek || '-'}
Tokoh utama: ${tokoh || '-'}
Pembaca sasaran: ${p.setelan.pembaca_sasaran}
Tempat membaca: ${baca}. Dashboard menambahkan tautan dan ajakan sendiri; kamu cukup menulis ajakan umum.

[RINGKASAN BAB 1-${Bt}]
${ring}
${tanya.length ? `\n[PERTANYAAN YANG BOLEH DIAJUKAN, BUKAN DIJAWAB]\n${tanya.map((q) => `- ${q.teks}`).join('\n')}\n` : ''}
${NV.blokKonten(p)}

[ATURAN: DIPERIKSA MESIN]
- hook 6-15 kata: kalimat pembuka carousel dan reels yang membuat orang berhenti menggulir.
- carousel: 5-7 slide berurutan yang merangkum cerita dari awal sampai Bab ${Bt}. Tiap slide: judul 1-6 kata + isi 12-45 kata. Tulis seperti menceritakan ulang kepada teman, bukan sinopsis kaku.
- pertanyaan 6-20 kata, diakhiri tanda tanya: pertanyaan besar yang membuat orang ingin tahu kelanjutannya.
- kutipan: 0-2 kutipan dari Bab 1-${Bt}, masing-masing 8-35 kata, DISALIN PERSIS dari naskah (mesin memeriksa).
- story: 5-8 bingkai berurutan untuk sorotan Instagram, masing-masing 5-28 kata. Bingkai pertama memperkenalkan, bingkai terakhir berupa ajakan mulai membaca.
- reels.adegan: 5-8 adegan, total durasi (jumlah "detik") 20-30. Tiap adegan: detik (2-7), visual 5-25 kata (gambar/klip yang ditampilkan, tanpa wajah tokoh yang spesifik), teks_layar 2-10 kata, narasi 0-22 kata (boleh kosong). Total narasi maksimal sekitar 70 kata agar terbaca santai. Adegan pertama memakai hook; adegan terakhir mengajak mulai membaca.
- caption_feed 50-150 kata, hangat, suara ${dna.pen_name}, diakhiri ajakan membaca${NV.caraAjakan(p) === 'bio' ? ' lewat link di bio' : ''}.
- caption_reels 15-60 kata.
- tagar 3-5, format #KataTanpaSpasi, wajib #novelbylia.
- Sebut karya ini "novel", jangan "novela".
- DILARANG memakai tanda pisah panjang (—) atau en dash (–).

[NASKAH BAB 1-${Bt} (sumber kutipan dan detail)]
${naskah}

${NV.blokAturanJawaban()}

[FORMAT JAWABAN: WAJIB PERSIS]
===REKAP===
{"hook":"...","carousel":[{"judul":"...","isi":"..."}],"pertanyaan":"...?","kutipan":[{"bab":1,"teks":"..."}],"story":["...","..."],"reels":{"adegan":[{"detik":4,"visual":"...","teks_layar":"...","narasi":"..."}]},"caption_feed":"...","caption_reels":"...","tagar":["#novelbylia"]}
===SELESAI===${perbaikan || ''}`;
  };

  // ---------------------------------------------------------------- VALIDASI
  const RE_CIUM = /\b(?:cium|ciuman|berciuman|mencium|dicium|kecup|mengecup|kecupan|kiss\w*|bibir|lips)\b/i;
  const RE_PELUK = /\b(?:peluk|memeluk|pelukan|dipeluk|berpelukan|dekap\w*|mendekap|merangkul|hug\w*|embrac\w*)\b/i;
  T.teksSemua = (r) => [r.hook, r.pertanyaan, r.caption_feed, r.caption_reels, ...(r.carousel || []).flatMap((x) => (x ? [x.judul, x.isi] : [])), ...(r.story || []), ...((r.reels && r.reels.adegan) || []).flatMap((x) => (x ? [x.teks_layar, x.narasi, x.visual] : []))].filter((x) => typeof x === 'string');
  // abaikan: rangkaian yang sudah ada di bab-bab aman (untuk cek peristiwa bab sesudah batas)
  const gramBocor = (p, sumber, teks, abaikan) => {
    const henti = new Set(p.snap.bahasa.kata_henti || []); const tk = ' ' + NV.kata(NV.untukBanding(teks)).join(' ') + ' ';
    const kk = NV.kata(NV.untukBanding(sumber || '')); const ab = abaikan ? ' ' + NV.kata(NV.untukBanding(abaikan)).join(' ') + ' ' : '';
    for (let i = 0; i + 4 <= kk.length; i++) { const g = kk.slice(i, i + 4); if (g.filter((w) => !henti.has(w)).length < 2) continue; const gs = ' ' + g.join(' ') + ' '; if (tk.includes(gs) && !(ab && ab.includes(gs))) return g.join(' '); }
    return null;
  };
  T.validasi = (p, mentah) => {
    const u = NV.uraiJawaban(mentah, ['REKAP']); let isu = [...u.isu]; let r = null; const Bt = T.batas(p); const N = p.setelan.target_bab;
    if (!u.bagian.REKAP) return { hasil: null, isu };
    const j = NV.uraiJSON(u.bagian.REKAP.isi, 'REKAP'); isu = isu.concat(j.isu); r = j.nilai;
    if (!r || typeof r !== 'object') return { hasil: null, isu };
    const kut = (r.kutipan || []).map((x) => x && x.teks); const tg = r.tagar;
    r = NV.perbaikiObjek(r).nilai; NV.perbaikiPublik(r);
    (r.kutipan || []).forEach((x, i) => { if (x) x.teks = kut[i]; });
    if (Array.isArray(tg)) r.tagar = NV.rapikanTagar(p, tg.map(NV.gantiNovelaTagar));
    NV.cekSkema(r, T.skema(p), 'rekap', isu);
    // kutipan persis dari bab <= batas
    (r.kutipan || []).forEach((x, i) => { if (!x || typeof x.teks !== 'string' || !Number.isInteger(x.bab)) return; const b = p.bab[x.bab - 1]; if (!(b && b.final && NV.untukBanding(b.final.naskah).includes(NV.untukBanding(x.teks)))) isu.push(NV.isu('GAGAL', 'kutipan_palsu', `kutipan[${i}]: tidak ditemukan persis di Bab ${x.bab}.`, x.teks)); });
    // durasi reels
    const ad = (r.reels && Array.isArray(r.reels.adegan)) ? r.reels.adegan.filter(Boolean) : [];
    const dt = ad.reduce((s, x) => s + (Number.isInteger(x.detik) ? x.detik : 0), 0);
    if (ad.length && (dt < 20 || dt > 30)) isu.push(NV.isu('GAGAL', 'durasi', `Total durasi reels ${dt} detik; harus 20-30 detik.`));
    const kn = ad.reduce((s, x) => s + NV.jumlahKata(x.narasi || ''), 0); if (kn > 75) isu.push(NV.isu('PERINGATAN', 'narasi', `Total narasi reels ${kn} kata; lebih dari sekitar 70 kata akan terasa terburu-buru untuk ${dt} detik.`));
    ad.forEach((x, i) => { if (Number.isInteger(x.detik) && NV.jumlahKata(x.narasi || '') > x.detik * 3.2) isu.push(NV.isu('PERINGATAN', 'narasi', `Adegan ${i + 1}: narasi ${NV.jumlahKata(x.narasi)} kata untuk ${x.detik} detik; terlalu padat.`)); });
    if (typeof r.pertanyaan === 'string' && !/\?\s*$/.test(r.pertanyaan.trim())) isu.push(NV.isu('PERINGATAN', 'pertanyaan', 'pertanyaan sebaiknya diakhiri tanda tanya.'));
    const semua = T.teksSemua(r).join('\n');
    // bocoran: twist/akhir/punchline (GAGAL), ringkasan bab sesudah batas (2 bab terakhir GAGAL, lainnya PERINGATAN), nama yang baru muncul sesudah batas (PERINGATAN)
    const k = p.konsep.final;
    [['twist', k.twist], ['akhir cerita', k.akhir], ['punchline akhir', k.punchline_akhir]].forEach(([lbl, x]) => { const g = gramBocor(p, x, semua); if (g) isu.push(NV.isu('GAGAL', 'spoiler', `Materi membocorkan ${lbl}: "${g}".`)); });
    const aman = Array.from({ length: Bt }, (_, i) => T.ringkasanBab(p, i + 1)).join('\n'); for (let n = Bt + 1; n <= N; n++) { const g = gramBocor(p, T.ringkasanBab(p, n), semua, aman); if (g) isu.push(NV.isu(n >= N - 1 ? 'GAGAL' : 'PERINGATAN', 'spoiler', `Materi memuat peristiwa Bab ${n} (sesudah batas Bab ${Bt}): "${g}".`)); }
    if (B && B.cekBocoran) { const boc = B.cekBocoran(p, semua, Bt); if (boc.length) isu.push(NV.isu('PERINGATAN', 'bocoran', `Menyebut nama/istilah yang baru muncul sesudah Bab ${Bt}: ${boc.join(', ')}. Pastikan bukan bocoran.`)); }
    // akun bersama: ciuman tidak dipajang, pelukan sebaiknya tidak
    T.teksSemua(r).concat((r.kutipan || []).map((x) => x && x.teks).filter(Boolean)).forEach((x) => { const t = NV.untukBanding(x); if (RE_CIUM.test(t)) isu.push(NV.isu('GAGAL', 'promo_akun_bersama', 'Ciuman/sentuhan bibir tidak dipajang di promosi akun bersama.', NV.potong(x, 15))); else if (RE_PELUK.test(t)) isu.push(NV.isu('PERINGATAN', 'promo_akun_bersama', 'Pelukan sebaiknya tidak dipajang di promosi feed/reels.', NV.potong(x, 15))); });
    isu = isu.concat(NV.cekBatasKonten(semua, p.snap.dna, p.kiasan), NV.cekEjaan(semua, p.snap.bahasa));
    (p.snap.bahasa.ai_isme && p.snap.bahasa.ai_isme.dilarang || []).forEach((pola) => { try { if (new RegExp(`(?<![\\p{L}\\p{N}])(?:${pola})(?![\\p{L}\\p{N}])`, 'iu').test(semua)) isu.push(NV.isu('GAGAL', 'frasa_dilarang', `Frasa klise "${pola}" di materi promosi.`)); } catch (e) { /* lewati */ } });
    if (NV.caraAjakan(p) === 'bio') { const m = [r.caption_feed, r.caption_reels, ...(r.story || [])].filter((x) => typeof x === 'string').find((x) => NV.POLA_AJAKAN_DM.test(x)); if (m) isu.push(NV.isu('PERINGATAN', 'ajakan', 'Ajakan meminta komentar/DM, padahal cara ajakan "link di bio".', NV.potong(m, 15))); }
    return { hasil: Object.assign(r, { batas_bab: Bt }), isu };
  };

  NV.EKSTRA[KEY] = { label: 'Promosi novel tamat', syarat: T.syarat, prompt: T.prompt, validasi: T.validasi };

  // ---------------------------------------------------------------- MATERI SIAP UNGGAH
  T.barisBaca = (p) => {
    const G = NV.babGratis(p); const kk = T.urlKK(p); const gpb = T.urlGPB(p); const out = [];
    out.push({ platform: 'KaryaKarsa', teks: `Baca per bab di KaryaKarsa, Bab 1-${G} gratis`, url: kk });
    if (gpb) out.push({ platform: 'Google Play Books', teks: 'Edisi lengkap di Google Play Books', url: gpb });
    return out;
  };
  T.teksBaca = (p, denganUrl) => T.barisBaca(p).map((x) => `${x.teks}${denganUrl && x.url ? ': ' + rapiUrl(x.url) : ''}`).join('\n');
  T.final = (p) => { const r = NV.salin(p[KEY].final); NV.perbaikiPublik(r); return r; };
  T.gambar = async (p) => {
    const r = T.final(p); const L = E.label(p); const judul = E.judulTampil(p); const out = []; const W = 1080, Hf = 1350, Hs = 1920;
    const tambah = (nama, c) => out.push({ nama, kanvas: c });
    const label = `${judul} · ${L.tamat}`; const n = (i) => String(i).padStart(2, '0'); let i = 1;
    const baca = T.barisBaca(p).map((x) => x.teks).join(' · '); const handle = E.subteksAjakan(p);
    tambah(`carousel/${n(i++)}-hook.png`, await E.kartuTeks(p, W, Hf, { label, teks: r.hook, judulGaya: true, miring: false, ukuran: 0.075, petunjuk: L.geser }));
    for (const [j, s] of (r.carousel || []).entries()) tambah(`carousel/${n(i++)}-cerita-${j + 1}.png`, await E.kartuTeks(p, W, Hf, { label: s.judul, teks: s.isi, ukuran: 0.05, petunjuk: L.geser, kaki: `${judul} · ${j + 1}/${r.carousel.length}` }));
    for (const q of r.kutipan || []) tambah(`carousel/${n(i++)}-kutipan-bab-${q.bab}.png`, await E.kartuTeks(p, W, Hf, { label: `${L.bab} ${q.bab}`, teks: NV.rapikanKutip(q.teks, p.snap.bahasa.id), kutip: true, petunjuk: L.geser }));
    tambah(`carousel/${n(i++)}-pertanyaan.png`, await E.kartuTeks(p, W, Hf, { label: 'Lalu…', teks: r.pertanyaan, judulGaya: true, miring: false, ukuran: 0.066, petunjuk: L.geser }));
    tambah(`carousel/${n(i++)}-baca.png`, await E.kartuTeks(p, W, Hf, { label: `${L.tamat} · ${p.setelan.target_bab} ${L.bab.toLowerCase()}`, teks: baca, ukuran: 0.042, miring: false, sampulMini: true, sampulBesar: true, subteks: handle }));
    // story untuk sorotan
    let s = 1;
    tambah(`story/${n(s++)}-sampul.png`, await E.kartuTeks(p, W, Hs, { label, teks: r.hook, ukuran: 0.06, sampulMini: true, sampulBesar: true }));
    for (const t of r.story || []) tambah(`story/${n(s++)}-cerita.png`, await E.kartuTeks(p, W, Hs, { label: judul, teks: t, ukuran: 0.058, kaki: `${p.snap.dna.pen_name} · ${p.snap.dna.handle}` }));
    tambah(`story/${n(s++)}-baca.png`, await E.kartuTeks(p, W, Hs, { label: 'Mulai baca dari Bab 1', teks: T.barisBaca(p).map((x) => x.teks).join('\n'), ukuran: 0.05, miring: false, sampulMini: true, petunjuk: 'Tempel stiker tautan di sini' }));
    tambah('story/sampul-sorotan-1080x1920.png', await T.sampulSorotan(p));
    // reels: sampul + kartu teks layar per adegan
    tambah('reels/00-sampul-reels.png', await E.kartuTeks(p, W, Hs, { label, teks: r.hook, judulGaya: true, miring: false, ukuran: 0.07, sampulMini: true, sampulBesar: true }));
    for (const [j, a] of ((r.reels && r.reels.adegan) || []).entries()) tambah(`reels/${n(j + 1)}-teks-layar.png`, await E.kartuTeks(p, W, Hs, { teks: a.teks_layar, judulGaya: true, miring: false, ukuran: 0.08, kaki: judul }));
    return out;
  };
  // Sampul sorotan: lingkaran di tengah (Instagram memotong sorotan menjadi lingkaran)
  T.sampulSorotan = async (p) => {
    const W = 1080, H = 1920; const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
    const pal = E.palet(p); const wb = E.warnaBelakang(p); const fJ = E.fontJudul(p);
    try { await document.fonts.load(`64px "${fJ}"`); } catch (e) { /* fallback */ }
    ctx.fillStyle = wb.latar; ctx.fillRect(0, 0, W, H);
    const r = W * 0.36; ctx.fillStyle = pal[1]; ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = wb.teks; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke();
    const nama = T.namaSorotan(p); ctx.fillStyle = wb.teks; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let u = 150; ctx.font = `${u}px "${fJ}", Georgia, serif`; while (ctx.measureText(nama).width > r * 1.6 && u > 50) { u -= 6; ctx.font = `${u}px "${fJ}", Georgia, serif`; }
    ctx.fillText(nama, W / 2, H / 2);
    return c;
  };
  T.teks = (p) => {
    const r = T.final(p); const tag = (r.tagar || []).join(' '); const judul = E.judulTampil(p); const ad = (r.reels && r.reels.adegan) || [];
    let t0 = 0; const lini = ad.map((a, i) => { const a0 = t0; t0 += a.detik; return `${i + 1}. [${a0}-${t0} dtk]\n   Visual: ${a.visual}\n   Teks layar: ${a.teks_layar}\n   Narasi: ${a.narasi || '(tanpa narasi)'}`; });
    return [`PROMOSI NOVEL TAMAT: ${judul} (${p.snap.dna.pen_name})`, `Rangkuman sampai Bab ${r.batas_bab} dari ${p.setelan.target_bab}; akhir cerita tidak dibuka.`, '',
      '=== CAPTION FEED (carousel) ===', r.caption_feed, '', T.teksBaca(p, false), E.subteksAjakan(p), '', tag, '',
      '=== CAPTION REELS ===', r.caption_reels, '', T.teksBaca(p, false), E.subteksAjakan(p), '', tag, '',
      `=== NASKAH REELS (${t0} detik) ===`, ...lini, '',
      '=== STORY UNTUK SOROTAN ===', '1. Sampul novel', ...(r.story || []).map((x, i) => `${i + 2}. ${x}`), `${(r.story || []).length + 2}. Di mana membaca (tempel stiker tautan)`, '',
      '=== TAUTAN UNTUK STIKER STORY & BIO ===', ...T.barisBaca(p).map((x) => `${x.platform}: ${x.url || '(belum diisi di dashboard)'}`)].join('\n');
  };
  T.bacaDulu = (p) => {
    const r = T.final(p); const nm = T.namaSorotan(p);
    return [`PROMOSI NOVEL TAMAT: ${E.judulTampil(p)}`, '',
      '1. FEED: unggah gambar di folder carousel sesuai urutan nomor, lalu salin "CAPTION FEED" dari teks-promosi-tamat.txt.',
      `2. STORY + SOROTAN: unggah gambar di folder story satu per satu. Pada bingkai terakhir, tempel stiker tautan ke ${T.urlGPB(p) ? 'KaryaKarsa atau Google Play Books' : 'KaryaKarsa'}. Setelah semua tayang, buat Sorotan baru bernama "${nm}", pilih semua story ini, dan pakai sampul-sorotan-1080x1920.png sebagai sampul (posisikan lingkaran di tengah).`,
      `3. REELS (${((r.reels && r.reels.adegan) || []).reduce((s, x) => s + x.detik, 0)} detik): ikuti "NASKAH REELS". Kartu teks layar per adegan ada di folder reels (bisa dipakai sebagai latar atau ditumpuk di atas klip). 00-sampul-reels.png untuk sampul reels.`,
      '4. Bila tautan Google Play Books baru tersedia nanti, isi di tab Promosi lalu unduh ulang paket ini; materi teks tidak perlu diulang.'].join('\n') + '\n';
  };
  T.zip = async (p) => {
    const zip = new root.JSZip(); const g = await T.gambar(p);
    for (const x of g) zip.file(x.nama, await E.kanvasKeBlob(x.kanvas, 'image/png'));
    zip.file('teks-promosi-tamat.txt', T.teks(p) + '\n'); zip.file('BACA-DULU.txt', T.bacaDulu(p));
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  };

  // ---------------------------------------------------------------- BAB GRATIS
  // Pemeriksaan bab gratis terakhir (hanya saran, tidak menolak): untuk novel yang jumlah bab gratisnya diubah setelah ditulis
  T.cekBabGratisTerakhir = (p) => {
    const G = NV.babGratis(p); const N = p.setelan.target_bab; const isu = []; const b = p.bab[G - 1];
    if (G >= N) { isu.push(NV.isu('PERINGATAN', 'bab_gratis', `Bab gratis (${G}) sama dengan atau melebihi jumlah bab (${N}); tidak ada bab berbayar.`)); return isu; }
    if (p.kerangka && p.kerangka.final && Array.isArray(p.kerangka.final.bab) && p.kerangka.final.bab.some((x) => Array.isArray(x.pertanyaan_dibuka))) {
      const terbuka = T.pertanyaanTerbuka(p, G);
      if (!terbuka.length) isu.push(NV.isu('PERINGATAN', 'penasaran', `Menurut kerangka, semua pertanyaan yang dibuka sampai Bab ${G} sudah terjawab di Bab ${G}. Pembaca tidak punya alasan kuat membeli Bab ${G + 1}.`));
    }
    if (!(b && b.final)) return isu;
    const par = NV.paragraf(b.final.naskah).filter((x) => !/^(\*\s*){3}$/.test(x.trim())); const akhir = par[par.length - 1] || '';
    if (NV.jumlahKata(akhir) > 70) isu.push(NV.isu('PERINGATAN', 'cliffhanger', `Paragraf terakhir Bab ${G} panjang (${NV.jumlahKata(akhir)} kata). Akhir bab gratis lebih kuat bila pendek dan menggantung.`, NV.potong(akhir, 25)));
    const rk = b.final.ringkasan || {}; if (rk.jenis_cliffhanger === 'penutup') isu.push(NV.isu('PERINGATAN', 'cliffhanger', `Bab ${G} ditandai berakhir tuntas ("penutup"), bukan menggantung.`));
    if (/\b(?:akhirnya|semuanya baik|lega|tenang kembali|tersenyum puas|tertidur)\b[^.!?]*[.!]\s*$/i.test(akhir)) isu.push(NV.isu('PERINGATAN', 'cliffhanger', `Kalimat terakhir Bab ${G} terdengar menenangkan/merangkum.`, NV.potong(akhir.split(/(?<=[.!?])\s+/).pop(), 20)));
    return isu;
  };
  // Paragraf penutup: maksimal `jumlah` paragraf terakhir, tidak melewati pemisah adegan terakhir
  T.paragrafAkhir = (p, n, jumlah) => { const b = p.bab[n - 1]; if (!(b && b.final)) return []; const par = NV.paragraf(b.final.naskah); const out = []; for (let i = par.length - 1; i >= 0 && out.length < jumlah; i--) { if (/^(\*\s*){3}$/.test(par[i].trim())) break; out.unshift(par[i]); } return out; };
  // Terapkan penutup baru ke bab gratis terakhir yang sudah terkunci (naskah lama disimpan untuk dibatalkan)
  T.terapkanPertajam = (p, teks) => {
    const G = NV.babGratis(p); const b = p.bab[G - 1]; if (!(b && b.final)) return { ok: false, pesan: `Bab ${G} belum terkunci.` };
    teks = NV.ambilBlokKode ? NV.ambilBlokKode(teks) : teks;
    const baru = NV.paragraf(NV.buangPagar ? NV.buangPagar(teks) : teks).map((x) => NV.perbaikiTanda(x).teks).filter((x) => !/^(\*\s*){3}$/.test(x.trim()));
    const isu = [];
    if (!baru.length) return { ok: false, pesan: 'Tempel paragraf pengganti dulu.' };
    const kata = baru.reduce((s, x) => s + NV.jumlahKata(x), 0); if (kata > 180) isu.push(NV.isu('GAGAL', 'panjang', `Penutup baru ${kata} kata; maksimal sekitar 150.`));
    if (baru.length > 5) isu.push(NV.isu('GAGAL', 'panjang', `Penutup baru ${baru.length} paragraf; maksimal 4.`));
    if (/^\s*\[|===/.test(teks)) isu.push(NV.isu('GAGAL', 'format', 'Tempel hanya paragraf cerita, tanpa judul atau penanda.'));
    isu.push(...NV.cekBatasKonten(baru.join('\n'), p.snap.dna, p.kiasan), ...NV.cekEjaan(baru.join('\n'), p.snap.bahasa));
    if (NV.adaGagal(isu)) return { ok: false, pesan: 'Penutup baru belum bisa dipakai.', isu };
    const lama = T.paragrafAkhir(p, G, 4); const par = NV.paragraf(b.final.naskah);
    const sisa = par.slice(0, par.length - lama.length);
    if (!b.final.naskah_sebelum_pertajam) b.final.naskah_sebelum_pertajam = b.final.naskah;
    b.final.naskah = NV.rapikanKutip(sisa.concat(baru).join('\n\n'), p.snap.bahasa.id);
    NV.catatLog(p, `Bab ${G}`, 'pertajam_penutup', `${lama.length} paragraf diganti ${baru.length} paragraf (${kata} kata)`);
    return { ok: true, pesan: `Penutup Bab ${G} diganti. Naskah lama tersimpan dan bisa dikembalikan.`, isu };
  };
  T.batalPertajam = (p) => { const G = NV.babGratis(p); const b = p.bab[G - 1]; if (!(b && b.final && b.final.naskah_sebelum_pertajam)) return false; b.final.naskah = b.final.naskah_sebelum_pertajam; delete b.final.naskah_sebelum_pertajam; NV.catatLog(p, `Bab ${G}`, 'batal_pertajam', ''); return true; };
  // Prompt dorongan: pertajam hanya paragraf penutup bab gratis terakhir (hasilnya disunting langsung di Bab G)
  T.promptPertajam = (p) => {
    const G = NV.babGratis(p); const akhir = T.paragrafAkhir(p, G, 4); const k = p.konsep.final; const tanya = T.pertanyaanTerbuka(p, G);
    return `${NV.kepala(p, 'PERTAJAM AKHIR BAB GRATIS', `Bab ${G}`)}

[TUGAS]
Bab ${G} adalah bab GRATIS TERAKHIR novel "${NV.judulBuku(p)}". Di akhir bab inilah pembaca memutuskan membeli Bab ${G + 1}. Tulis ulang HANYA paragraf penutup di bawah agar berhenti tepat pada belokan atau momen paling menegangkan/paling manis, tanpa rangkuman atau renungan.

[ATURAN]
- Jangan mengubah peristiwa, fakta, nama, atau urutan kejadian. Hanya cara menutupnya.
- Hasil 1-4 paragraf, total maksimal 150 kata. Paragraf terakhir pendek (maksimal 40 kata).
- Jangan menjawab pertanyaan yang belum terjawab: ${tanya.length ? tanya.map((q) => q.teks).join(' | ') : '(lihat naskah)'}.
- Jangan membocorkan: ${k.twist}
- Suara dan POV sama dengan naskah. DILARANG tanda pisah panjang (—) atau en dash (–).

[PARAGRAF PENUTUP SAAT INI]
${akhir.join('\n\n')}

[FORMAT JAWABAN]
Tulis hanya paragraf pengganti di dalam SATU blok kode (baris pertama tepat \`\`\`text, baris terakhir tepat \`\`\`) supaya bisa disalin dengan tombol salin di pojok kanan atas blok kode. Di dalam blok: teks polos tanpa markdown, dialog memakai tanda kutip ganda. Tanpa penjelasan di luar blok kode.`;
  };

  // ---------------------------------------------------------------- PAKET ADEGAN (Studio Animasi)
  // Format milik Studio Animasi: /mnt/project-files/shared/format-paket-adegan-novel.md ("paket-adegan-novel" versi 1).
  // Dashboard mengisi data yang sudah pasti (novel, batas aman, rahasia, bab, tautan); Gemini mengisi tampilan tokoh,
  // lokasi, adegan kunci, dan gaya visual dari naskah bab yang aman; mesin memeriksa bocoran dan kutipan.
  const KEY2 = 'adegan';
  T.idNovel = (p) => NV.judulBuku(p).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || p.id;
  T.tokohDalamBatas = (p, Bt) => {
    const k = p.konsep.final; const kr = p.kerangka.final && p.kerangka.final.bab; const hadir = new Set();
    (kr || []).slice(0, Bt).forEach((b) => (b.tokoh_hadir || []).forEach((id) => hadir.add(id)));
    return (k.tokoh || []).filter((t) => !kr || hadir.has(t.id) || ['protagonis', 'deuteragonis'].includes(t.peran));
  };
  T.rahasia = (p, Bt) => {
    const k = p.konsep.final; const out = [];
    if (k.twist) out.push(`Twist: ${k.twist}`); if (k.akhir) out.push(`Akhir cerita: ${k.akhir}`);
    (k.tokoh || []).forEach((t) => { if (t.rahasia) out.push(`Rahasia ${t.nama}: ${t.rahasia}`); });
    T.pertanyaanTerbuka(p, Bt).forEach((q) => out.push(`Jawaban dari: ${q.teks}`));
    return out;
  };
  T.skemaAdegan = (p) => {
    const Bt = T.batas(p);
    return { t: 'obj', props: {
      nada: { t: 'str', minK: 3, maxK: 12 },
      tokoh: { t: 'arr', min: 1, max: 10, item: { t: 'obj', props: { nama: { t: 'str', maxK: 4 }, tampilan: { t: 'str', minK: 10, maxK: 45 }, sifat: { t: 'str', minK: 3, maxK: 15 }, suara: { t: 'str', minK: 3, maxK: 15 } } } },
      lokasi: { t: 'arr', min: 2, max: 10, item: { t: 'obj', props: { id: { t: 'str', pola: '^[a-z][a-z0-9_]{2,30}$' }, nama: { t: 'str', minK: 1, maxK: 6 }, deskripsi: { t: 'str', minK: 10, maxK: 45 } } } },
      adegan: { t: 'arr', min: Math.min(3, Bt), max: Bt * 2, item: { t: 'obj', props: {
        bab: { t: 'int', min: 1, max: Bt }, judul: { t: 'str', minK: 2, maxK: 8 }, ringkasan: { t: 'str', minK: 20, maxK: 70 },
        latar: { t: 'str', pola: '^[a-z][a-z0-9_]{2,30}$' }, kondisi: { t: 'str', minK: 3, maxK: 15 }, tokoh: { t: 'arr', min: 1, max: 5, item: { t: 'str', maxK: 4 } },
        kutipan: { t: 'str', maxK: 45, kosongBoleh: true }, emosi: { t: 'str', minK: 1, maxK: 6 }, hook: { t: 'str', maxK: 15, kosongBoleh: true }, akhir_gantung: { t: 'str', maxK: 20, kosongBoleh: true } } } },
      visual: { t: 'obj', props: { gaya: { t: 'str', minK: 6, maxK: 30 }, palet: { t: 'str', minK: 3, maxK: 12 }, sampul: { t: 'str', minK: 6, maxK: 30 }, acuan: { t: 'str', minK: 6, maxK: 30 } } }
    } };
  };
  T.promptAdegan = (p, perbaikan) => {
    const k = p.konsep.final; const Bt = T.batas(p); const tokoh = T.tokohDalamBatas(p, Bt); const tanya = T.pertanyaanTerbuka(p, Bt);
    const ring = Array.from({ length: Bt }, (_, i) => `Bab ${i + 1} (${NV.judulBab(p, i + 1)}): ${T.ringkasanBab(p, i + 1)}`).join('\n');
    const naskah = Array.from({ length: Bt }, (_, i) => `--- BAB ${i + 1}: ${NV.judulBab(p, i + 1)} ---\n${p.bab[i].final.naskah}`).join('\n\n');
    return `${NV.kepala(p, 'PAKET ADEGAN UNTUK SHORTS', perbaikan ? 'PERBAIKAN' : '')}

[PERAN]
Kamu adalah penyunting adaptasi. Siapkan bahan untuk video pendek animasi (YouTube Shorts) dari novel "${NV.judulBuku(p)}" karya ${p.snap.dna.pen_name}. Video hanya boleh memakai Bab 1-${Bt} dan selalu berhenti sebelum akhir cerita. Kamu tidak membuat gambar; kamu menulis deskripsi yang akan dipakai untuk membuat gambar dan naskah video.

[BATAS: DIPERIKSA MESIN]
- Pakai HANYA peristiwa Bab 1-${Bt}. Jangan menyebut atau menyinggung apa pun sesudah Bab ${Bt}.
- DILARANG membocorkan twist, rahasia tokoh, jawaban misteri, dan akhir cerita.${tanya.length ? `\n- Pertanyaan ini belum terjawab sampai Bab ${Bt}; boleh dibuat penasaran, JANGAN dijawab: ${tanya.map((q) => q.teks).join(' | ')}` : ''}
- Tanpa konten seksual. Sentuhan romantis paling jauh sesuai naskah, ditulis lembut.

[DATA]
Logline: ${k.logline}
Latar: ${k.latar ? `${k.latar.tempat}, ${k.latar.waktu}. ${k.latar.deskripsi}` : '-'}${Array.isArray(k.nama_tempat) && k.nama_tempat.length ? `\nNama tempat (fiktif): ${k.nama_tempat.join(', ')}` : ''}
Tokoh yang boleh dipakai (nama PERSIS seperti ini):
${tokoh.map((t) => `- ${t.nama}: ${t.peran}, ${t.usia} tahun${t.deskripsi_fisik ? `, ${t.deskripsi_fisik}` : ''}`).join('\n')}

[RINGKASAN BAB 1-${Bt}]
${ring}

[ATURAN: DIPERIKSA MESIN]
- nada: 3-12 kata (mis. "hangat, melankolis, sesekali lucu").
- tokoh: untuk tokoh yang muncul di adegan. nama PERSIS dari daftar; tampilan 10-45 kata (ciri fisik tetap dan pakaian khas, dari naskah; bila naskah tidak menyebut, tentukan yang wajar dan konsisten dengan usia dan pekerjaan); sifat 3-15 kata; suara 3-15 kata (saran gaya suara, mis. "perempuan muda, lembut, sedikit sarkas").
- lokasi: 2-10 tempat yang dipakai adegan. id huruf kecil + garis bawah (mis. kamar_kos_laras); nama 1-6 kata; deskripsi 10-45 kata (bentuk ruang, benda tetap, warna) agar setiap gambar konsisten. Pakai nama tempat fiktif dari naskah, bukan tempat nyata.
- adegan: adegan kunci yang paling kuat untuk video, urut cerita, 1-2 per bab, total ${Math.min(3, Bt)}-${Bt * 2}. Tiap adegan: bab (1-${Bt}); judul 2-8 kata; ringkasan 20-70 kata (apa yang terjadi); latar = id lokasi; kondisi 3-15 kata (waktu, cuaca, cahaya); tokoh = daftar nama; kutipan 0-45 kata DISALIN PERSIS dari bab itu (mesin memeriksa; boleh kosong ""); emosi 1-6 kata; hook 0-15 kata (kalimat pembuka yang bikin penasaran); akhir_gantung 0-20 kata (momen untuk berhenti).
- visual: gaya 6-30 kata (gaya ilustrasi yang cocok dengan suasana novel), palet 3-12 kata, sampul 6-30 kata (catatan sampul seri: warna, tokoh, suasana), acuan 6-30 kata (gambar acuan tokoh yang perlu dibuat).
- Sebut karya ini "novel", jangan "novela". DILARANG tanda pisah panjang (—) atau en dash (–).

[NASKAH BAB 1-${Bt}]
${naskah}

${NV.blokAturanJawaban()}

[FORMAT JAWABAN: WAJIB PERSIS]
===ADEGAN===
{"nada":"...","tokoh":[{"nama":"...","tampilan":"...","sifat":"...","suara":"..."}],"lokasi":[{"id":"...","nama":"...","deskripsi":"..."}],"adegan":[{"bab":1,"judul":"...","ringkasan":"...","latar":"...","kondisi":"...","tokoh":["..."],"kutipan":"...","emosi":"...","hook":"...","akhir_gantung":"..."}],"visual":{"gaya":"...","palet":"...","sampul":"...","acuan":"..."}}
===SELESAI===${perbaikan || ''}`;
  };
  T.validasiAdegan = (p, mentah) => {
    const u = NV.uraiJawaban(mentah, ['ADEGAN']); let isu = [...u.isu]; const Bt = T.batas(p); const N = p.setelan.target_bab;
    if (!u.bagian.ADEGAN) return { hasil: null, isu };
    const j = NV.uraiJSON(u.bagian.ADEGAN.isi, 'ADEGAN'); isu = isu.concat(j.isu); let r = j.nilai;
    if (!r || typeof r !== 'object') return { hasil: null, isu };
    const kut = Array.isArray(r.adegan) ? r.adegan.map((x) => x && x.kutipan) : [];
    r = NV.perbaikiObjek(r).nilai; NV.perbaikiPublik(r);
    if (Array.isArray(r.adegan)) r.adegan.forEach((x, i) => { if (x) x.kutipan = kut[i]; });
    NV.cekSkema(r, T.skemaAdegan(p), 'adegan', isu);
    const namaKonsep = new Set((p.konsep.final.tokoh || []).map((t) => t.nama));
    const namaTokoh = new Set((r.tokoh || []).filter(Boolean).map((t) => t.nama));
    const idLokasi = new Set((r.lokasi || []).filter(Boolean).map((l) => l.id));
    (r.tokoh || []).forEach((t, i) => { if (t && typeof t.nama === 'string' && !namaKonsep.has(t.nama)) isu.push(NV.isu('PERINGATAN', 'tokoh', `tokoh[${i}] "${t.nama}" tidak ada di konsep; dipakai sebagai tokoh pendukung.`)); });
    if (new Set((r.lokasi || []).filter(Boolean).map((l) => l.id)).size !== (r.lokasi || []).filter(Boolean).length) isu.push(NV.isu('GAGAL', 'lokasi', 'Ada id lokasi ganda.'));
    const babAda = new Set();
    (r.adegan || []).forEach((a, i) => {
      if (!a) return; babAda.add(a.bab);
      if (typeof a.latar === 'string' && !idLokasi.has(a.latar)) isu.push(NV.isu('GAGAL', 'lokasi', `adegan[${i}]: latar "${a.latar}" tidak ada di daftar lokasi.`));
      (Array.isArray(a.tokoh) ? a.tokoh : []).forEach((n) => { if (!namaTokoh.has(n)) isu.push(NV.isu('GAGAL', 'tokoh', `adegan[${i}]: tokoh "${n}" tidak ada di daftar tokoh.`)); });
      if (typeof a.kutipan === 'string' && a.kutipan.trim() && Number.isInteger(a.bab)) { const b = p.bab[a.bab - 1]; if (!(b && b.final && NV.untukBanding(b.final.naskah).includes(NV.untukBanding(a.kutipan)))) isu.push(NV.isu('GAGAL', 'kutipan_palsu', `adegan[${i}]: kutipan tidak ditemukan persis di Bab ${a.bab}.`, a.kutipan)); }
      if (i > 0 && r.adegan[i - 1] && Number.isInteger(a.bab) && a.bab < r.adegan[i - 1].bab) isu.push(NV.isu('PERINGATAN', 'urutan', `adegan[${i}] tidak urut bab.`));
    });
    for (let n = 1; n <= Bt; n++) if (!babAda.has(n)) isu.push(NV.isu('PERINGATAN', 'cakupan', `Belum ada adegan dari Bab ${n}.`));
    const teks = [r.nada, ...(r.lokasi || []).filter(Boolean).flatMap((l) => [l.nama, l.deskripsi]), ...(r.adegan || []).filter(Boolean).flatMap((a) => [a.judul, a.ringkasan, a.kondisi, a.kutipan, a.emosi, a.hook, a.akhir_gantung]), ...(r.tokoh || []).filter(Boolean).flatMap((t) => [t.tampilan, t.sifat])].filter((x) => typeof x === 'string').join('\n');
    const k = p.konsep.final;
    [['twist', k.twist], ['akhir cerita', k.akhir], ['punchline akhir', k.punchline_akhir], ...(k.tokoh || []).map((t) => [`rahasia ${t.nama}`, t.rahasia])].forEach(([lbl, x]) => { const g = gramBocor(p, x, teks); if (g) isu.push(NV.isu('GAGAL', 'spoiler', `Paket membocorkan ${lbl}: "${g}".`)); });
    const aman = Array.from({ length: Bt }, (_, i) => T.ringkasanBab(p, i + 1)).join('\n'); for (let n = Bt + 1; n <= N; n++) { const g = gramBocor(p, T.ringkasanBab(p, n), teks, aman); if (g) isu.push(NV.isu(n >= N - 1 ? 'GAGAL' : 'PERINGATAN', 'spoiler', `Paket memuat peristiwa Bab ${n} (sesudah batas Bab ${Bt}): "${g}".`)); }
    if (B && B.cekBocoran) { const boc = B.cekBocoran(p, teks, Bt); if (boc.length) isu.push(NV.isu('PERINGATAN', 'bocoran', `Menyebut nama/istilah yang baru muncul sesudah Bab ${Bt}: ${boc.join(', ')}.`)); }
    isu = isu.concat(NV.cekBatasKonten(teks, p.snap.dna, p.kiasan));
    return { hasil: Object.assign(r, { batas_bab: Bt }), isu };
  };
  T.syaratAdegan = (p) => T.syarat(p);
  NV.EKSTRA[KEY2] = { label: 'Paket adegan Shorts', syarat: T.syaratAdegan, prompt: T.promptAdegan, validasi: T.validasiAdegan };

  const idTokoh = (nama, pakai) => { let b = NV.slug(nama).replace(/^[^a-z]+/, '') || 'tokoh'; let id = b; let i = 2; while (pakai.has(id)) id = `${b}_${i++}`; pakai.add(id); return id; };
  const kalimat = (t, maks) => { const k = NV.norm(t || '').split(/(?<=[.!?])\s+/).filter(Boolean); return k.slice(0, maks).join(' '); };
  T.paketAdegan = (p, waktu) => {
    const r = NV.salin(p[KEY2].final); NV.perbaikiPublik(r); const k = p.konsep.final; const Bt = r.batas_bab; const G = NV.babGratis(p); const N = p.setelan.target_bab;
    const pakai = new Set(); const idNama = {};
    const tokoh = (r.tokoh || []).map((t) => { const kt = (k.tokoh || []).find((x) => x.nama === t.nama); const id = kt && /^[a-z][a-z0-9_]*$/.test(kt.id) && !pakai.has(kt.id) ? (pakai.add(kt.id), kt.id) : idTokoh(t.nama, pakai); idNama[t.nama] = id; return { id, nama: t.nama, peran: kt ? ({ protagonis: 'tokoh utama', deuteragonis: 'tokoh utama kedua', antagonis: 'antagonis' }[kt.peran] || kt.peran) : 'pendukung', umur: kt && kt.usia ? `${kt.usia} tahun` : '', tampilan: t.tampilan, sifat: t.sifat, suara: t.suara }; });
    const pov = NV.pov(p); const prot = (k.tokoh || []).find((t) => t.peran === 'protagonis');
    const st = NV.sentuhan(p); const genre = [p.snap.genre_utama, p.snap.genre_sekunder].filter(Boolean).map((g) => String(g.nama || g.id).toLowerCase());
    const b = p.blurb.final || {}; const rl = p.rilis || {};
    const perBab = {}; const adegan = (r.adegan || []).map((a) => { perBab[a.bab] = (perBab[a.bab] || 0) + 1; const o = { id: `b${String(a.bab).padStart(2, '0')}-a${perBab[a.bab]}`, bab: a.bab, judul: a.judul, ringkasan: a.ringkasan, latar: a.latar, kondisi: a.kondisi, tokoh: (a.tokoh || []).map((n) => idNama[n]).filter(Boolean), emosi: a.emosi, aman: true }; if (a.kutipan && a.kutipan.trim()) o.kutipan = NV.rapikanKutip(a.kutipan, p.snap.bahasa.id); if (a.hook && a.hook.trim()) o.hook = a.hook; if (a.akhir_gantung && a.akhir_gantung.trim()) o.akhir_gantung = a.akhir_gantung; return o; });
    const lain = []; if (rl.tautan_lengkap) lain.push({ nama: 'Edisi lengkap', url: rl.tautan_lengkap });
    return {
      format: 'paket-adegan-novel', versi: 1, dibuat: waktu || new Date().toISOString(), sumber: 'Novela Studio',
      novel: {
        id: T.idNovel(p), judul: NV.judulBuku(p), penulis: p.snap.dna.pen_name,
        sinopsis: E && E.publik ? E.publik(b.blurb_pendek || k.logline) : NV.gantiNovela(b.blurb_pendek || k.logline),
        genre, tingkat: st && st.id === 'manis' ? 'manis' : 'aman_keluarga', status: T.tamat(p) ? 'tamat' : 'berjalan', jumlah_bab: N,
        sudut_pandang: pov === 'orang_pertama' && prot ? `orang pertama (${prot.nama})` : 'orang ketiga', nada: r.nada,
        narator_saran: pov === 'orang_pertama' && prot ? (idNama[prot.nama] || '') : '',
        tautan: { karyakarsa: T.urlKK(p), google_play_books: T.urlGPB(p), lainnya: lain }
      },
      batas_aman: { bab_dari: 1, bab_sampai: Bt, catatan: `Berhenti di akhir Bab ${Bt} dari ${N}. ${kalimat(T.ringkasanBab(p, Bt), 1)}`.trim(), rahasia: T.rahasia(p, Bt) },
      bab: Array.from({ length: Bt }, (_, i) => ({ no: i + 1, judul: NV.gantiNovela(NV.judulBab(p, i + 1)), ringkasan: NV.gantiNovela(kalimat((p.bab[i].final.ringkasan || {}).ringkasan || T.ringkasanBab(p, i + 1), 3)), gratis: i + 1 <= G })),
      tokoh, lokasi: (r.lokasi || []).map((l) => ({ id: l.id, nama: l.nama, deskripsi: l.deskripsi })), adegan,
      visual: Object.assign({}, r.visual)
    };
  };
  T.namaBerkasAdegan = (p) => `paket-adegan_${T.idNovel(p)}.json`;

  root.NVTamat = T;
  if (typeof module !== 'undefined') module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
