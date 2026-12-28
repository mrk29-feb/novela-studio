/* Uji mesin inti Novela Studio (node tests/test_core.js) */
'use strict';
const assert = require('assert');
const PAKET = require('../js/packs.js');
const NV = require('../js/core.js');

let lulus = 0; const uji = (nama, fn) => { try { fn(); lulus++; console.log('  ✓', nama); } catch (e) { console.log('  ✗', nama, '\n    ', e.message); process.exitCode = 1; } };
const kodeGagal = (isu) => isu.filter((x) => x.tingkat === 'GAGAL').map((x) => x.kode);

const { setelan, konsep, kerangka, prosa, ringkasanBab, jawabanBab, N } = require('./fixtures.js');

// ---------------- UJI ----------------
console.log('Paket & proyek');
uji('setelan valid membuat proyek', () => { const r = NV.buatProyek(setelan, PAKET); assert.ok(r.proyek, JSON.stringify(r.isu)); });
uji('setelan tidak valid ditolak', () => { const r = NV.buatProyek(Object.assign({}, setelan, { genre_utama: 'tidak_ada' }), PAKET); assert.ok(!r.proyek); });
uji('semua pola regex paket valid', () => { PAKET.DNA.batas_konten.leksikon.forEach((x) => new RegExp(x, 'u')); Object.values(PAKET.GENRE).forEach((g) => g.klise_genre.dilarang.forEach((x) => new RegExp(x))); });
uji('ketiga paket genre lolos skema paket genre', () => { Object.values(PAKET.GENRE).forEach((g) => { const r = NV.validasiPaketGenre(g, PAKET); assert.deepStrictEqual(kodeGagal(r.isu), [], g.id + ': ' + JSON.stringify(r.isu.slice(0, 3))); }); });

const p = NV.buatProyek(setelan, PAKET).proyek;

console.log('Parser');
uji('teks di luar format ditolak', () => { const u = NV.uraiJawaban('Tentu! Berikut:\n===KONSEP===\n{}\n===SELESAI===', ['KONSEP']); assert.ok(kodeGagal(u.isu).includes('teks_luar')); });
uji('jawaban terpotong (tanpa SELESAI) ditolak', () => { const u = NV.uraiJawaban('===KONSEP===\n{"a":1', ['KONSEP']); assert.ok(kodeGagal(u.isu).includes('terpotong')); });
uji('pagar ``` dibuang', () => { const u = NV.uraiJawaban('```\n===KONSEP===\n{"a":1}\n===SELESAI===\n```', ['KONSEP']); assert.ok(u.ok, JSON.stringify(u.isu)); });
uji('blok kode ```text dengan salam & catatan di luar blok: isi blok saja yang dipakai', () => { const u = NV.uraiJawaban('Tentu, ini babnya:\n```text\n===KONSEP===\n{"a":1}\n===SELESAI===\n```\nSemoga membantu!', ['KONSEP']); assert.ok(u.ok, JSON.stringify(u.isu)); });
uji('pagar ~~~ dan bahasa plain-text dibuang', () => { assert.ok(NV.uraiJawaban('~~~\n===KONSEP===\n{"a":1}\n===SELESAI===\n~~~', ['KONSEP']).ok); assert.ok(NV.uraiJawaban('```plain-text\n===KONSEP===\n{"a":1}\n===SELESAI===\n```', ['KONSEP']).ok); });
uji('penanda di luar blok kode tidak dibuang', () => { const u = NV.uraiJawaban('===KONSEP===\n```json\n{"a":1}\n```\n===SELESAI===', ['KONSEP']); assert.ok(u.ok, JSON.stringify(u.isu)); assert.ok(u.bagian.KONSEP.isi.includes('"a":1')); });
uji('pagar tanpa penutup (terpotong) tetap terbaca', () => { const u = NV.uraiJawaban('```text\n===KONSEP===\n{"a":1}\n===SELESAI===', ['KONSEP']); assert.ok(u.ok, JSON.stringify(u.isu)); });
uji('aturan jawaban bawaan tidak berubah (tanpa blok kode)', () => { const a = NV.blokAturanJawaban(); assert.ok(a.includes('Jangan bungkus jawaban dengan ```')); assert.ok(!a.includes('```text')); });

console.log('Konsep');
const jawabKonsep = (k) => `===KONSEP===\n${JSON.stringify(k)}\n===SELESAI===`;
uji('konsep contoh LULUS aturan', () => { const r = NV.validasiKonsep(p, jawabKonsep(konsep)); assert.deepStrictEqual(kodeGagal(r.isu), [], JSON.stringify(r.isu)); });
uji('konsep tanpa protagonis ditolak', () => { const k = JSON.parse(JSON.stringify(konsep)); k.tokoh[0].peran = 'pendukung'; assert.ok(kodeGagal(NV.validasiKonsep(p, jawabKonsep(k)).isu).includes('tokoh')); });
uji('konsep dengan trope terlarang (amnesia) ditolak', () => { const k = JSON.parse(JSON.stringify(konsep)); k.twist = 'Ibu ternyata mengalami amnesia sejak kecelakaan dulu.'; assert.ok(kodeGagal(NV.validasiKonsep(p, jawabKonsep(k)).isu).includes('trope_terlarang')); });
uji('konsep dengan konten tersirat ditolak', () => { const k = JSON.parse(JSON.stringify(konsep)); k.hook_pembuka = 'Mereka bercumbu di rumah kosong itu.'; assert.ok(kodeGagal(NV.validasiKonsep(p, jawabKonsep(k)).isu).includes('konten')); });
uji('tingkat dramatisasi harus sama', () => { const k = JSON.parse(JSON.stringify(konsep)); k.tingkat_dramatisasi = 5; assert.ok(kodeGagal(NV.validasiKonsep(p, jawabKonsep(k)).isu).includes('skema')); });

console.log('Kritikus konsep');
uji('alur konsep → kritik palsu ditolak → kritik sah lulus → kunci', () => {
  let r = NV.terimaDraf(p, 'konsep', jawabKonsep(konsep)); assert.strictEqual(r.status, 'menunggu_kritik');
  const aspek = NV.aspekKritik(p, 'konsep');
  const skor = {}; const bukti = {}; aspek.forEach((a) => { skor[a.id] = a.id === 'batas_konten' ? 10 : 8; bukti[a.id] = 'Sertifikat rumah dijadikan jaminan pinjaman lima puluh juta rupiah'; });
  const palsu = JSON.parse(JSON.stringify(bukti)); Object.keys(palsu).slice(0, 3).forEach((k, i) => { palsu[k] = `kalimat karangan nomor ${i + 1} yang sama sekali tidak ada di konsep ini`; });
  r = NV.terimaKritik(p, 'konsep', `===NILAI===\n${JSON.stringify({ skor, bukti: palsu, masalah: [], catatan_editor: 'ok' })}\n===SELESAI===`);
  assert.strictEqual(r.status, 'menunggu_kritik'); assert.ok(r.kritik.isu.some((x) => x.kode === 'kutipan_palsu'));
  r = NV.terimaKritik(p, 'konsep', `===NILAI===\n${JSON.stringify({ skor, bukti, masalah: [], catatan_editor: 'Konsep kuat.' })}\n===SELESAI===`);
  assert.strictEqual(r.status, 'lulus', JSON.stringify(r.kritik.isu));
  assert.ok(NV.kunci(p, 'konsep').ok);
});
uji('kritik skor rendah tanpa butir masalah ditolak', () => {
  const p2 = NV.buatProyek(setelan, PAKET).proyek; NV.terimaDraf(p2, 'konsep', jawabKonsep(konsep));
  const aspek = NV.aspekKritik(p2, 'konsep'); const skor = {}; const bukti = {}; aspek.forEach((a) => { skor[a.id] = a.id === 'batas_konten' ? 10 : 6; bukti[a.id] = 'Sertifikat rumah dijadikan jaminan pinjaman lima puluh juta rupiah'; });
  const r = NV.terimaKritik(p2, 'konsep', `===NILAI===\n${JSON.stringify({ skor, bukti, masalah: [], catatan_editor: 'lemah' })}\n===SELESAI===`);
  assert.ok(r.kritik.isu.some((x) => x.kode === 'kritik_tanpa_alasan'));
});

console.log('Kerangka');
const jawabKr = (k) => `===KERANGKA===\n${JSON.stringify(k)}\n===SELESAI===`;
uji('kerangka contoh LULUS', () => { const r = NV.validasiKerangka(p, jawabKr(kerangka)); assert.deepStrictEqual(kodeGagal(r.isu), [], JSON.stringify(r.isu)); });
uji('kerangka: setup tak dilunasi ditolak', () => { const k = JSON.parse(JSON.stringify(kerangka)); k.bab[10].bayaran = []; assert.ok(kodeGagal(NV.validasiKerangka(p, jawabKr(k)).isu).includes('setup')); });
uji('kerangka: kurva datar ditolak', () => { const k = JSON.parse(JSON.stringify(kerangka)); k.bab.forEach((b) => (b.intensitas = 6)); assert.ok(kodeGagal(NV.validasiKerangka(p, jawabKr(k)).isu).includes('kurva')); });
uji('kerangka: beat hilang ditolak', () => { const k = JSON.parse(JSON.stringify(kerangka)); k.bab[5].beat = 'tekanan_naik'; k.bab[6].beat = 'kejatuhan'; assert.ok(kodeGagal(NV.validasiKerangka(p, jawabKr(k)).isu).includes('beat')); });
uji('kerangka: bab terakhir harus penutup', () => { const k = JSON.parse(JSON.stringify(kerangka)); k.bab[11].cliffhanger = 'pengungkapan'; assert.ok(kodeGagal(NV.validasiKerangka(p, jawabKr(k)).isu).includes('cliffhanger')); });
uji('kerangka dikunci', () => { const r = NV.terimaDraf(p, 'kerangka', jawabKr(kerangka)); assert.strictEqual(r.status, 'lulus'); assert.ok(NV.kunci(p, 'kerangka').ok); assert.strictEqual(p.bab.length, N); });

