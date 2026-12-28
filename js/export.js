/* ==========================================================================
   NOVELA STUDIO — EKSPOR & GRAFIS (tanpa AI)
   EPUB 3, DOCX, PDF (pdfmake: nomor halaman & daftar isi bernomor), TXT per bab,
   sampul depan & belakang, monogram, ornamen, kartu promo, paket promosi, mockup
   ========================================================================== */
(function (root) {
  'use strict';
  const NV = root.NV;
  const E = {};

  const escX = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const tahunIni = () => new Date().getFullYear();
  E.namaBerkas = (s) => String(s || 'novela').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim() || 'novela';

  // ----------------------------------------------------------------------
  // STRUKTUR BUKU (dipakai semua format)
  // ----------------------------------------------------------------------
  // Semua teks keluaran dibersihkan: tanda pisah panjang diganti, pemisah adegan selalu di paragraf sendiri (berlaku juga untuk novel lama)
  E.bersih = (t) => NV.rapikanPemisah(NV.perbaikiTanda(t).teks).teks;
  E.publik = (t) => NV.gantiNovela(E.bersih(t));
  // Label keluaran per bahasa
  E.LABEL = {
    id: { bab: 'Bab', epilog: 'Epilog', bonus: 'Bonus Edisi Lengkap', isi: 'Daftar Isi', hak: 'Hak Cipta', persembahan: 'Persembahan', catatan: 'Catatan Penulis', tentang: (n) => `Tentang ${n}`, karya: (n) => `Karya Lain ${n}`, lanjut: 'Lanjutkan Membaca', sampul: 'Sampul', belakang: 'Sampul belakang', halaman: 'Halaman',
      hakcipta: (j, th, pen) => [`${j}`, `© ${th} ${pen}. Hak cipta dilindungi undang-undang.`, 'Dilarang memperbanyak sebagian atau seluruh isi buku ini dalam bentuk apa pun tanpa izin tertulis dari penulis.', 'Buku ini adalah karya fiksi. Nama, tokoh, tempat, dan peristiwa merupakan hasil imajinasi; kemiripan dengan kejadian atau orang nyata adalah kebetulan belaka.'],
      sampel: (a, b) => `Ini adalah sampel bacaan (Bab ${a}-${b}).`, lanjutIsi: (j) => `Cerita ini berlanjut di edisi lengkap "${j}".`, penutupKarya: (h) => `Temukan karya byLia lainnya di Instagram ${h}`, oleh: 'karya',
      geser: 'Geser →', tentangCerita: 'Tentang cerita ini', baca: 'Baca sekarang', epilogEks: 'Epilog · eksklusif edisi lengkap', linkBio: (h) => `Link di bio ${h}`, tayang: (n) => `Bab ${n} sudah tayang`, tayangTgl: (n, t) => `Bab ${n} tayang ${t}`, tamat: 'Tamat' },
    en: { bab: 'Chapter', epilog: 'Epilogue', bonus: 'Complete Edition Bonus', isi: 'Contents', hak: 'Copyright', persembahan: 'Dedication', catatan: "Author's Note", tentang: (n) => `About ${n}`, karya: (n) => `More by ${n}`, lanjut: 'Keep Reading', sampul: 'Cover', belakang: 'Back cover', halaman: 'Page',
      hakcipta: (j, th, pen) => [`${j}`, `© ${th} ${pen}. All rights reserved.`, 'No part of this book may be reproduced in any form without written permission from the author.', 'This is a work of fiction. Names, characters, places, and events are products of the imagination; any resemblance to actual persons or events is coincidental.'],
      sampel: (a, b) => `This is a reading sample (Chapters ${a}-${b}).`, lanjutIsi: (j) => `The story continues in the complete edition of "${j}".`, penutupKarya: (h) => `Find more stories by byLia on Instagram ${h}`, oleh: 'by',
      geser: 'Swipe →', tentangCerita: 'About this story', baca: 'Read now', epilogEks: 'Epilogue · complete edition exclusive', linkBio: (h) => `Link in bio ${h}`, tayang: (n) => `Chapter ${n} is out now`, tayangTgl: (n, t) => `Chapter ${n} drops ${t}`, tamat: 'The End' }
  };
  E.label = (p) => E.LABEL[p && p.snap && p.snap.bahasa && p.snap.bahasa.id === 'en' ? 'en' : 'id'];
  E.bio = (p) => { const dna = p.snap.dna; return p.snap.bahasa.id === 'en' ? (dna.bio_en || `byLia writes short, complete novels about ordinary people, everyday choices, and the ones who keep coming home. Each story can be finished in one sitting and is safe for every reader. Find more on Instagram ${dna.handle}.`) : dna.bio; };
  E.pernyataanAISingkat = (p) => (p.snap.bahasa.id === 'en' ? `This work was developed with the help of generative AI (Gemini) under the author's direction, parameters, and curation.${NV.adaptasi(p) ? ' Adapted from the Indonesian original by the same author.' : ''}` : NV.pernyataanAI(p, 'singkat'));
  // Karya lain: string lama ("Judul") atau objek { judul, tagline, sampul (dataURL) }
  E.karyaLain = (daftar) => (daftar || []).map((x) => (typeof x === 'string' ? { judul: x.replace(/^•\s*/, ''), tagline: '' } : x)).filter((x) => x && x.judul);
  E.susunBuku = (p, opsi) => {
    opsi = Object.assign({ bonus: true, pernyataan_ai: false, rentang: null }, opsi || {});
    const k = p.konsep.final; const dna = p.snap.dna; const b = p.blurb.final || {}; const L = E.label(p);
    const judul = (p.sampul && p.sampul.teks && p.sampul.teks.judul) || NV.judulBuku(p);
    const bagian = [];
    const babs = NV.pastikanBab(p).filter((x) => x.status === 'terkunci' && x.final).filter((x) => !opsi.rentang || (x.no >= opsi.rentang[0] && x.no <= opsi.rentang[1]));
    babs.forEach((x) => bagian.push({ id: 'bab' + String(x.no).padStart(2, '0'), label: `${L.bab} ${x.no}`, judul: E.publik(NV.judulBab(p, x.no)), jenis: 'bab', isi: E.bersih(x.final.naskah) }));
    if (opsi.bonus && !opsi.rentang && p.bonus && p.bonus.status === 'terkunci' && p.bonus.final) bagian.push({ id: 'epilog', label: L.epilog, judul: L.bonus, jenis: 'bab', isi: E.bersih(p.bonus.final.naskah) });
    const hakcipta = L.hakcipta(judul, opsi.tahun || tahunIni(), dna.pen_name);
    if (opsi.pernyataan_ai) hakcipta.push(E.pernyataanAISingkat(p));
    if (opsi.rentang) hakcipta.push(L.sampel(opsi.rentang[0], opsi.rentang[1]));
    const belakang = [];
    if (b.catatan_penulis && !opsi.rentang) belakang.push({ id: 'catatan', label: L.catatan, isi: E.publik(b.catatan_penulis) });
    if (opsi.rentang) belakang.push({ id: 'lanjut', label: L.lanjut, isi: `${L.lanjutIsi(judul)}\n\n${opsi.tautan_lengkap || dna.tautan_toko || ''}` });
    belakang.push({ id: 'tentang', label: L.tentang(dna.pen_name), isi: E.publik(E.bio(p)) });
    const karya = E.karyaLain(opsi.karya_lain);
    if (karya.length) belakang.push({ id: 'karya', label: L.karya(dna.pen_name), karya, penutup: L.penutupKarya(dna.handle), isi: karya.map((x) => x.tagline ? `${x.judul}\n${x.tagline}` : x.judul).join('\n\n') + `\n\n${L.penutupKarya(dna.handle)}` });
    const persembahan = String(p.persembahan || '').trim();
    return { judul, pen: dna.pen_name, bahasa: p.snap.bahasa.id, L, deskripsi: E.publik(b.blurb_panjang || k.logline), kata_kunci: (b.kata_kunci || []).map(NV.gantiNovela), hakcipta, persembahan, bagian, belakang, id: p.id };
  };

  const paragrafDari = (isi) => NV.norm(isi).split(/\n\s*\n/).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  const adalahPemisah = (x) => /^(\*\s*){3}$/.test(x.trim());
  E.paragrafDari = paragrafDari; E.adalahPemisah = adalahPemisah;

  // ----------------------------------------------------------------------
  // EPUB 3
  // ----------------------------------------------------------------------
  const CSS_EPUB = `body{font-family:Georgia,serif;line-height:1.6;margin:0 5%;}
h1{font-size:1.5em;text-align:center;margin:2.5em 0 .3em;font-weight:normal;}
h2{font-size:1em;text-align:center;margin:0 0 2em;font-style:italic;font-weight:normal;color:#555;}
p{margin:0;text-indent:1.4em;text-align:justify;}
p.awal{text-indent:0;}
p.adegan{text-indent:0;text-align:center;margin:1.2em 0;} p.adegan img{width:5em;height:auto;}
.persembahan{text-align:center;margin-top:35%;font-style:italic;} .persembahan p{text-align:center;text-indent:0;}
.monogram{text-align:center;margin:0 0 1.5em;text-indent:0;} .monogram img{width:3.5em;height:auto;}
.tengah{text-align:center;text-indent:0;}
.judulbuku{text-align:center;margin-top:30%;} .judulbuku h1{font-size:2em;margin:0;} .judulbuku p{text-align:center;text-indent:0;margin-top:1em;letter-spacing:.15em;}
.hakcipta p{text-indent:0;font-size:.8em;margin-bottom:.8em;text-align:left;}
.sampul{margin:0;padding:0;text-align:center;} .sampul img{max-width:100%;max-height:100%;}
.daftarkarya{text-align:center;margin-top:1em;} .karya{display:inline-block;width:42%;margin:0 3% 1.4em;vertical-align:top;text-align:center;page-break-inside:avoid;break-inside:avoid;} .karya.tunggal{width:70%;} .karya img{width:100%;height:auto;box-shadow:0 2px 6px rgba(0,0,0,.25);} .karya p{text-indent:0;text-align:center;} .karya .kj{font-weight:bold;margin-top:.5em;} .karya .kt{font-style:italic;font-size:.85em;color:#555;}
.penutupkarya{margin-top:1.5em;font-style:italic;}`;
  const xhtml = (judul, body, lang) => `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}"><head><meta charset="UTF-8"/><title>${escX(judul)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>${body}</body></html>`;
  const htmlBab = (bg) => {
    let awal = true; const ps = paragrafDari(bg.isi).map((x) => { if (adalahPemisah(x)) { awal = true; return '<p class="adegan"><img src="images/ornamen.png" alt="* * *"/></p>'; } const c = awal ? ' class="awal"' : ''; awal = false; return `<p${c}>${escX(x)}</p>`; }).join('\n');
    return `<section epub:type="chapter"><h1>${escX(bg.label)}</h1><h2>${escX(bg.judul)}</h2>\n${ps}</section>`;
  };

  E.epub = async (p, opsi) => {
    const B = E.susunBuku(p, opsi); const zip = new root.JSZip(); const lang = B.bahasa; const uidBuku = 'urn:uuid:' + p.id;
    zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
    zip.file('META-INF/container.xml', '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
    const O = zip.folder('OEBPS'); O.file('style.css', CSS_EPUB);
    const sampulBlob = await E.sampulBlob(p, 1600, 2560);
    O.file('images/cover.jpg', sampulBlob);
    O.file('images/ornamen.png', await kanvasKeBlob(await E.ornamen(p, 480), 'image/png'));
    O.file('images/monogram.png', await kanvasKeBlob(await E.monogram(p, 240), 'image/png'));
    if (opsi && opsi.sampul_belakang_epub) O.file('images/belakang.jpg', await kanvasKeBlob(await E.sampulBelakang(p, 1600, 2560), 'image/jpeg', 0.9));
    const item = []; const spine = []; const nav = [];
    const tambah = (id, href, judul, body, masukNav) => { O.file(href, xhtml(judul, body, lang)); item.push(`<item id="${id}" href="${href}" media-type="application/xhtml+xml"/>`); spine.push(`<itemref idref="${id}"/>`); if (masukNav) nav.push({ href, judul }); };
    tambah('sampul', 'cover.xhtml', B.L.sampul, `<div class="sampul"><img src="images/cover.jpg" alt="${B.L.sampul}"/></div>`, false);
    tambah('judulbuku', 'judul.xhtml', B.judul, `<div class="judulbuku"><p class="monogram"><img src="images/monogram.png" alt="${escX(B.pen)}"/></p><h1>${escX(B.judul)}</h1><p>${escX(B.pen)}</p></div>`, false);
    tambah('hakcipta', 'hakcipta.xhtml', B.L.hak, `<div class="hakcipta">${B.hakcipta.map((x) => `<p>${escX(x)}</p>`).join('')}</div>`, false);
    if (B.persembahan) tambah('persembahan', 'persembahan.xhtml', B.L.persembahan, `<div class="persembahan">${paragrafDari(B.persembahan).map((x) => `<p>${escX(x)}</p>`).join('')}</div>`, false);
    B.bagian.forEach((bg) => tambah(bg.id, bg.id + '.xhtml', `${bg.label}: ${bg.judul}`, htmlBab(bg), true));
    const gambarKarya = [];
    for (const bg of B.belakang) {
      if (bg.id === 'karya') {
        const kartu = [];
        for (let i = 0; i < bg.karya.length; i++) { const x = bg.karya[i]; const nama = `images/karya${i + 1}.jpg`; O.file(nama, await kanvasKeBlob(await E.sampulMiniKarya(p, x, 600), 'image/jpeg', 0.88)); gambarKarya.push(`<item id="img-karya${i + 1}" href="${nama}" media-type="image/jpeg"/>`); kartu.push(`<div class="karya${bg.karya.length === 1 ? ' tunggal' : ''}"><img src="${nama}" alt="${escX(x.judul)}"/><p class="kj">${escX(x.judul)}</p>${x.tagline ? `<p class="kt">${escX(x.tagline)}</p>` : ''}</div>`); }
        tambah(bg.id, bg.id + '.xhtml', bg.label, `<section><h1>${escX(bg.label)}</h1><div class="daftarkarya">${kartu.join('')}</div><p class="tengah penutupkarya">${escX(bg.penutup)}</p></section>`, true);
      } else tambah(bg.id, bg.id + '.xhtml', bg.label, `<section><h1>${escX(bg.label)}</h1>${paragrafDari(bg.isi).map((x) => `<p class="awal">${escX(x).replace(/\n/g, '<br/>')}</p>`).join('')}</section>`, true);
    }
    if (opsi && opsi.sampul_belakang_epub) tambah('belakang', 'belakang.xhtml', B.L.belakang, `<div class="sampul"><img src="images/belakang.jpg" alt="${B.L.belakang}"/></div>`, false);
    const navHtml = `<nav epub:type="toc" id="toc"><h1>${B.L.isi}</h1><ol>${nav.map((n) => `<li><a href="${n.href}">${escX(n.judul)}</a></li>`).join('')}</ol></nav>`;
    O.file('nav.xhtml', xhtml(B.L.isi, navHtml, lang));
    O.file('toc.ncx', `<?xml version="1.0" encoding="UTF-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${uidBuku}"/></head><docTitle><text>${escX(B.judul)}</text></docTitle><navMap>${nav.map((n, i) => `<navPoint id="n${i + 1}" playOrder="${i + 1}"><navLabel><text>${escX(n.judul)}</text></navLabel><content src="${n.href}"/></navPoint>`).join('')}</navMap></ncx>`);
    const kini = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    O.file('content.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="${lang}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="bookid">${uidBuku}</dc:identifier><dc:title>${escX(B.judul)}</dc:title><dc:creator>${escX(B.pen)}</dc:creator><dc:language>${lang}</dc:language>
<dc:description>${escX(B.deskripsi)}</dc:description>${B.kata_kunci.map((k) => `<dc:subject>${escX(k)}</dc:subject>`).join('')}
<meta property="dcterms:modified">${kini}</meta><meta name="cover" content="img-sampul"/>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
<item id="css" href="style.css" media-type="text/css"/>
<item id="img-sampul" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>
<item id="img-ornamen" href="images/ornamen.png" media-type="image/png"/>
<item id="img-monogram" href="images/monogram.png" media-type="image/png"/>
${gambarKarya.join('\n')}
${opsi && opsi.sampul_belakang_epub ? '<item id="img-belakang" href="images/belakang.jpg" media-type="image/jpeg"/>' : ''}
${item.join('\n')}
</manifest>
<spine toc="ncx">${spine.join('')}</spine>
</package>`);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip', compression: 'DEFLATE' });
  };

  // ----------------------------------------------------------------------
  // DOCX (WordprocessingML minimal)
  // ----------------------------------------------------------------------
  E.docx = async (p, opsi) => {
    const B = E.susunBuku(p, opsi); const zip = new root.JSZip();
    const run = (t, prop) => `<w:r>${prop ? `<w:rPr>${prop}</w:rPr>` : ''}<w:t xml:space="preserve">${escX(t)}</w:t></w:r>`;
    const par = (t, gaya, extra) => `<w:p><w:pPr>${gaya ? `<w:pStyle w:val="${gaya}"/>` : ''}${extra || ''}</w:pPr>${run(t)}</w:p>`;
    const putus = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    const body = [];
    body.push(par(B.judul, 'Title'), par(B.pen, 'Subtitle'), putus);
    B.hakcipta.forEach((x) => body.push(par(x, 'Kecil'))); body.push(putus);
    if (B.persembahan) { paragrafDari(B.persembahan).forEach((x) => body.push(par(x, 'Subtitle'))); body.push(putus); }
    body.push(par(B.L.isi, 'Heading1')); [...B.bagian.map((x) => `${x.label}: ${x.judul}`), ...B.belakang.map((x) => x.label)].forEach((x) => body.push(par(x, 'AwalParagraf')));
    B.bagian.forEach((bg) => {
      body.push(putus, par(bg.label, 'Heading1'), par(bg.judul, 'Heading2'));
      let awal = true; paragrafDari(bg.isi).forEach((x) => { if (adalahPemisah(x)) { body.push(par('* * *', 'Pemisah')); awal = true; return; } body.push(par(x, awal ? 'AwalParagraf' : null)); awal = false; });
    });
    B.belakang.forEach((bg) => { body.push(putus, par(bg.label, 'Heading1')); paragrafDari(bg.isi).forEach((x) => x.split('\n').forEach((l) => body.push(par(l, 'AwalParagraf')))); });
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="8391" w:h="11906"/><w:pgMar w:top="1134" w:right="1021" w:bottom="1134" w:left="1021" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const gaya = (id, nama, ppr, rpr, dasar) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nama}"/>${dasar ? `<w:basedOn w:val="${dasar}"/>` : ''}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:sz w:val="22"/><w:lang w:val="${B.bahasa === 'en' ? 'en-US' : 'id-ID'}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="312" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
${gaya('Normal', 'Normal', '<w:ind w:firstLine="397"/><w:jc w:val="both"/>', '')}
${gaya('AwalParagraf', 'Awal Paragraf', '<w:ind w:firstLine="0"/><w:jc w:val="both"/>', '', 'Normal')}
${gaya('Title', 'Title', '<w:spacing w:before="3000" w:after="240"/><w:jc w:val="center"/><w:ind w:firstLine="0"/>', '<w:sz w:val="52"/>', 'Normal')}
${gaya('Subtitle', 'Subtitle', '<w:jc w:val="center"/><w:ind w:firstLine="0"/>', '<w:sz w:val="26"/><w:spacing w:val="40"/>', 'Normal')}
${gaya('Heading1', 'heading 1', '<w:spacing w:before="1200" w:after="120"/><w:jc w:val="center"/><w:ind w:firstLine="0"/><w:outlineLvl w:val="0"/>', '<w:sz w:val="32"/>', 'Normal')}
${gaya('Heading2', 'heading 2', '<w:spacing w:after="480"/><w:jc w:val="center"/><w:ind w:firstLine="0"/><w:outlineLvl w:val="1"/>', '<w:i/><w:color w:val="555555"/>', 'Normal')}
${gaya('Pemisah', 'Pemisah Adegan', '<w:spacing w:before="240" w:after="240"/><w:jc w:val="center"/><w:ind w:firstLine="0"/>', '', 'Normal')}
${gaya('Kecil', 'Teks Kecil', '<w:spacing w:after="160"/><w:ind w:firstLine="0"/><w:jc w:val="left"/>', '<w:sz w:val="18"/>', 'Normal')}
</w:styles>`;
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
    zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    zip.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${escX(B.judul)}</dc:title><dc:creator>${escX(B.pen)}</dc:creator><dc:language>id-ID</dc:language></cp:coreProperties>`);
    zip.file('word/document.xml', doc); zip.file('word/styles.xml', styles);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
  };

  // ----------------------------------------------------------------------
  // PDF A5 dengan pdfmake (dimuat saat dibutuhkan): nomor halaman, daftar isi
  // bernomor, kepala halaman, sampul depan & belakang, ornamen adegan.
  // ----------------------------------------------------------------------
  const muatSkrip = (src) => new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = () => rej(new Error('Gagal memuat ' + src)); document.head.appendChild(sc); });
  const keBase64 = (buf) => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  const FONT_PDF = { 'lora-400.woff': 'fonts/lora-latin-400-normal.woff', 'lora-400i.woff': 'fonts/lora-latin-400-italic.woff', 'lora-700.woff': 'fonts/lora-latin-700-normal.woff', 'lora-700i.woff': 'fonts/lora-latin-700-italic.woff', 'dmserif.woff': 'fonts/dm-serif-display-latin-400-normal.woff' };
  E.muatPdfMake = async () => {
    if (!root.pdfMake) await muatSkrip('js/vendor/pdfmake.min.js');
    const pm = root.pdfMake; pm.vfs = pm.vfs || {};
    for (const [nama, url] of Object.entries(FONT_PDF)) if (!pm.vfs[nama]) { const r = await fetch(url); if (!r.ok) throw new Error('Font tidak ditemukan: ' + url); pm.vfs[nama] = keBase64(await r.arrayBuffer()); }
    pm.fonts = { Lora: { normal: 'lora-400.woff', italics: 'lora-400i.woff', bold: 'lora-700.woff', bolditalics: 'lora-700i.woff' }, DMSerif: { normal: 'dmserif.woff', italics: 'dmserif.woff', bold: 'dmserif.woff', bolditalics: 'dmserif.woff' } };
    return pm;
  };

  // Kata berhubung (masing-masing) dijaga utuh agar perataan kiri-kanan tidak menyisipkan spasi setelah tanda hubung
  const segmenPDF = (t) => { const seg = String(t).split(/(\S*\p{L}-\p{L}\S*\s?)/u).filter(Boolean).map((x) => (/\p{L}-\p{L}/u.test(x) ? { text: x, noWrap: true } : x)); return seg.length === 1 && typeof seg[0] === 'string' ? seg[0] : seg; };
  E.definisiPDF = async (p, opsi, posisi) => {
    opsi = Object.assign({ sampul_belakang: true }, opsi || {}); posisi = posisi || null;
    const B = E.susunBuku(p, opsi); const pal = E.palet(p);
    const W = 419.53, H = 595.28;
    // Sampul digambar ulang pada rasio A5 (1:1,414) agar tidak tertarik/gepeng
    const depan = (await E.gambarSampul(p, 1240, 1754)).toDataURL('image/jpeg', 0.9);
    const orn = (await E.ornamen(p, 480)).toDataURL('image/png');
    const mono = (await E.monogram(p, 240)).toDataURL('image/png');
    const isi = [];
    let halamanDepan = 0;
    // 1. sampul depan
    isi.push({ image: depan, width: W, height: H, absolutePosition: { x: 0, y: 0 } }); halamanDepan++;
    // 2. halaman judul
    isi.push({ stack: [{ image: mono, width: 52, alignment: 'center', margin: [0, 120, 0, 24] }, { text: B.judul, font: 'DMSerif', fontSize: 26, alignment: 'center', lineHeight: 1.1 }, { text: B.pen, alignment: 'center', characterSpacing: 2, margin: [0, 14, 0, 0], color: '#444' }], pageBreak: 'before' }); halamanDepan++;
    // 3. hak cipta
    isi.push({ stack: B.hakcipta.map((x) => ({ text: x, fontSize: 7.5, lineHeight: 1.25, margin: [0, 0, 0, 6], color: '#333' })), margin: [0, 250, 0, 0], pageBreak: 'before' }); halamanDepan++;
    // 4. persembahan (opsional)
    if (B.persembahan) { isi.push({ stack: paragrafDari(B.persembahan).map((x) => ({ text: x, italics: true, alignment: 'center', margin: [0, 0, 0, 6] })), margin: [24, 190, 24, 0], pageBreak: 'before' }); halamanDepan++; }
    // 5. daftar isi (manual, nomor dari lintasan pertama; halaman depan tidak dinomori)
    const entriDaftar = [...B.bagian.map((bg) => ({ id: bg.id, teks: `${bg.label} · ${bg.judul}` })), ...B.belakang.map((bg) => ({ id: 'bel_' + bg.id, teks: bg.label }))];
    const geser = posisi && posisi[B.bagian[0] ? B.bagian[0].id : ''] ? posisi[B.bagian[0].id] - 1 : 0;
    isi.push({ text: B.L.isi, font: 'DMSerif', fontSize: 18, alignment: 'center', margin: [0, 30, 0, 18], pageBreak: 'before' });
    isi.push({ table: { widths: ['*', 'auto'], body: entriDaftar.map((e) => [{ text: e.teks, fontSize: 10, margin: [0, 2, 0, 2] }, { text: posisi && posisi[e.id] ? String(posisi[e.id] - geser) : '000', fontSize: 10, alignment: 'right', margin: [0, 2, 0, 2] }]) }, layout: 'noBorders' });
    halamanDepan++;
    // 6. bab
    B.bagian.forEach((bg) => {
      isi.push({ text: '', pageBreak: 'before' });
      isi.push({ id: bg.id, text: bg.label.toUpperCase(), fontSize: 8.5, characterSpacing: 2.5, color: '#777', alignment: 'center', margin: [0, 46, 0, 6] });
      isi.push({ text: bg.judul, font: 'DMSerif', fontSize: 19, alignment: 'center', margin: [0, 0, 0, 8] });
      isi.push({ image: orn, width: 48, alignment: 'center', margin: [0, 0, 0, 22] });
      let awal = true;
      paragrafDari(bg.isi).forEach((x) => {
        if (adalahPemisah(x)) { isi.push({ image: orn, width: 54, alignment: 'center', margin: [0, 10, 0, 10] }); awal = true; return; }
        isi.push({ text: segmenPDF(x), alignment: 'justify', leadingIndent: awal ? 0 : 14, margin: [0, 0, 0, 1.5] }); awal = false;
      });
    });
    // 7. bagian belakang (karya lain: kartu bergambar)
    const kepalaBelakang = (bg) => ({ id: 'bel_' + bg.id, text: bg.label, font: 'DMSerif', fontSize: 17, alignment: 'center', margin: [0, bg.id === 'karya' ? 26 : 46, 0, 16] });
    for (const bg of B.belakang) if (bg.id === 'karya') bg._pdf = await E.kartuKaryaPDF(p, bg, kepalaBelakang(bg));
    B.belakang.forEach((bg) => {
      isi.push({ text: '', pageBreak: 'before' });
      isi.push(kepalaBelakang(bg));
      if (bg.id === 'tentang') isi.push({ image: mono, width: 40, alignment: 'center', margin: [0, 0, 0, 14] });
      if (bg.id === 'karya') { isi.push(...bg._pdf); return; }
      paragrafDari(bg.isi).forEach((x) => isi.push({ text: segmenPDF(x), alignment: 'justify', margin: [0, 0, 0, 6] }));
    });
    // 8. sampul belakang
    const adaBelakang = !!opsi.sampul_belakang && !opsi.rentang;
    if (adaBelakang) { const bel = (await E.sampulBelakang(p, 1240, 1754)).toDataURL('image/jpeg', 0.9); isi.push({ image: bel, width: W, height: H, absolutePosition: { x: 0, y: 0 }, pageBreak: 'before' }); }
    const awalIsi = geser || halamanDepan; // halaman sebelum Bab 1 tidak dinomori
    const polos = (c, n) => c <= awalIsi || (adaBelakang && c === n);
    return {
      pageSize: 'A5', pageMargins: [46, 58, 46, 58],
      info: { title: B.judul, author: B.pen, subject: B.deskripsi, keywords: B.kata_kunci.join(', '), creator: 'byLia' },
      defaultStyle: { font: 'Lora', fontSize: 10.5, lineHeight: 1.32, color: '#1a1a1a' },
      header: (c, n) => (polos(c, n) ? null : { text: c % 2 ? B.judul : B.pen, alignment: 'center', fontSize: 7.5, italics: true, color: '#888', margin: [46, 26, 46, 0] }),
      footer: (c, n) => (polos(c, n) ? null : { text: String(c - awalIsi), alignment: 'center', fontSize: 8.5, color: '#555', margin: [0, 22, 0, 0] }),
      pageBreakBefore: (node) => { if (E._posisi && node.id && node.startPosition) E._posisi[node.id] = node.startPosition.pageNumber; return false; },
      background: (c, ukuran) => (c === 1 ? { canvas: [{ type: 'rect', x: 0, y: 0, w: ukuran.width, h: ukuran.height, color: pal[2] }] } : null),
      content: isi
    };
  };

  // Halaman "Karya lain": ukuran sampul menyesuaikan jumlah judul dan panjang teks, sehingga satu halaman selalu utuh.
  // 1 judul: satu kartu besar; 2-4: dua kolom; 5-6: tiga kolom; lebih dari 6: dibagi rata ke beberapa halaman.
  E.bagiKarya = (n) => { const hal = Math.max(1, Math.ceil(n / 6)); const dasar = Math.floor(n / hal), sisa = n % hal; return Array.from({ length: hal }, (_, i) => dasar + (i < sisa ? 1 : 0)); };
  const A5_ISI = 419.53 - 92, CELAH = 16;
  // Muat atau tidaknya diukur dengan mesin PDF yang sama, bukan perkiraan
  const muatSehalaman = (pm, isi) => new Promise((res, rej) => {
    let maks = 1; const dd = { pageSize: 'A5', pageMargins: [46, 58, 46, 58], defaultStyle: { font: 'Lora', fontSize: 10.5, lineHeight: 1.32 }, content: JSON.parse(JSON.stringify(isi)), pageBreakBefore: (node) => { (node.pageNumbers || []).forEach((h) => { if (h > maks) maks = h; }); return false; } };
    try { pm.createPdf(dd).getBlob(() => res(maks === 1)); } catch (e) { rej(e); }
  });
  E.kartuKaryaPDF = async (p, bg, kepala) => {
    const pm = await E.muatPdfMake(); const out = []; const gambar = []; for (const x of bg.karya) gambar.push((await E.sampulMiniKarya(p, x, 520)).toDataURL('image/jpeg', 0.88));
    let awal = 0; const bagi = E.bagiKarya(bg.karya.length);
    for (let h = 0; h < bagi.length; h++) {
      const n = bagi[h]; const kolom = n === 1 ? 1 : n <= 4 ? 2 : 3; const lebarKolom = kolom === 1 ? A5_ISI - 60 : (A5_ISI - CELAH * (kolom - 1)) / kolom; const uj = n === 1 ? 14 : kolom === 2 ? 11 : 9.5, ut = n === 1 ? 9.5 : kolom === 2 ? 8.5 : 7.5; const mulai = awal;
      const susun = (lebar) => {
        const kartu = (k) => { const x = bg.karya[k]; return { width: lebarKolom, stack: [{ image: gambar[k], width: lebar, alignment: 'center', margin: [0, 0, 0, 7] }, { text: x.judul, font: 'DMSerif', fontSize: uj, lineHeight: 1.12, alignment: 'center', margin: [0, 0, 0, 3] }, ...(x.tagline ? [{ text: x.tagline, italics: true, fontSize: ut, lineHeight: 1.22, alignment: 'center', color: '#555' }] : [])] }; };
        const baris = []; for (let i = 0; i < n; i += kolom) { const isi = []; for (let k = i; k < Math.min(n, i + kolom); k++) isi.push(kartu(mulai + k)); baris.push({ columns: [{ width: '*', text: '' }, ...isi, { width: '*', text: '' }], columnGap: 0, unbreakable: true, margin: [0, 0, 0, 14] }); if (isi.length > 1) { const c = baris[baris.length - 1].columns; for (let k = c.length - 3; k >= 1; k--) c.splice(k + 1, 0, { width: CELAH, text: '' }); } }
        if (h === bagi.length - 1) baris.push({ text: bg.penutup, italics: true, alignment: 'center', fontSize: 9.5, color: '#444', margin: [0, 6, 0, 0] });
        else baris[baris.length - 1].margin = [0, 0, 0, 0];
        return baris;
      };
      let lebar = n === 1 ? 170 : n === 2 ? 140 : kolom === 2 ? 118 : 92; while (lebar > 44 && !(await muatSehalaman(pm, [...(h === 0 && kepala ? [kepala] : [{ text: '', margin: [0, 20, 0, 0] }]), ...susun(lebar), { text: ' ', fontSize: 8 }]))) lebar -= 4;
      if (h) out.push({ text: '', pageBreak: 'before', margin: [0, 20, 0, 0] }); out.push(...susun(lebar)); awal += n;
    }
    return out;
  };
  const keBlob = (pm, dd) => new Promise((res, rej) => { try { pm.createPdf(dd).getBlob((b) => res(b)); } catch (e) { rej(e); } });
  E.pdf = async (p, opsi) => {
    const pm = await E.muatPdfMake();
    // Lintasan 1: catat di halaman berapa setiap bab jatuh. Lintasan 2: daftar isi & nomor halaman final.
    E._posisi = {}; await keBlob(pm, await E.definisiPDF(p, opsi, null)); const posisi = E._posisi; E._posisi = null;
    return keBlob(pm, await E.definisiPDF(p, opsi, posisi));
  };

  // ----------------------------------------------------------------------
  // TXT per bab (untuk platform bab berbayar)
  // ----------------------------------------------------------------------
  E.txtPerBab = async (p) => {
    const B = E.susunBuku(p, { bonus: true, pernyataan_ai: false }); const zip = new root.JSZip();
    B.bagian.forEach((bg, i) => zip.file(`${String(i + 1).padStart(2, '0')} - ${E.namaBerkas(bg.label + ' ' + bg.judul)}.txt`, `${bg.label}\n${bg.judul}\n\n${paragrafDari(bg.isi).join('\n\n')}\n`));
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  };

  // ----------------------------------------------------------------------
  // GRAFIS: sampul, kartu promo, mockup
  // ----------------------------------------------------------------------
  const CACHE_GAMBAR = new Map();
  const muatGambar = (src) => { if (CACHE_GAMBAR.has(src)) return CACHE_GAMBAR.get(src); const pr = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = (e) => { CACHE_GAMBAR.delete(src); rej(e); }; i.src = src; }); if (CACHE_GAMBAR.size > 6) CACHE_GAMBAR.clear(); CACHE_GAMBAR.set(src, pr); return pr; };
  // Tata letak judul sampul (v1.2). Tanpa tata = "Gaya byLia" bawaan (font genre, judul di atas, rata tengah).
  E.TATA_BAWAAN = { font_judul: '', ukuran: 1, x: 0.5, y: 0.1, rata: 'center', bayangan: 'otomatis', garis_tepi: false };
  E.tataSampul = (p) => Object.assign({}, E.TATA_BAWAAN, (p.sampul && p.sampul.tata) || {});
  E.fontJudul = (p) => E.tataSampul(p).font_judul || NV.genreEfektif(p).sampul.font_judul;
  E.promosiBersih = (p) => { const pr = NV.salin(p.promosi.final); const tg = pr.tagar; const out = NV.perbaikiPublik(NV.perbaikiObjek(pr).nilai); out.tagar = NV.rapikanTagar(p, (tg || []).map(NV.gantiNovelaTagar)); return out; };
  const muatFont = async (fonts) => { try { await Promise.all(fonts.map((f) => document.fonts.load(`64px "${f}"`))); await document.fonts.ready; } catch (e) { /* lanjut dengan fallback */ } };
  const bungkusTeks = (ctx, teks, lebar) => {
    const kata = String(teks || '').split(/\s+/).filter(Boolean); const baris = []; let b = '';
    kata.forEach((k) => { const coba = b ? b + ' ' + k : k; if (ctx.measureText(coba).width > lebar && b) { baris.push(b); b = k; } else b = coba; });
    if (b) baris.push(b); return baris;
  };
  const pasTeks = (ctx, teks, font, lebar, ukuranAwal, maksBaris, ukuranMin) => {
    let u = ukuranAwal; let baris;
    while (true) { ctx.font = font.replace('{u}', u); baris = bungkusTeks(ctx, teks, lebar); const lebarMaks = Math.max(...baris.map((x) => ctx.measureText(x).width)); if ((baris.length <= maksBaris && lebarMaks <= lebar) || u <= ukuranMin) break; u = Math.floor(u * 0.93); }
    return { u, baris };
  };
  const coverFit = (ctx, img, x, y, w, h) => { const s = Math.max(w / img.width, h / img.height); const iw = img.width * s, ih = img.height * s; ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); };
  const hexKeRgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
  // ---------- warna: palet terpilih & kontras otomatis (v1.4) ----------
  const keRgb = (hex) => { const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const luminans = (rgb) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
  E.rasioKontras = (a, b) => { const la = luminans(Array.isArray(a) ? a : keRgb(a)), lb = luminans(Array.isArray(b) ? b : keRgb(b)); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  // Pilih warna teks yang terbaca di atas latar: pakai pilihan bila kontrasnya cukup, jika tidak cari yang terbaik
  E.warnaTerbaca = (latar, pilihan, kandidat, minimum) => {
    minimum = minimum || 4.5; if (pilihan && E.rasioKontras(latar, pilihan) >= minimum) return pilihan;
    return [pilihan, ...(kandidat || []), '#FFFFFF', '#1C1C1C'].filter(Boolean).sort((x, y) => E.rasioKontras(latar, y) - E.rasioKontras(latar, x))[0];
  };
  E.palet = (p) => {
    const s = (p && p.sampul) || {};
    if (Array.isArray(s.palet_kustom) && s.palet_kustom.length === 4) return s.palet_kustom;
    const kat = NV.katSampul(p); const id = s.konsep && s.konsep.palet;
    if (kat && id && s.pakai_palet !== false) { const x = kat.palet.find((q) => q.id === id); if (x) return x.warna.slice(); }
    return NV.genreEfektif(p).sampul.palet.slice();
  };
  // Rata-rata warna sebuah area kanvas (untuk memilih warna judul di atas ilustrasi)
  const rataArea = (ctx, x, y, w, h) => { try { x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y)); w = Math.max(1, Math.round(Math.min(w, ctx.canvas.width - x))); h = Math.max(1, Math.round(Math.min(h, ctx.canvas.height - y))); const d = ctx.getImageData(x, y, w, h).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 16) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return [r / n, g / n, b / n]; } catch (e) { return null; } };
  E.warnaBelakang = (p) => { const pal = E.palet(p); const s = (p && p.sampul) || {}; const latar = s.warna_belakang || pal[2]; return { latar, teks: s.warna_teks_belakang || E.warnaTerbaca(latar, pal[0], [pal[3], pal[1]]) }; };

  E.gambarSampul = async (p, w, h) => {
    const ge = NV.genreEfektif(p).sampul; const s = p.sampul || {}; const t = s.teks || {};
    const k = p.konsep.final || {}; const pal = E.palet(p);
    const judul = t.judul || NV.judulBuku(p); const tagline = t.tagline != null ? t.tagline : ((p.blurb.final && p.blurb.final.tagline) || '');
    const pen = p.snap.dna.pen_name;
    const tata = E.tataSampul(p); const fontJ = tata.font_judul || ge.font_judul;
    await muatFont([fontJ, ge.font_sub]);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    const hb = Math.min(h, w * 1.6); // ukuran huruf mengikuti proporsi buku, juga pada kanvas yang sangat tinggi (layar ponsel)
    const pakaiGambar = s.mode !== 'tipografi' && s.ilustrasi;
    if (pakaiGambar) {
      const img = await muatGambar(s.ilustrasi); coverFit(ctx, img, 0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.5); g.addColorStop(0, hexKeRgba(pal[2], 0.72)); g.addColorStop(1, hexKeRgba(pal[2], 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.5);
      const g2 = ctx.createLinearGradient(0, h * 0.8, 0, h); g2.addColorStop(0, hexKeRgba(pal[2], 0)); g2.addColorStop(1, hexKeRgba(pal[2], 0.7)); ctx.fillStyle = g2; ctx.fillRect(0, h * 0.8, w, h * 0.2);
    } else {
      ctx.fillStyle = pal[0]; ctx.fillRect(0, 0, w, h);
    }
    let warnaJudul = s.warna_judul || (pakaiGambar ? '#FFFFFF' : E.warnaTerbaca(pal[0], pal[2], [pal[1]], 3));
    const lebar = w * 0.84 * Math.min(1, 0.6 + 0.4 / Math.max(0.6, tata.ukuran)); ctx.textAlign = tata.rata; ctx.textBaseline = 'top';
    const fontStr = `{u}px "${fontJ}", Georgia, serif`;
    const ukuranAwal = Math.round(hb * 0.085 * tata.ukuran), ukuranMin = Math.round(hb * 0.03 * tata.ukuran);
    let fj;
    if (/\n/.test(judul)) {
      const brs = judul.split(/\n/).map((x) => x.trim()).filter(Boolean); let u = ukuranAwal;
      while (u > ukuranMin) { ctx.font = fontStr.replace('{u}', u); if (Math.max(...brs.map((x) => ctx.measureText(x).width)) <= lebar) break; u -= 2; }
      fj = { baris: brs, u };
    } else fj = pasTeks(ctx, judul, fontStr, lebar, ukuranAwal, 3, ukuranMin);
    // posisi: x = titik jangkar (tengah/kiri/kanan) relatif lebar, y = tepi atas blok judul relatif tinggi
    const tinggiBlok = fj.baris.length * fj.u * 1.08 + (tagline ? hb * 0.085 : 0);
    let y = Math.max(h * 0.02, Math.min(h * 0.9 - tinggiBlok, h * tata.y));
    const xJangkar = tata.rata === 'left' ? Math.max(w * 0.06, w * tata.x - lebar / 2) : tata.rata === 'right' ? Math.min(w * 0.94, w * tata.x + lebar / 2) : Math.max(lebar / 2 + w * 0.02, Math.min(w - lebar / 2 - w * 0.02, w * tata.x));
    if (!pakaiGambar) {
      // bentuk dekoratif diletakkan di ruang yang jauh dari blok judul agar teks tidak tenggelam
      const tengahJudul = (y + tinggiBlok / 2) / h; const atas = tengahJudul < 0.5; const r = Math.min(w, h) * 0.27;
      ctx.fillStyle = hexKeRgba(pal[1], 0.9); ctx.beginPath(); ctx.arc(w * 0.88, atas ? Math.max(y + tinggiBlok + r * 1.1, h * 0.72) : Math.min(y - r * 1.1, h * 0.24), r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hexKeRgba(pal[3], 0.85); ctx.fillRect(0, atas ? h * 0.84 : h * 0.06, w, h * 0.045);
      ctx.strokeStyle = hexKeRgba(pal[2], 0.25); ctx.lineWidth = Math.max(2, w * 0.004); ctx.strokeRect(w * 0.05, h * 0.035, w * 0.9, h * 0.93);
    }
    // judul otomatis: baca kecerahan area judul (ilustrasi atau latar), pilih warna yang terbaca
    if (!s.warna_judul) { const kiri = tata.rata === 'left' ? xJangkar : tata.rata === 'right' ? xJangkar - lebar : xJangkar - lebar / 2; const rata = rataArea(ctx, kiri, y, lebar, tinggiBlok); if (rata) warnaJudul = pakaiGambar ? E.warnaTerbaca(rata, '#FFFFFF', [pal[2], pal[0]], 3) : E.warnaTerbaca(rata, pal[2], [pal[1], pal[0]], 3); }
    ctx.fillStyle = warnaJudul;
    const bayang = tata.bayangan === 'kuat' ? 0.6 : tata.bayangan === 'tidak' ? 0 : (pakaiGambar ? 0.35 : 0);
    if (bayang) { ctx.shadowColor = `rgba(0,0,0,${bayang})`; ctx.shadowBlur = h * (tata.bayangan === 'kuat' ? 0.016 : 0.01); }
    fj.baris.forEach((b) => {
      ctx.font = fontStr.replace('{u}', fj.u);
      if (tata.garis_tepi) { const sb = ctx.shadowBlur; ctx.shadowBlur = 0; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, fj.u * 0.08); ctx.strokeStyle = E.rasioKontras(warnaJudul, '#000000') > 7 ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.7)'; ctx.strokeText(b, xJangkar, y); ctx.shadowBlur = sb; }
      ctx.fillText(b, xJangkar, y); y += fj.u * 1.08;
    });
    if (tagline) {
      y += hb * 0.015; const ft = pasTeks(ctx, tagline, `italic {u}px "${ge.font_sub}", Georgia, serif`, lebar * 0.9, Math.round(hb * 0.026), 2, Math.round(hb * 0.016));
      ft.baris.forEach((b) => { ctx.font = `italic ${ft.u}px "${ge.font_sub}", Georgia, serif`; ctx.fillText(b, xJangkar, y); y += ft.u * 1.3; });
    }
    ctx.shadowBlur = 0; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
    const up = Math.round(hb * 0.03); ctx.font = `600 ${up}px "${ge.font_sub}", Georgia, serif`;
    { const rata = pakaiGambar ? rataArea(ctx, w * 0.3, h * 0.9, w * 0.4, up * 1.4) : null; ctx.fillStyle = s.warna_pena || (rata ? E.warnaTerbaca(rata, '#FFFFFF', [pal[2]], 3) : E.warnaTerbaca(pal[0], pal[2], [pal[1]], 3)); }
    ctx.fillText(pen, w / 2, h * 0.93);
    return c;
  };
  const kanvasKeBlob = (c, tipe, q) => new Promise((res) => c.toBlob(res, tipe || 'image/jpeg', q || 0.92));
  // Sampul mini karya lain (rasio 1:1,6): pakai sampul tersimpan bila ada, jika tidak sampul tipografi sederhana
  E.sampulMiniKarya = async (p, x, lebar) => {
    const w = lebar || 520, h = Math.round(w * 1.6); const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    if (x && x.sampul) { try { coverFit(ctx, await muatGambar(x.sampul), 0, 0, w, h); return c; } catch (e) { /* jatuh ke tipografi */ } }
    const pal = E.palet(p); await muatFont(['DM Serif Display', 'Lora']);
    const latar = (x && x.warna) || pal[2]; ctx.fillStyle = latar; ctx.fillRect(0, 0, w, h);
    const teks = E.warnaTerbaca(latar, '#FFFFFF', [pal[0], '#111111'], 4.5);
    ctx.strokeStyle = hexKeRgba(pal[1], 0.8); ctx.lineWidth = w * 0.012; ctx.strokeRect(w * 0.07, h * 0.05, w * 0.86, h * 0.9);
    ctx.fillStyle = teks; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const f = pasTeks(ctx, (x && x.judul) || '', '{u}px "DM Serif Display", Georgia, serif', w * 0.74, Math.round(w * 0.13), 4, Math.round(w * 0.06));
    let y = h * 0.42 - (f.baris.length * f.u * 1.1) / 2; f.baris.forEach((b) => { ctx.font = `${f.u}px "DM Serif Display", Georgia, serif`; ctx.fillText(b, w / 2, y); y += f.u * 1.1; });
    ctx.font = `600 ${Math.round(w * 0.06)}px Lora, Georgia, serif`; ctx.textBaseline = 'alphabetic'; ctx.fillText(p.snap.dna.pen_name, w / 2, h * 0.88);
    return c;
  };
  E.sampulBlob = async (p, w, h) => { if (p.sampul && p.sampul.gambar_final && w === 1600 && h === 2560) return (await fetch(p.sampul.gambar_final)).blob(); return kanvasKeBlob(await E.gambarSampul(p, w, h)); };
  E.sampulDataURL = async (p, w, h) => { if (p.sampul && p.sampul.gambar_final && w === 1600 && h === 2560) return p.sampul.gambar_final; return (await E.gambarSampul(p, w, h)).toDataURL('image/jpeg', 0.9); };

  // ---------- identitas visual byLia: monogram & ornamen (digambar, tanpa aset luar) ----------
  E.monogram = async (p, ukuran, o) => {
    o = o || {};
    const pal = E.palet(p); await muatFont(['DM Serif Display']);
    const S = ukuran || 240; const c = document.createElement('canvas'); c.width = S; c.height = S; const ctx = c.getContext('2d');
    ctx.strokeStyle = pal[1]; ctx.lineWidth = S * 0.035; ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = S * 0.012; ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.38, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = o.warna || (o.terang ? pal[0] : pal[2]); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = `${Math.round(S * 0.42)}px "DM Serif Display", Georgia, serif`; ctx.fillText('b', S * 0.42, S * 0.64);
    ctx.fillStyle = pal[1]; ctx.font = `${Math.round(S * 0.36)}px "DM Serif Display", Georgia, serif`; ctx.fillText('L', S * 0.6, S * 0.66);
    return c;
  };
  E.ornamen = async (p, lebar, opsiOrn) => {
    const pal = E.palet(p); const W = lebar || 480, Hh = Math.round(W * 0.16); const garisW = opsiOrn && opsiOrn.warna ? opsiOrn.warna : pal[2];
    const c = document.createElement('canvas'); c.width = W; c.height = Hh; const ctx = c.getContext('2d'); const cy = Hh / 2;
    const belah = (x, r, warna) => { ctx.fillStyle = warna; ctx.beginPath(); ctx.moveTo(x, cy - r); ctx.lineTo(x + r, cy); ctx.lineTo(x, cy + r); ctx.lineTo(x - r, cy); ctx.closePath(); ctx.fill(); };
    const garis = (x1, x2) => { const g = ctx.createLinearGradient(x1, 0, x2, 0); g.addColorStop(0, hexKeRgba(garisW, 0)); g.addColorStop(x1 < x2 ? 1 : 0, hexKeRgba(garisW, 0.7)); ctx.strokeStyle = g; ctx.lineWidth = Math.max(2, Hh * 0.05); ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(x2, cy); ctx.stroke(); };
    garis(W * 0.06, W * 0.4); garis(W * 0.94, W * 0.6);
    belah(W / 2, Hh * 0.36, pal[1]); belah(W * 0.44, Hh * 0.16, garisW); belah(W * 0.56, Hh * 0.16, garisW);
    return c;
  };

  // ---------- kartu teks generik (promo, carousel, teaser) ----------
  E.kartuTeks = async (p, w, h, o) => {
    o = o || {}; const ge = Object.assign({}, NV.genreEfektif(p).sampul, { font_judul: E.fontJudul(p) }); const pal = E.palet(p); await muatFont([ge.font_judul, ge.font_sub, 'DM Serif Display']);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    const wb = E.warnaBelakang(p); const latarK = o.latar || wb.latar; const teksK = o.latar ? E.warnaTerbaca(o.latar, pal[0], [pal[2]]) : wb.teks;
    ctx.fillStyle = latarK; ctx.fillRect(0, 0, w, h);
    // dekorasi sudut, jauh dari area teks
    ctx.fillStyle = hexKeRgba(pal[1], 0.22); ctx.beginPath(); ctx.arc(w * 1.02, -h * 0.02, w * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hexKeRgba(pal[3], 0.16); ctx.beginPath(); ctx.arc(-w * 0.04, h * 1.02, w * 0.22, 0, Math.PI * 2); ctx.fill();
    const tepi = w * 0.09; let atas = h * 0.08; let bawah = h - h * 0.09;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = teksK;
    if (o.label) { ctx.font = `600 ${Math.round(w * 0.026)}px "${ge.font_sub}", Georgia, serif`; ctx.globalAlpha = 0.8; ctx.fillText(o.label.toUpperCase().split('').join(String.fromCharCode(8202)), w / 2, atas); ctx.globalAlpha = 1; atas += w * 0.06; }
    // kaki
    ctx.textBaseline = 'alphabetic'; ctx.font = `600 ${Math.round(w * 0.026)}px "${ge.font_sub}", Georgia, serif`; ctx.fillText(o.kaki || `${p.snap.dna.pen_name} · ${p.snap.dna.handle}`, w / 2, bawah); bawah -= w * 0.06;
    if (o.petunjuk) { ctx.font = `italic ${Math.round(w * 0.024)}px "${ge.font_sub}", Georgia, serif`; ctx.globalAlpha = 0.75; ctx.fillText(o.petunjuk, w / 2, bawah); ctx.globalAlpha = 1; bawah -= w * 0.05; }
    // sampul mini
    if (o.sampulMini) {
      const sw = w * (o.sampulBesar ? 0.46 : 0.26), sh = sw * 1.6; const sx = (w - sw) / 2, sy = bawah - sh;
      const sp = await E.gambarSampul(p, 800, 1280); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 30; ctx.drawImage(sp, sx, sy, sw, sh); ctx.shadowBlur = 0; bawah = sy - h * 0.035;
    }
    // teks utama, dipusatkan di ruang yang tersisa
    if (o.teks) {
      ctx.textBaseline = 'top'; const ruang = bawah - atas; const gaya = o.miring === false ? '' : 'italic ';
      const fontUtama = o.judulGaya ? `{u}px "${ge.font_judul}", Georgia, serif` : `${gaya}{u}px "${ge.font_sub}", Georgia, serif`;
      const besar = Math.round(w * (o.ukuran || 0.058)); const tinggiBaris = o.judulGaya ? 1.15 : 1.38;
      let f = pasTeks(ctx, o.teks, fontUtama, w - 2 * tepi, besar, 40, Math.round(w * 0.028));
      while (f.baris.length * f.u * tinggiBaris > ruang * (o.kutip ? 0.82 : 0.95) && f.u > w * 0.028) f = pasTeks(ctx, o.teks, fontUtama, w - 2 * tepi, Math.floor(f.u * 0.92), 40, Math.round(w * 0.028));
      const tinggiKutip = o.kutip ? f.u * 1.2 : 0; const total = tinggiKutip + f.baris.length * f.u * tinggiBaris;
      let y = atas + Math.max(0, (ruang - total) / 2);
      if (o.kutip) { ctx.font = `${Math.round(f.u * 2)}px "DM Serif Display", Georgia, serif`; ctx.fillStyle = E.warnaTerbaca(latarK, pal[1], [pal[3], teksK], 2.2); ctx.fillText('“', w / 2, y - f.u * 0.3); y += tinggiKutip; }
      ctx.fillStyle = teksK;
      f.baris.forEach((b) => { ctx.font = fontUtama.replace('{u}', f.u); ctx.fillText(b, w / 2, y); y += f.u * tinggiBaris; });
      if (o.subteks) { y += f.u * 0.4; const fs = pasTeks(ctx, o.subteks, `600 {u}px "${ge.font_sub}", Georgia, serif`, w - 2 * tepi, Math.round(w * 0.03), 3, Math.round(w * 0.022)); ctx.globalAlpha = 0.85; fs.baris.forEach((b) => { ctx.font = `600 ${fs.u}px "${ge.font_sub}", Georgia, serif`; ctx.fillText(b, w / 2, y); y += fs.u * 1.3; }); ctx.globalAlpha = 1; }
    }
    return c;
  };
  E.kartuPromo = async (p, w, h, kutipan, catatanBawah) => E.kartuTeks(p, w, h, { teks: kutipan, kutip: true, sampulMini: true, kaki: catatanBawah });

  // ---------- sampul belakang ----------
  E.sampulBelakang = async (p, w, h) => {
    const ge = NV.genreEfektif(p); const pal = E.palet(p); const fJ = E.fontJudul(p); await muatFont([fJ, ge.sampul.font_sub]);
    const b = p.blurb.final || {}; const k = p.konsep.final; const dna = p.snap.dna; const wb = E.warnaBelakang(p);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    ctx.fillStyle = wb.latar; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = hexKeRgba(pal[1], 0.18); ctx.beginPath(); ctx.arc(w * 0.95, h * 0.04, w * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hexKeRgba(wb.teks, 0.25); ctx.lineWidth = Math.max(2, w * 0.003); ctx.strokeRect(w * 0.05, h * 0.035, w * 0.9, h * 0.93);
    const tepi = w * 0.12; let y = h * 0.1; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = wb.teks;
    const tg = E.publik(b.tagline || ''); if (tg) { const f = pasTeks(ctx, tg, `{u}px "${fJ}", Georgia, serif`, w - 2 * tepi, Math.round(w * 0.06), 3, Math.round(w * 0.035)); f.baris.forEach((x) => { ctx.font = `${f.u}px "${fJ}", Georgia, serif`; ctx.fillText(x, w / 2, y); y += f.u * 1.15; }); y += h * 0.03; }
    const orn = await E.ornamen(p, Math.round(w * 0.3), { warna: wb.teks }); ctx.drawImage(orn, (w - orn.width) / 2, y); y += orn.height + h * 0.03;
    // area bawah (sampul mini + identitas) dipesan dulu, lalu blurb mengecil sampai muat di sisa ruang
    const sw = w * 0.2, sh = sw * (h / w), sx = tepi, sy = h * 0.93 - sh - h * 0.03;
    const batasBawah = sy - h * 0.035; const ruang = Math.max(h * 0.1, batasBawah - y);
    const blurb = E.publik(b.blurb_panjang || k.logline); ctx.textAlign = 'left';
    const fontB = `{u}px "${ge.sampul.font_sub}", Georgia, serif`; const minU = Math.round(w * 0.019);
    let f = pasTeks(ctx, blurb, fontB, w - 2 * tepi, Math.round(w * 0.032), 60, minU);
    while (f.baris.length * f.u * 1.5 > ruang && f.u > minU) f = pasTeks(ctx, blurb, fontB, w - 2 * tepi, Math.max(minU, Math.floor(f.u * 0.94)), 60, minU);
    let baris = f.baris; const muat = Math.max(1, Math.floor(ruang / (f.u * 1.5)));
    if (baris.length > muat) { baris = baris.slice(0, muat); baris[muat - 1] = baris[muat - 1].replace(/\s+\S*$/, '') + '…'; c.peringatan = 'Blurb panjang terlalu panjang untuk sampul belakang dan dipotong. Persingkat blurb_panjang atau kecilkan isinya.'; }
    baris.forEach((x) => { ctx.font = fontB.replace('{u}', f.u); ctx.fillText(x, tepi, y); y += f.u * 1.5; });
    // bawah: sampul mini + identitas
    const sp = await E.gambarSampul(p, 640, Math.round(640 * h / w)); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 24; ctx.drawImage(sp, sx, sy, sw, sh); ctx.shadowBlur = 0;
    const mono = await E.monogram(p, Math.round(w * 0.12), { warna: wb.teks }); const kx = sx + sw + w * 0.06; let ky = sy + sh * 0.3;
    ctx.drawImage(mono, kx, ky); ky += mono.height + h * 0.015;
    ctx.fillStyle = wb.teks; ctx.textBaseline = 'top';
    [[`600 ${Math.round(w * 0.036)}px "${ge.sampul.font_sub}"`, dna.pen_name], [`${Math.round(w * 0.026)}px "${ge.sampul.font_sub}"`, dna.handle]].forEach(([fn, t]) => { if (!t) return; ctx.font = fn + ', Georgia, serif'; ctx.fillText(t, kx, ky); ky += parseInt(fn.match(/(\d+)px/)[1], 10) * 1.45; });
    return c;
  };

  // ---------- paket promosi ----------
  E.tautanAjakan = (p) => { const r = p.rilis || {}; const dna = p.snap.dna; return r.tautan_ajakan === 'lynk' ? (dna.tautan_toko || '') : r.tautan_ajakan === 'karyakarsa' ? (r.url_karyakarsa || '') : r.tautan_ajakan === 'kustom' ? (r.url_kustom || '') : ''; };
  E.subteksAjakan = (p) => { const t = E.tautanAjakan(p); const L = E.label(p); const h = p.snap.dna.handle; if (t) return t.replace(/^https?:\/\//, '').replace(/\/$/, ''); return NV.caraAjakan(p) === 'bio' ? L.linkBio(h) : h; };
  E.judulTampil = (p) => ((p.sampul && p.sampul.teks && p.sampul.teks.judul ? p.sampul.teks.judul.replace(/\s*\n\s*/g, ' ') : '') || NV.judulBuku(p));
  E.gambarPromosi = async (p) => {
    if (!(p.promosi && p.promosi.final)) throw new Error('Paket promosi belum dikunci.'); const pr = E.promosiBersih(p); const L = E.label(p);
    const judul = E.judulTampil(p); const out = []; const W = 1080, Hf = 1350, Hs = 1920; const N = (pr.kutipan || []).length;
    const tambah = async (nama, c) => out.push({ nama, kanvas: c });
    await tambah('carousel/01-hook.png', await E.kartuTeks(p, W, Hf, { label: judul, teks: pr.hook, judulGaya: true, miring: false, ukuran: 0.075, petunjuk: L.geser }));
    await tambah('carousel/02-premis.png', await E.kartuTeks(p, W, Hf, { label: L.tentangCerita, teks: pr.premis, ukuran: 0.05, petunjuk: L.geser }));
    for (let i = 0; i < N; i++) await tambah(`carousel/${String(i + 3).padStart(2, '0')}-kutipan.png`, await E.kartuTeks(p, W, Hf, { label: `${L.bab} ${pr.kutipan[i].bab}`, teks: NV.rapikanKutip(pr.kutipan[i].teks, p.snap.bahasa.id), kutip: true, petunjuk: L.geser }));
    await tambah(`carousel/${String(N + 3).padStart(2, '0')}-sampul.png`, await E.kartuTeks(p, W, Hf, { label: judul, teks: (p.blurb.final && E.publik(p.blurb.final.tagline || '')) || '', ukuran: 0.045, sampulMini: true, sampulBesar: true }));
    await tambah(`carousel/${String(N + 4).padStart(2, '0')}-ajakan.png`, await E.kartuAjakan(p));
    await tambah('story/story-sampul.png', await E.kartuTeks(p, W, Hs, { label: judul, teks: pr.hook, ukuran: 0.06, sampulMini: true, sampulBesar: true, subteks: pr.cta }));
    const jadwal = (p.rilis && p.rilis.jadwal_teks) || {};
    for (const t of pr.teaser_bab || []) await tambah(`teaser-per-bab/bab-${String(t.bab).padStart(2, '0')}.png`, await E.kartuTeaser(p, t, jadwal));
    if (pr.teaser_epilog) await tambah('teaser-per-bab/epilog.png', await E.kartuTeks(p, W, Hf, { label: L.epilogEks, teks: NV.rapikanKutip(pr.teaser_epilog.kutipan, p.snap.bahasa.id), kutip: true, sampulMini: true, kaki: `${judul} · ${p.snap.dna.pen_name}` }));
    return out;
  };
  E.kartuAjakan = async (p) => { const pr = E.promosiBersih(p); return E.kartuTeks(p, 1080, 1350, { label: E.label(p).baca, teks: pr.cta, judulGaya: true, miring: false, ukuran: 0.068, subteks: E.subteksAjakan(p) }); };
  E.kartuTeaser = async (p, t, jadwal) => { const L = E.label(p); return E.kartuTeks(p, 1080, 1350, { label: `${L.bab} ${t.bab} · ${E.publik(NV.judulBab(p, t.bab))}`, teks: NV.rapikanKutip(t.kutipan, p.snap.bahasa.id), kutip: true, sampulMini: true, kaki: `${E.judulTampil(p)} · ${p.snap.dna.pen_name}${jadwal && jadwal[t.bab] ? ' · ' + jadwal[t.bab] : ''}` }); };
  E.teksPromosi = (p) => {
    const pr = E.promosiBersih(p); const tag = (pr.tagar || []).join(' '); const L = E.label(p);
    const jadwal = (p.rilis && p.rilis.jadwal_teks) || {};
    return [`MATERI PROMOSI: ${E.judulTampil(p)} (${p.snap.dna.pen_name})`, '',
      '=== CAPTION INSTAGRAM (carousel) ===', pr.caption_ig, '', tag, '',
      '=== UTAS THREADS ===', ...(pr.threads || []).map((t, i) => `${i + 1}/${pr.threads.length}\n${t}\n`), '',
      '=== CAPTION TIKTOK ===', pr.caption_tiktok, tag, '',
      '=== TEASER PER BAB ===', ...(pr.teaser_bab || []).map((t) => `${L.bab} ${t.bab}${jadwal[t.bab] ? ' (' + jadwal[t.bab] + ')' : ''}\nKutipan: "${t.kutipan}"\nCaption: ${t.caption}\n${tag}\n`), ...(pr.teaser_epilog ? [`${L.epilog}\nKutipan: "${pr.teaser_epilog.kutipan}"\nCaption: ${pr.teaser_epilog.caption}\n${tag}\n`] : [])].join('\n');
  };
  E.zipPromosi = async (p) => {
    const zip = new root.JSZip(); const g = await E.gambarPromosi(p);
    for (const x of g) zip.file(x.nama, await kanvasKeBlob(x.kanvas, 'image/png'));
    zip.file('teks-promosi.txt', E.teksPromosi(p));
    await E.isiPosting(p, zip.folder('posting'));
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  };
  // ---------- folder "posting": siap unggah per hari rilis ----------
  E.statusTayang = (p, a, b) => { const L = E.label(p); const j = (p.rilis && p.rilis.jadwal_teks) || {}; const lbl = a === b ? String(a) : `${a}-${b}`; return j[a] ? L.tayangTgl(lbl, j[a]) : L.tayang(lbl); };
  E.rencanaPosting = (p) => {
    const pr = E.promosiBersih(p); const L = E.label(p); const N = p.setelan.target_bab; const tag = (pr.tagar || []).join(' ');
    const g = Math.max(1, Math.min(N, (p.rilis && Number.isInteger(p.rilis.gratis) && p.rilis.gratis > 0) ? p.rilis.gratis : 3));
    const ajak = E.subteksAjakan(p); const pad = (n) => String(n).padStart(2, '0');
    const folder = [];
    folder.push({ nama: `01-rilis-bab-1-${g}`, caption: [pr.caption_ig, '', E.statusTayang(p, 1, g), ajak, '', tag].join('\n'), gambar: ['sampul-feed', 'hook', 'premis', ...Array.from({ length: g }, (_, i) => 'teaser:' + (i + 1)), 'ajakan'] });
    for (let n = g + 1; n <= N; n++) { const t = (pr.teaser_bab || []).find((x) => x.bab === n); folder.push({ nama: `${pad(n - g + 1)}-bab-${pad(n)}`, caption: [t ? t.caption : '', '', E.statusTayang(p, n, n), ajak, '', tag].join('\n').trim(), gambar: ['teaser:' + n] }); }
    const adaEp = !!pr.teaser_epilog;
    folder.push({ nama: `${pad(N - g + 2)}-tamat`, caption: [adaEp ? pr.teaser_epilog.caption : pr.cta, '', `${L.tamat}. ${E.judulTampil(p)}`, ajak, '', tag].join('\n'), gambar: adaEp ? ['epilog', 'ajakan'] : ['sampul-feed', 'ajakan'] });
    return folder;
  };
  E.isiPosting = async (p, dir) => {
    const pr = E.promosiBersih(p); const L = E.label(p); const judul = E.judulTampil(p); const jadwal = (p.rilis && p.rilis.jadwal_teks) || {};
    const cache = {}; const buat = async (kode) => {
      if (cache[kode]) return cache[kode];
      let c;
      if (kode === 'sampul-feed') c = await E.gambarSampul(p, 1080, 1350);
      else if (kode === 'hook') c = await E.kartuTeks(p, 1080, 1350, { label: judul, teks: pr.hook, judulGaya: true, miring: false, ukuran: 0.075, petunjuk: L.geser });
      else if (kode === 'premis') c = await E.kartuTeks(p, 1080, 1350, { label: L.tentangCerita, teks: pr.premis, ukuran: 0.05, petunjuk: L.geser });
      else if (kode === 'ajakan') c = await E.kartuAjakan(p);
      else if (kode === 'epilog') c = await E.kartuTeks(p, 1080, 1350, { label: L.epilogEks, teks: NV.rapikanKutip(pr.teaser_epilog.kutipan, p.snap.bahasa.id), kutip: true, sampulMini: true, kaki: `${judul} · ${p.snap.dna.pen_name}` });
      else { const n = +kode.split(':')[1]; const t = (pr.teaser_bab || []).find((x) => x.bab === n); c = t ? await E.kartuTeaser(p, t, jadwal) : null; }
      cache[kode] = c ? await kanvasKeBlob(c, 'image/png') : null; return cache[kode];
    };
    dir.file('sampul-feed-1080x1350.png', await buat('sampul-feed'));
    for (const fo of E.rencanaPosting(p)) {
      const d = dir.folder(fo.nama); let i = 0;
      for (const kode of fo.gambar) { const b = await buat(kode); if (!b) continue; i++; d.file(`${String(i).padStart(2, '0')}-${kode.replace(':', '-bab-')}.png`, b); }
      d.file('caption.txt', fo.caption + '\n');
    }
    dir.file('BACA-DULU.txt', [`FOLDER POSTING: ${judul}`, '', 'Setiap folder = satu unggahan. Unggah gambar sesuai urutan nomor, lalu salin caption.txt.', p.rilis && p.rilis.jadwal_teks && Object.keys(p.rilis.jadwal_teks).length ? 'Tanggal tayang diambil dari jadwal rilis.' : 'Jadwal rilis belum diisi, jadi caption memakai "sudah tayang" tanpa tanggal. Isi jadwal di tab Rilis bila ingin tanggal muncul.', `Ajakan di caption & kartu: ${E.subteksAjakan(p)}`].join('\n') + '\n');
  };
  E.zipPosting = async (p) => { const zip = new root.JSZip(); await E.isiPosting(p, zip.folder('posting')); return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }); };

  // ---------- paket unggah platform (KaryaKarsa & Novelah) ----------
  E.GENRE_PLATFORM = { romance_realistis: 'Romansa', drama_keluarga: 'Drama', misteri_ringan: 'Misteri', religi_islami: 'Religi/Spiritual', horor_ringan: 'Horor', slice_of_life: 'Slice of Life' };
  E.deskripsiBab = (p, no, pr) => {
    const b = p.blurb.final || {};
    if (no === 1) return `${E.publik(b.blurb_pendek || p.konsep.final.logline)}\n\n${NV.pernyataanAI(p, 'singkat')}`;
    if (no === 'BONUS') return pr && pr.teaser_epilog ? `"${pr.teaser_epilog.kutipan}"\n\n${pr.teaser_epilog.caption}` : 'Epilog eksklusif, hanya untuk pemilik paket lengkap.';
    const t = pr && (pr.teaser_bab || []).find((x) => x.bab === no);
    if (!t) return '(Belum ada teaser: kunci tahap Promosi dulu, atau tulis satu kalimat penggoda tanpa bocoran.)';
    return NV.jumlahKata(t.kutipan) <= 30 ? `"${NV.rapikanKutip(t.kutipan)}"\n\n${t.caption}` : t.caption;
  };
  // Penutup bab khusus platform bersambung (tidak masuk naskah buku): teaser bab berikutnya + ajakan lanjut
  E.teaserLanjut = (p, no, pr) => {
    const kr = p.kerangka.final && p.kerangka.final.bab[no - 1]; if (kr && String(kr.teaser_lanjut || '').trim()) return E.publik(kr.teaser_lanjut.trim());
    const t = pr && (pr.teaser_bab || []).find((x) => x.bab === no + 1); return t ? E.publik(t.caption) : '';
  };
  E.penutupBabPlatform = (p, no, gratis, namaPaket, pr) => {
    const N = p.setelan.target_bab; if (no >= N) return ''; const L = E.label(p); const en = p.snap.bahasa.id === 'en'; const berikut = no + 1;
    const teaser = E.teaserLanjut(p, no, pr);
    const baris = ['', '', '* * *', ''];
    if (teaser) baris.push(`${en ? 'Next, in' : 'Di'} ${L.bab} ${berikut}: ${teaser}`);
    if (no < gratis) baris.push(en ? `Keep reading: ${L.bab} ${berikut} →` : `Lanjut baca ${L.bab} ${berikut} →`);
    else if (no === gratis) baris.push(en ? `${L.bab} ${berikut} is out now. Unlock it, or get "${namaPaket}" to read all the way to the end.` : `${L.bab} ${berikut} sudah tersedia. Buka satuan, atau ambil paket "${namaPaket}" untuk membaca sampai tamat.`);
    else baris.push(en ? `Continue to ${L.bab} ${berikut} →` : `Lanjut ke ${L.bab} ${berikut} →`);
    return baris.join('\n');
  };
  E.teksPlatform = (p, opsi) => {
    opsi = Object.assign({ harga_bab: 40, harga_paket: 199, gratis: (p.rilis && Number.isInteger(p.rilis.gratis)) ? p.rilis.gratis : 3 }, opsi || {});
    const k = p.konsep.final; const b = p.blurb.final || {}; const N = p.setelan.target_bab; const dna = p.snap.dna;
    const pr = p.promosi && p.promosi.status === 'terkunci' && p.promosi.final ? E.promosiBersih(p) : null;
    const judul = E.judulTampil(p);
    const adaBonus = !!(p.bonus && p.bonus.status === 'terkunci' && p.bonus.final);
    const genre = E.GENRE_PLATFORM[p.snap.genre_utama.id] || p.snap.genre_utama.nama;
    const tag = (b.kata_kunci || []).slice(0, 5);
    const babs = NV.pastikanBab(p).filter((x) => x.status === 'terkunci' && x.final);
    const totalKata = babs.reduce((s2, x) => s2 + NV.jumlahKata(x.final.naskah), 0);
    const jadwal = (p.rilis && p.rilis.jadwal_teks) || {};
    const pad = (n) => String(n).padStart(2, '0');
    const jb = (no) => `${E.label(p).bab} ${no}: ${E.publik(NV.judulBab(p, no))}`;
    const namaPaket = `${judul}: Lengkap${adaBonus ? ' + Epilog' : ''}`;
    const berbayar = Math.max(0, N - opsi.gratis);
    const f = [];
    // ---- KaryaKarsa
    f.push({ nama: 'karyakarsa/00-PANDUAN.txt', isi: [`PANDUAN UNGGAH KARYAKARSA: ${judul} (${dna.pen_name})`, '',
      '1. Menu Seri > Buat Seri: isi dari 01-seri.txt dan unggah sampul-1200x1800.jpg. Status Seri: Berlanjut (ubah ke Tamat setelah bab terakhir terbit).',
      '2. Menu Paket > Tambah: isi dari 02-paket.txt. Masa Berlaku WAJIB "Seumur Hidup". Simpan paket ini SEBELUM membuat bab berbayar.',
      '3. Menu Karya > Tulisan, satu karya untuk setiap bab: isi Informasi Karya dari bab/NN-info.txt, klik Lanjut, lalu tempel isi bab/NN-naskah.txt di editor.',
      `   Bab 1-${opsi.gratis}: Tipe "Gratis". Bab ${opsi.gratis + 1}-${N}: Tipe "Satuan dan Paket", harga ${opsi.harga_bab} Kakoin, pilih paket "${namaPaket}".${adaBonus ? ' Epilog: Tipe "Paket" saja.' : ''}`,
      '4. Bab yang belum waktunya terbit: Review > Simpan sebagai draf. Terbitkan sesuai 03-jadwal.txt.',
      '5. Akhir setiap naskah sudah berisi teaser bab berikutnya dan ajakan "Lanjut baca". Setelah bab berikutnya terbit, ubah baris "Lanjut baca Bab N →" menjadi tautan ke bab itu (blok teks lalu ikon tautan di editor) agar pembaca tidak perlu mencari.', '',
      `Pengaturan yang sama di setiap bab: Cover = sampul yang sama dengan seri; Genre = ${genre}; Seri = ${judul}; Komentar = nyala; Konten Dewasa = mati; Tag = ${tag.join(', ')}.`,
      '', 'Catatan: KaryaKarsa belum punya fitur jadwal terbit otomatis (per Desember 2026), jadi bab diterbitkan manual dari draf.'].join('\n') });
    f.push({ nama: 'karyakarsa/01-seri.txt', isi: `JUDUL SERI:\n${judul}\n\nDESKRIPSI SERI:\n${E.publik(b.blurb_panjang || k.logline)}\n\n${NV.pernyataanAI(p, 'singkat')}\n\nGENRE SERI: ${genre}\nSTATUS SERI: Berlanjut (ubah ke Tamat setelah Bab ${N}${adaBonus ? ' dan epilog' : ''} terbit)\nKONTEN DEWASA: mati\n` });
    f.push({ nama: 'karyakarsa/02-paket.txt', isi: `NAMA DUKUNGAN:\n${namaPaket}\n\nHARGA DUKUNGAN: ${opsi.harga_paket} Kakoin\n\nDESKRIPSI:\nAkses seumur hidup ke seluruh kisah ${judul}:\n• Bab ${opsi.gratis + 1}-${N} (Bab 1-${opsi.gratis} gratis)\n${adaBonus ? '• Epilog eksklusif, hanya tersedia di paket ini\n' : ''}• Lebih hemat dibanding membeli per bab (${berbayar} × ${opsi.harga_bab} = ${berbayar * opsi.harga_bab} Kakoin)\n\nBab baru langsung terbuka untuk pemilik paket begitu tayang.\n\nMASA BERLAKU: Seumur Hidup\nBATASAN KUANTITAS: Tidak Terbatas\nSTATUS: Aktif\n` });
    const jadwalBaris = Object.keys(jadwal).length ? Array.from({ length: N }, (_, i) => `Bab ${i + 1}: ${jadwal[i + 1] || '-'}${i + 1 <= opsi.gratis ? ' (gratis)' : ''}`).join('\n') + (adaBonus ? `\nEpilog: bersama Bab ${N}` : '') : 'Jadwal belum diisi. Isi di tab 7 (Rilis & Statistik), lalu unduh ulang paket ini.';
    f.push({ nama: 'karyakarsa/03-jadwal.txt', isi: `JADWAL TERBIT: ${judul}\n\n${jadwalBaris}\n\nSetiap hari terbit: buka draf > Review > Terbitkan, lalu unggah kartu teaser bab itu (promosi.zip) ke IG/Threads dengan tautan ke halaman seri KaryaKarsa.\n` });
    const info = (no, jd, tipe, harga) => `JUDUL:\n${jd}\n\nDESKRIPSI:\n${E.deskripsiBab(p, no, pr)}\n\nTIPE: ${tipe}${harga ? `\nHARGA SATUAN: ${harga} Kakoin` : ''}${tipe !== 'Gratis' ? `\nPAKET: ${namaPaket}` : ''}\nGENRE: ${genre}\nSERI: ${judul}\nTAG: ${tag.join(', ')}\nKOMENTAR: nyala | KONTEN DEWASA: mati\n`;
    babs.forEach((x) => {
      const gratis = x.no <= opsi.gratis;
      f.push({ nama: `karyakarsa/bab/${pad(x.no)}-info.txt`, isi: info(x.no, jb(x.no), gratis ? 'Gratis' : 'Satuan dan Paket', gratis ? 0 : opsi.harga_bab) });
      f.push({ nama: `karyakarsa/bab/${pad(x.no)}-naskah.txt`, isi: E.bersih(x.final.naskah).trim() + E.penutupBabPlatform(p, x.no, opsi.gratis, namaPaket, pr) + '\n' });
    });
    if (adaBonus) {
      f.push({ nama: 'karyakarsa/bab/99-epilog-info.txt', isi: info('BONUS', 'Epilog', 'Paket', 0) });
      f.push({ nama: 'karyakarsa/bab/99-epilog-naskah.txt', isi: E.bersih(p.bonus.final.naskah).trim() + '\n' });
    }
    // ---- Novelah (FameInk)
    const syaratBab = N >= 15, syaratKata = totalKata >= 20000;
    f.push({ nama: 'novelah/00-PANDUAN.txt', isi: [`PANDUAN UNGGAH NOVELAH (aplikasi FameInk): ${judul}`, '',
      'SYARAT PENGAJUAN KONTRAK (per pengecekan Desember 2026; cek ulang di FAQ FameInk):',
      `- Minimal 15 bab: ${syaratBab ? 'TERPENUHI' : 'BELUM'} (${N} bab)`, `- Minimal 20.000 kata: ${syaratKata ? 'TERPENUHI' : 'BELUM'} (${totalKata.toLocaleString('id-ID')} kata)`, '',
      'PENTING SEBELUM MENGUNGGAH:',
      '- Ketentuan Novelah memberi lisensi permanen, non-eksklusif, dapat disublisensikan, termasuk hak menerjemahkan, untuk semua yang diunggah. Lisensi itu tetap berlaku setelah Anda berhenti.',
      '- Kontrak eksklusif melarang terbit di platform lain (termasuk KaryaKarsa dan lynk). Pilih non-eksklusif bila tetap ingin di dua tempat.',
      '- Kontrak memakai identitas KTP pemegang hak cipta; nama harus persis sama dengan KTP.', '',
      'LANGKAH:', '1. Di FameInk: buat buku baru, isi dari 01-info-buku.txt, unggah sampul (cek ukuran yang diminta aplikasi; tersedia 1600x2560 dan 1200x1800).',
      '2. Tambah bab satu per satu dari folder bab/ (judul di baris pertama, naskah di bawahnya).',
      '3. Ajukan peninjauan/kontrak setelah syarat terpenuhi.', '', adaBonus ? 'Epilog sengaja tidak disertakan agar tetap eksklusif untuk paket KaryaKarsa dan edisi lengkap.' : ''].join('\n') });
    f.push({ nama: 'novelah/01-info-buku.txt', isi: `JUDUL:\n${judul}\n\nPENULIS (nama pena): ${dna.pen_name}\n\nSINOPSIS:\n${E.publik(b.blurb_panjang || k.logline)}\n\nTAGLINE: ${E.publik(b.tagline || '')}\nGENRE: ${genre}\nTAG: ${(b.kata_kunci || []).join(', ')}\nSTATUS: Tamat\nJUMLAH BAB: ${N} | JUMLAH KATA: ${totalKata}\n\nPENGUNGKAPAN AI (cantumkan bila platform meminta):\n${NV.pernyataanAI(p, 'singkat')}\n` });
    babs.forEach((x) => f.push({ nama: `novelah/bab/${pad(x.no)}.txt`, isi: `${jb(x.no)}\n\n${E.bersih(x.final.naskah).trim()}\n` }));
    return f;
  };
  E.zipPlatform = async (p, opsi) => {
    const zip = new root.JSZip();
    E.teksPlatform(p, opsi).forEach((x) => zip.file(x.nama, x.isi));
    const s1 = await kanvasKeBlob(await E.gambarSampul(p, 1200, 1800), 'image/jpeg', 0.92);
    zip.file('karyakarsa/sampul-1200x1800.jpg', s1); zip.file('novelah/sampul-1200x1800.jpg', s1);
    zip.file('novelah/sampul-1600x2560.jpg', await E.sampulBlob(p, 1600, 2560));
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  };

  E.mockup = async (p, ukuran) => {
    const ge = NV.genreEfektif(p).sampul; const pal = E.palet(p); const W = ukuran || 1600;
    const c = document.createElement('canvas'); c.width = W; c.height = W; const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, W, W); g.addColorStop(0, pal[0]); g.addColorStop(1, hexKeRgba(pal[3], 0.6)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    const ph = W * 0.82, pw = ph * 0.49; const x = (W - pw) / 2, y = (W - ph) / 2; const r = pw * 0.12;
    const kotakBulat = (x0, y0, w0, h0, r0) => { ctx.beginPath(); ctx.moveTo(x0 + r0, y0); ctx.arcTo(x0 + w0, y0, x0 + w0, y0 + h0, r0); ctx.arcTo(x0 + w0, y0 + h0, x0, y0 + h0, r0); ctx.arcTo(x0, y0 + h0, x0, y0, r0); ctx.arcTo(x0, y0, x0 + w0, y0, r0); ctx.closePath(); };
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = W * 0.04; ctx.shadowOffsetY = W * 0.015; ctx.fillStyle = '#1b1b1f'; kotakBulat(x, y, pw, ph, r); ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    const m = pw * 0.035; ctx.save(); kotakBulat(x + m, y + m, pw - 2 * m, ph - 2 * m, r * 0.8); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(x + m, y + m, pw - 2 * m, ph - 2 * m);
    // sampul digambar ulang pada rasio layar ponsel agar judul tetap di area aman (tidak terpotong)
    const lw = pw - 2 * m, lh = ph - 2 * m; const tepiAtas = pw * 0.11; const sampul = await E.gambarSampul(p, 900, Math.round(900 * (lh - tepiAtas) / lw));
    ctx.fillStyle = E.palet(p)[2]; ctx.fillRect(x + m, y + m, lw, lh); ctx.drawImage(sampul, x + m, y + m + tepiAtas, lw, lh - tepiAtas); ctx.restore();
    ctx.fillStyle = '#1b1b1f'; kotakBulat(x + pw * 0.36, y + m * 1.4, pw * 0.28, pw * 0.06, pw * 0.03); ctx.fill();
    return c;
  };

  E.unduhBlob = (blob, nama) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  E.unduhKanvas = async (c, nama, tipe) => E.unduhBlob(await kanvasKeBlob(c, tipe || 'image/png', 0.95), nama);
  E.kanvasKeBlob = kanvasKeBlob;

  root.NVEkspor = E;
})(window);
