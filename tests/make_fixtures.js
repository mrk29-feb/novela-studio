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
  const t = F.prosa(960, 11 + n * 7); // sama dengan babT
  out.bab.push(F.jawabanBab(n, t, F.ringkasanBab(n, t)));
  const kal = NV.kalimat(t); const s = {}; const b = {}; aspekB.forEach((a) => { s[a.id] = a.id === 'batas_konten' ? 10 : 8; b[a.id] = kal.find((x) => NV.jumlahKata(x) >= 6 && NV.jumlahKata(x) <= 30); });
  out.kritikBab.push(`===NILAI===\n${JSON.stringify({ skor: s, bukti: b, masalah: [], catatan_editor: 'Baik.' })}\n===SELESAI===`);
}
const blurb = { tagline: 'Rumah itu menyimpan utang yang tidak pernah dibicarakan', blurb_pendek: 'Rina menanggung ibu dan rumah tua keluarganya dengan gaji pegawai bank. Lalu surat koperasi datang atas nama ibu yang tidak pernah berutang, dan semua yang Rina percayai mulai retak.', blurb_panjang: Array(9).fill('Rina menjaga rumah keluarga dengan gaji yang pas-pasan setiap bulan.').join(' '), sinopsis: Array(14).fill('Rina menelusuri utang keluarga sampai menemukan kebenaran tentang ayahnya.').join(' '), kata_kunci: ['drama keluarga', 'novel keluarga', 'utang keluarga', 'novela', 'novel bersih'], catatan_penulis: Array(5).fill('Cerita ini lahir dari obrolan tentang uang di meja makan.').join(' ') };
out.blurb = `===BLURB===\n${JSON.stringify(blurb)}\n===SELESAI===`;
const kalimatCocok = (t) => NV.kalimat(t).filter((x) => NV.jumlahKata(x) >= 9 && NV.jumlahKata(x) <= 40);
const babT = []; for (let n = 1; n <= F.N; n++) babT.push(F.prosa(960, 11 + n * 7));
const kata = (n, w) => Array(n).fill(w).join(' ');
out.promosi = `===PROMOSI===\n${JSON.stringify({
  hook: 'Satu surat koperasi datang atas nama ibu yang tidak pernah berutang sepeser pun',
  premis: 'Rina menanggung ibu dan rumah tua keluarganya dengan gaji pas-pasan, sampai sebuah surat koperasi membuka rahasia yang selama ini disimpan rapat oleh orang yang paling ia percaya.',
  kutipan: [1, 2, 3].map((b) => ({ bab: b, teks: kalimatCocok(babT[b - 1])[0] })),
  cta: 'Baca kisah lengkapnya sekarang, tautan ada di bio',
  caption_ig: Array(8).fill('Kadang rumah menyimpan cerita yang tidak pernah diucapkan.').join(' '),
  threads: ['Pernah merasa jadi satu-satunya yang menanggung semua tagihan rumah sendirian?', 'Rina juga begitu, sampai sebuah surat datang dan mengubah cara ia melihat keluarganya.', 'Novela terbaru byLia sudah bisa dibaca, tautan ada di bio akun kami.'],
  caption_tiktok: 'Surat koperasi itu datang atas nama ibu yang tidak pernah berutang. Lalu siapa yang meminjam?',
  tagar: ['#novelbylia', '#dramakeluarga', '#novelindonesia', '#rekomendasinovel', '#bacanovel'],
  teaser_bab: babT.map((t, i) => ({ bab: i + 1, kutipan: kalimatCocok(t)[1], caption: 'Bab baru sudah tayang malam ini, jangan sampai ketinggalan kelanjutannya.' }))
})}\n===SELESAI===`;
out.setelan = F.setelan;
fs.writeFileSync(__dirname + '/fixtures.json', JSON.stringify(out));
console.log('fixtures.json ditulis');