console.log('Bab');
const nsk1 = prosa(960, 11);
uji('prompt bab 1 tersusun dan memuat aturan kunci', () => { const t = NV.promptUntuk(p, 1).teks; ['===BAB 1===', 'STORY BIBLE', 'BATAS KONTEN', 'kalimat_penutup', 'Rina Kartika'].forEach((x) => assert.ok(t.includes(x), x)); });
uji('bab 2 tidak bisa sebelum bab 1 terkunci', () => { const r = NV.terimaDraf(p, 2, 'x'); assert.ok(!r.ok); });
uji('naskah sintetis bersih LULUS aturan mesin', () => { const r = NV.validasiBab(p, 1, jawabanBab(1, nsk1, ringkasanBab(1, nsk1))); assert.deepStrictEqual(kodeGagal(r.isu), [], JSON.stringify(r.isu.filter((x) => x.tingkat === 'GAGAL').slice(0, 6), null, 1) + JSON.stringify(r.analisis)); });
uji('naskah bab dalam blok kode ```text (salin lewat tombol atau utuh) sama hasilnya dengan tempelan biasa', () => {
  const biasa = jawabanBab(1, nsk1, ringkasanBab(1, nsk1)); const r0 = NV.validasiBab(p, 1, biasa);
  [ '```text\n' + biasa + '\n```', 'Berikut Bab 1:\n\n```text\n' + biasa + '\n```\n\nCatatan: sudah sesuai aturan.', '```\n' + biasa ].forEach((x) => {
    const r = NV.validasiBab(p, 1, x); assert.deepStrictEqual(kodeGagal(r.isu), kodeGagal(r0.isu)); assert.strictEqual(r.naskah, r0.naskah);
  });
  assert.ok((r0.naskah.match(/^\s*\* \* \*\s*$/gm) || []).length >= 1, 'pemisah adegan tetap ada');
});
uji('prompt bab meminta blok kode ```text, prompt konsep tidak', () => { const pb = NV.promptBab(p, 1, ''); assert.ok(pb.includes('SATU blok kode')); assert.ok(pb.includes('```text\n===BAB 1===')); assert.ok(pb.trimEnd().endsWith('===SELESAI===\n```')); assert.ok(!pb.includes('Jangan bungkus jawaban')); });
uji('nomor bab salah ditolak', () => { const r = NV.validasiBab(p, 1, jawabanBab(2, nsk1, ringkasanBab(1, nsk1))); assert.ok(kodeGagal(r.isu).includes('nomor_bab')); });
uji('konten tersirat di naskah ditolak & mutlak', () => { const t = nsk1.replace('Rina menyimpan kuitansi', 'Bagas melumat bibir Rina lalu Rina menyimpan kuitansi'); const r = NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t))); assert.ok(r.isu.some((x) => x.kode === 'konten' && x.mutlak)); });
uji('kekerasan ambigu → KONFIRMASI (bukan GAGAL), "memukul meja" lolos', () => {
  let t = nsk1 + '\n\nBagas menampar pintu.'; let r = NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t, { kalimat_penutup: 'Bagas menampar pintu.' }))); assert.ok(r.isu.some((x) => x.tingkat === 'KONFIRMASI' && x.kode === 'konten_ambigu')); assert.ok(!kodeGagal(r.isu).includes('konten'));
  t = nsk1 + '\n\nBagas memukul meja pelan.'; r = NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t, { kalimat_penutup: 'Bagas memukul meja pelan.' }))); assert.ok(!kodeGagal(r.isu).includes('konten'), JSON.stringify(r.isu.filter((x) => x.kode === 'konten')));
});
uji('frasa klise AI ditolak', () => { const t = nsk1.replace('Rina menyimpan kuitansi', 'Hatinya hancur berkeping-keping. Rina menyimpan kuitansi'); assert.ok(kodeGagal(NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t))).isu).includes('frasa_dilarang')); });
uji('ejaan mekanis diperbaiki otomatis & dicatat', () => { const t = nsk1.replace('Rina menyimpan kuitansi', 'Rina tahu hutang itu dimana. Rina menyimpan kuitansi'); const r = NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t))); assert.ok(!kodeGagal(r.isu).includes('ejaan')); assert.ok(r.naskah.includes('utang itu di mana')); assert.ok(r.perbaikan.some((x) => x.includes('ejaan baku'))); });
uji('"keluar" dan "keluarga" tidak dianggap salah ejaan', () => { const isu = NV.cekEjaan('Ia pamit keluar dari rumah keluarga itu.', p.snap.bahasa); assert.deepStrictEqual(isu, []); });
uji('singkatan KPR tidak dianggap teriakan', () => { const t = nsk1.replace('Rina menyimpan kuitansi', 'Cicilan KPR itu jatuh tempo. Rina menyimpan kuitansi'); assert.ok(!kodeGagal(NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t))).isu).includes('lebay')); });
uji('frasa angka tidak dihitung sebagai pengulangan', () => { const t = nsk1.replace('Rina menyimpan kuitansi', 'Dua belas juta rupiah. Dua belas juta rupiah lagi. Masih dua belas juta rupiah. Tetap dua belas juta rupiah. Rina menyimpan kuitansi'); assert.ok(!kodeGagal(NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t))).isu).includes('pengulangan')); });
uji('judul bab & "Bersambung" dibuang otomatis', () => { const t = 'Bab 1: Awal\n\n' + nsk1 + '\n\nBersambung...'; const r = NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, nsk1))); assert.ok(!kodeGagal(r.isu).includes('judul_dalam_naskah')); assert.ok(!/Bersambung/.test(r.naskah)); });
uji('kalimat_penutup palsu ditolak', () => { const r = NV.validasiBab(p, 1, jawabanBab(1, nsk1, ringkasanBab(1, nsk1, { kalimat_penutup: 'Kalimat yang tidak ada.' }))); assert.ok(kodeGagal(r.isu).includes('kalimat_penutup')); });
uji('setup tidak sesuai rencana ditolak', () => { const r = NV.validasiBab(p, 1, jawabanBab(1, nsk1, ringkasanBab(1, nsk1, { setup_ditanam: [] }))); assert.ok(kodeGagal(r.isu).includes('setup')); });
uji('kiasan diizinkan lalu lolos', () => {
  const t = nsk1.replace('Rina menyimpan kuitansi itu di dalam dompet.', 'Hujan memukul kaca jendela. Rina menyimpan kuitansi itu di dalam dompet.');
  const pp = JSON.parse(JSON.stringify(p)); const r = NV.terimaDraf(pp, 1, jawabanBab(1, t, ringkasanBab(1, t))); assert.strictEqual(r.status, 'konfirmasi');
  const tok = r.draf.isu.find((x) => x.kode === 'konten_ambigu').token; assert.ok(tok.startsWith('kiasan:'));
  assert.strictEqual(NV.izinkanKiasan(pp, 1, tok.slice(7)), 'menunggu_kritik');
});
uji('nama baru → KONFIRMASI, lalu izinkan', () => {
  const t = nsk1.replace('Rina menyimpan kuitansi itu di dalam dompet.', 'Rina menyebut nama Pak Darmawan. Rina menyimpan kuitansi itu di dalam dompet.');
  const r = NV.terimaDraf(p, 1, jawabanBab(1, t, ringkasanBab(1, t))); assert.strictEqual(r.status, 'konfirmasi', JSON.stringify(r.draf.isu.filter((x) => x.tingkat !== 'PERINGATAN')));
  const st = NV.izinkanIstilah(p, 1, 'Darmawan'); assert.strictEqual(st, 'menunggu_kritik');
});
uji('POV orang ketiga: "aku" di narasi ditolak', () => { const t = nsk1.replace('Rina menyimpan kuitansi itu di dalam dompet.', 'Aku harus kuat, aku harus bisa, aku tidak boleh kalah. Rina menyimpan kuitansi itu di dalam dompet.'); assert.ok(kodeGagal(NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t))).isu).includes('pov')); });
uji('tanda seru berlebihan & teriakan kapital ditolak', () => { const t = nsk1.replace('Rina menyimpan kuitansi', '"TIDAK!!" Rina menyimpan kuitansi'); assert.ok(kodeGagal(NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t))).isu).includes('lebay')); });
uji('kritik bab sah → lulus → gerbang penulis wajib untuk bab 1', () => {
  const nas = NV.drafTerakhir(p.bab[0]).hasil.naskah; const kal = NV.kalimat(nas);
  const aspek = NV.aspekKritik(p, 'bab', 1); const skor = {}; const bukti = {}; aspek.forEach((a) => { skor[a.id] = a.id === 'batas_konten' ? 10 : 8; bukti[a.id] = kal[3]; });
  const r = NV.terimaKritik(p, 1, `===NILAI===\n${JSON.stringify({ skor, bukti, masalah: [], catatan_editor: 'Baik.' })}\n===SELESAI===`);
  assert.strictEqual(r.status, 'lulus', JSON.stringify(r.kritik.isu));
  assert.ok(!NV.kunci(p, 1).ok); assert.ok(NV.kunci(p, 1, { dibaca: true }).ok);
  assert.ok(p.bab[0].final.naskah.includes('“'), 'kutip dirapikan');
});
uji('buku janji: S1 tertanam setelah bab 1', () => { const j = NV.bukuJanji(p); assert.ok(j.find((s) => s.id === 'S1').ditanam); });
uji('prompt bab 2 memuat ringkasan & akhir bab 1', () => { const t = NV.promptUntuk(p, 2).teks; assert.ok(t.includes('[AKHIR BAB 1')); assert.ok(t.includes('ada kuitansi koperasi lama')); });
uji('batas percobaan → macet; pengecualian ditolak untuk konten', () => {
  const t = nsk1.replace('Rina menyimpan kuitansi', 'Bagas menendang kursi. Rina menyimpan kuitansi');
  for (let i = 0; i < 3; i++) NV.terimaDraf(p, 2, jawabanBab(2, t, ringkasanBab(2, t)));
  assert.strictEqual(p.bab[1].status, 'macet');
  assert.ok(!NV.kecualikan(p, 2, 'saya rasa tidak apa-apa').ok);
  assert.ok(NV.ulangDariAwal(p, 2, 'mulai lagi').ok); assert.strictEqual(p.bab[1].status, 'belum');
});
uji('pengecualian diizinkan untuk masalah gaya saja (dengan kritik sah)', () => {
  const t = prosa(700, 5); // terlalu pendek → panjang
  const r = NV.terimaDraf(p, 2, jawabanBab(2, t, ringkasanBab(2, t))); assert.strictEqual(r.status, 'gagal');
  const kodes = kodeGagal(r.draf.isu); assert.ok(kodes.every((k) => NV.KODE_BISA_DIKECUALIKAN.has(k)), kodes.join(','));
  assert.ok(!NV.kecualikan(p, 2, 'ini sudah cukup bagus').ok, 'belum macet');
  NV.terimaDraf(p, 2, jawabanBab(2, t, ringkasanBab(2, t))); NV.terimaDraf(p, 2, jawabanBab(2, t, ringkasanBab(2, t)));
  assert.strictEqual(p.bab[1].status, 'macet');
  assert.ok(!NV.kecualikan(p, 2, 'ini sudah cukup bagus').ok, 'perlu kritik sah dulu');
  assert.strictEqual(NV.promptUntuk(p, 2).jenis, 'kritik');
  const kal = NV.kalimat(t); const aspek = NV.aspekKritik(p, 'bab', 2); const skor = {}; const bukti = {}; aspek.forEach((a) => { skor[a.id] = a.id === 'batas_konten' ? 10 : 8; bukti[a.id] = kal[2]; });
  NV.terimaKritik(p, 2, `===NILAI===\n${JSON.stringify({ skor, bukti, masalah: [], catatan_editor: 'Cukup.' })}\n===SELESAI===`);
  assert.ok(NV.kecualikan(p, 2, 'bab pendek disengaja sebagai jeda').ok);
  assert.strictEqual(p.bab[1].status, 'lulus'); assert.strictEqual(p.pengecualian.length, 1);
});

