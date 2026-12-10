/* Uji modul Brief Ruang Analis (node tests/test_brief.js) */
'use strict';
const assert = require('assert');
const PAKET = require('../js/packs.js');
const NV = require('../js/core.js');
global.NV = NV;
const B = require('../js/brief.js');
const { setelan, konsep, kerangka, ringkasanBab, N } = require('./fixtures.js');

let lulus = 0; const uji = (nama, fn) => { try { fn(); lulus++; console.log('  ✓', nama); } catch (e) { console.log('  ✗', nama, '\n    ', e.message); process.exitCode = 1; } };
const kodeGagal = (isu) => isu.filter((x) => x.tingkat === 'GAGAL').map((x) => x.kode);

// Novel sintetis yang sudah siap; tokoh "Dimas" baru muncul di Bab 5
const naskah = (n) => [
  `“Kenapa map cokelat itu ada di lemari ibu, padahal ibu bilang sudah membuangnya?” tanya Rina pelan pada Bagas di teras rumah bab ${n}.`,
  'Rina menghitung ulang tabungan di buku kecilnya sambil menunggu hujan reda di depan warung.',
  n === 2 ? 'Bagas memeluk Rina sebentar di bawah lampu teras yang berkedip pelan sekali malam itu.' : 'Bagas menatap Rina lama, lalu buru-buru mengalihkan pandangan ke pagar yang catnya mengelupas.',
  n === 3 ? 'Di bawah lampu teras, Bagas mencium Rina sebentar, lalu mereka sama-sama tertawa canggung.' : 'Rina menyimpan kuitansi itu di dalam dompet dan memutuskan untuk tidak bertanya lagi malam ini.',
  n >= 5 ? 'Di ujung gang, Rina bertemu lagi dengan Dimas yang membawa amplop bertuliskan nama ayahnya.' : 'Rina menutup pintu dan mendengar langkah seseorang berhenti tepat di depan pagar rumahnya.',
  'Siapa yang sebenarnya menyimpan kunci motor almarhum ayah selama ini, dan kenapa baru sekarang muncul?'
].join('\n\n');
const novel = () => {
  const p = NV.buatProyek(setelan, PAKET).proyek; p.konsep.final = konsep; p.konsep.status = 'terkunci'; p.kerangka.final = kerangka; p.kerangka.status = 'terkunci';
  NV.pastikanBab(p).forEach((b) => { b.status = 'terkunci'; b.final = { naskah: naskah(b.no), ringkasan: ringkasanBab(b.no, naskah(b.no)) }; });
  p.blurb.status = 'terkunci'; p.blurb.final = { tagline: 'Rumah itu menyimpan utang', blurb_pendek: 'x', blurb_panjang: 'x', kata_kunci: [] };
  p.statistik = [{ no: 1, pembaca: 54 }, { no: 2, pembaca: 18 }, { no: 3, pembaca: 4 }];
  return p;
};
const judul = konsep.judul;
const brief = (ubah) => {
  const k = Object.assign({ ID: '003', SEGMEN: 'novel', PERAN: 'jembatan', SISI: 'kos', NOVEL: `${judul} | KaryaKarsa | https://karyakarsa.com/bylia/uji`, NOVEL_ID: 'UJI', STATUS_NOVEL: 'tayang', BAB_SUMBER: '1-3', BATAS_BAB: '3', FORMAT: 'threads; carousel; story', KATA_KUNCI: 'UJI', CARA_AJAKAN: 'dm' }, ubah || {});
  const ep = k.EPISODE || ['1 | 2026-12-11 | Map cokelat itu seharusnya sudah dibuang. | Rina menemukan rahasia ibu. | threads', '2 | 2026-12-12 | Siapa yang berhenti di depan pagar? | Teka-teki rumah tua. | -'];
  return ['===BRIEF-INTEL v1.2===', `ID: ${k.ID}`, 'TANGGAL: 2026-12-10', `SEGMEN: ${k.SEGMEN}`, `PERAN: ${k.PERAN}`, `SISI: ${k.SISI}`, 'KAMPANYE: Uji', 'TUJUAN: Menguji modul brief', 'PRODUK: -', 'TAMPILKAN: -',
    `NOVEL: ${k.NOVEL}`, `NOVEL_ID: ${k.NOVEL_ID}`, `STATUS_NOVEL: ${k.STATUS_NOVEL}`, `BAB_SUMBER: ${k.BAB_SUMBER}`, `BATAS_BAB: ${k.BATAS_BAB}`, 'POLA: P-01 Hook pertanyaan', `FORMAT: ${k.FORMAT}`,
    ...ep.map((x) => `EPISODE: ${x}`), 'CTA: Baca tiga bab pertamanya gratis.', `KATA_KUNCI: ${k.KATA_KUNCI}`, `CARA_AJAKAN: ${k.CARA_AJAKAN}`, 'JAM: 19.00-21.00', 'UKUR: komentar kata kunci; simpan', 'HINDARI: spoiler setelah bab 3', 'SUMBER_TRAILER: -', '===AKHIR-BRIEF==='].join('\n');
};

