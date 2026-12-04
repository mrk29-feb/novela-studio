/* ==========================================================================
   NOVELA STUDIO — EKSPOR & GRAFIS (tanpa AI)
   EPUB 3, DOCX, PDF (cetak browser), TXT per bab, sampul, kartu promo, mockup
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
  E.susunBuku = (p, opsi) => {
    opsi = Object.assign({ bonus: true, pernyataan_ai: true, rentang: null }, opsi || {});
    const k = p.konsep.final; const dna = p.snap.dna; const b = p.blurb.final || {};
    const judul = (p.sampul && p.sampul.teks && p.sampul.teks.judul) || k.judul;
    const bagian = [];
    const babs = NV.pastikanBab(p).filter((x) => x.status === 'terkunci' && x.final).filter((x) => !opsi.rentang || (x.no >= opsi.rentang[0] && x.no <= opsi.rentang[1]));
    babs.forEach((x) => bagian.push({ id: 'bab' + String(x.no).padStart(2, '0'), label: `Bab ${x.no}`, judul: p.kerangka.final.bab[x.no - 1].judul, jenis: 'bab', isi: x.final.naskah }));
    if (opsi.bonus && !opsi.rentang && p.bonus && p.bonus.status === 'terkunci' && p.bonus.final) bagian.push({ id: 'epilog', label: 'Epilog', judul: 'Bonus Edisi Lengkap', jenis: 'bab', isi: p.bonus.final.naskah });
    const hakcipta = [
      `${judul}`, `© ${opsi.tahun || tahunIni()} ${dna.pen_name}. Hak cipta dilindungi undang-undang.`,
      'Dilarang memperbanyak sebagian atau seluruh isi buku ini dalam bentuk apa pun tanpa izin tertulis dari penulis.',
      'Buku ini adalah karya fiksi. Nama, tokoh, tempat, dan peristiwa merupakan hasil imajinasi; kemiripan dengan kejadian atau orang nyata adalah kebetulan belaka.'
    ];
    if (opsi.pernyataan_ai) hakcipta.push(NV.pernyataanAI(p, 'singkat'));
    if (opsi.rentang) hakcipta.push(`Ini adalah sampel bacaan (Bab ${opsi.rentang[0]}–${opsi.rentang[1]}).`);
    const belakang = [];
    if (b.catatan_penulis && !opsi.rentang) belakang.push({ id: 'catatan', label: 'Catatan Penulis', isi: b.catatan_penulis });
    if (opsi.rentang) belakang.push({ id: 'lanjut', label: 'Lanjutkan Membaca', isi: `Cerita ini berlanjut di edisi lengkap "${judul}".\n\n${opsi.tautan_lengkap || dna.tautan_toko || ''}` });
    belakang.push({ id: 'tentang', label: `Tentang ${dna.pen_name}`, isi: `${dna.bio}${dna.tautan_toko ? '\n\nToko: ' + dna.tautan_toko : ''}` });
    if (opsi.karya_lain && opsi.karya_lain.length) belakang.push({ id: 'karya', label: `Karya Lain ${dna.pen_name}`, isi: opsi.karya_lain.map((x) => '• ' + x).join('\n') });
    return { judul, pen: dna.pen_name, bahasa: p.snap.bahasa.id, deskripsi: b.blurb_panjang || k.logline, kata_kunci: b.kata_kunci || [], hakcipta, bagian, belakang, id: p.id };
  };

  const paragrafDari = (isi) => NV.norm(isi).split(/\n\s*\n/).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  const adalahPemisah = (x) => /^(\*\s*){3}$/.test(x.trim());

  // ----------------------------------------------------------------------
  // EPUB 3
  // ----------------------------------------------------------------------
  const CSS_EPUB = `body{font-family:Georgia,serif;line-height:1.6;margin:0 5%;}
h1{font-size:1.5em;text-align:center;margin:2.5em 0 .3em;font-weight:normal;}
h2{font-size:1em;text-align:center;margin:0 0 2em;font-style:italic;font-weight:normal;color:#555;}
p{margin:0;text-indent:1.4em;text-align:justify;}
p.awal{text-indent:0;}
p.adegan{text-indent:0;text-align:center;margin:1.2em 0;letter-spacing:.3em;}
.tengah{text-align:center;text-indent:0;}
.judulbuku{text-align:center;margin-top:30%;} .judulbuku h1{font-size:2em;margin:0;} .judulbuku p{text-align:center;text-indent:0;margin-top:1em;letter-spacing:.15em;}
.hakcipta p{text-indent:0;font-size:.8em;margin-bottom:.8em;text-align:left;}
.sampul{margin:0;padding:0;text-align:center;} .sampul img{max-width:100%;max-height:100%;}`;
  const xhtml = (judul, body, lang) => `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}"><head><meta charset="UTF-8"/><title>${escX(judul)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>${body}</body></html>`;
  const htmlBab = (bg) => {
    let awal = true; const ps = paragrafDari(bg.isi).map((x) => { if (adalahPemisah(x)) { awal = true; return '<p class="adegan">* * *</p>'; } const c = awal ? ' class="awal"' : ''; awal = false; return `<p${c}>${escX(x)}</p>`; }).join('\n');
    return `<section epub:type="chapter"><h1>${escX(bg.label)}</h1><h2>${escX(bg.judul)}</h2>\n${ps}</section>`;
  };

  E.epub = async (p, opsi) => {
    const B = E.susunBuku(p, opsi); const zip = new root.JSZip(); const lang = B.bahasa; const uidBuku = 'urn:uuid:' + p.id;
    zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
    zip.file('META-INF/container.xml', '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
    const O = zip.folder('OEBPS'); O.file('style.css', CSS_EPUB);
    const sampulBlob = await E.sampulBlob(p, 1600, 2560);
    O.file('images/cover.jpg', sampulBlob);
    const item = []; const spine = []; const nav = [];
    const tambah = (id, href, judul, body, masukNav) => { O.file(href, xhtml(judul, body, lang)); item.push(`<item id="${id}" href="${href}" media-type="application/xhtml+xml"/>`); spine.push(`<itemref idref="${id}"/>`); if (masukNav) nav.push({ href, judul }); };
    tambah('sampul', 'cover.xhtml', 'Sampul', '<div class="sampul"><img src="images/cover.jpg" alt="Sampul"/></div>', false);
    tambah('judulbuku', 'judul.xhtml', B.judul, `<div class="judulbuku"><h1>${escX(B.judul)}</h1><p>${escX(B.pen)}</p></div>`, false);
    tambah('hakcipta', 'hakcipta.xhtml', 'Hak Cipta', `<div class="hakcipta">${B.hakcipta.map((x) => `<p>${escX(x)}</p>`).join('')}</div>`, false);
    B.bagian.forEach((bg) => tambah(bg.id, bg.id + '.xhtml', `${bg.label} — ${bg.judul}`, htmlBab(bg), true));
    B.belakang.forEach((bg) => tambah(bg.id, bg.id + '.xhtml', bg.label, `<section><h1>${escX(bg.label)}</h1>${paragrafDari(bg.isi).map((x) => `<p class="awal">${escX(x).replace(/\n/g, '<br/>')}</p>`).join('')}</section>`, true));
    const navHtml = `<nav epub:type="toc" id="toc"><h1>Daftar Isi</h1><ol>${nav.map((n) => `<li><a href="${n.href}">${escX(n.judul)}</a></li>`).join('')}</ol></nav>`;
    O.file('nav.xhtml', xhtml('Daftar Isi', navHtml, lang));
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
    body.push(par('Daftar Isi', 'Heading1')); [...B.bagian.map((x) => `${x.label} — ${x.judul}`), ...B.belakang.map((x) => x.label)].forEach((x) => body.push(par(x, 'AwalParagraf')));
    B.bagian.forEach((bg) => {
      body.push(putus, par(bg.label, 'Heading1'), par(bg.judul, 'Heading2'));
      let awal = true; paragrafDari(bg.isi).forEach((x) => { if (adalahPemisah(x)) { body.push(par('* * *', 'Pemisah')); awal = true; return; } body.push(par(x, awal ? 'AwalParagraf' : null)); awal = false; });
    });
    B.belakang.forEach((bg) => { body.push(putus, par(bg.label, 'Heading1')); paragrafDari(bg.isi).forEach((x) => x.split('\n').forEach((l) => body.push(par(l, 'AwalParagraf')))); });
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="8391" w:h="11906"/><w:pgMar w:top="1134" w:right="1021" w:bottom="1134" w:left="1021" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const gaya = (id, nama, ppr, rpr, dasar) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nama}"/>${dasar ? `<w:basedOn w:val="${dasar}"/>` : ''}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:sz w:val="22"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="312" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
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
  // PDF lewat jendela cetak (A5)
  // ----------------------------------------------------------------------
  E.htmlCetak = async (p, opsi) => {
    const B = E.susunBuku(p, opsi);
    const sampul = await E.sampulDataURL(p, 1600, 2560);
    const sec = B.bagian.map((bg) => {
      let awal = true; const ps = paragrafDari(bg.isi).map((x) => { if (adalahPemisah(x)) { awal = true; return '<p class="adegan">* * *</p>'; } const c = awal ? ' class="awal"' : ''; awal = false; return `<p${c}>${escX(x)}</p>`; }).join('');
      return `<section class="bab"><div class="label">${escX(bg.label)}</div><h1>${escX(bg.judul)}</h1>${ps}</section>`;
    }).join('');
    const bel = B.belakang.map((bg) => `<section class="bab"><h1>${escX(bg.label)}</h1>${paragrafDari(bg.isi).map((x) => `<p class="awal">${escX(x).replace(/\n/g, '<br>')}</p>`).join('')}</section>`).join('');
    return `<!DOCTYPE html><html lang="${B.bahasa}"><head><meta charset="utf-8"><title>${escX(B.judul)} — ${escX(B.pen)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&family=DM+Serif+Display&display=swap" rel="stylesheet">
<style>@page{size:A5;margin:18mm 15mm 20mm;} @page:first{margin:0;}
body{font-family:Lora,Georgia,serif;font-size:10.5pt;line-height:1.55;color:#111;margin:0;}
.sampul{page-break-after:always;height:210mm;width:148mm;overflow:hidden;} .sampul img{width:148mm;height:210mm;object-fit:cover;display:block;}
.judulbuku{page-break-after:always;text-align:center;padding-top:60mm;} .judulbuku h1{font-family:'DM Serif Display',serif;font-weight:400;font-size:24pt;margin:0;} .judulbuku p{letter-spacing:.2em;margin-top:6mm;}
.hakcipta{page-break-after:always;font-size:8pt;padding-top:90mm;} .hakcipta p{margin:0 0 3mm;}
.daftar{page-break-after:always;} .daftar h1{font-family:'DM Serif Display',serif;font-weight:400;text-align:center;} .daftar li{margin:1.5mm 0;}
.bab{page-break-before:always;} .bab .label{text-align:center;margin-top:25mm;font-size:9pt;letter-spacing:.25em;text-transform:uppercase;color:#666;}
.bab h1{font-family:'DM Serif Display',serif;font-weight:400;font-size:17pt;text-align:center;margin:3mm 0 12mm;}
p{margin:0;text-indent:5mm;text-align:justify;hyphens:auto;orphans:2;widows:2;} p.awal{text-indent:0;} p.adegan{text-indent:0;text-align:center;margin:4mm 0;letter-spacing:.3em;}
.petunjuk{font-family:system-ui,sans-serif;background:#fff3cd;padding:10px 14px;font-size:13px;} @media print{.petunjuk{display:none;}}</style></head><body>
<div class="petunjuk">Pilih <b>Simpan sebagai PDF</b> di jendela cetak, ukuran kertas <b>A5</b>, margin <b>Default</b>, dan aktifkan <b>Grafik latar</b>. Petunjuk ini tidak ikut tercetak.</div>
<div class="sampul"><img src="${sampul}" alt=""></div>
<div class="judulbuku"><h1>${escX(B.judul)}</h1><p>${escX(B.pen)}</p></div>
<div class="hakcipta">${B.hakcipta.map((x) => `<p>${escX(x)}</p>`).join('')}</div>
<div class="daftar"><h1>Daftar Isi</h1><ol>${B.bagian.map((x) => `<li>${escX(x.label)} — ${escX(x.judul)}</li>`).join('')}${B.belakang.map((x) => `<li>${escX(x.label)}</li>`).join('')}</ol></div>
${sec}${bel}
<script>document.fonts.ready.then(function(){setTimeout(function(){window.print();},400);});<\/script></body></html>`;
  };
  E.cetakPDF = async (p, opsi) => {
    const w = root.open('', '_blank'); if (!w) throw new Error('Jendela baru diblokir browser. Izinkan pop-up untuk halaman ini.');
    w.document.open(); w.document.write(await E.htmlCetak(p, opsi)); w.document.close();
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
  const muatGambar = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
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

  E.gambarSampul = async (p, w, h) => {
    const ge = NV.genreEfektif(p).sampul; const s = p.sampul || {}; const t = s.teks || {};
    const k = p.konsep.final || {}; const pal = ge.palet;
    const judul = t.judul || k.judul || p.setelan.judul_kerja; const tagline = t.tagline != null ? t.tagline : ((p.blurb.final && p.blurb.final.tagline) || '');
    const pen = p.snap.dna.pen_name;
    await muatFont([ge.font_judul, ge.font_sub]);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    const pakaiGambar = s.mode !== 'tipografi' && s.ilustrasi;
    if (pakaiGambar) {
      const img = await muatGambar(s.ilustrasi); coverFit(ctx, img, 0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.5); g.addColorStop(0, hexKeRgba(pal[2], 0.72)); g.addColorStop(1, hexKeRgba(pal[2], 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.5);
      const g2 = ctx.createLinearGradient(0, h * 0.8, 0, h); g2.addColorStop(0, hexKeRgba(pal[2], 0)); g2.addColorStop(1, hexKeRgba(pal[2], 0.7)); ctx.fillStyle = g2; ctx.fillRect(0, h * 0.8, w, h * 0.2);
    } else {
      ctx.fillStyle = pal[0]; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = hexKeRgba(pal[1], 0.9); ctx.beginPath(); ctx.arc(w * 0.72, h * 0.66, Math.min(w, h) * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hexKeRgba(pal[3], 0.85); ctx.fillRect(0, h * 0.78, w, h * 0.06);
      ctx.strokeStyle = hexKeRgba(pal[2], 0.25); ctx.lineWidth = Math.max(2, w * 0.004); ctx.strokeRect(w * 0.05, h * 0.035, w * 0.9, h * 0.93);
    }
    const warnaJudul = s.warna_judul || (pakaiGambar ? '#FFFFFF' : pal[2]);
    const lebar = w * 0.84; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const fj = pasTeks(ctx, judul, `{u}px "${ge.font_judul}", Georgia, serif`, lebar, Math.round(h * 0.085), 3, Math.round(h * 0.035));
    let y = h * 0.1; ctx.fillStyle = warnaJudul;
    if (pakaiGambar) { ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = h * 0.01; }
    fj.baris.forEach((b) => { ctx.font = `${fj.u}px "${ge.font_judul}", Georgia, serif`; ctx.fillText(b, w / 2, y); y += fj.u * 1.08; });
    if (tagline) {
      y += h * 0.015; const ft = pasTeks(ctx, tagline, `italic {u}px "${ge.font_sub}", Georgia, serif`, lebar * 0.9, Math.round(h * 0.026), 2, Math.round(h * 0.016));
      ft.baris.forEach((b) => { ctx.font = `italic ${ft.u}px "${ge.font_sub}", Georgia, serif`; ctx.fillText(b, w / 2, y); y += ft.u * 1.3; });
    }
    ctx.shadowBlur = 0; ctx.textBaseline = 'alphabetic';
    const up = Math.round(h * 0.03); ctx.font = `600 ${up}px "${ge.font_sub}", Georgia, serif`; ctx.fillStyle = pakaiGambar ? '#FFFFFF' : pal[2];
    ctx.fillText(pen, w / 2, h * 0.93);
    return c;
  };
  const kanvasKeBlob = (c, tipe, q) => new Promise((res) => c.toBlob(res, tipe || 'image/jpeg', q || 0.92));
  E.sampulBlob = async (p, w, h) => { if (p.sampul && p.sampul.gambar_final && w === 1600 && h === 2560) return (await fetch(p.sampul.gambar_final)).blob(); return kanvasKeBlob(await E.gambarSampul(p, w, h)); };
  E.sampulDataURL = async (p, w, h) => { if (p.sampul && p.sampul.gambar_final && w === 1600 && h === 2560) return p.sampul.gambar_final; return (await E.gambarSampul(p, w, h)).toDataURL('image/jpeg', 0.9); };

  E.kartuPromo = async (p, w, h, kutipan, catatanBawah) => {
    const ge = NV.genreEfektif(p).sampul; const pal = ge.palet; await muatFont([ge.font_judul, ge.font_sub]);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    ctx.fillStyle = pal[2]; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = hexKeRgba(pal[1], 0.25); ctx.beginPath(); ctx.arc(w * 0.9, h * 0.08, w * 0.35, 0, Math.PI * 2); ctx.fill();
    const sampul = await E.gambarSampul(p, 800, 1280);
    const sw = w * 0.3, sh = sw * 1.6; const sx = (w - sw) / 2, sy = h - sh - h * 0.1;
    ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 30; ctx.drawImage(sampul, sx, sy, sw, sh); ctx.shadowBlur = 0;
    ctx.fillStyle = pal[0]; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.font = `${Math.round(w * 0.16)}px "${ge.font_judul}", Georgia, serif`; ctx.globalAlpha = 0.5; ctx.fillText('“', w / 2, h * 0.05); ctx.globalAlpha = 1;
    const ruang = sy - h * 0.2; const f = pasTeks(ctx, kutipan, `italic {u}px "${ge.font_sub}", Georgia, serif`, w * 0.82, Math.round(w * 0.06), Math.max(3, Math.floor(ruang / (w * 0.06 * 1.35))), Math.round(w * 0.03));
    const tinggi = f.baris.length * f.u * 1.35; let y = h * 0.16 + Math.max(0, (ruang - tinggi) / 2);
    f.baris.forEach((b) => { ctx.font = `italic ${f.u}px "${ge.font_sub}", Georgia, serif`; ctx.fillText(b, w / 2, y); y += f.u * 1.35; });
    ctx.font = `600 ${Math.round(w * 0.028)}px "${ge.font_sub}", Georgia, serif`; ctx.fillText(catatanBawah || `${p.snap.dna.pen_name} · ${p.snap.dna.handle}`, w / 2, h - h * 0.06);
    return c;
  };

  E.mockup = async (p, ukuran) => {
    const ge = NV.genreEfektif(p).sampul; const pal = ge.palet; const W = ukuran || 1600;
    const c = document.createElement('canvas'); c.width = W; c.height = W; const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, W, W); g.addColorStop(0, pal[0]); g.addColorStop(1, hexKeRgba(pal[3], 0.6)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    const ph = W * 0.82, pw = ph * 0.49; const x = (W - pw) / 2, y = (W - ph) / 2; const r = pw * 0.12;
    const kotakBulat = (x0, y0, w0, h0, r0) => { ctx.beginPath(); ctx.moveTo(x0 + r0, y0); ctx.arcTo(x0 + w0, y0, x0 + w0, y0 + h0, r0); ctx.arcTo(x0 + w0, y0 + h0, x0, y0 + h0, r0); ctx.arcTo(x0, y0 + h0, x0, y0, r0); ctx.arcTo(x0, y0, x0 + w0, y0, r0); ctx.closePath(); };
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = W * 0.04; ctx.shadowOffsetY = W * 0.015; ctx.fillStyle = '#1b1b1f'; kotakBulat(x, y, pw, ph, r); ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    const m = pw * 0.035; ctx.save(); kotakBulat(x + m, y + m, pw - 2 * m, ph - 2 * m, r * 0.8); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(x + m, y + m, pw - 2 * m, ph - 2 * m);
    const sampul = await E.gambarSampul(p, 800, 1280); coverFit(ctx, sampul, x + m, y + m, pw - 2 * m, ph - 2 * m); ctx.restore();
    ctx.fillStyle = '#1b1b1f'; kotakBulat(x + pw * 0.36, y + m * 1.4, pw * 0.28, pw * 0.06, pw * 0.03); ctx.fill();
    return c;
  };

  E.unduhBlob = (blob, nama) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  E.unduhKanvas = async (c, nama, tipe) => E.unduhBlob(await kanvasKeBlob(c, tipe || 'image/png', 0.95), nama);
  E.kanvasKeBlob = kanvasKeBlob;

  root.NVEkspor = E;
})(window);