console.log('v1.1');
uji('toleransi skema 15% → peringatan', () => { const isu = []; NV.cekSkema('satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas dua belas', { t: 'str', maxK: 11 }, 'x', isu); assert.strictEqual(isu[0].tingkat, 'PERINGATAN'); });
uji('POV otomatis: konsep wajib memilih pov, dikunci saat konsep dikunci', () => {
  const s2 = Object.assign({}, setelan, { pov: 'otomatis' }); const pp = NV.buatProyek(s2, PAKET).proyek;
  let r = NV.validasiKonsep(pp, `===KONSEP===\n${JSON.stringify(konsep)}\n===SELESAI===`); assert.ok(r.isu.some((x) => /pov/.test(x.pesan)));
  const k2 = Object.assign({}, konsep, { pov: 'orang_pertama', pov_alasan: 'Pembaca ikut merasakan kecurigaan Rina secara langsung.' });
  NV.terimaDraf(pp, 'konsep', `===KONSEP===\n${JSON.stringify(k2)}\n===SELESAI===`); assert.strictEqual(pp.konsep.status, 'menunggu_kritik');
  pp.konsep.status = 'lulus'; NV.kunci(pp, 'konsep'); assert.strictEqual(NV.pov(pp), 'orang_pertama');
});
uji('genre religi: kutipan ayat/QS ditolak', () => { const ge = NV.genreEfektif(NV.buatProyek(Object.assign({}, setelan, { genre_utama: 'religi_islami' }), PAKET).proyek); assert.ok(NV.cekPolaGenre('Ia teringat QS. Al-Baqarah ayat 286.', ge).length); assert.ok(!NV.cekPolaGenre('Ia teringat bahwa Allah tidak membebani di luar kemampuan.', ge).length); });
uji('kerangka: jumlah adegan naskah harus sama dengan rencana', () => { const t = nsk1.replace('* * *', ''); assert.ok(kodeGagal(NV.validasiBab(p, 1, jawabanBab(1, t, ringkasanBab(1, t))).isu).includes('adegan')); });
uji('prompt perbaikan bab berlabel paragraf', () => { const pp = JSON.parse(JSON.stringify(p)); pp.bab[1].status = 'belum'; pp.bab[1].percobaan_reset = pp.bab[1].draf.length; const t = prosa(500, 3); NV.terimaDraf(pp, 2, jawabanBab(2, t, ringkasanBab(2, t))); const pr = NV.promptUntuk(pp, 2); assert.strictEqual(pr.jenis, 'perbaikan'); assert.ok(pr.teks.includes('[P1]') && pr.teks.includes('PERBAIKAN TERARAH')); });
uji('prompt konsep memuat batas per isian', () => { const t = NV.promptKonsep(p); assert.ok(t.includes('BATAS PANJANG PER ISIAN') && t.includes('simpul_uang: 5-40 kata')); });

console.log('Blurb & lain-lain');
uji('blurb yang membocorkan twist ditolak', () => {
  const pp = JSON.parse(JSON.stringify(p)); pp.bab.forEach((b) => { b.status = 'terkunci'; b.final = b.final || p.bab[0].final; });
  const b = { tagline: 'Rumah itu menyimpan utang', blurb_pendek: 'Rina menanggung ibu dan adiknya. Lalu surat koperasi datang atas nama ibu yang tidak pernah berutang. Uang pinjaman ternyata dipakai kakaknya untuk menebus utang ayah.', blurb_panjang: Array(9).fill('Rina menjaga rumah keluarga dengan gaji yang pas-pasan setiap bulan.').join(' '), sinopsis: Array(13).fill('Rina menelusuri utang keluarga sampai menemukan kebenaran tentang ayahnya.').join(' '), kata_kunci: ['drama keluarga', 'novel keluarga', 'utang', 'rumah', 'novela'], catatan_penulis: Array(5).fill('Cerita ini lahir dari obrolan tentang uang di meja makan.').join(' ') };
  const r = NV.validasiBlurb(pp, `===BLURB===\n${JSON.stringify(b)}\n===SELESAI===`); assert.ok(kodeGagal(r.isu).includes('spoiler'), JSON.stringify(r.isu));
});
uji('rapikan kutip', () => assert.strictEqual(NV.rapikanKutip('"Halo," katanya. "Pergi."'), '“Halo,” katanya. “Pergi.”'));
uji('statistik retensi', () => { const s = NV.analisisStatistik([{ no: 1, pembaca: 1000 }, { no: 2, pembaca: 800 }, { no: 3, pembaca: 300 }]); assert.strictEqual(s.penurunan_terbesar.ke, 3); });
uji('prompt paket genre & validasi jawaban', () => { const t = NV.promptPaketGenre(PAKET, 'Horor Ringan', ''); assert.ok(t.includes('===PAKET_GENRE===')); const g = JSON.parse(JSON.stringify(PAKET.GENRE.misteri_ringan)); g.id = 'horor_ringan'; const r = NV.validasiPaketGenre(null, PAKET, `===PAKET_GENRE===\n${JSON.stringify(g)}\n===SELESAI===`); assert.deepStrictEqual(kodeGagal(r.isu), []); });
uji('pernyataan AI tersusun', () => { assert.ok(NV.pernyataanAI(p, 'rinci').includes('Gemini')); });
uji('genre campuran: rasio & palet tergabung', () => { const s2 = Object.assign({}, setelan, { genre_sekunder: 'misteri_ringan' }); const pp = NV.buatProyek(s2, PAKET).proyek; const ge = NV.genreEfektif(pp); assert.ok(ge.palet.includes('curiga')); assert.ok(ge.cliffhanger.some((c) => c.id === 'petunjuk_baru')); });

console.log('v1.2: tanda pisah, pembanding opsional');
uji('tanda pisah panjang diganti otomatis', () => { const r = NV.perbaikiTeks('Nadia—yang lelah—menutup map. "Aku cuma—" katanya. Bab 1–3 gratis.'); assert.ok(!/[—–]/.test(r.teks), r.teks); assert.ok(r.teks.includes('Nadia, yang lelah, menutup map.')); assert.ok(r.teks.includes('"Aku cuma..."')); assert.ok(r.teks.includes('Bab 1-3')); assert.ok(r.log.some((x) => x.includes('tanda pisah'))); });
uji('perbaikiObjek membersihkan semua isian', () => { const o = NV.perbaikiObjek({ a: 'x—y', b: ['p – q'], c: { d: 'z' } }).nilai; assert.strictEqual(o.a, 'x, y'); assert.strictEqual(o.b[0], 'p, q'); });
uji('pembanding boleh kosong dan tidak muncul di prompt', () => { const r = NV.buatProyek(Object.assign({}, setelan, { pembanding: [] }), PAKET); assert.ok(r.proyek, JSON.stringify(r.isu)); assert.ok(!NV.promptKonsep(r.proyek).includes('Judul pembanding')); });
uji('prompt tidak mengandung tanda pisah panjang', () => { const t = NV.promptKonsep(p); assert.ok(!/ — /.test(t)); });

console.log('v1.2: arsip & kemiripan');
const kLama = { judul: 'Menghitung Pulang di Kotabaru', logline: 'Demi menyelamatkan toko buku warisan dari lelang bank dalam tiga puluh hari, akuntan Nadia dan mantan dekatnya, arsitek Bagas, harus melacak selisih kas seratus empat puluh dua juta rupiah.', simpul_uang: 'Audit menemukan selisih kas lewat kuitansi fiktif di bawah batas otorisasi ganda.', twist: 'Pelakunya Sinta, kasir kepercayaan yang memalsukan nota memakai stempel cadangan.', hook_pembuka: 'Nadia datang ke toko buku dan terhenti saat kliennya ternyata Bagas.', titik_tengah: 'Kecurigaan pada Damar gugur.', latar: { tempat: 'Toko buku Loka Aksara, Kotabaru', waktu: 'kini', deskripsi: '-' }, trope_dipakai: ['kesempatan_kedua', 'uang_hilang'],
  tokoh: [{ id: 'nadia', nama: 'Nadia Prameswari', peran: 'protagonis', usia: 29, keinginan: 'menutup kebutuhan keluarga', luka: '-', rahasia: '-', deskripsi_fisik: '-' }, { id: 'bagas', nama: 'Bagas Wicaksono', peran: 'deuteragonis', usia: 31 }, { id: 'damar', nama: 'Damar Pratama', peran: 'pendukung', usia: 35 }, { id: 'ratna', nama: 'Ratna Kusuma', peran: 'mentor', usia: 60 }] };
const pLama = { id: 'nv_lama', konsep: { final: kLama }, snap: {} };
uji('sidik karya lama menebak profesi & mekanisme', () => { const sd = NV.sidikKarya(pLama, PAKET.KATALOG); assert.strictEqual(sd.profesi, 'akuntan'); assert.strictEqual(sd.mekanisme_uang, 'selisih_kas_usaha'); });
const arsipLama = [NV.sidikKarya(pLama, PAKET.KATALOG)];
const proyekDgnArsip = (tambah) => NV.buatProyek(Object.assign({}, setelan, tambah || {}), PAKET, { arsip: arsipLama }).proyek;
uji('nama tokoh dari karya lama ditolak (mirip_nama)', () => { const pp = proyekDgnArsip(); assert.ok(kodeGagal(NV.validasiKonsep(pp, jawabKonsep(konsep)).isu).includes('mirip_nama')); });
const konsepBeda = JSON.parse(JSON.stringify(konsep)); konsepBeda.tokoh[1].nama = 'Gilang Pratama'; konsepBeda.tokoh[1].id = 'gilang';
uji('konsep yang benar-benar berbeda lolos pemeriksa kemiripan', () => { const pp = proyekDgnArsip(); assert.deepStrictEqual(kodeGagal(NV.validasiKonsep(pp, jawabKonsep(konsepBeda)).isu), []); });
uji('konsep kloning cerita lama ditolak (mirip_cerita & mekanisme)', () => { const pp = proyekDgnArsip({ peran_uang: 'inti' }); const k = JSON.parse(JSON.stringify(konsepBeda)); Object.assign(k, { logline: 'Demi menyelamatkan kedai kopi warisan dari lelang bank dalam tiga puluh hari, auditor Laras dan mantan kekasihnya harus melacak selisih kas seratus juta rupiah.', simpul_uang: 'Audit menemukan selisih kas lewat kuitansi fiktif di bawah batas otorisasi.', twist: 'Pelakunya kasir kepercayaan yang memalsukan nota memakai stempel cadangan.', mekanisme_uang: 'selisih_kas_usaha' }); const kode = kodeGagal(NV.validasiKonsep(pp, jawabKonsep(k)).isu); assert.ok(kode.includes('mirip_cerita'), kode); assert.ok(kode.includes('mirip_mekanisme'), kode); });
uji('benih wajib dipatuhi', () => { const pp = proyekDgnArsip({ peran_uang: 'inti', benih: { profesi: 'guru les', mekanisme_uang: 'arisan_macet', jenis_latar: '', jenis_teka_teki: '' } }); const kode = kodeGagal(NV.validasiKonsep(pp, jawabKonsep(konsepBeda)).isu); assert.ok(kode.filter((x) => x === 'benih').length === 2, kode); });
uji('prompt konsep memuat arsip & kunci pembeda', () => { const pp = proyekDgnArsip({ peran_uang: 'inti', benih: { profesi: 'guru les', mekanisme_uang: 'arisan_macet', jenis_latar: 'kota pesisir', jenis_teka_teki: '' } }); const t = NV.promptKonsep(pp); assert.ok(t.includes('KARYA byLia SEBELUMNYA') && t.includes('Nadia Prameswari') && t.includes('KUNCI PEMBEDA') && t.includes('arisan_macet') && t.includes('"profesi_protagonis"')); });
uji('acak benih menghindari yang sudah dipakai', () => { for (let i = 0; i < 30; i++) { const b = NV.acakBenih(PAKET.KATALOG, arsipLama, { misteri: true }); assert.notStrictEqual(b.mekanisme_uang, 'selisih_kas_usaha'); assert.notStrictEqual(b.profesi, 'akuntan'); assert.ok(b.jenis_teka_teki); } });
uji('proyek lama (tanpa katalog) tetap lolos tanpa isian baru', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; delete pp.snap.katalog; const k = JSON.parse(JSON.stringify(konsep)); ['profesi_protagonis', 'mekanisme_uang', 'jenis_latar', 'jenis_teka_teki'].forEach((x) => delete k[x]); assert.deepStrictEqual(kodeGagal(NV.validasiKonsep(pp, jawabKonsep(k)).isu), []); });

