/* Buat berkas jawaban-AI tiruan untuk uji browser */
'use strict';
const fs = require('fs');
const F = require('./fixtures.js');
const PAKET = require('../js/packs.js');
const NV = require('../js/core.js');
const out = {};
out.konsep = `===KONSEP===\n${JSON.stringify(F.konsep)}\n===SELESAI===`;
const aspekK = NV.aspekKritik(NV.buatProyek(F.setelan, PAKET).proyek, 'konsep');
const sk = {}; const bk = {}; aspekK.forEach((a) => { sk[a.id] = a.id === 'batas_konten' ? 10 : 8; bk[a.id] = 'Sertifikat rumah dijadikan jaminan pinjaman lima puluh juta rupiah'; });
out.kritikKonsep = `===NILAI===\n${JSON.stringify({ skor: sk, bukti: bk, masalah: [], catatan_editor: 'Kuat dan menjual.' })}\n===SELESAI===`;
out.kerangka = `===KERANGKA===\n${JSON.stringify(F.kerangka)}\n===SELESAI===`;
out.bab = []; out.kritikBab = [];
const pp = NV.buatProyek(F.setelan, PAKET).proyek; const aspekB = NV.aspekKritik(pp, 'bab');
for (let n = 1; n <= F.N; n++) {
  const t = F.prosa(960, 11 + n * 7);
  out.bab.push(F.jawabanBab(n, t, F.ringkasanBab(n, t)));
  const kal = NV.kalimat(t); const s = {}; const b = {}; aspekB.forEach((a) => { s[a.id] = a.id === 'batas_konten' ? 10 : 8; b[a.id] = kal.find((x) => NV.jumlahKata(x) >= 6 && NV.jumlahKata(x) <= 30); });
  out.kritikBab.push(`===NILAI===\n${JSON.stringify({ skor: s, bukti: b, masalah: [], catatan_editor: 'Baik.' })}\n===SELESAI===`);
}
const blurb = { tagline: 'Rumah itu menyimpan utang yang tidak pernah dibicarakan', blurb_pendek: 'Rina menanggung ibu dan rumah tua keluarganya dengan gaji pegawai bank. Lalu surat koperasi datang atas nama ibu yang tidak pernah berutang, dan semua yang Rina percayai mulai retak.', blurb_panjang: Array(9).fill('Rina menjaga rumah keluarga dengan gaji yang pas-pasan setiap bulan.').join(' '), sinopsis: Array(14).fill('Rina menelusuri utang keluarga sampai menemukan kebenaran tentang ayahnya.').join(' '), kata_kunci: ['drama keluarga', 'novel keluarga', 'utang keluarga', 'novela', 'novel bersih'], catatan_penulis: Array(5).fill('Cerita ini lahir dari obrolan tentang uang di meja makan.').join(' ') };
out.blurb = `===BLURB===\n${JSON.stringify(blurb)}\n===SELESAI===`;
out.setelan = F.setelan;
fs.writeFileSync(__dirname + '/fixtures.json', JSON.stringify(out));
console.log('fixtures.json ditulis');
