/* Pemeriksaan v1.5 terhadap berkas proyek nyata: node tests/cek_novel_nyata.js proyek1.json [proyek2.json ...] */
'use strict';
const fs = require('fs');
const PAKET = require('../js/packs.js');
const NV = require('../js/core.js');
const daftar = process.argv.slice(2).map((f) => { const d = JSON.parse(fs.readFileSync(f, 'utf8')); return d.jenis === 'cadangan_novela_studio' ? d.proyek : [d]; }).flat();
daftar.forEach((p) => {
  const judul = p.konsep.final.judul;
  const bab = NV.pastikanBab(p).filter((b) => b.final);
  const pemisahTunggal = bab.filter((b) => /[^\n]\n\* \* \*\n[^\n]/.test(b.final.naskah)).length;
  const sesudah = bab.filter((b) => /[^\n]\n\* \* \*\n[^\n]/.test(NV.rapikanPemisah(b.final.naskah).teks)).length;
  const L = NV.laporanMutu(p);
  console.log(`\n== ${judul} (${bab.length} bab, prompt ${p.snap.versi_prompt}) ==`);
  console.log(`pemisah baris-tunggal: ${pemisahTunggal} bab → sesudah dirapikan: ${sesudah}`);
  console.log('rata skor:', JSON.stringify(L.rata));
  console.log('aspek lemah:', L.lemah.map((x) => `${x.id} ${x.rata}`).join(', ') || '-');
  console.log('frasa berulang:', L.frasa.slice(0, 6).map((x) => `"${x.frasa}" ×${x.n}`).join(', ') || '-');
  const promo = p.promosi && p.promosi.final ? JSON.stringify(p.promosi.final) : '';
  console.log('kata "novela" di promosi/blurb:', ((promo + JSON.stringify(p.blurb.final || {})).match(/\bnovela\b/gi) || []).length, '→ sesudah:', (JSON.stringify(NV.perbaikiPublik(JSON.parse(promo || '{}'))).match(/\bnovela\b/gi) || []).length);
  if (p.promosi && p.promosi.final) { const ajak = [p.promosi.final.cta, p.promosi.final.caption_ig]; console.log('ajakan komen/DM terdeteksi:', ajak.some((x) => NV.POLA_AJAKAN_DM.test(x || ''))); }
  if (bab.length === p.setelan.target_bab && p.kerangka.status === 'terkunci') {
    const r = NV.buatAdaptasi(p, PAKET, { bahasa: 'en' });
    console.log('adaptasi EN:', r.proyek ? `ok (${r.proyek.sumber.bab.length} bab sumber, epilog ${r.proyek.sumber.bonus ? 'ada' : 'tidak'})` : JSON.stringify(r.isu));
    if (r.proyek) { const g = NV.promptUntuk(r.proyek, 'glosarium'); console.log('prompt glosarium:', NV.jumlahKata(g.teks), 'kata'); }
  }
});
const pel = NV.pelajaranDari(daftar);
console.log('\n== Pelajaran gabungan ==');
console.log('dari:', pel && pel.dari.join('; ')); console.log('lemah:', pel && pel.lemah.map((x) => `${x.id} ${x.rata}`).join(', ')); console.log('frasa:', pel && pel.frasa.slice(0, 8).map((x) => x.frasa).join('; '));