console.log('v1.2: semesta & lanjutan');
const acuan = NV.snapAcuan({ id: 'nv_lama', konsep: { final: kLama }, bab: [], snap: {} }, PAKET.KATALOG);
const proyekHub = (mode) => NV.buatProyek(Object.assign({}, setelan, { hubungan: { mode, acuan_id: 'nv_lama' } }), PAKET, { arsip: arsipLama, acuan }).proyek;
uji('mode semesta/lanjutan wajib punya acuan', () => { const r = NV.buatProyek(Object.assign({}, setelan, { hubungan: { mode: 'semesta', acuan_id: 'x' } }), PAKET, { arsip: [] }); assert.ok(!r.proyek); });
uji('semesta: satu cameo pendukung lolos', () => { const k = JSON.parse(JSON.stringify(konsepBeda)); k.tokoh.push({ ...k.tokoh[2], id: 'damar', nama: 'Damar Pratama', peran: 'pendukung' }); const kode = kodeGagal(NV.validasiKonsep(proyekHub('semesta'), jawabKonsep(k)).isu); assert.deepStrictEqual(kode, []); });
uji('semesta: tokoh lama sebagai protagonis ditolak', () => { const k = JSON.parse(JSON.stringify(konsepBeda)); k.tokoh[0].nama = 'Nadia Prameswari'; assert.ok(kodeGagal(NV.validasiKonsep(proyekHub('semesta'), jawabKonsep(k)).isu).includes('cameo')); });
uji('lanjutan: tokoh lama boleh, nama berubah ditolak, usia lebih muda ditolak', () => {
  const k = JSON.parse(JSON.stringify(konsepBeda)); k.tokoh[0].nama = 'Nadia Prameswari'; k.tokoh[0].usia = 30; assert.deepStrictEqual(kodeGagal(NV.validasiKonsep(proyekHub('lanjutan'), jawabKonsep(k)).isu), []);
  k.tokoh[0].nama = 'Nadia Kirana'; assert.ok(kodeGagal(NV.validasiKonsep(proyekHub('lanjutan'), jawabKonsep(k)).isu).includes('kontinuitas_nama'));
  k.tokoh[0].nama = 'Nadia Prameswari'; k.tokoh[0].usia = 25; assert.ok(kodeGagal(NV.validasiKonsep(proyekHub('lanjutan'), jawabKonsep(k)).isu).includes('kontinuitas_usia'));
});
uji('prompt lanjutan memuat blok volume sebelumnya', () => { assert.ok(NV.promptKonsep(proyekHub('lanjutan')).includes('LANJUTAN (VOLUME BERIKUTNYA)')); });

console.log('v1.2: riset pasar');
const kodeP = (isu) => isu.filter((x) => x.tingkat === 'PERINGATAN').map((x) => x.kode);

const inpR = { genre_utama: 'romance_realistis', genre_sekunder: 'misteri_ringan', bobot_sekunder: 0.3, target_bab: 15, kata_per_bab: 2000 };
const angle = (i, mek, prof) => ({ peran: ['aman', 'variasi', 'berani'][i - 1], dinamika: 'rival_jadi_rekan', nama: 'Angle ' + i, premis: 'Seorang ' + prof + ' di kota pesisir harus memulihkan uang arisan warga yang hilang sambil menghadapi tetangga baru yang ia curigai diam-diam.', profesi_protagonis: prof, mekanisme_uang: mek, jenis_latar: 'kota pesisir', latar: 'kampung nelayan fiktif di pesisir utara', jenis_teka_teki: 'surat_misterius', trope: ['tetangga_baru'], keunikan: 'Sudut pandang usaha kecil pesisir yang jarang diangkat penulis lain.', arahan: 'Fokus pada hubungan yang tumbuh lewat kerja sama memulihkan uang warga, dengan petunjuk adil dan akhir yang hangat.' });
const risetSah = { pembaca_sasaran: 'Perempuan pekerja 22-35 tahun yang membaca di ponsel saat perjalanan pulang kerja.', pembanding: [{ judul: 'Judul A', penulis: 'X', platform: 'KaryaKarsa', alasan: 'Romansa kantor yang realistis dengan konflik uang keluarga yang dekat dengan pembaca.', tautan: 'https://karyakarsa.com/a' }, { judul: 'Judul B', penulis: '', platform: 'KBM App', alasan: 'Misteri ringan keluarga yang ramai dibahas di media sosial bulan ini.', tautan: 'https://kbm.id/b' }], tren: [1, 2, 3].map((i) => ({ tren: 'Tren ' + i, bukti: 'Banyak judul baru bertema ini masuk peringkat mingguan platform.', tautan: 'https://contoh.id/' + i, tanggal: '2026-10' })), jenuh: ['CEO dingin', 'nikah kontrak'], angle: [angle(1, 'arisan_macet', 'pemilik laundry'), angle(2, 'warisan_rumah', 'guru les'), angle(3, 'pinjol_atas_nama', 'perawat puskesmas')] };
const jawabR = (r) => `===RISET===\n${JSON.stringify(r)}\n===SELESAI===`;
uji('prompt riset memuat pilihan sah & arsip', () => { const t = NV.promptRiset(PAKET, inpR, arsipLama); assert.ok(t.includes('===RISET===') && t.includes('rival_jadi_rekan') && !t.includes('arisan_macet (') && t.includes('Menghitung Pulang di Kotabaru') && t.includes('tetangga_baru') && t.includes('TEPAT 5') && t.includes('kelemahan')); });
uji('jawaban riset sah lolos & bisa diterapkan', () => { const r = NV.validasiRiset(PAKET, inpR, jawabR(risetSah), arsipLama, '2026-12-05'); assert.deepStrictEqual(kodeGagal(r.isu), []); const st = NV.setelanDariRiset(r.riset, 1); assert.strictEqual(st.benih.mekanisme_uang, 'warisan_rumah'); assert.strictEqual(st.pembanding[0], 'Judul A (KaryaKarsa)'); });
uji('riset: tautan tidak sah & mekanisme arsip ditolak', () => { const x = JSON.parse(JSON.stringify(risetSah)); x.pembanding[0].tautan = 'karyakarsa.com/a'; x.angle[0].mekanisme_uang = 'selisih_kas_usaha'; const r = NV.validasiRiset(PAKET, Object.assign({}, inpR, { peran_uang: 'inti' }), jawabR(x), arsipLama, '2026-12-05'); assert.deepStrictEqual(kodeGagal(r.isu), []); const kode = kodeP(r.isu); assert.ok(kode.includes('skema') && kode.includes('mirip_mekanisme'), kode); });
uji('riset: dunia khusus (sawit/tambang) ditolak kecuali diminta di arah rasa', () => { const x = JSON.parse(JSON.stringify(risetSah)); x.angle[0].latar = 'kebun sawit di pinggir kota'; const r = NV.validasiRiset(PAKET, inpR, jawabR(x), [], '2026-12-05'); assert.ok(kodeP(r.isu).includes('tidak_relatable')); assert.ok(r.riset.angle[0].catatan.length); assert.ok(!kodeP(NV.validasiRiset(PAKET, Object.assign({}, inpR, { arah_rasa: 'romance di kebun sawit' }), jawabR(x), [], '2026-12-05').isu).includes('tidak_relatable')); });
uji('riset: peran angle harus aman/variasi/berani', () => { const x = JSON.parse(JSON.stringify(risetSah)); x.angle[2].peran = 'aman'; assert.ok(kodeP(NV.validasiRiset(PAKET, inpR, jawabR(x), [], '2026-12-05').isu).includes('riset_angle')); });
uji('riset: angle kembar ditolak', () => { const x = JSON.parse(JSON.stringify(risetSah)); x.angle[2].profesi_protagonis = x.angle[0].profesi_protagonis; assert.ok(kodeP(NV.validasiRiset(PAKET, inpR, jawabR(x), [], '2026-12-05').isu).includes('riset_angle')); });
uji('riset: kasus nyata (panjang lebih, trope 4, id tertukar) tetap bisa dipakai', () => {
  const x = JSON.parse(JSON.stringify(risetSah));
  x.pembaca_sasaran = Array(73).fill('kata').join(' '); x.pembanding[0].platform = 'KaryaKarsa dan beberapa platform lain yang sedang ramai sekarang ini';
  x.angle[0].latar = Array(15).fill('latar').join(' '); x.angle[0].trope = ['rekan_kerja', 'tetangga_baru', 'surat_lama', 'cinta_diam_diam'];
  x.angle[2].trope = ['rekan_kerja', 'penolong_misterius']; x.angle[0].dinamika = 'rekan_kerja'; x.angle[1].jenis_teka_teki = 'surat_lama';
  const r = NV.validasiRiset(PAKET, inpR, jawabR(x), [], '2026-12-05');
  assert.deepStrictEqual(kodeGagal(r.isu), [], JSON.stringify(r.isu.filter((y) => y.tingkat === 'GAGAL')));
  assert.strictEqual(r.riset.angle[0].dinamika, 'rival_jadi_rekan'); assert.strictEqual(r.riset.angle[1].jenis_teka_teki, 'surat_misterius');
  assert.strictEqual(r.riset.angle[0].trope.length, 3); assert.deepStrictEqual(r.riset.angle[2].trope, ['rekan_kerja', 'pengirim_anonim']);
  const st = NV.setelanDariRiset(r.riset, 0); const pp = NV.buatProyek(Object.assign({}, setelan, { genre_utama: 'romance_realistis', genre_sekunder: 'misteri_ringan' }, st), PAKET); assert.ok(pp.proyek, JSON.stringify(pp.isu));
});
uji('riset: penanda rusak dari antarmuka chat tetap terbaca', () => {
  const j = JSON.stringify(risetSah);
  const variasi = [
    `Berikut hasilnya:\n\`\`\`\n===RISET===\n${j}\n===SELESAI===\n\`\`\`\nSemoga membantu!`,
    `\\=\\=\\=RISET\\=\\=\\=\n${j}\n\\=\\=\\=SELESAI\\=\\=\\=`,
    `**===RISET===**\n${j}\n**===SELESAI===**`,
    `===RISET=== ${j} ===SELESAI===`,
    `### ===riset===\n${j}\n### ===selesai===`,
    `Laporan panjang tanpa penanda... sumber【4†web】\n\`\`\`json\n${j}\n\`\`\``
  ];
  variasi.forEach((v, i) => { const r = NV.validasiRiset(PAKET, inpR, v, arsipLama, '2026-12-05'); assert.deepStrictEqual(kodeGagal(r.isu), [], 'variasi ' + i + ': ' + JSON.stringify(r.isu)); assert.ok(r.riset && r.riset.angle.length === 3); });
});
uji('riset: tautan markdown dibersihkan', () => { const x = JSON.parse(JSON.stringify(risetSah)); x.pembanding[0].tautan = '[KaryaKarsa](https://karyakarsa.com/a)'; const r = NV.validasiRiset(PAKET, inpR, jawabR(x), [], '2026-12-05'); assert.deepStrictEqual(kodeGagal(r.isu), []); assert.strictEqual(r.riset.pembanding[0].tautan, 'https://karyakarsa.com/a'); });
uji('riset: jawaban tanpa data sama sekali ditolak dengan petunjuk', () => { assert.ok(kodeGagal(NV.validasiRiset(PAKET, inpR, 'Maaf, saya tidak bisa.', [], '2026-12-05').isu).includes('format_riset')); });
uji('parser bab tetap ketat: penanda inline dirapikan, teks luar tetap ditolak', () => { const u = NV.uraiJawaban('Ini dia: ===KONSEP=== {"a":1} ===SELESAI===', ['KONSEP']); assert.ok(kodeGagal(u.isu).includes('teks_luar')); assert.ok(u.bagian.KONSEP); });
uji('prompt ubah ke format memuat format riset', () => { const t = NV.promptRisetFormat(PAKET, inpR, arsipLama); assert.ok(t.includes('===RISET===') && t.includes('PILIHAN YANG SAH')); });

