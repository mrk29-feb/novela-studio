/* ==========================================================================
   NOVELA STUDIO: EKSPOR KE LAMAN byLia (littlefindsbylia.my.id/novel)
   Menyiapkan satu folder novel (index.html, buku.json, sampul.jpg) dan daftar rak,
   lalu mengirimnya ke repo littlefindsbylia/beranda atau mengunduhnya sebagai ZIP.
   Naskah bab terkunci TIDAK PERNAH ikut: hanya judul, cuplikan, dan jadwalnya.
   ========================================================================== */
(function (root, buat) { if (typeof module === 'object' && module.exports) module.exports = buat(require('./core.js'), null); else root.NVLaman = buat(root.NV, root.NVEkspor); })(typeof window !== 'undefined' ? window : globalThis, function (NV, E) {
  'use strict';
  const L = { REPO: 'littlefindsbylia/beranda', SITUS: 'https://littlefindsbylia.my.id/', KUNCI: 'rahasia_token_beranda', IG: 'https://www.instagram.com/littlefindsbylia', VERSI_BERKAS: 3 }; // VERSI_BERKAS = ?v= untuk novel.css dan pembaca.js di laman
  const hx = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  L.STATUS = [['tamat', 'Tamat (bab awal gratis, sisanya beli)'], ['ongoing', 'Ongoing (bab awal gratis, lanjut di KaryaKarsa)'], ['segera', 'Coming soon (sampul dan sinopsis saja)'], ['gratis', 'Gratis (seluruh bab dibuka)']];
  L.slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'novel';
  const https = (u) => (/^https:\/\/\S+$/i.test(String(u || '').trim()) ? String(u).trim() : '');
  const publik = (t) => (E ? E.publik(String(t || '')) : String(t || '')).trim();
  L.paragraf = (naskah) => publik(naskah).split(/\n\s*\n/).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);

  // Isian bawaan dari data proyek; bisa diubah di panel dan tersimpan di p.laman
  L.setelan = (p) => {
    const r = p.rilis || {}; const pr = p.promosi && p.promosi.final; const b = (p.blurb && p.blurb.final) || {}; const N = p.setelan.target_bab;
    const siap = p.bab.filter((x) => x && x.status === 'terkunci' && x.final).length;
    const tamat = !!r.tamat || !!(r.terbit && r.terbit[N]); const mulai = Object.values(r.terbit || {}).some(Boolean);
    return Object.assign({ status: tamat ? 'tamat' : mulai || siap > NV.babGratis(p) ? 'ongoing' : 'segera', hook: publik((pr && pr.hook) || b.tagline || ''), estimasi: '', lynk: https(r.tautan_lengkap), karyakarsa: https(r.url_karyakarsa), unggulan: false, laraya: false, tautan_laraya: '', pernyataan: true }, p.laman || {});
  };
  const teaserPromosi = (pr, no) => { const t = pr && (pr.teaser_bab || []).find((x) => x.bab === no); return t ? String(t.caption || '').trim() : ''; };

  // Susun data publik. Melempar Error berbahasa manusia bila ada yang kurang.
  L.data = (p, o) => {
    o = Object.assign(L.setelan(p), o || {}); const N = p.setelan.target_bab; const kurang = [];
    if (!L.STATUS.some((x) => x[0] === o.status)) throw new Error('Pilih status novel dulu.');
    const b = (p.blurb && p.blurb.final) || {}; const babs = NV.pastikanBab(p); const siap = (n) => babs[n - 1] && babs[n - 1].status === 'terkunci' && babs[n - 1].final;
    // blurb.sinopsis memuat akhir cerita (untuk pengajuan platform), jadi yang dipakai blurb_panjang
    const sinopsis = publik(b.blurb_panjang || b.blurb_pendek || ''); if (!sinopsis) kurang.push('blurb belum dikunci (sinopsis diambil dari sana)');
    const gratis = o.status === 'segera' ? 0 : o.status === 'gratis' ? N : Math.min(NV.babGratis(p), N - 1);
    for (let n = 1; n <= gratis; n++) if (!siap(n)) kurang.push(`Bab ${n} belum dikunci`);
    if (o.status === 'ongoing' && !https(o.karyakarsa)) kurang.push('tautan seri KaryaKarsa belum diisi');
    if (o.status === 'tamat' && !https(o.lynk) && !https(o.karyakarsa)) kurang.push('tautan lynk atau KaryaKarsa belum diisi');
    if (o.status === 'gratis' && !o.yakin_gratis) kurang.push('centang dulu persetujuan membuka seluruh bab');
    if (kurang.length) throw new Error('Belum bisa dikirim: ' + kurang.join('; ') + '.');
    const pr = p.promosi && p.promosi.status === 'terkunci' && p.promosi.final ? (E ? E.promosiBersih(p) : p.promosi.final) : null; const r = p.rilis || {};
    const bab = [];
    if (o.status !== 'segera') {
      for (let n = 1; n <= N; n++) {
        const x = { no: n, judul: publik(NV.judulBab(p, n)) };
        if (n <= gratis) x.isi = L.paragraf(babs[n - 1].final.naskah);
        else {
          let t = n === gratis + 1 && E ? E.teaserLanjut(p, gratis, pr) : ''; t = publik(t || teaserPromosi(pr, n)); if (t && t.length <= 320) x.teaser = t;
          if (o.status === 'ongoing') { const tg = (r.jadwal_teks || {})[n]; if (r.terbit && r.terbit[n]) x.tanggal = 'Di KaryaKarsa'; else if (tg) x.tanggal = 'Terbit ' + tg; }
        }
        bab.push(x);
      }
      const bonus = p.bonus && p.bonus.status === 'terkunci' && p.bonus.final;
      if (bonus) bab.push(o.status === 'gratis' ? { no: N + 1, judul: 'Epilog', isi: L.paragraf(p.bonus.final.naskah) } : { no: 'EPILOG', judul: 'Epilog', teaser: 'Epilog eksklusif untuk pemilik edisi lengkap.' });
    }
    const judul = publik(E ? E.judulTampil(p) : NV.judulBuku(p)); const slug = o.slug || L.slug(judul);
    const POLA = { 7: 'Bab baru terbit setiap hari di KaryaKarsa.', s2: 'Bab baru terbit dua hari sekali di KaryaKarsa.', 3: 'Bab baru terbit Senin, Rabu, dan Jumat di KaryaKarsa.', 2: 'Bab baru terbit Senin dan Kamis di KaryaKarsa.', 1: 'Bab baru terbit setiap Senin di KaryaKarsa.' };
    const genre = (E && E.GENRE_PLATFORM && E.GENRE_PLATFORM[p.snap.genre_utama.id]) || p.snap.genre_utama.nama;
    const meta = { slug, judul, penulis: p.snap.dna.pen_name || 'byLia', genre: String(genre || '').toLowerCase(), status: o.status, hook: publik(o.hook), sinopsis, jumlah_bab: o.status === 'segera' ? 0 : o.status === 'gratis' ? bab.length : N, bab_gratis: gratis, ada_teks: gratis > 0, estimasi: o.status === 'segera' ? publik(o.estimasi) : '', jadwal: o.status === 'ongoing' ? POLA[r.pola] || '' : '',
      tautan: o.status === 'segera' ? {} : { lynk: https(o.lynk), karyakarsa: https(o.karyakarsa) }, penerbit: o.laraya ? { nama: 'LARAYA', tautan: https(o.tautan_laraya) || 'https://larayabooks.com/' } : null };
    if (o.unggulan) meta.unggulan = true;
    const buku = Object.assign({ versi: 1 }, meta, { pernyataan: o.pernyataan ? NV.pernyataanAI(p, 'singkat') : '', bab });
    L.periksaBocor(p, meta, buku); return { meta, buku };
  };

  // Pengaman terakhir: tidak boleh ada kalimat dari bab terkunci atau sinopsis berisi akhir cerita di dalam hasil.
  L.periksaBocor = (p, meta, buku) => {
    const datar = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); const N = p.setelan.target_bab;
    const boleh = new Set((buku.bab || []).filter((b) => b.isi).map((b) => b.no)); if (meta.status !== 'gratis' && [...boleh].some((n) => !(n <= meta.bab_gratis))) throw new Error('Pengaman: bab berbayar ikut terbuka. Pengiriman dibatalkan.');
    const hasil = datar(JSON.stringify([meta, buku])); const cek = (naskah, nama) => { const kena = NV.kalimat(String(naskah || '')).filter((k) => NV.jumlahKata(k) >= 12).map(datar).filter((k) => k && hasil.includes(k)); if (kena.length > 1) throw new Error(`Pengaman: ${kena.length} kalimat dari ${nama} ikut terbawa. Pengiriman dibatalkan.`); };
    p.bab.forEach((b) => { if (b && b.final && !boleh.has(b.no)) cek(b.final.naskah, `Bab ${b.no}`); });
    if (p.bonus && p.bonus.final && !boleh.has(N + 1)) cek(p.bonus.final.naskah, 'Epilog');
    return true;
  };

  // Isi awal halaman coming soon; novel/pembaca.js di laman menggambar ulang dengan novel gratis terbaru
  L.ajakanSegera = (n, daftar) => {
    if (n.status !== 'segera') return ''; const g = ((daftar && daftar.novel) || []).find((x) => x.status === 'gratis' && x.slug !== n.slug); const f = g ? `../${hx(g.slug)}/` : '../';
    return `<div class="aksi"><a class="tbl" href="${L.IG}" target="_blank" rel="noopener" data-klik="ikuti_ig">Ikuti Instagram untuk kabar rilis</a></div><a class="lanjut" href="${f}" data-klik="segera_baca_gratis">${g ? `<img src="${f}sampul.jpg" alt="">` : ''}<span><b>Sambil menunggu, baca yang gratis</b><small>${g ? hx(g.judul) : 'Novel lain di rak'}</small></span></a>`;
  };

  L.halaman = (n, daftar) => {
    const u = `${L.SITUS}novel/${n.slug}/`; const d = n.hook || String(n.sinopsis).slice(0, 180);
    return `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${hx(n.judul)}, novel ${hx(n.penulis)}</title>
<meta name="description" content="${hx(d)}">
<link rel="canonical" href="${u}">
<meta property="og:type" content="book"><meta property="og:site_name" content="littlefindsbylia"><meta property="og:title" content="${hx(n.judul)}"><meta property="og:description" content="${hx(d)}"><meta property="og:url" content="${u}"><meta property="og:image" content="${u}bagikan.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#2B2F4F">
<link rel="icon" href="../../favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="192x192" href="../../aset/ikon-192.png"><link rel="apple-touch-icon" href="../../aset/ikon-180.png">
<link rel="stylesheet" href="../../aset/huruf.css"><link rel="stylesheet" href="../novel.css?v=${L.VERSI_BERKAS}"></head>
<body data-slug="${hx(n.slug)}"><div class="wadah">
<header class="atas"><a class="merek" href="../../"><img src="../../aset/logo.jpg" alt="">littlefindsbylia</a><nav><a href="../">Rak novel</a></nav></header>
<main id="app"><div class="novel"><div class="sisi"><div class="buku-besar"><img src="sampul.jpg" alt="Sampul ${hx(n.judul)}"></div></div><div class="rinci">${n.status === 'segera' ? `<p class="status">Segera rilis${n.estimasi ? ', ' + hx(n.estimasi) : ''}</p>` : ''}<h1>${hx(n.judul)}</h1><p class="hook">${hx(n.hook)}</p><div class="sinopsis">${String(n.sinopsis).split(/\n{2,}/).map((x) => `<p>${hx(x)}</p>`).join('')}</div>${L.ajakanSegera(n, daftar)}</div></div></main></div>
<footer class="kaki"><div class="wadah"><p>Buku yang sudah dibuka akan ingat halaman terakhirmu.</p><nav><a href="../">Novel lain di rak</a></nav></div></footer>
<script src="../../pengaturan.js"></script><script src="../../aset/hitung.js"></script><script src="../pembaca.js?v=${L.VERSI_BERKAS}"></script></body></html>
`;
  };

  // Gabung ke daftar rak yang sudah ada; novel lain tidak disentuh
  L.gabung = (daftar, meta) => {
    const d = daftar && Array.isArray(daftar.novel) ? JSON.parse(JSON.stringify(daftar)) : { versi: 1, novel: [] };
    if (meta.unggulan) d.novel.forEach((x) => { delete x.unggulan; });
    const i = d.novel.findIndex((x) => x.slug === meta.slug); if (i >= 0) d.novel[i] = meta; else d.novel.unshift(meta);
   
    d.versi = 1; d.diperbarui = new Date().toISOString().slice(0, 10); return d;
  };
  L.petaSitus = (d) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'novel/', ...d.novel.map((n) => `novel/${n.slug}/`)].map((x) => `<url><loc>${L.SITUS}${x}</loc></url>`).join('\n')}\n</urlset>\n`;

  // Kartu 1200x630 untuk pratinjau tautan (WhatsApp, Facebook)
  L.kartuBagikan = async (gambar, n) => {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const x = c.getContext('2d'); x.fillStyle = '#2B2F4F'; x.fillRect(0, 0, 1200, 630);
    x.shadowColor = 'rgba(8,10,28,.6)'; x.shadowBlur = 40; x.shadowOffsetY = 16; const h = 530, w = Math.round(h * 2 / 3); x.drawImage(gambar, 80, 50, w, h); x.shadowColor = 'transparent';
    const bungkus = (t, f, lebar) => { x.font = f; const o = []; let b = ''; String(t).split(/\s+/).forEach((k) => { const y = b ? b + ' ' + k : k; if (b && x.measureText(y).width > lebar) { o.push(b); b = k; } else b = y; }); if (b) o.push(b); return o; };
    const kiri = 80 + w + 70, lebar = 1200 - kiri - 60; let uk = 62, j; do { uk -= 4; j = bungkus(n.judul, `500 ${uk}px "Playfair Display", Georgia, serif`, lebar); } while (j.length > 4 && uk > 34);
    const ket = { tamat: `${n.bab_gratis} bab pertama gratis`, ongoing: `${n.bab_gratis} bab pertama gratis`, segera: 'Segera rilis' + (n.estimasi ? ', ' + n.estimasi : ''), gratis: 'Gratis sampai tamat' }[n.status];
    const tinggi = j.length * uk * 1.18; let y = 315 - tinggi / 2 + uk * 0.4; x.fillStyle = '#F6E3B0'; x.font = '700 27px Nunito, sans-serif'; x.fillText('Novel ' + n.penulis, kiri, y - uk - 14 + 6); x.fillStyle = '#FFFFFF'; x.font = `500 ${uk}px "Playfair Display", Georgia, serif`; j.forEach((b) => { x.fillText(b, kiri, y); y += uk * 1.18; });
    x.fillStyle = '#CFCBE0'; x.font = '400 28px Nunito, sans-serif'; x.fillText(ket, kiri, y + 12); return c;
  };

  // Semua berkas untuk satu novel. daftarLama dibaca dari repo.
  L.berkas = async (p, o, daftarLama) => {
    const { meta, buku } = L.data(p, o); const daftar = L.gabung(daftarLama, meta); const s = await E.gambarSampul(p, 800, 1200); const f = `novel/${meta.slug}/`;
    return { meta, daftar, files: { [f + 'index.html']: L.halaman(meta, daftar), [f + 'buku.json']: JSON.stringify(buku), [f + 'sampul.jpg']: await E.kanvasKeBlob(s, 'image/jpeg', 0.86), [f + 'bagikan.jpg']: await E.kanvasKeBlob(await L.kartuBagikan(s, meta), 'image/jpeg', 0.86), 'novel/daftar.json': JSON.stringify(daftar, null, 1) + '\n', 'sitemap.xml': L.petaSitus(daftar) } };
  };

  // ---------------- GitHub ----------------
  L.token = () => { try { return localStorage.getItem(L.KUNCI) || ''; } catch (e) { return ''; } };
  L.simpanToken = (t) => { try { if (t) localStorage.setItem(L.KUNCI, t); else localStorage.removeItem(L.KUNCI); } catch (e) { /* mode privat */ } };
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const dariB64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
  const minta = async (jalur, metode, isi) => {
    const t = L.token(); const r = await fetch(`https://api.github.com/repos/${L.REPO}${jalur}`, { method: metode || 'GET', cache: 'no-store', headers: Object.assign({ Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, t ? { Authorization: 'Bearer ' + t } : {}), body: isi ? JSON.stringify(isi) : undefined });
    if (r.ok) return r.json();
    if (r.status === 401) throw new Error('Token ditolak (salah atau kedaluwarsa). Buat token baru lalu simpan lagi.');
    if (r.status === 403 || r.status === 404) throw new Error(`Token tidak punya izin menulis ke ${L.REPO}. Periksa repo yang dipilih dan izin Contents: Read and write.`);
    if (r.status === 409 || r.status === 422) throw new Error('Repo baru saja berubah di tempat lain. Tekan Kirim sekali lagi.');
    throw new Error('GitHub menjawab ' + r.status + '. Coba lagi sebentar lagi.');
  };
  L.bacaDaftar = async () => { const r = await fetch(`https://raw.githubusercontent.com/${L.REPO}/main/novel/daftar.json?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error('Daftar rak di laman belum bisa dibaca. Periksa koneksi internet.'); return r.json(); };
  const komit = async (susun, pesan, lapor) => {
    lapor('Membaca rak di laman…'); const ref = await minta('/git/ref/heads/main'); const induk = await minta('/git/commits/' + ref.object.sha); const pohon = await minta(`/git/trees/${induk.tree.sha}?recursive=1`);
    const x = pohon.tree.find((t) => t.path === 'novel/daftar.json'); let lama = null; if (x) { try { lama = JSON.parse(dariB64((await minta('/git/blobs/' + x.sha)).content)); } catch (e) { throw new Error('novel/daftar.json di repo tidak terbaca, jadi tidak ditimpa.'); } }
    const { files, hapus, hasil } = await susun(lama, pohon.tree.map((t) => t.path)); const isi = []; const nama = Object.keys(files);
    for (let i = 0; i < nama.length; i++) { lapor(`Mengunggah ${i + 1}/${nama.length}…`); const v = files[nama[i]]; const u8 = typeof v === 'string' ? new TextEncoder().encode(v) : new Uint8Array(await v.arrayBuffer()); const bl = await minta('/git/blobs', 'POST', { content: b64(u8), encoding: 'base64' }); isi.push({ path: nama[i], mode: '100644', type: 'blob', sha: bl.sha }); }
    (hapus || []).forEach((h) => isi.push({ path: h, mode: '100644', type: 'blob', sha: null }));
    const t = await minta('/git/trees', 'POST', { base_tree: induk.tree.sha, tree: isi }); const k = await minta('/git/commits', 'POST', { message: pesan, tree: t.sha, parents: [ref.object.sha] }); await minta('/git/refs/heads/main', 'PATCH', { sha: k.sha, force: false }); return hasil;
  };
  L.kirim = (p, o, lapor) => komit(async (lama) => { const h = await L.berkas(p, o, lama); return { files: h.files, hasil: h.meta }; }, `Novel: ${NV.judulBuku(p)}`, lapor || (() => {}));
  L.turunkan = (slug, lapor) => komit(async (lama, jalur) => {
    if (!lama || !lama.novel.some((n) => n.slug === slug)) throw new Error('Novel ini tidak ada di rak laman.'); lama.novel = lama.novel.filter((n) => n.slug !== slug);
    return { files: { 'novel/daftar.json': JSON.stringify(lama, null, 1) + '\n', 'sitemap.xml': L.petaSitus(lama) }, hapus: jalur.filter((j) => j.startsWith(`novel/${slug}/`)), hasil: slug };
  }, `Turunkan novel: ${slug}`, lapor || (() => {}));
  L.zip = async (p, o) => { const h = await L.berkas(p, o, await L.bacaDaftar()); const z = new (typeof window !== 'undefined' ? window : globalThis).JSZip(); Object.keys(h.files).forEach((n) => z.file(n, h.files[n])); return { blob: await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }), meta: h.meta }; };
  return L;
});