console.log('Urai & validasi brief');
uji('brief v1.2 terurai lengkap', () => { const u = B.uraiBrief(brief()); assert.deepStrictEqual(u.isu, []); const b = u.brief; assert.strictEqual(b.id, '003'); assert.deepStrictEqual(b.bab_sumber, [1, 3]); assert.strictEqual(b.batas_bab, 3); assert.deepStrictEqual(b.format, ['threads', 'carousel', 'story']); assert.strictEqual(b.episode.length, 2); assert.strictEqual(b.episode[1].format, ''); assert.strictEqual(b.novel.tautan, 'https://karyakarsa.com/bylia/uji'); });
uji('brief sah diterima dan novel dicocokkan', () => { const p = novel(); const v = B.validasi(B.uraiBrief(brief()).brief, [p], []); assert.deepStrictEqual(kodeGagal(v.isu), [], JSON.stringify(v.isu)); assert.strictEqual(v.proyek, p); });
uji('CARA_AJAKAN bawaan dm bila ada kata kunci', () => { const t = brief().replace(/CARA_AJAKAN: dm\n/, ''); assert.strictEqual(B.uraiBrief(t).brief.cara_ajakan, 'dm'); });
uji('segmen bukan novel & brief akhiran B ditolak', () => { const p = novel(); assert.ok(kodeGagal(B.validasi(B.uraiBrief(brief({ SEGMEN: 'komik' })).brief, [p], []).isu).includes('segmen')); assert.ok(kodeGagal(B.validasi(B.uraiBrief(brief({ ID: '005B' })).brief, [p], []).isu).includes('segmen')); });
uji('"|" di dalam teks episode ditolak', () => { const p = novel(); const v = B.validasi(B.uraiBrief(brief({ EPISODE: ['1 | 2026-12-11 | Hook | dengan pipa | isi | threads'] })).brief, [p], []); assert.ok(kodeGagal(v.isu).includes('episode')); });
uji('BAB_SUMBER melewati BATAS_BAB ditolak', () => { const p = novel(); assert.ok(kodeGagal(B.validasi(B.uraiBrief(brief({ BAB_SUMBER: '1-4' })).brief, [p], []).isu).includes('batas_bab')); });
uji('novel belum siap ditolak', () => { const p = novel(); p.blurb.status = 'belum'; assert.ok(kodeGagal(B.validasi(B.uraiBrief(brief()).brief, [p], []).isu).includes('novel')); });
uji('ID ganda ditolak; revisi -r2 diterima', () => { const p = novel(); const b = B.uraiBrief(brief()).brief; const r = [B.rekam(b, p)]; assert.ok(kodeGagal(B.validasi(b, [p], r).isu).includes('id')); assert.deepStrictEqual(kodeGagal(B.validasi(B.uraiBrief(brief({ ID: '003-r2' })).brief, [p], r).isu), []); });
uji('jualan tanpa tautan ditolak; status siap tanpa tautan boleh untuk jembatan', () => { const p = novel(); assert.ok(kodeGagal(B.validasi(B.uraiBrief(brief({ PERAN: 'jualan', NOVEL: `${judul} | KaryaKarsa | -`, STATUS_NOVEL: 'siap' })).brief, [p], []).isu).includes('tautan')); assert.deepStrictEqual(kodeGagal(B.validasi(B.uraiBrief(brief({ NOVEL: `${judul} | KaryaKarsa | -`, STATUS_NOVEL: 'siap' })).brief, [p], []).isu), []); });
uji('novel dicocokkan lewat NOVEL_ID tersimpan walau judul beda ejaan', () => { const p = novel(); p.novel_id = 'UJI'; const v = B.validasi(B.uraiBrief(brief({ NOVEL: 'Judul Lain | KaryaKarsa | https://x.id' })).brief, [p], []); assert.strictEqual(v.proyek, p); });
uji('pola POLA-INTEL terurai', () => { const pl = B.uraiPola('===POLA-INTEL v1===\nKODE: P-02\nNAMA: Komik sebagai trailer\nBERLAKU: komik; novel\nATURAN: Komik membuka konflik.\nCONTOH: -\n===AKHIR-POLA==='); assert.strictEqual(pl[0].kode, 'P-02'); assert.deepStrictEqual(pl[0].berlaku, ['komik', 'novel']); });