console.log('v1.3: uang sebagai lapisan, romance sebagai poros');
const setRom = Object.assign({}, setelan, { genre_utama: 'romance_realistis', genre_sekunder: 'misteri_ringan', bobot_sekunder: 0.3 });
const kRom = JSON.parse(JSON.stringify(konsepBeda)); kRom.emosi_dijanjikan = ['debar', 'rindu']; kRom.trope_dipakai = ['rekan_kerja']; kRom.mekanisme_uang = ''; kRom.simpul_uang = 'Rina menabung untuk biaya kuliah adiknya.'; kRom.jenis_latar = 'kantor di kota besar'; kRom.jenis_teka_teki = 'surat_misterius';
kRom.tokoh[1].peran = 'deuteragonis';
kRom.dinamika_hubungan = { jenis: 'rival_jadi_rekan', pasangan: ['rina', 'gilang'], tarikan: 'Keduanya sama-sama keras kepala dan diam-diam saling mengagumi ketelitian masing-masing.', halangan: 'Gilang menyimpan surat lama yang menyangkut keluarga Rina dan takut kehilangan kepercayaannya.', momen_kunci: ['berbagi payung di halte kantor', 'begadang bersama menyelesaikan presentasi', 'Gilang mengembalikan surat itu'] };
uji('proyek baru bawaan: peran uang lapisan', () => { const pp = NV.buatProyek(setRom, PAKET).proyek; assert.strictEqual(NV.peranUang(pp), 'lapisan'); const t = NV.promptKonsep(pp); assert.ok(t.includes('PERAN UANG: LAPISAN') && t.includes('dinamika_hubungan') && t.includes('DEKAT DENGAN PEMBACA')); assert.ok(!t.includes('Simpul uang yang realistis: setiap cerita')); });
uji('konsep romance dengan dinamika hubungan lolos', () => { const pp = NV.buatProyek(setRom, PAKET).proyek; assert.deepStrictEqual(kodeGagal(NV.validasiKonsep(pp, jawabKonsep(kRom)).isu), []); });
uji('konsep romance tanpa dinamika ditolak', () => { const pp = NV.buatProyek(setRom, PAKET).proyek; const k = JSON.parse(JSON.stringify(kRom)); delete k.dinamika_hubungan; assert.ok(kodeGagal(NV.validasiKonsep(pp, jawabKonsep(k)).isu).includes('skema')); });
uji('konsep berlatar tambang ditolak (tidak relatable)', () => { const pp = NV.buatProyek(setRom, PAKET).proyek; const k = JSON.parse(JSON.stringify(kRom)); k.latar.tempat = 'Kota tambang batu bara'; assert.ok(kodeGagal(NV.validasiKonsep(pp, jawabKonsep(k)).isu).includes('tidak_relatable')); });
uji('aspek kritikus konsep: poros genre menggantikan simpul uang', () => { const pp = NV.buatProyek(setRom, PAKET).proyek; const a = NV.aspekKritik(pp, 'konsep').map((x) => x.id); assert.ok(a.includes('poros_genre') && !a.includes('simpul_uang')); });
uji('kerangka: simpul uang min 2 & pasangan harus sering bersama', () => { const pp = NV.buatProyek(setRom, PAKET).proyek; assert.strictEqual(NV.minSimpulUang(pp), 2); pp.konsep.final = kRom; pp.konsep.status = 'terkunci'; assert.ok(NV.promptKerangka(pp).includes('ROMANCE ADALAH POROS')); });
uji('acak benih lapisan: tanpa mekanisme & teka-teki uang, dengan dinamika', () => { for (let i = 0; i < 30; i++) { const b = NV.acakBenih(PAKET.KATALOG, [], { misteri: true, inti: false, romance: true }); assert.strictEqual(b.mekanisme_uang, ''); assert.ok(!NV.TEKA_UANG.has(b.jenis_teka_teki)); assert.ok(b.dinamika); } });

uji('konsep v1.3: id tertukar dirapikan, bukan ditolak', () => { const pp = NV.buatProyek(setRom, PAKET).proyek; const k = JSON.parse(JSON.stringify(kRom)); k.dinamika_hubungan.jenis = 'rekan_kerja'; k.jenis_teka_teki = 'surat_lama'; k.trope_dipakai = ['rekan_kerja', 'surat_lama', 'tetangga_baru', 'cinta_diam_diam']; const r = NV.validasiKonsep(pp, jawabKonsep(k)); assert.deepStrictEqual(kodeGagal(r.isu), []); assert.strictEqual(r.konsep.dinamika_hubungan.jenis, 'rival_jadi_rekan'); assert.strictEqual(r.konsep.trope_dipakai.length, 3); });
console.log('v1.3.2: JSON dengan kutip ganda di dalam teks');
uji('JSON kritikus dengan kutipan dialog mentah diperbaiki otomatis', () => { const t = '{"skor":{"hook":8},"temuan":[{"kutipan":""Aku pergi," katanya pelan.","catatan":"kata "x", lalu y"}],}'; const r = NV.uraiJSON(t, 'NILAI'); assert.ok(r.nilai, JSON.stringify(r.isu)); assert.strictEqual(r.nilai.temuan[0].kutipan, '"Aku pergi," katanya pelan.'); assert.deepStrictEqual(kodeGagal(r.isu), []); });
uji('JSON dengan baris baru mentah diperbaiki', () => { const r = NV.uraiJSON('{"a":"baris1\nbaris2"}', 'X'); assert.strictEqual(r.nilai.a, 'baris1\nbaris2'); });
uji('kutip tunggal dialog dirapikan jadi kutip lengkung', () => { assert.strictEqual(NV.rapikanKutip("'Aku pergi,' katanya."), '“Aku pergi,” katanya.'); });

console.log('v1.4: variasi sampul');
NV.KAT_GLOBAL = PAKET.KATALOG;
uji('tiga varian sampul saling berbeda gaya & komposisi, menghindari sampul arsip', () => { const pp = NV.buatProyek(setRom, PAKET).proyek; pp.konsep.final = kRom; pp.arsip = [{ judul: 'Kotabaru', sampul: { gaya: 'flat_pastel', komposisi: 'dua_dari_belakang', palet: '' } }];
  for (let i = 0; i < 20; i++) { const v = NV.variasiSampul(pp, 3); assert.strictEqual(v.length, 3); assert.strictEqual(new Set(v.map((x) => x.gaya)).size, 3); assert.strictEqual(new Set(v.map((x) => x.komposisi)).size, 3); v.forEach((x) => { assert.notStrictEqual(x.gaya, 'flat_pastel'); assert.notStrictEqual(x.komposisi, 'dua_dari_belakang'); const kp = PAKET.KATALOG.sampul.komposisi.find((q) => q.id === x.komposisi); assert.ok(kp.sudut.includes(x.sudut)); }); } });
uji('prompt sampul memuat konsep, simbol dari cerita, dan larangan meniru', () => { const pp = NV.buatProyek(setRom, PAKET).proyek; pp.konsep.final = kRom; pp.arsip = [{ judul: 'Kotabaru', sampul: { gaya: 'flat_pastel', komposisi: 'dua_dari_belakang' } }]; pp.sampul = { konsep: { gaya: 'cat_air', komposisi: 'siluet_hujan', cahaya: 'hujan_malam', sudut: 'jauh', palet: 'biru_hujan', simbol: 'berbagi payung di halte kantor' } }; const t = NV.promptSampul(pp); assert.ok(t.includes('cat air') && t.includes('payung') && t.includes('#5B8DB8') && t.includes('HARUS BERBEDA') && t.includes('Flat modern pastel')); assert.ok(NV.kandidatSimbol(pp).includes('berbagi payung di halte kantor')); });
uji('sidik karya lama mencatat sampul bawaan genre', () => { const sd = NV.sidikKarya({ id: 'x', konsep: { final: kLama }, snap: { genre_utama: { id: 'romance_realistis' } } }, PAKET.KATALOG); assert.deepStrictEqual(sd.sampul, { gaya: 'flat_pastel', komposisi: 'dua_dari_belakang', palet: '' }); });
uji('non-romance tidak diberi komposisi berdua', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; for (let i = 0; i < 40; i++) assert.ok(!NV.KOMPOSISI_BERDUA.includes(NV.acakKonsepSampul(pp).komposisi)); });

console.log('v1.5: pemisah, kata publik, lokasi fiktif, mutu, Inggris, adaptasi');
uji('pemisah adegan dengan baris tunggal dipisah ke paragraf sendiri', () => { assert.strictEqual(NV.rapikanPemisah('Satu.\n* * *\nDua.').teks, 'Satu.\n\n* * *\n\nDua.'); assert.strictEqual(NV.rapikanPemisah('Satu.\n\n* * *\n\nDua.').berubah, false); const r = NV.perbaikiTeks('Satu dua.\n***\nTiga.', { naskah: true }); assert.ok(/\n\n\* \* \*\n\n/.test(r.teks), r.teks); });
uji('kata "novela" diganti "novel" di teks publik', () => { assert.strictEqual(NV.gantiNovela('Novela byLia: baca novela ini'), 'Novel byLia: baca novel ini'); const o = NV.perbaikiPublik({ a: 'novela', b: ['Novela'] }); assert.deepStrictEqual(o, { a: 'novel', b: ['Novel'] }); });
uji('prompt tidak lagi memakai kata "novela"', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; assert.ok(!/\bnovela\b/i.test(NV.promptKonsep(pp).replace(/NOVELA STUDIO/g, ''))); });
uji('ajakan komen/DM hanya peringatan saat cara = link di bio', () => { assert.ok(NV.POLA_AJAKAN_DM.test('Komen "BLOK C" nanti aku kirim link-nya lewat DM')); assert.ok(!NV.POLA_AJAKAN_DM.test('Komen pendapatmu ya, link di bio')); });
uji('nama tempat nyata & alay ditolak, nama fiktif wajar lolos', () => { const k = (d) => NV.cekNamaTempat(d, 'x').map((i) => i.kode); assert.deepStrictEqual(k(['Kota Larasmaya', 'Kedai Teduh Pagi', 'Kompleks Taman Seruni']), []); assert.ok(k(['Samarinda']).includes('tempat_nyata')); assert.ok(k(['Kota Malang']).includes('tempat_nyata')); assert.deepStrictEqual(k(['Malang Sari Residence']), []); assert.ok(k(['Kafe Kopiii']).includes('nama_alay')); assert.ok(k(['K0ta Senja']).includes('nama_alay')); assert.ok(k(['KoTa Senja']).includes('nama_alay')); });
uji('konsep v1.5 wajib nama_tempat & menolak latar nyata', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; const kk = JSON.parse(JSON.stringify(konsep)); kk.latar.tempat = 'Bandung'; assert.ok(kodeGagal(NV.validasiKonsep(pp, jawabKonsep(kk)).isu).includes('tempat_nyata')); delete kk.nama_tempat; assert.ok(kodeGagal(NV.validasiKonsep(pp, jawabKonsep(kk)).isu).includes('skema')); });
uji('lokasi luar negeri: prompt & aspek ketepatan latar', () => { const pp = NV.buatProyek(Object.assign({}, setelan, { lokasi: { jenis: 'luar_negeri', negara: 'Jepang' } }), PAKET).proyek; assert.ok(NV.promptKonsep(pp).includes('Jepang, di kota atau daerah FIKTIF')); assert.ok(NV.aspekKritik(pp, 'bab').some((a) => a.id === 'ketepatan_latar')); assert.ok(!NV.buatProyek(Object.assign({}, setelan, { lokasi: { jenis: 'luar_negeri', negara: 'Mars' } }), PAKET).proyek); });
uji('kombinasi genre di luar matriks ditolak', () => { assert.ok(!NV.buatProyek(Object.assign({}, setelan, { genre_utama: 'horor_ringan', genre_sekunder: 'komedi_romantis' }), PAKET).proyek); });
uji('Awal Dewasa: tokoh utama < 18 tahun ditolak, tanpa label 18+', () => { const pp = NV.buatProyek(Object.assign({}, setelan, { genre_utama: 'awal_dewasa', genre_sekunder: '', pov: 'otomatis' }), PAKET).proyek; assert.ok(!/18\+/.test(PAKET.GENRE.awal_dewasa.nama)); assert.ok(NV.promptKonsep(pp).includes('minimal 18 tahun')); const kk = JSON.parse(JSON.stringify(konsep)); kk.tokoh[0].usia = 17; kk.emosi_dijanjikan = [PAKET.GENRE.awal_dewasa.palet_emosi[0], PAKET.GENRE.awal_dewasa.palet_emosi[1]]; kk.trope_dipakai = [PAKET.GENRE.awal_dewasa.trope[0].id]; assert.ok(kodeGagal(NV.validasiKonsep(pp, jawabKonsep(kk)).isu).includes('usia_tokoh')); });
uji('enam genre baru lolos skema & matriks lengkap', () => { ['komedi_romantis', 'fantasi_ringan', 'thriller_psikologis', 'petualangan', 'romansa_sejarah', 'awal_dewasa'].forEach((id) => { assert.ok(PAKET.GENRE[id], id); assert.ok(PAKET.KOMBINASI_GENRE[id], id); }); Object.entries(PAKET.KOMBINASI_GENRE).forEach(([g, d]) => d.forEach((x) => assert.ok(PAKET.GENRE[x], g + '→' + x))); });
uji('Inggris: ejaan UK, a/an, kata ganda, em dash, leksikon', () => { const en = PAKET.BAHASA.en; const kode = (t) => NV.cekEjaan(t, en).length; assert.ok(kode('Her favourite colour was grey.')); assert.ok(kode('She ate a apple.')); assert.ok(kode('It was an book.')); assert.ok(kode('She went to the the store.')); assert.strictEqual(kode('He had had enough. A one-way ticket, a university, an hour, a user.'), 0); assert.ok(kodeGagal(NV.cekBatasKonten('They started to make out in the car.', PAKET.DNA, [])).length); });
uji('Inggris: perbaikiTeks tidak mengubah kata Inggris & prompt memuat bahasa keluaran', () => { const r = NV.perbaikiTeks('She looked dimana-mana? No: she walked dirumah.', { bahasa: 'en' }); assert.ok(r.teks.includes('dirumah')); const pp = NV.buatProyek(Object.assign({}, setelan, { bahasa: 'en' }), PAKET).proyek; assert.ok(NV.promptKonsep(pp).includes('BAHASA KELUARAN: ENGLISH')); assert.ok(NV.aspekKritik(pp, 'bab').some((a) => a.id === 'kefasihan')); });
// mutu lintas bab & novel
const proyekSelesai = () => { const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; pp.kerangka.final = kerangka; pp.kerangka.status = 'terkunci'; NV.pastikanBab(pp).forEach((b, i) => { b.status = 'terkunci'; b.final = { naskah: `Pagi itu Rina lalu menatap Dodi dengan sorot mata ragu. Bab ${i + 1} berjalan. Ia lalu menatap Dodi dengan sorot mata yang sama.\n\n* * *\n\nRina pulang membawa kunci.`, ringkasan: { ringkasan: 'x' }, kritik: { skor: { hook: 7, emosi: 8, gaya_suara: 7, batas_konten: 10 }, masalah: [{ aspek: 'gaya_suara' }] } }; }); return pp; };
uji('laporan mutu: rata-rata, aspek lemah, frasa berulang', () => { const L = NV.laporanMutu(proyekSelesai()); assert.strictEqual(L.rata.gaya_suara, 7); assert.ok(L.lemah.some((x) => x.id === 'gaya_suara')); assert.ok(L.frasa.some((f) => f.frasa.includes('menatap dodi dengan sorot') || f.frasa.includes('dengan sorot mata')), JSON.stringify(L.frasa)); });
uji('pelajaran novel lama masuk prompt bab novel baru', () => { const lama = proyekSelesai(); const pel = NV.pelajaranDari([lama]); assert.ok(pel && pel.lemah.length); const baru = NV.buatProyek(setelan, PAKET, { pelajaran: pel }).proyek; baru.konsep.final = konsep; baru.konsep.status = 'terkunci'; baru.kerangka.final = kerangka; baru.kerangka.status = 'terkunci'; assert.ok(NV.promptBab(baru, 1).includes('CATATAN MUTU DARI NOVEL byLia SEBELUMNYA')); });
uji('pengulangan lintas bab hanya PERINGATAN', () => { const pp = proyekSelesai(); pp.bab[3].status = 'belum'; const isu = NV.cekUlangAntarbab(pp, 4, 'Ia lalu menatap Dodi dengan sorot mata tajam.'); assert.ok(isu.length && isu.every((x) => x.tingkat === 'PERINGATAN')); });
// adaptasi
uji('adaptasi: proyek baru dengan glosarium, kerangka ikut sumber', () => { const src = proyekSelesai(); const r = NV.buatAdaptasi(src, PAKET, { bahasa: 'en' }); assert.ok(r.proyek, JSON.stringify(r.isu)); const a = r.proyek; assert.ok(NV.adaptasi(a)); assert.strictEqual(a.snap.bahasa.id, 'en'); assert.ok(NV.syaratTahap(a, 1)); assert.strictEqual(NV.syaratTahap(a, 'glosarium'), null); assert.ok(NV.promptUntuk(a, 'glosarium').teks.includes('===GLOSARIUM===')); assert.ok(!NV.buatAdaptasi(a, PAKET).proyek); });
uji('adaptasi: glosarium dikunci → bab terbuka; validasi kesetiaan menolak bab pendek & sisa bahasa', () => { const a = NV.buatAdaptasi(proyekSelesai(), PAKET, { bahasa: 'en' }).proyek; const g = { judul: 'The Wrong Address', judul_alternatif: ['Block C'], tagline: 'A small mistake that opens a big door.', judul_bab: Array.from({ length: a.setelan.target_bab }, (_, i) => 'Chapter Title ' + (i + 1)), glosarium: [{ asli: 'Rina', en: '', perlakuan: 'tetap' }, { asli: 'Dodi', en: '', perlakuan: 'tetap' }, { asli: 'kunci', en: 'key', perlakuan: 'terjemahkan' }, { asli: 'Pagi', en: 'Morning', perlakuan: 'terjemahkan' }, { asli: 'Bab', en: 'Chapter', perlakuan: 'terjemahkan' }] };
  const r = NV.terimaDraf(a, 'glosarium', `===GLOSARIUM===\n${JSON.stringify(g)}\n===SELESAI===`); assert.strictEqual(r.status, 'lulus', JSON.stringify(r.draf.isu)); assert.ok(NV.kunci(a, 'glosarium').ok); assert.strictEqual(NV.judulBuku(a), 'The Wrong Address'); assert.strictEqual(NV.syaratTahap(a, 1), null);
  const pendek = NV.validasiAdaptasiBab(a, 1, '===BAB 1===\n===NASKAH===\nRina left.\n===SELESAI==='); assert.ok(kodeGagal(pendek.isu).includes('kesetiaan')); assert.ok(kodeGagal(pendek.isu).includes('adegan'));
  const indo = NV.validasiAdaptasiBab(a, 1, `===BAB 1===\n===NASKAH===\n${a.sumber.bab[0].naskah}\n===SELESAI===`); assert.ok(kodeGagal(indo.isu).includes('sisa_bahasa'), JSON.stringify(indo.isu));
  const en = 'In the morning Rina looked at Dodi with doubtful eyes. Chapter 1 went on. She looked at Dodi the same way again, and then she smiled.\n\n* * *\n\nRina went home carrying the key.'; const ok = NV.validasiAdaptasiBab(a, 1, `===BAB 1===\n===NASKAH===\n${en}\n===SELESAI===`); assert.ok(!kodeGagal(ok.isu).includes('adegan') && !kodeGagal(ok.isu).includes('sisa_bahasa'), JSON.stringify(ok.isu));
  const kr = NV.promptKritikBab(a, 1, en); assert.ok(kr.includes('NASKAH SUMBER') && kr.includes('kesetiaan') && kr.includes('kefasihan')); });

console.log('v1.6: tingkat sentuhan, konteks, mesin penasaran, bab gratis, tagar');
const dnaP = (st) => NV.buatProyek(Object.assign({}, setelan, { sentuhan: st }), PAKET).proyek.snap.dna;
const kodeK = (t, dna) => NV.cekBatasKonten(t, dna, []).map((x) => x.tingkat + ':' + x.kode);
uji('"malam pertama" biasa lolos; dengan konteks intim ditolak/dikonfirmasi', () => { const d = dnaP('manis'); assert.deepStrictEqual(kodeK('Itu malam pertamanya menjaga toko sendirian. Malam pertama di toko terasa panjang.', d), []); assert.ok(kodeK('Malam pertama setelah akad, di kamar pengantin, ia melepas kerudung dan mendekat ke ranjang.', d).includes('GAGAL:konten')); assert.ok(kodeK('Ia mendesah lelah, lalu memeluk ibunya.', d).every((x) => x !== 'GAGAL:konten')); });
uji('proyek lama (tanpa konteks di DNA) juga tidak salah blokir "malam pertama"', () => { const lama = JSON.parse(JSON.stringify(PAKET.DNA)); delete lama.batas_konten.konteks; delete lama.batas_konten.pemicu; delete lama.batas_konten.sentuhan; lama.batas_konten.leksikon.push('malam pertama'); assert.deepStrictEqual(kodeK('Malam pertama di toko itu sepi.', lama), []); });
uji('tingkat sentuhan: manis izinkan ciuman, hangat & bersih menolak', () => { const t = 'Di bawah lampu teras, Bagas mencium bibir Rina sebentar, lalu mereka sama-sama tertawa canggung.'; assert.ok(!kodeK(t, dnaP('manis')).includes('GAGAL:konten')); assert.ok(kodeK(t, dnaP('hangat')).includes('GAGAL:konten')); assert.ok(kodeK(t, dnaP('bersih')).includes('GAGAL:konten')); assert.ok(!kodeK('Bagas memeluk Rina lama sekali.', dnaP('hangat')).includes('GAGAL:konten')); assert.ok(kodeK('Mereka bercumbu.', dnaP('manis')).includes('GAGAL:konten')); });
uji('sentuhan bawaan: manis; religi: hangat; prompt memuat tingkat sentuhan', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; assert.strictEqual(NV.sentuhan(pp).id, 'manis'); assert.ok(NV.promptKonsep(pp).includes('[TINGKAT SENTUHAN: MANIS]')); assert.strictEqual(NV.sentuhanBawaan('religi_islami'), 'hangat'); });
uji('mesin penasaran: bab 1 wajib 2 pertanyaan & ada pertanyaan menggantung setelah bab gratis', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; const k = JSON.parse(JSON.stringify(kerangka)); k.bab[0].pertanyaan_dibuka = [k.bab[0].pertanyaan_dibuka[0]]; assert.ok(kodeGagal(NV.validasiKerangka(pp, jawabKr(k)).isu).includes('penasaran')); const k2 = JSON.parse(JSON.stringify(kerangka)); k2.bab[1].pertanyaan_dijawab = ['Q1', 'Q2']; k2.bab[2].pertanyaan_dijawab = ['Q3', 'Q4']; k2.bab[3].pertanyaan_dijawab = []; k2.bab[4].pertanyaan_dijawab = ['Q5']; k2.bab[N - 1].pertanyaan_dijawab = ['Q11']; assert.ok(kodeGagal(NV.validasiKerangka(pp, jawabKr(k2)).isu).includes('penasaran')); });
uji('prompt bab gratis memuat target & ambang 8; bab berbayar ambang 7', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; pp.kerangka.final = kerangka; pp.kerangka.status = 'terkunci'; NV.pastikanBab(pp); const t1 = NV.promptBab(pp, 1); assert.ok(t1.includes('[TARGET BAB 1') && t1.includes('penasaran (ambang 8)') && t1.includes('Q1: Siapa')); assert.ok(NV.aspekKritik(pp, 'bab', 4).every((a) => a.id !== 'penasaran')); });
uji('bab gratis: skor 7 setelah satu perbaikan lulus dengan peringatan', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; pp.kerangka.final = kerangka; pp.kerangka.status = 'terkunci'; NV.pastikanBab(pp);
  const t = nsk1; const krit = (sk) => { const kal = NV.kalimat(t); const skor = {}; const bukti = {}; const masalah = []; NV.aspekKritik(pp, 'bab', 1).forEach((a) => { skor[a.id] = a.id === 'batas_konten' ? 10 : (a.id === 'penasaran' ? sk : 8); bukti[a.id] = kal[3]; }); masalah.push({ aspek: 'penasaran', kutipan: kal[3], masalah: 'akhir kurang menggantung', saran: 'potong paragraf terakhir' }); return `===NILAI===\n${JSON.stringify({ skor, bukti, masalah, catatan_editor: 'x' })}\n===SELESAI===`; };
  NV.terimaDraf(pp, 1, jawabanBab(1, t, ringkasanBab(1, t))); assert.strictEqual(pp.bab[0].status, 'menunggu_kritik'); NV.terimaKritik(pp, 1, krit(7)); assert.strictEqual(pp.bab[0].status, 'kritik_gagal');
  NV.terimaDraf(pp, 1, jawabanBab(1, t, ringkasanBab(1, t))); const r = NV.terimaKritik(pp, 1, krit(7)); assert.strictEqual(pp.bab[0].status, 'lulus'); assert.ok(r.kritik.isu.some((x) => x.kode === 'ambang_bab_gratis')); });