console.log('Bahan promosi dari naskah');
uji('bocoran: nama yang baru muncul setelah batas terdeteksi', () => { const p = novel(); assert.ok(B.kataSetelah(p, 3).includes('Dimas')); assert.deepStrictEqual(B.cekBocoran(p, 'Rina dan Dimas bertemu.', 3), ['Dimas']); assert.deepStrictEqual(B.cekBocoran(p, 'Rina dan Bagas bertemu.', 3), []); });
uji('kutipan hanya dari bab sumber, tanpa ciuman; pelukan hanya untuk threads/story sisi kos', () => { const p = novel(); const b = B.uraiBrief(brief()).brief;
  const kc = B.kandidatKutipan(p, b, 'carousel', [], 20); assert.ok(kc.length); assert.ok(kc.every((k) => k.bab >= 1 && k.bab <= 3)); assert.ok(!kc.some((k) => /mencium|memeluk/.test(k.teks)));
  const kt = B.kandidatKutipan(p, b, 'threads', [], 20); assert.ok(!kt.some((k) => /mencium/.test(k.teks))); assert.ok(kt.some((k) => /memeluk/.test(k.teks)));
  const b2 = B.uraiBrief(brief({ SISI: 'pipit' })).brief; assert.ok(!B.kandidatKutipan(p, b2, 'threads', [], 20).some((k) => /memeluk/.test(k.teks))); });