uji('tagar maksimal 5, #novelbylia di depan, #NovelBersih → #RomanceManis', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; const t = NV.rapikanTagar(pp, ['#A1', '#NovelBersih', '#B2', '#novelbylia', '#C3', '#D4', '#E5']); assert.strictEqual(t.length, 5); assert.strictEqual(t[0], '#novelbylia'); assert.ok(t.includes('#RomanceManis') && !t.includes('#NovelBersih')); });
uji('retensi bertahap per bab', () => { assert.deepStrictEqual(NV.retensiBertahap([{ no: 1, pembaca: 54 }, { no: 2, pembaca: 18 }, { no: 3, pembaca: 4 }]).map((x) => x.persen), [33, 22]); });

console.log('v1.8: perbaikan ringan, sunting langsung, kunci sadar, pemisah, nama emosi');
uji('varian pemisah (- * *, * * -, ***, inline) diseragamkan', () => { ['A.\n- * *\nB.', 'A.\n\n* * -\n\nB.', 'A.\n***\nB.', 'A. - * * B.', 'A.\n• * *\nB.'].forEach((x) => assert.strictEqual(NV.rapikanPemisah(x).teks, 'A.\n\n* * *\n\nB.', JSON.stringify(x))); assert.strictEqual(NV.rapikanPemisah('Harga 2 * 3 = 6.').teks, 'Harga 2 * 3 = 6.'); });
uji('peringatan emosi yang dinamai langsung (>= 3×)', () => { assert.ok(NV.cekNamaEmosi('Ada debar hangat bercampur canggung. Ia merasa sangat malu. Rasa takut naik pelan.').length); assert.strictEqual(NV.cekNamaEmosi('Ia merasa lega.').length, 0); });
const babLulusDenganMasalah = () => { const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; pp.kerangka.final = kerangka; pp.kerangka.status = 'terkunci'; NV.pastikanBab(pp);
  const t = nsk1; NV.terimaDraf(pp, 1, jawabanBab(1, t, ringkasanBab(1, t))); const kal = NV.kalimat(t); const skor = {}; const bukti = {}; NV.aspekKritik(pp, 'bab', 1).forEach((x) => { skor[x.id] = x.id === 'batas_konten' ? 10 : 8; bukti[x.id] = kal[3]; });
  const masalah = [{ aspek: 'logika', kutipan: kal[3], masalah: 'Fakta tidak sinkron dalam bab.', saran: 'Samakan detail buku catatan di kedua adegan.' }, { aspek: 'gaya_suara', kutipan: kal[4], masalah: 'Emosi dinamai langsung di narasi.', saran: 'Ganti dengan gestur yang konkret.' }];
  NV.terimaKritik(pp, 1, `===NILAI===\n${JSON.stringify({ skor, bukti, masalah, catatan_editor: 'x' })}\n===SELESAI===`); return pp; };
uji('bab lulus dengan masalah editor: prompt perbaikan ringan memuat masalah & naskah', () => { const pp = babLulusDenganMasalah(); assert.strictEqual(pp.bab[0].status, 'lulus'); assert.strictEqual(NV.masalahFakta(pp.bab[0]).length, 1); const pr = NV.promptPerbaikanRingan(pp, 1); assert.ok(pr.includes('Fakta tidak sinkron') && pr.includes('===BAB 1===') && pr.includes(nsk1.slice(0, 40))); });
uji('perbaikan ringan diterima bila perubahan kecil; status tetap lulus; kritik dibawa; masalah fakta dianggap ditangani', () => { const pp = babLulusDenganMasalah(); const lama = NV.drafTerakhir(pp.bab[0]).hasil.naskah; const kal = NV.kalimat(lama); const baru = lama.replace(kal[3], kal[3].replace(/\.$/, ', lalu ia menarik napas pelan.'));
  const r = NV.terimaPerbaikanRingan(pp, 1, `===BAB 1===\n===NASKAH===\n${baru}\n===SELESAI===`); assert.ok(r.ok, JSON.stringify(r.isu || r.pesan)); assert.strictEqual(pp.bab[0].status, 'lulus'); assert.ok(NV.drafTerakhir(pp.bab[0]).kritik); assert.strictEqual(NV.masalahFakta(pp.bab[0]).length, 0); assert.ok(NV.kunci(pp, 1, { dibaca: true }).ok); assert.ok(pp.bab[0].final.naskah.includes('menarik napas pelan')); });
uji('perbaikan ringan ditolak bila perubahan besar; naskah lama tetap', () => { const pp = babLulusDenganMasalah(); const n0 = pp.bab[0].draf.length; const r = NV.terimaPerbaikanRingan(pp, 1, prosa(960, 99), { sumber: 'manual' }); assert.ok(!r.ok); assert.ok(r.isu.some((x) => x.kode === 'perubahan_besar')); assert.strictEqual(pp.bab[0].draf.length, n0); assert.strictEqual(pp.bab[0].status, 'lulus'); });
uji('sunting langsung (manual) melewati pemeriksaan mesin yang sama', () => { const pp = babLulusDenganMasalah(); const lama = NV.drafTerakhir(pp.bab[0]).hasil.naskah; const r = NV.terimaPerbaikanRingan(pp, 1, lama.replace(/\.\s*$/, '. Bagas melumat bibir Rina.'), { sumber: 'manual' }); assert.ok(!r.ok && r.isu.some((x) => x.kode === 'konten')); });
uji('perbaikan ringan hanya untuk status lulus', () => { const pp = babLulusDenganMasalah(); NV.kunci(pp, 1, { dibaca: true }); assert.ok(!NV.terimaPerbaikanRingan(pp, 1, 'x', { sumber: 'manual' }).ok); });

uji('pengulangan lintas bab: rangkaian yang memuat nama tempat/tokoh tidak dihitung', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; const s = NV.kataNamaDiri(pp, 'Ia duduk di sudut kedai kopi Ruang Temu. Lalu Sekar datang, dan Bima Aditya menyapa.'); ['ruang', 'temu', 'sekar', 'bima', 'aditya'].forEach((w) => assert.ok(s.has(w), w)); assert.ok(!s.has('lalu') && !s.has('ia')); });

console.log('v1.14: kritikus lebih toleran & kotak kode');
uji('kutipan gabungan, beda satu kata, dan karangan dibedakan', () => { const src = NV.untukBanding('Ia menutup laptop. Tidak ada perubahan struktur data lagi.\n\nPagi itu hujan.\n\nBahu Larasati yang sejak pukul tujuh pagi tadi menegang langsung turun perlahan.'); assert.strictEqual(NV.cocokKutipan(src, 'tidak ada perubahan struktur data lagi. Bahu Larasati yang sejak pukul tujuh pagi tadi menegang'), 'potongan'); assert.strictEqual(NV.cocokKutipan(src, 'Ia menutup laptop … Bahu Larasati yang sejak pukul tujuh'), 'potongan'); assert.strictEqual(NV.cocokKutipan(src, 'Bahu Larasati yang sejak pukul delapan pagi tadi menegang'), 'mirip'); assert.strictEqual(NV.cocokKutipan(src, 'Larasati menangis keras di tengah hujan deras sekali'), 'palsu'); });
uji('satu-dua kutipan karangan & aspek <8 tanpa masalah: penilaian tetap sah (peringatan)', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; pp.kerangka.final = kerangka; pp.kerangka.status = 'terkunci'; NV.pastikanBab(pp); const t = nsk1; NV.terimaDraf(pp, 1, jawabanBab(1, t, ringkasanBab(1, t)));
  const kal = NV.kalimat(t); const skor = {}; const bukti = {}; NV.aspekKritik(pp, 'bab', 1).forEach((x) => { skor[x.id] = x.id === 'batas_konten' ? 10 : 8; bukti[x.id] = kal[3]; }); bukti.hook = 'kalimat karangan yang tidak pernah ada di naskah bab ini'; skor.dramatisasi = 7;
  const r = NV.terimaKritik(pp, 1, '```text\n===NILAI===\n' + JSON.stringify({ skor, bukti, masalah: [], catatan_editor: 'Bab cukup kuat dengan beberapa catatan kecil di dalam narasinya. '.repeat(10) }) + '\n===SELESAI===\n```');
  assert.ok(r.kritik.sahFormat, JSON.stringify(r.kritik.isu)); assert.ok(r.kritik.isu.some((x) => x.kode === 'kutipan_palsu' && x.tingkat === 'PERINGATAN')); assert.ok(r.kritik.isu.some((x) => x.kode === 'kritik_tanpa_alasan')); assert.ok(NV.kata(r.kritik.nilai.catatan_editor).length <= 80); });
uji('prompt kritikus meminta kotak kode & melarang menggabung kutipan; prompt perbaikan format', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; pp.kerangka.final = kerangka; pp.kerangka.status = 'terkunci'; NV.pastikanBab(pp); const t = NV.promptKritikBab(pp, 1, nsk1); assert.ok(t.includes('```text') && t.includes('JANGAN menggabung kalimat')); assert.ok(NV.promptKritikKonsep(pp, konsep).includes('```text'));
  NV.terimaDraf(pp, 1, jawabanBab(1, nsk1, ringkasanBab(1, nsk1))); const skor = {}; const bukti = {}; NV.aspekKritik(pp, 'bab', 1).forEach((x, i) => { skor[x.id] = 8; bukti[x.id] = `kalimat karangan ke ${i} yang tidak ada di naskah`; }); const r = NV.terimaKritik(pp, 1, `===NILAI===\n${JSON.stringify({ skor, bukti, masalah: [], catatan_editor: 'x' })}\n===SELESAI===`); assert.ok(!r.kritik.sahFormat); const pf = NV.promptPerbaikiKritik(pp, 1); assert.ok(pf.includes('PERBAIKI FORMAT') && pf.includes('kalimat karangan ke 0')); });

console.log('v1.15: rubrik, bank pelajaran, romansa dewasa, uang tipis, riset 5, romance & komedi kuat');
const sRom = Object.assign({}, setelan, { genre_utama: 'romance_realistis', peran_uang: 'tipis' });
uji('semua prompt tahap memakai kotak kode', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; const pk = NV.promptKonsep(pp); assert.ok(pk.includes('SATU blok kode') && pk.includes('dimulai baris ===KONSEP===')); pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; assert.ok(NV.promptKerangka(pp).includes('dimulai baris ===KERANGKA===')); });
uji('prompt bab v1.15 memuat rubrik nilai 9/6 dan daftar periksa', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; pp.kerangka.final = kerangka; pp.kerangka.status = 'terkunci'; NV.pastikanBab(pp); const pb = NV.promptBab(pp, 5, ''); assert.ok(pb.includes('Nilai 9:') && pb.includes('Nilai 6:')); assert.ok(pb.includes('DAFTAR PERIKSA SEBELUM MENJAWAB')); assert.ok(NV.promptKonsep(NV.buatProyek(setelan, PAKET).proyek).includes('STANDAR EDITOR PROFESIONAL')); });
uji('hook & cliffhanger ambang 8 (lunak 7) di semua bab; bab terakhir tanpa cliffhanger 8', () => { const pp = NV.buatProyek(setelan, PAKET).proyek; const a8 = NV.aspekKritik(pp, 'bab', 8); assert.strictEqual(a8.find((x) => x.id === 'hook').min, 8); assert.strictEqual(a8.find((x) => x.id === 'cliffhanger').min, 8); assert.strictEqual(a8.find((x) => x.id === 'cliffhanger').lunak, 7); const aN = NV.aspekKritik(pp, 'bab', N); assert.ok(aN.find((x) => x.id === 'cliffhanger').min < 8); });
uji('romance utama: rasa_romansa & chemistry ambang 8; uang tipis tanpa simpul uang', () => { const pp = NV.buatProyek(sRom, PAKET).proyek; const a = NV.aspekKritik(pp, 'bab', 8); assert.strictEqual(a.find((x) => x.id === 'rasa_romansa').min, 8); assert.strictEqual(a.find((x) => x.id === 'chemistry').label, 'Chemistry dan getaran pasangan utama'); assert.ok(NV.uangTipis(pp)); assert.strictEqual(NV.peranUang(pp), 'lapisan'); assert.strictEqual(NV.minSimpulUang(pp), 0); assert.ok(NV.skemaKonsep(pp).props.simpul_uang.opt); assert.ok(NV.promptKonsep(pp).includes('PERAN UANG: TIPIS')); });
uji('komedi romantis: mesin_komedi & lelucon_berulang wajib; humor ambang 8', () => { const pp = NV.buatProyek(Object.assign({}, setelan, { genre_utama: 'komedi_romantis' }), PAKET).proyek; const sk = NV.skemaKonsep(pp).props; assert.ok(sk.mesin_komedi && sk.lelucon_berulang); assert.ok(NV.promptKonsep(pp).includes('mesin_komedi')); assert.strictEqual(NV.aspekKritik(pp, 'bab', 3).find((x) => x.id === 'humor').min, 8); });
uji('romansa dewasa: blok konten aktif, sentuhan manis, tetap melarang fade-to-black', () => { const pp = NV.buatProyek(Object.assign({}, sRom, { romansa_dewasa: true, sentuhan: 'bersih' }), PAKET).proyek; assert.ok(NV.romansaDewasa(pp)); assert.strictEqual(pp.snap.dna.batas_konten.sentuhan_aktif, 'manis'); const b = NV.blokKonten(pp); assert.ok(b.includes('ROMANSA DEWASA: AKTIF') && b.includes('fade-to-black')); assert.ok(!NV.romansaDewasa(NV.buatProyek(setelan, PAKET).proyek)); });
uji('bank pelajaran: penolakan mesin, masalah editor, dan catatan masuk ke prompt bab', () => { const lama = babLulusDenganMasalah(); lama.bab[0].draf[0].isu = [NV.isu('GAGAL', 'frasa_dilarang', 'Frasa "jantungnya berdegup kencang" dilarang.')]; lama.catatan.push({ waktu: '2026-12-01T00:00:00Z', teks: 'Jangan buka bab dengan alarm ponsel.', jenis: 'gaya' });
  const B = NV.bankPelajaran([lama], [{ waktu: '2026-12-02T00:00:00Z', teks: 'Kurangi kata ternyata.' }]); assert.ok(B.butir.some((x) => x.jenis === 'editor' && x.id === 'logika')); assert.ok(B.butir.some((x) => x.jenis === 'mesin' && x.id === 'frasa_dilarang')); assert.strictEqual(B.catatan.length, 2);
  const pp = NV.buatProyek(setelan, PAKET).proyek; pp.konsep.final = konsep; pp.konsep.status = 'terkunci'; pp.kerangka.final = kerangka; pp.kerangka.status = 'terkunci'; NV.pastikanBab(pp); pp.bank = B; const pb = NV.promptBab(pp, 1, ''); assert.ok(pb.includes('BANK PELAJARAN') && pb.includes('alarm ponsel') && pb.includes('jantungnya berdegup')); });
uji('kerangka romance utama: interaksi pasangan < 25% adegan ditolak', () => { const pp = NV.buatProyek(sRom, PAKET).proyek; const k = JSON.parse(JSON.stringify(konsep)); k.simpul_uang = ''; k.dinamika_hubungan = { jenis: 'rival_jadi_rekan', pasangan: [k.tokoh[0].id, k.tokoh[1].id], tarikan: 'Keduanya sama-sama keras kepala dan diam-diam saling mengagumi cara kerja masing-masing.', halangan: 'Masa lalu keluarga yang saling menyalahkan membuat keduanya menahan diri.', momen_kunci: ['bertemu', 'tertarik', 'retak'] }; pp.konsep.final = k; pp.konsep.status = 'terkunci';
  const n1 = k.tokoh[0].nama.split(' ')[0]; const n2 = k.tokoh[1].nama.split(' ')[0]; const bab = [{ adegan: ['Ia sendirian di kantor', 'Rapat keluarga'] }, { adegan: ['Pasar pagi', `${n1} dan ${n2} bertengkar`] }, { adegan: ['Hujan', 'Telepon ibu', 'Malam sepi'] }];
  assert.ok(NV.cekPorosRomance(pp, k, bab).some((x) => x.kode === 'poros_romance' && x.tingkat === 'GAGAL')); const bab2 = [{ adegan: [`${n1} menunggu ${n2}`, 'Rapat'] }, { adegan: [`${n2} mengantar ${n1}`, `${n1} menatap ${n2}`] }]; assert.strictEqual(NV.cekPorosRomance(pp, k, bab2).length, 0); });
uji('riset 5 ide: diurutkan menurut skor, kalibrasi & kelemahan diperiksa', () => { const x = JSON.parse(JSON.stringify(risetSah)); const sk = (v) => Object.fromEntries(NV.KRITERIA_RISET.map((k) => [k.id, v])); x.angle = [6, 9, 7, 9.4, 8].map((v, i) => Object.assign(angle((i % 3) + 1, 'warisan_rumah', 'profesi ' + i), { peran: '', skor: sk(Math.round(v)), alasan_skor: 'Premis kuat, taruhan pribadi, mesin konflik bertahan sampai akhir cerita.', kelemahan: i === 0 ? 'tidak ada' : 'Latar kurang khas dibanding pembanding.', bukti_pasar: 'Trope ini ramai di KaryaKarsa tahun ini.' }));
  const r = NV.validasiRiset(PAKET, inpR, jawabR(x), [], '2026-12-05'); assert.deepStrictEqual(kodeGagal(r.isu), []); assert.strictEqual(r.riset.angle.length, 5); assert.deepStrictEqual(r.riset.angle.map((a) => a.total), [9, 9, 8, 7, 6]); const p2 = kodeP(r.isu); assert.ok(p2.includes('riset_kalibrasi') && p2.includes('riset_kelemahan')); assert.ok(!p2.includes('riset_jumlah')); });

console.log('Toleransi format: panjang naskah, ringkasan, bukti kritikus');
uji('naskah ≤10% di atas batas hanya peringatan; lebih dari itu ditolak', () => { const [, kMax] = NV.rentangKataBab(p, 2); const isi = (k) => Array.from({ length: Math.ceil(k / 10) }, (_, i) => `Ia membuka pintu ${i} dan melihat lorong panjang yang gelap.`).join(' '); const a = NV.analisisNaskah(isi(kMax * 1.05), p.snap.bahasa).kata; assert.ok(a > kMax);
  const r1 = NV.validasiBab(p, 2, jawabanBab(2, isi(kMax * 1.05), ringkasanBab(2, isi(50)))); assert.ok(!kodeGagal(r1.isu).includes('panjang')); assert.ok(r1.isu.some((x) => x.kode === 'panjang_lebih'));
  const r2 = NV.validasiBab(p, 2, jawabanBab(2, isi(kMax * 1.2), ringkasanBab(2, isi(50)))); assert.ok(kodeGagal(r2.isu).includes('panjang')); });
uji('ringkasan kepanjangan & fakta_baru berlebih dirapikan otomatis', () => { const r = { ringkasan: Array.from({ length: 30 }, (_, i) => `Kalimat ringkasan nomor ${i} berjalan.`).join(' '), fakta_baru: Array.from({ length: 13 }, (_, i) => `Fakta ${i}`) }; const isu = []; NV.rapikanRingkasan(r, isu); assert.ok(NV.kata(r.ringkasan).length <= 150 && /\.$/.test(r.ringkasan)); assert.strictEqual(r.fakta_baru.length, 10); assert.ok(isu.every((x) => x.tingkat === 'INFO')); });
uji('bukti batas_konten null/daftar tidak membuat penilaian tidak sah', () => { const pp = JSON.parse(JSON.stringify(p)); const aspek = NV.aspekKritik(pp, 'bab', 1); const kal = NV.kalimat(NV.drafTerakhir(pp.bab[0]).hasil.naskah); const skor = {}; const bukti = {}; aspek.forEach((a) => { skor[a.id] = a.id === 'batas_konten' ? 10 : 8; bukti[a.id] = a.id === 'batas_konten' ? null : [kal[3]]; });
  const v = NV.validasiKritik(pp, 'bab', `===NILAI===\n${JSON.stringify({ skor, bukti, masalah: [], catatan_editor: 'Baik.' })}\n===SELESAI===`, NV.drafTerakhir(pp.bab[0]).hasil.naskah, 1); assert.deepStrictEqual(v.isu.filter((x) => x.tingkat === 'GAGAL').map((x) => x.pesan), []); assert.strictEqual(v.nilai.bukti.batas_konten, NV.TANPA_PELANGGARAN); });

console.log(`\n${lulus} uji lulus${process.exitCode ? ' — ADA YANG GAGAL' : ''}.`);