uji('kutipan yang dipakai brief lain tidak ditawarkan lagi', () => { const p = novel(); const b = B.uraiBrief(brief()).brief; const k1 = B.kandidatKutipan(p, b, 'carousel', [], 5); const k2 = B.kandidatKutipan(p, b, 'carousel', [k1[0].teks], 5); assert.ok(!k2.some((k) => k.teks === k1[0].teks)); });
uji('caption: hook, kutipan, CTA, kata kunci DM; batas karakter threads', () => { const p = novel(); const b = B.uraiBrief(brief()).brief; const k = B.kandidatKutipan(p, b, 'threads', [], 1)[0]; const c = B.caption(p, b, b.episode[0], 'threads', k); assert.ok(c.teks.startsWith('Map cokelat itu')); assert.ok(c.teks.includes('Komen UJI') && c.teks.includes('DM')); assert.ok(c.teks.includes(k.teks)); assert.strictEqual(c.batas, 500); assert.ok(!/[—–]/.test(c.teks)); });
uji('novel siap tanpa tautan: ajakan "segera tayang"', () => { const p = novel(); const b = B.uraiBrief(brief({ NOVEL: `${judul} | KaryaKarsa | -`, STATUS_NOVEL: 'siap' })).brief; assert.ok(B.barisAjakan(p, b).startsWith('Segera tayang')); });
uji('caption carousel memuat tagar maksimal 5', () => { const p = novel(); const b = B.uraiBrief(brief()).brief; const c = B.caption(p, b, b.episode[1], 'carousel', null); assert.ok((c.teks.match(/#\w+/g) || []).length <= 5); });

console.log('Trailer & lapor');
uji('trailer 00xA: kutipan persis, pertanyaan dari kerangka terjawab <= BATAS_BAB', () => { const p = novel(); const b = B.uraiBrief(brief({ ID: '005A' })).brief; assert.ok(b.trailer); const k = B.kandidatKutipan(p, b, 'carousel', [], 1)[0]; const t = B.trailer(p, b, k); assert.deepStrictEqual(kodeGagal(t.isu), [], JSON.stringify(t.isu)); assert.ok(t.teks.startsWith('===TRAILER-NOVEL v1.1===') && t.teks.endsWith('===AKHIR-TRAILER===')); assert.ok(/TERJAWAB_DI: Bab [1-3]\n/.test(t.teks), t.teks); assert.ok(!/\|.*\|.*\|/.test(t.teks.split('\n').filter((x) => !x.startsWith('NOVEL:')).join('\n'))); });
uji('trailer menolak kutipan rekaan', () => { const p = novel(); const b = B.uraiBrief(brief({ ID: '005A' })).brief; const t = B.trailer(p, b, null, { KUTIPAN: 'Kalimat ini tidak ada di naskah mana pun.' }); assert.ok(kodeGagal(t.isu).includes('kutipan')); });
uji('LAPOR v1.2: data umum + blok per posting yang terbit', () => { const p = novel(); const b = B.uraiBrief(brief()).brief; const r = B.rekam(b, p); r.posting[0].terbit = true; r.posting[0].tautan = 'https://threads.net/x'; r.posting[0].metrik = { TAYANGAN: 1200, KOMENTAR_KATA_KUNCI: 14 };
  const t = B.lapor(r, p, { tanggal_data: '2026-12-13', waktu_ukur: '48 jam', bab_terbit: 4, penjualan_jumlah: 2, penjualan_nominal: 'Rp80.000' });
  assert.ok(t.startsWith('===LAPOR-INTEL v1.2===\nID: 003\nTANGGAL_DATA: 2026-12-13\nWAKTU_UKUR: 48 jam\nBAB_TERBIT: 4\nPEMBACA_PER_BAB: 54,18,4\nPENJUALAN: 2 | Rp80.000'), t);
  assert.strictEqual((t.match(/^POSTING:/gm) || []).length, 1); assert.ok(t.includes('POSTING: 1 | 2026-12-11 | threads | https://threads.net/x\nTAYANGAN: 1200\nJANGKAUAN: -')); assert.ok(t.includes('PENGIKUT_BARU: -\n===AKHIR-LAPOR===')); });
uji('rekam: satu posting per episode × format (format episode "-" = semua format brief)', () => { const b = B.uraiBrief(brief()).brief; const r = B.rekam(b, null); assert.strictEqual(r.posting.length, 1 + 3); assert.strictEqual(r.status, 'diterima'); });

console.log('Adendum v1.3/v1.4');
const v14 = (ep, fmt, kode) => brief({ FORMAT: fmt || 'carousel; reels; reels-sudut; story; threads; video', EPISODE: ep }).replace('===BRIEF-INTEL v1.2===', '===BRIEF-INTEL v1.4===').replace('CTA:', `KODE_PROMO: ${kode || '-'}\nCTA:`);
uji('v1.4 diterima tanpa peringatan versi; format baru dikenal', () => { const p = novel(); const u = B.uraiBrief(v14(['1 | 2026-12-11 | Hook satu | Isi | story; threads', '2 | 2026-12-12 | Hook dua | Isi | -', '3 | 2026-12-13 | Hook tiga | Isi | reels-sudut; video'])); assert.deepStrictEqual(u.isu, []); assert.deepStrictEqual(kodeGagal(B.validasi(u.brief, [p], []).isu), []); assert.strictEqual(u.brief.kode_promo, ''); });
uji('format per episode boleh banyak; "-" mengikuti kolom FORMAT', () => { const b = B.uraiBrief(v14(['1 | 2026-12-11 | Hook | Isi | story; threads', '2 | 2026-12-12 | Hook | Isi | -'], 'story; threads; carousel')).brief; const r = B.rekam(b, null); assert.deepStrictEqual(r.posting.filter((x) => x.no === 1).map((x) => x.platform), ['story', 'threads']); assert.deepStrictEqual(r.posting.filter((x) => x.no === 2).map((x) => x.platform), ['story', 'threads', 'carousel']); });
uji('format episode yang tidak ada di kolom FORMAT ditolak', () => { const p = novel(); const b = B.uraiBrief(v14(['1 | 2026-12-11 | Hook | Isi | story; video'], 'story; threads')).brief; assert.ok(kodeGagal(B.validasi(b, [p], []).isu).includes('episode')); });
uji('format tak dikenal ditolak (REELS_VARIAN lama tidak dipakai)', () => { const p = novel(); const b = B.uraiBrief(v14(['1 | 2026-12-11 | Hook | Isi | -'], 'reels-cuplikan')).brief; assert.ok(kodeGagal(B.validasi(b, [p], []).isu).includes('format')); });
uji('KODE_PROMO masuk ajakan; kode tidak sah ditolak', () => { const p = novel(); const b = B.uraiBrief(v14(['1 | 2026-12-11 | Hook | Isi | -'], 'threads', 'BLOKC10')).brief; assert.ok(B.barisAjakan(p, b).includes('Pakai kode BLOKC10')); const b2 = B.uraiBrief(v14(['1 | 2026-12-11 | Hook | Isi | -'], 'threads', 'kode salah')).brief; assert.ok(kodeGagal(B.validasi(b2, [p], []).isu).includes('kode_promo')); });

console.log(`\n${lulus} uji brief lulus${process.exitCode ? ' — ADA YANG GAGAL' : ''}.`);
