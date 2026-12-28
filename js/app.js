/* ==========================================================================
   NOVELA STUDIO byLia — ANTARMUKA
   ========================================================================== */
(function () {
  'use strict';
  const NV = window.NV, Store = window.NVStore, EX = window.NVEkspor, TM = window.NVTamat, LM = window.NVLaman;
  const PAKET = JSON.parse(JSON.stringify(window.NOVELA_PAKET));
  const S = { proyek: [], aktif: null, view: 'proyek', tab: 'ringkasan', babPilih: 1, catatanGlobal: [], genreKustom: {}, dnaKustom: null, pratinjau: {}, genreDraf: null, arsipManual: {}, arsipEksternal: [], benihDraf: null, risetTerapan: null, riset: null, modal: null };
  const $ = (sel) => document.querySelector(sel);
  const h = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const proyekAktif = () => S.proyek.find((p) => p.id === S.aktif) || null;
  const nilai = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
  const cek = (id) => { const el = document.getElementById(id); return !!(el && el.checked); };

  // ------------------------------------------------------------------ util UI
  const toast = (pesan, jenis) => { const wadah = $('#toasts'); while (wadah.children.length >= 3) wadah.firstChild.remove(); const t = document.createElement('div'); t.className = 'toast ' + (jenis || ''); t.textContent = pesan; $('#toasts').appendChild(t); setTimeout(() => t.classList.add('hilang'), 3800); setTimeout(() => t.remove(), 4400); };
  const salinTeks = async (teks) => { try { await navigator.clipboard.writeText(teks); return true; } catch (e) { const ta = document.createElement('textarea'); ta.value = teks; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove(); return ok; } };
  const simpan = async (p) => { try { await Store.simpanProyek(p); } catch (e) { toast('Gagal menyimpan: ' + e.message, 'galat'); } };
  const unduhTeks = (teks, nama, tipe) => EX.unduhBlob(new Blob([teks], { type: (tipe || 'text/plain') + ';charset=utf-8' }), nama);
  const LABEL_STATUS = { belum: 'Belum mulai', gagal: 'Ditolak mesin', konfirmasi: 'Perlu konfirmasi', menunggu_kritik: 'Menunggu kritikus', kritik_gagal: 'Ditolak kritikus', lulus: 'Lulus, siap dikunci', macet: 'Macet', terkunci: 'Terkunci' };
  const badge = (st) => `<span class="badge st-${st}">${LABEL_STATUS[st] || st}</span>`;

  // ------------------------------------------------------------------ init
  async function init() {
    await Store.buka();
    S.genreKustom = await Store.ambil('genre_kustom', {});
    S.dnaKustom = await Store.ambil('dna_kustom', null);
    S.catatanGlobal = await Store.ambil('catatan_global', []);
    S.arsipManual = await Store.ambil('arsip_manual', {}); NV.KAT_GLOBAL = PAKET.KATALOG;
    S.arsipEksternal = await Store.ambil('arsip_eksternal', []);
    S.brief = await Store.ambil('brief_intel', []); S.pola = await Store.ambil('pola_intel', []); S.briefPilih = null; S.briefIsu = null;
    S.cadanganTerakhir = await Store.ambil('cadangan_terakhir', null);
    Object.assign(PAKET.GENRE, S.genreKustom);
    if (S.dnaKustom) PAKET.DNA = Object.assign(JSON.parse(JSON.stringify(window.NOVELA_PAKET.DNA)), S.dnaKustom);
    S.proyek = (await Store.semuaProyek()).sort((a, b) => (b.diubah || '').localeCompare(a.diubah || ''));
    if (Store.mode === 'ls') toast('IndexedDB tidak tersedia; memakai localStorage (kapasitas terbatas). Rajin cadangkan.', 'peringatan');
    document.addEventListener('click', klik); document.addEventListener('change', ubah); document.addEventListener('input', ketik);
    pasangSeret();
    render();
  }

  // ------------------------------------------------------------------ RENDER
  function render() {
    const p = proyekAktif();
    $('#nav').innerHTML = [['proyek', 'Proyek'], ['brief', 'Brief Analis'], ['arsip', 'Arsip Karya'], ['pengaturan', 'DNA byLia'], ['genre', 'Paket Genre'], ['catatan', 'Catatan Perbaikan'], ['panduan', 'Panduan']]
      .map(([v, l]) => `<button class="navbtn ${S.view === v ? 'aktif' : ''}" data-aksi="view" data-v="${v}">${l}</button>`).join('');
    let isi = '';
    if (S.view === 'proyek') isi = p ? viewProyek(p) : viewDaftarProyek();
    else if (S.view === 'pengaturan') isi = viewPengaturan();
    else if (S.view === 'genre') isi = viewGenre();
    else if (S.view === 'catatan') isi = viewCatatan();
    else if (S.view === 'arsip') isi = viewArsip();
    else if (S.view === 'brief') isi = viewBrief();
    else isi = viewPanduan();
    $('#main').innerHTML = isi;
    renderModal();
    pascaRender();
  }

  async function pascaRender() {
    const p = proyekAktif();
    if (p && S.view === 'proyek' && S.tab === 'kelengkapan' && p.konsep.final) {
      const img = document.getElementById('pratinjau-sampul');
      if (img && !img.dataset.siap) { try { const c = await EX.gambarSampul(p, 500, 800); img.src = c.toDataURL('image/jpeg', 0.85); img.dataset.siap = '1'; } catch (e) { /* abaikan */ } }
    }
  }

  // ------------------------------------------------------------------ daftar proyek
  function viewDaftarProyek() {
    const kartu = S.proyek.map((p) => { const r = NV.ringkasStatus(p); const jd = NV.adaptasi(p) ? NV.judulBuku(p) : p.konsep.final ? p.konsep.final.judul : p.setelan.judul_kerja;
      return `<div class="kartu proyek" data-aksi="buka" data-id="${p.id}"><div class="kartu-judul">${h(jd)}</div><div class="kecil">${h(NV.genreEfektif(p).label)} · ${p.setelan.target_bab} bab · ${h(p.snap.bahasa.nama)}${NV.adaptasi(p) ? ' · <b>adaptasi</b>' : ''}${p.edisi_perdana ? ' · <b>edisi perdana</b>' : ''}</div>
      <div class="kemajuan"><span>Konsep ${badge(r.konsep)}</span><span>Kerangka ${badge(r.kerangka)}</span><span>Bab <b>${r.bab}</b></span></div><div class="kecil">Diubah ${new Date(p.diubah).toLocaleString('id-ID')}</div></div>`; }).join('');
    return `<h1>Proyek</h1>${bannerCadangan()}
    <div class="grid2"><div>${kartu || '<p class="kosong">Belum ada proyek. Buat yang pertama di sebelah kanan.</p>'}</div>
    <div class="panel"><h2>Proyek baru</h2>${formProyekBaru()}</div></div>
    <div class="panel"><h3>Cadangan</h3><p class="kecil">Data tersimpan di browser ini. Cadangkan rutin, terutama sebelum membersihkan browser atau pindah perangkat.</p>
    <button data-aksi="cadangkan">Unduh cadangan semua data (.json)</button> <label class="tombol sekunder">Pulihkan dari cadangan<input type="file" id="pulihkan" accept=".json" hidden></label></div>`;
  }

  // Genre sekunder dibatasi matriks kombinasi yang cocok dengan genre utama
  function opsiGenre2(utama, pilih) {
    const izin = (PAKET.KOMBINASI_GENRE && PAKET.KOMBINASI_GENRE[utama]) || Object.keys(PAKET.GENRE).filter((x) => x !== utama);
    return '<option value="">(tidak ada)</option>' + Object.values(PAKET.GENRE).filter((x) => x.id !== utama && (izin.includes(x.id) || !(PAKET.KOMBINASI_GENRE && PAKET.KOMBINASI_GENRE[x.id]))).map((x) => `<option value="${x.id}" ${x.id === pilih ? 'selected' : ''}>${h(x.nama)}</option>`).join('');
  }
  function formProyekBaru() {
    const g = Object.values(PAKET.GENRE); const D = PAKET.KONFIG.bawaan_proyek; const lvl = PAKET.DNA.dramatisasi;
    return `<div class="form">
    <label>Judul kerja<input id="np-judul" placeholder="mis. Rumah di Ujung Gang"></label>
    <label>Genre utama<select id="np-genre">${g.map((x) => `<option value="${x.id}">${h(x.nama)} (v${x.versi})</option>`).join('')}</select></label>
    <div class="baris"><label>Genre sekunder (opsional)<select id="np-genre2">${opsiGenre2(g[0] && g[0].id)}</select></label>
    <label>Bobot sekunder<select id="np-bobot">${[0.2, 0.3, 0.4, 0.5].map((x) => `<option value="${x}" ${x === D.bobot_sekunder ? 'selected' : ''}>${x * 100}%</option>`).join('')}</select></label></div>
    <div class="baris"><label>Tingkat dramatisasi<select id="np-drama">${Object.keys(lvl).map((k) => `<option value="${k}" ${+k === D.tingkat_dramatisasi ? 'selected' : ''}>${k}: ${h(lvl[k].label)}</option>`).join('')}</select></label>
    <label>POV (sudut pandang)<select id="np-pov"><option value="otomatis" selected>Otomatis (rekomendasi saat konsep)</option><option value="orang_ketiga_terbatas">Orang ketiga terbatas ("ia"/nama)</option><option value="orang_pertama">Orang pertama ("aku")</option></select></label></div>
    <div class="baris"><label>Jumlah bab<input id="np-bab" type="number" min="6" max="30" value="${D.target_bab}"></label>
    <label>Kata per bab<input id="np-kata" type="number" min="1000" max="4000" step="100" value="${D.kata_per_bab}"></label>
    <label title="Bab gratis di platform per bab (KaryaKarsa). Kerangka, prompt bab, dan kritikus menyesuaikan: bab gratis terakhir ditutup dengan belokan terbesar.">Bab gratis<input id="np-gratis" type="number" min="1" max="15" value="5"></label>
    <label>Bahasa<select id="np-bahasa">${Object.values(PAKET.BAHASA).map((b) => `<option value="${b.id}">${h(b.nama)}</option>`).join('')}</select></label></div>
    ${formHubungan()}
    <div class="baris"><label>Peran uang dalam cerita<select id="np-uang"><option value="tipis" ${g[0] && NV.GENRE_ROMANCE.includes(g[0].id) ? 'selected' : ''}>Tipis: uang hanya detail kehidupan, bukan plot (bawaan untuk romance)</option><option value="lapisan" ${g[0] && NV.GENRE_ROMANCE.includes(g[0].id) ? '' : 'selected'}>Lapisan: genre jadi poros, uang sekadar realistis</option><option value="inti">Inti: konflik utama berakar pada uang</option></select></label>
    <label>Arah rasa (opsional)<input id="np-arah" placeholder="mis. office romance, second chance, tetangga baru"></label></div>
    <div class="panel sorot"><b>Riset pasar (opsional, disarankan)</b><p class="kecil">Isi genre, jumlah bab, dan kata per bab di atas, lalu buat prompt riset untuk ChatGPT (dengan penelusuran web). Hasilnya ditempel kembali dan mengisi kotak-kotak di bawah secara otomatis.</p><button data-aksi="bukaRiset">Buat prompt riset pasar (ChatGPT)</button>${S.risetTerapan ? `<p class="kecil hijau">Riset diterapkan: angle "${h(S.risetTerapan.riset.angle[S.risetTerapan.angle].nama)}".</p>` : ''}</div>
    <div class="baris"><label>Tingkat sentuhan romantis<select id="np-sentuhan">${Object.entries(PAKET.DNA.batas_konten.sentuhan || {}).map(([id, x]) => `<option value="${id}" ${id === 'manis' ? 'selected' : ''}>${h(x.label)}: ${h(x.izin.split('.')[0])}</option>`).join('')}</select></label></div>
    <label class="cek"><input type="checkbox" id="np-dewasa"> <b>Romansa dewasa</b>: ketertarikan diakui terang-terangan, kerinduan dan imajinasi (dipeluk, dicium, hidup bersama), ciuman lebih emosional, tema dewasa (pernikahan, cemburu, godaan). Tingkat sentuhan otomatis "manis".</label>
    <p class="kecil">Adegan seksual, apa pun yang mengarah ke sana (termasuk fade-to-black), dan deskripsi sensual tetap mutlak dilarang di semua tingkat. Kontak romantis hanya antartokoh berusia minimal 18 tahun.</p>
    <div class="baris"><label>Lokasi cerita<select id="np-lokasi"><option value="indonesia" selected>Indonesia (kota fiktif)</option><option value="luar_negeri">Luar negeri (kota fiktif)</option><option value="dunia_fiksi">Dunia fiksi sepenuhnya</option></select></label>
    <label>Negara (untuk luar negeri)<select id="np-negara" disabled>${(PAKET.KONFIG.negara_latar || []).map((n) => `<option>${h(n)}</option>`).join('')}</select></label></div>
    <p class="kecil">Semua nama kota, kompleks, kafe, dan kantor dibuat fiktif dengan nama yang wajar (bukan alay). Mesin menolak nama tempat nyata; cek ulang lewat tautan "Cek nama" setelah konsep jadi.</p>
    <label>Latar (opsional; kosongkan = bebas)<input id="np-latar" placeholder="mis. kota pesisir fiktif, masa kini"></label>
    <label>Pembaca sasaran<input id="np-sasaran" placeholder="mis. ibu muda dan pekerja 25-40 tahun yang suka drama keluarga"></label>
    <fieldset><legend>Judul pembanding (opsional)</legend>
    <input id="np-banding1" placeholder="Judul pembanding 1"><input id="np-banding2" placeholder="Judul pembanding 2"><input id="np-banding3" placeholder="Judul pembanding 3"></fieldset>
    ${formBenih()}
    <label>Catatan tren (opsional)<textarea id="np-tren" rows="2" placeholder="Tema/trope yang sedang naik, temuan dari peringkat platform, BookTok, dll."></textarea></label>
    <label>Arahan khusus (opsional)<textarea id="np-arahan" rows="2" placeholder="Ide cerita, hook, punchline, atau arah yang Anda inginkan."></textarea></label>
    <label class="cek"><input type="checkbox" id="np-perdana" ${S.proyek.length ? '' : 'checked'}> Tandai sebagai <b>edisi perdana</b> (uji coba sambil berjalan)</label>
    <button class="utama" data-aksi="buatProyek">Buat proyek</button></div>`;
  }

  // ---------- hubungan antarkarya & benih variasi (v1.2)
  const proyekAcuan = () => S.proyek.filter((x) => x.konsep && x.konsep.final && !NV.adaptasi(x));
  const arsipSekarang = (kecualiId) => NV.kumpulkanArsip(S.proyek.filter((x) => !NV.adaptasi(x)), PAKET.KATALOG, S.arsipManual, S.arsipEksternal, kecualiId);
  function formHubungan() {
    const ac = proyekAcuan();
    return `<div class="baris"><label>Hubungan dengan karya sebelumnya<select id="np-hubungan"><option value="baru">Karya baru (wajib berbeda dari arsip)</option><option value="semesta" ${ac.length ? '' : 'disabled'}>Semesta yang sama (cameo tokoh/latar lama)</option><option value="lanjutan" ${ac.length ? '' : 'disabled'}>Lanjutan / volume berikutnya</option></select></label>
    <label>Novel acuan<select id="np-acuan"><option value="">(pilih untuk semesta/lanjutan)</option>${ac.map((x) => `<option value="${x.id}">${h(x.konsep.final.judul)}</option>`).join('')}</select></label></div>
    <p class="kecil">Arsip karya byLia saat ini: ${arsipSekarang(null).length} karya (kelola di menu <b>Arsip Karya</b>). Konsep baru otomatis dibandingkan dengan arsip ini.</p>`;
  }
  function formBenih() {
    const K = PAKET.KATALOG; if (!S.benihDraf) S.benihDraf = NV.acakBenih(K, arsipSekarang(null), { misteri: true, inti: false, romance: true });
    const b = S.benihDraf;
    return `<fieldset><legend>Kunci pembeda (benih variasi)</legend><p class="kecil">Dipilih acak dari katalog yang belum dipakai karya sebelumnya. Gemini wajib memakai yang diisi; mesin memeriksa. Kosongkan bila ingin bebas.</p>
    <label>Dinamika hubungan (untuk romance)<select id="nb-dinamika"><option value="">(bebas)</option>${K.dinamika_hubungan.map((m) => `<option value="${m.id}" ${b.dinamika === m.id ? 'selected' : ''}>${h(m.label)}</option>`).join('')}</select></label>
    <div class="baris"><label>Profesi protagonis<input id="nb-profesi" list="dl-profesi" value="${h(b.profesi)}"><datalist id="dl-profesi">${K.profesi.map((x) => `<option value="${h(x)}">`).join('')}</datalist></label>
    <label>Mekanisme uang (hanya bila peran uang = inti)<select id="nb-mekanisme"><option value="">(bebas)</option>${K.mekanisme_uang.map((m) => `<option value="${m.id}" ${b.mekanisme_uang === m.id ? 'selected' : ''}>${h(m.label)}</option>`).join('')}</select></label></div>
    <div class="baris"><label>Jenis latar<select id="nb-latar"><option value="">(bebas)</option>${K.jenis_latar.map((x) => `<option ${b.jenis_latar === x ? 'selected' : ''}>${h(x)}</option>`).join('')}</select></label>
    <label>Jenis rahasia/teka-teki (untuk misteri/horor)<select id="nb-teka"><option value="">(tidak ada/bebas)</option>${K.jenis_teka_teki.map((m) => `<option value="${m.id}" ${b.jenis_teka_teki === m.id ? 'selected' : ''}>${h(m.label)}</option>`).join('')}</select></label></div>
    <button class="sekunder kecil" data-aksi="acakBenih">Acak lagi</button></fieldset>`;
  }
  const bacaBenih = () => ({ profesi: nilai('nb-profesi').trim(), mekanisme_uang: nilai('np-uang') === 'inti' ? nilai('nb-mekanisme') : '', jenis_latar: nilai('nb-latar'), jenis_teka_teki: nilai('nb-teka'), dinamika: nilai('nb-dinamika') });
  const inputRiset = () => ({ romansa_dewasa: cek('np-dewasa'), peran_uang: nilai('np-uang') || 'lapisan', arah_rasa: nilai('np-arah').trim(), genre_utama: nilai('np-genre'), genre_sekunder: nilai('np-genre2'), bobot_sekunder: +nilai('np-bobot'), target_bab: +nilai('np-bab'), kata_per_bab: +nilai('np-kata'), hubungan: { mode: nilai('np-hubungan') || 'baru', acuan_id: nilai('np-acuan') } });

  // ---------- modal riset pasar
  function renderModal() {
    let el = document.getElementById('modal'); if (!el) { el = document.createElement('div'); el.id = 'modal'; document.body.appendChild(el); }
    if (S.modal !== 'riset' || !S.riset) { el.innerHTML = ''; el.className = ''; return; }
    const R = S.riset; const hasil = R.hasil;
    const daftarAngle = hasil && hasil.riset && !NV.adaGagal(hasil.isu) ? hasil.riset.angle.map((a, i) => `<label class="kartu angle"><input type="radio" name="angle" value="${i}" ${i === (R.pilih || 0) ? 'checked' : ''}> <b>${a.total ? `#${i + 1} · ${String(a.total).replace('.', ',')}/10 · ` : ''}${h(a.nama)}</b><br><span class="kecil">${h(a.premis)}</span><br>${a.skor && typeof a.skor === 'object' ? `<span class="kecil">${NV.KRITERIA_RISET.map((k) => `${h(k.label)} ${a.skor[k.id] || '-'}`).join(' · ')}</span><br>` : ''}${a.kelemahan ? `<span class="kecil"><b>Kelemahan:</b> ${h(a.kelemahan)}</span><br>` : ''}${a.bukti_pasar ? `<span class="kecil"><b>Bukti pasar:</b> ${h(a.bukti_pasar)}</span><br>` : ''}<span class="kecil">${a.peran ? `<b>${h(a.peran.toUpperCase())}</b> · ` : ''}${a.dinamika ? 'Dinamika: ' + h(NV.labelDinamika(PAKET.KATALOG, a.dinamika)) + ' · ' : ''}Protagonis: ${h(a.profesi_protagonis)}${a.mekanisme_uang ? ' · Uang: ' + h(NV.labelMekanisme(PAKET.KATALOG, a.mekanisme_uang)) : ''}${a.lapisan_uang ? ' · Lapisan uang: ' + h(a.lapisan_uang) : ''} · Latar: ${h(a.latar)} (${h(a.jenis_latar)})${a.jenis_teka_teki ? ' · Teka-teki: ' + h(NV.labelTekaTeki(PAKET.KATALOG, a.jenis_teka_teki)) : ''}</span><br><span class="kecil"><i>Keunikan:</i> ${h(a.keunikan)}</span>${(a.catatan || []).length ? `<br><span class="kecil merah">⚠ ${h(a.catatan.join(' '))}</span>` : ''}</label>`).join('') : '';
    const sumber = hasil && hasil.riset ? `<details><summary>Pembanding & tren (cek tautannya)</summary><ul class="rapat">${(hasil.riset.pembanding || []).map((x) => `<li><b>${h(x.judul)}</b> (${h(x.platform)}): ${h(x.alasan)} <a href="${h(x.tautan)}" target="_blank" rel="noopener">sumber</a></li>`).join('')}${(hasil.riset.tren || []).map((x) => `<li>Tren: ${h(x.tren)} (${h(x.tanggal)}) <a href="${h(x.tautan)}" target="_blank" rel="noopener">sumber</a></li>`).join('')}</ul></details>` : '';
    el.className = 'modal-latar';
    el.innerHTML = `<div class="modal"><div class="modal-kepala"><h2>Riset pasar (ChatGPT)</h2><button class="sekunder kecil" data-aksi="tutupModal">Tutup</button></div>
    <h4>1. Salin prompt ini ke ChatGPT</h4><p class="kecil">Aktifkan penelusuran web atau deep research agar data tren dan judul pembanding valid.</p>
    <textarea readonly rows="8" id="riset-prompt">${h(R.prompt)}</textarea><button data-aksi="salinRiset">Salin prompt riset</button>
    <h4>2. Tempel seluruh jawaban ChatGPT</h4><p class="kecil">Paling aman: klik tombol <b>Copy/Salin</b> di pojok blok kode jawaban, bukan memblok teks. Jika ChatGPT menjawab berupa laporan biasa (tanpa ===RISET===), kirim pesan lanjutan ini di chat yang sama, lalu tempel jawaban barunya: <button class="sekunder kecil" data-aksi="salinRisetFormat">Salin prompt "Ubah ke format"</button></p><textarea rows="6" id="riset-tempel" placeholder="===RISET=== ... ===SELESAI===">${h(R.mentah || '')}</textarea><button data-aksi="periksaRiset">Periksa</button>
    ${hasil ? (NV.adaGagal(hasil.isu) ? viewIsu(hasil.isu, 'riset') : `<div class="isu ok">✓ Riset terbaca dan siap dipakai.${hasil.isu.length ? ` ${hasil.isu.length} hal kecil dirapikan otomatis atau hanya catatan.` : ''}</div>${hasil.isu.length ? `<details><summary class="kecil">Lihat catatan (tidak perlu ditindaklanjuti)</summary>${viewIsu(hasil.isu, 'riset')}</details>` : ''}`) : ''}
    ${daftarAngle ? `<h4>3. Pilih satu angle</h4><div class="angle-daftar">${daftarAngle}</div>${sumber}<p class="kecil">Dashboard memastikan tautan ada, tetapi tidak bisa membuka isinya. Cek sendiri klaim yang meragukan.</p><button class="utama" data-aksi="terapkanRiset">Terapkan ke formulir proyek</button>` : ''}</div>`;
  }

  // ------------------------------------------------------------------ proyek
  const TAB = [['ringkasan', 'Ringkasan'], ['konsep', '1 · Konsep'], ['kerangka', '2 · Kerangka'], ['bab', '3 · Bab'], ['kelengkapan', '4 · Kelengkapan'], ['promosi', '5 · Promosi'], ['ekspor', '6 · Ekspor'], ['rilis', '7 · Rilis & Statistik'], ['bible', 'Story Bible'], ['log', 'Log & Pengungkapan']];
  function viewProyek(p) {
    if (!NV.adaptasi(p)) { try { p.bank = NV.bankPelajaran(S.proyek, S.catatanGlobal); } catch (e) { p.bank = null; } }
    const jd = NV.adaptasi(p) ? NV.judulBuku(p) : p.konsep.final ? p.konsep.final.judul : p.setelan.judul_kerja;
    const daftarTab = NV.adaptasi(p) ? TAB.filter(([k]) => k !== 'kerangka').map(([k, l]) => (k === 'konsep' ? ['glosarium', '1 · Glosarium & judul'] : [k, l])) : TAB;
    const tabs = daftarTab.map(([k, l]) => `<button class="tab ${S.tab === k ? 'aktif' : ''}" data-aksi="tab" data-t="${k}">${l}</button>`).join('');
    let isi = '';
    switch (S.tab) {
      case 'konsep': isi = tabKonsep(p); break;
      case 'glosarium': isi = tabGlosarium(p); break;
      case 'kerangka': isi = panelTahap(p, 'kerangka'); break;
      case 'bab': isi = tabBab(p); break;
      case 'kelengkapan': isi = tabKelengkapan(p); break;
      case 'promosi': isi = tabPromosi(p); break;
      case 'ekspor': isi = tabEkspor(p); break;
      case 'rilis': isi = tabRilis(p); break;
      case 'bible': isi = tabBible(p); break;
      case 'log': isi = tabLog(p); break;
      default: isi = tabRingkasan(p);
    }
    return `<div class="kepala-proyek"><button class="sekunder kecil" data-aksi="tutup">← Semua proyek</button><h1>${h(jd)}</h1><div class="kecil">${h(NV.genreEfektif(p).label)} · ${p.setelan.target_bab} bab × ±${p.setelan.kata_per_bab} kata · dramatisasi ${p.setelan.tingkat_dramatisasi} · POV ${h(NV.labelPOV(NV.pov(p)))}${p.edisi_perdana ? ' · <b>EDISI PERDANA</b>' : ''} · ${h(p.snap.bahasa.nama)}${NV.sentuhan(p) ? ` · sentuhan ${h(NV.sentuhan(p).label)}` : ''}${NV.adaptasi(p) ? ` · adaptasi dari "${h(p.sumber.judul)}"` : ''}</div></div>
    ${bannerCadangan()}<div class="tabs">${tabs}</div><div class="isi-tab">${isi}</div>`;
  }

  function langkahBerikut(p) {
    if (NV.adaptasi(p) && (!p.glosarium || p.glosarium.status !== 'terkunci')) return ['glosarium', 'Kunci glosarium & judul bahasa Inggris dulu.'];
    if (p.konsep.status !== 'terkunci') return ['konsep', 'Selesaikan dan kunci Konsep.'];
    if (p.kerangka.status !== 'terkunci') return ['kerangka', 'Selesaikan dan kunci Kerangka.'];
    const b = NV.pastikanBab(p).find((x) => x.status !== 'terkunci'); if (b) return ['bab', `Kerjakan Bab ${b.no} (${LABEL_STATUS[b.status]}).`];
    if (p.blurb.status !== 'terkunci') return ['kelengkapan', 'Semua bab terkunci. Buat Blurb & metadata, lalu sampul.'];
    if (!p.sampul.gambar_final) return ['kelengkapan', 'Buat sampul final.'];
    if (!p.promosi || p.promosi.status !== 'terkunci') return ['promosi', 'Buat paket promosi (carousel, Threads, TikTok, teaser per bab).'];
    return ['ekspor', 'Siap ekspor dan rilis.'];
  }

  function tabRingkasan(p) {
    const r = NV.ringkasStatus(p); const [tab, teks] = langkahBerikut(p); const sn = p.snap;
    const babs = NV.pastikanBab(p);
    return `<div class="panel sorot"><b>Langkah berikutnya:</b> ${h(teks)} <button class="utama kecil" data-aksi="tab" data-t="${tab}">Buka</button></div>
    <div class="grid3"><div class="panel"><h3>Kemajuan</h3><p>Konsep ${badge(r.konsep)}</p><p>Kerangka ${badge(r.kerangka)}</p><p>Bab terkunci: <b>${r.bab}</b></p><div class="pita">${babs.map((b) => `<span class="sel st-${b.status}" title="Bab ${b.no}: ${LABEL_STATUS[b.status]}">${b.no}</span>`).join('')}</div><p>Blurb ${badge(r.blurb)}</p><p>Promosi ${badge(r.promosi)}</p></div>
    <div class="panel"><h3>Setelan (terkunci di proyek)</h3><ul class="rapat"><li>Pembaca sasaran: ${h(p.setelan.pembaca_sasaran)}</li><li>Pembanding: ${h((p.setelan.pembanding || []).join('; ') || '(tidak diisi)')}</li><li>Latar: ${h(p.setelan.latar || 'bebas')}</li>${p.setelan.arahan ? `<li>Arahan: ${h(p.setelan.arahan)}</li>` : ''}</ul></div>
    <div class="panel"><h3>Versi terkunci</h3><ul class="rapat"><li>Aplikasi ${h(sn.versi_aplikasi)} · Prompt ${h(sn.versi_prompt)}</li><li>Genre ${h(sn.genre_utama.id)}@${h(sn.genre_utama.versi)}${sn.genre_sekunder ? ` + ${h(sn.genre_sekunder.id)}@${h(sn.genre_sekunder.versi)}` : ''}</li><li>Bahasa ${h(sn.bahasa.id)}@${h(sn.bahasa.versi)} · DNA ${h(sn.dna.versi)}</li></ul><p class="kecil">Perubahan paket genre/DNA sesudahnya tidak memengaruhi proyek ini.</p></div></div>
    <div class="panel"><h3>Catatan perbaikan proyek ini</h3><p class="kecil">Catat apa pun yang terasa kurang saat memantau produksi. Catatan dikumpulkan di menu "Catatan Perbaikan" untuk rilis dashboard berikutnya.</p>
    <div class="baris"><select id="cat-jenis"><option>dashboard</option><option>prompt</option><option>validator</option><option>paket genre</option><option>kualitas cerita</option><option>lainnya</option></select><input id="cat-teks" placeholder="Tulis catatan…"><button data-aksi="tambahCatatan">Tambah</button></div>
    <ul class="catatan">${p.catatan.slice().reverse().map((c) => `<li><span class="kecil">${new Date(c.waktu).toLocaleString('id-ID')} · ${h(c.jenis || '')}</span><br>${h(c.teks)}</li>`).join('') || '<li class="kosong">Belum ada catatan.</li>'}</ul></div>
    ${panelMutu(p)}
    ${!NV.adaptasi(p) && p.snap.bahasa.id === 'id' && babs.every((b) => b.status === 'terkunci') ? `<div class="panel"><h3>Edisi bahasa Inggris</h3><p class="kecil">Buat proyek adaptasi baru dari novel ini: tahap glosarium & judul, lalu adaptasi per bab dengan pemeriksaan kesetiaan (jumlah adegan, panjang, nama, angka, sisa kata Indonesia) dan kritikus kefasihan. Blurb dan promosi ditulis baru dalam bahasa Inggris. Proyek ini tidak berubah.</p><button data-aksi="buatAdaptasi">Buat versi bahasa Inggris (adaptasi)</button></div>` : ''}
    <div class="panel"><h3>Data proyek</h3><button data-aksi="eksporProyek">Unduh proyek (.json)</button> <label class="cek inline"><input type="checkbox" data-aksi="perdana" ${p.edisi_perdana ? 'checked' : ''}> Edisi perdana</label> <button class="bahaya" data-aksi="hapusProyek">Hapus proyek</button></div>`;
  }

  function bannerCadangan() {
    if (!S.proyek.length) return '';
    const t = S.cadanganTerakhir ? new Date(S.cadanganTerakhir) : null; const hari = t ? (Date.now() - t.getTime()) / 864e5 : Infinity;
    if (hari < 7) return '';
    return `<div class="panel peringatan-cadangan"><b>Ingat cadangkan data.</b> Semua naskah tersimpan di browser ini saja (IndexedDB). ${t ? `Cadangan terakhir ${Math.floor(hari)} hari lalu.` : 'Belum pernah dicadangkan di perangkat ini.'} <button class="kecil" data-aksi="cadangkan">Unduh cadangan sekarang</button></div>`;
  }
  function panelMutu(p) {
    const L = NV.laporanMutu(p); const PL = p.pelajaran;
    if (!L.bab && !(PL && (PL.lemah.length || PL.frasa.length))) return '';
    const fmt = (v) => String(v).replace('.', ',');
    return `<div class="panel"><h3>Laporan mutu</h3><p class="kecil">Hanya informasi; tidak pernah menghentikan tahapan.</p>
    ${L.bab ? `<p>Rata-rata skor kritikus (${L.bab} bab): ${Object.entries(L.rata).map(([a, v]) => `<span class="pil-kecil ${L.lemah.some((x) => x.id === a) ? 'lemah' : ''}">${h(a)} ${fmt(v)}</span>`).join(' ')}</p>
    ${L.lemah.length ? `<p class="kecil">Aspek yang mepet ambang: <b>${h(L.lemah.map((x) => x.id).join(', '))}</b>.</p>` : ''}
    ${L.frasa.length ? `<p class="kecil">Frasa yang sering berulang lintas bab: ${L.frasa.slice(0, 8).map((x) => `"${h(x.frasa)}" ×${x.n}`).join(', ')}.</p>` : ''}` : ''}
    ${PL && (PL.lemah.length || PL.frasa.length) ? `<details><summary>Catatan mutu dari novel sebelumnya (dimasukkan ke prompt bab)</summary><p class="kecil">Dari: ${h((PL.dari || []).join('; '))}</p>${PL.lemah.length ? `<p class="kecil">Aspek lemah: ${h(PL.lemah.map((a) => `${a.id} (${fmt(a.rata)})`).join(', '))}</p>` : ''}${PL.frasa.length ? `<p class="kecil">Frasa dihindari: ${h(PL.frasa.slice(0, 10).map((f) => f.frasa).join('; '))}</p>` : ''}</details>` : ''}</div>`;
  }
  const tautanCekNama = (n) => `<span class="ceknama">${h(n)} <a href="https://www.google.com/search?q=${encodeURIComponent('"' + n + '"')}" target="_blank" rel="noopener">Google</a> · <a href="https://www.google.com/maps/search/${encodeURIComponent(n)}" target="_blank" rel="noopener">Maps</a></span>`;
  function tabGlosarium(p) {
    let out = `<div class="panel"><h3>Adaptasi dari "${h(p.sumber.judul)}"</h3><p class="kecil">Tahapan: Glosarium & judul → adaptasi Bab 1-${p.setelan.target_bab}${p.sumber.bonus ? ' → epilog' : ''} → blurb & promosi (ditulis baru) → ekspor berlabel bahasa Inggris. Bab 1 dan bab terakhir wajib Bapak baca sebelum dikunci.</p></div>`;
    out += panelTahap(p, 'glosarium');
    return out;
  }

  // ------------------------------------------------------------------ PANEL TAHAP GENERIK
  function panelTahap(p, key) {
    const syarat = NV.syaratTahap(p, key);
    if (syarat) return `<div class="panel"><h2>${NV.labelTahap(key)}</h2><p class="info">${h(syarat)}</p></div>`;
    const t = NV.tahap(p, key); const d = NV.drafTerakhir(t); const pr = NV.promptUntuk(p, key);
    const batas = 1 + p.snap.konfig.batas_percobaan; const aktif = NV.drafAktif(t).length;
    const labelPrompt = { awal: 'Paket prompt', perbaikan: 'Paket prompt PERBAIKAN', kritik: 'Paket prompt KRITIKUS: buka PERCAKAPAN BARU, panggil /penulis-bylia', konfirmasi: 'Paket prompt perbaikan (opsional)' }[pr.jenis] || 'Paket prompt';
    let out = `<div class="panel"><div class="judul-tahap"><h2>${NV.labelTahap(key)}</h2>${badge(t.status)}<span class="kecil">Percobaan ${aktif}/${batas}${t.draf.length > aktif ? ` · total draf ${t.draf.length}` : ''}</span></div>`;
    if (pr.pesan) out += `<p class="info">${h(pr.pesan)}</p>`;
    if (pr.teks) {
      out += `<div class="kotak-prompt ${pr.jenis}"><div class="baris-atas"><b>${labelPrompt}</b><span class="kecil">${NV.jumlahKata(pr.teks)} kata · ${pr.teks.length.toLocaleString('id-ID')} karakter</span>${pr.teks.length > NV.BATAS_TEMPEL ? '<span class="badge st-gagal" title="Kotak ketik Gemini memotong teks sekitar 32.000 karakter">Terlalu panjang untuk ditempel: pakai Unduh .txt lalu lampirkan di Gemini</span>' : ''}
      <button class="utama" data-aksi="salinPrompt" data-key="${key}" data-jenis="${pr.jenis}">Salin prompt</button><button class="sekunder" data-aksi="unduhPrompt" data-key="${key}">Unduh .txt</button></div>
      <textarea readonly rows="7" id="prompt-${key}">${h(pr.teks)}</textarea></div>`;
      const untukKritik = pr.jenis === 'kritik';
      out += `<div class="kotak-tempel"><label><b>${untukKritik ? 'Tempel penilaian kritikus' : 'Tempel seluruh jawaban AI'}</b><textarea rows="6" id="tempel-${key}" placeholder="${untukKritik ? '===NILAI=== … ===SELESAI===' : 'Tempel jawaban lengkap dari Gemini, termasuk semua penanda ===…==='}"></textarea></label>
      <button class="utama" data-aksi="${untukKritik ? 'tempelKritik' : 'tempel'}" data-key="${key}">Periksa ${untukKritik ? 'penilaian' : 'jawaban'}</button></div>`;
    }
    if (d && d.hasil && d.hasil.perbaikan && d.hasil.perbaikan.length) out += `<div class="info kecil">🔧 Diperbaiki otomatis oleh dashboard (tanpa AI): ${h(d.hasil.perbaikan.join('; '))}</div>`;
    if (d) out += viewIsu(d.isu, key) + (d.kritik ? viewKritik(p, key, d.kritik) : '') + viewHasil(p, key, d, t);
    out += aksiTahap(p, key, t);
    out += '</div>';
    return out;
  }

  function viewIsu(isu, key) {
    if (!isu || !isu.length) return '<div class="isu ok">✓ Pemeriksa mesin: tidak ada masalah.</div>';
    const grup = { GAGAL: [], KONFIRMASI: [], PERINGATAN: [] }; isu.forEach((x) => (grup[x.tingkat] || grup.PERINGATAN).push(x));
    const li = (x) => `<li><span class="kode">${h(x.kode)}</span> ${h(x.pesan)}${x.kutipan ? `<div class="kutip">${h(x.kutipan)}</div>` : ''}${x.tingkat === 'KONFIRMASI' && x.token ? (String(x.token).startsWith('kiasan:') ? ` <button class="kecil" data-aksi="izinkan" data-key="${key}" data-token="${h(x.token)}">Ini kiasan/benda — izinkan</button>` : ` <button class="kecil" data-aksi="izinkan" data-key="${key}" data-token="${h(x.token)}">Izinkan "${h(x.token)}"</button>`) : ''}</li>`;
    return `<div class="isu">${grup.GAGAL.length ? `<h4 class="merah">Ditolak (${grup.GAGAL.length})</h4><ul>${grup.GAGAL.map(li).join('')}</ul>` : '<div class="ok">✓ Tidak ada pelanggaran keras.</div>'}
    ${grup.KONFIRMASI.length ? `<h4 class="kuning">Perlu konfirmasi (${grup.KONFIRMASI.length})</h4><ul>${grup.KONFIRMASI.map(li).join('')}</ul>` : ''}
    ${grup.PERINGATAN.length ? `<h4 class="abu">Peringatan (${grup.PERINGATAN.length})</h4><ul>${grup.PERINGATAN.map(li).join('')}</ul>` : ''}</div>`;
  }

  function viewKritik(p, key, k) {
    const aspek = NV.aspekKritik(p, key === 'konsep' ? 'konsep' : 'bab', key);
    let out = `<div class="kritik"><h4>Penilaian kritikus ${k.sahFormat ? (k.lulus ? '<span class="hijau">· LULUS</span>' : '<span class=\"merah\">· DI BAWAH AMBANG</span>') : '<span class=\"merah\">· TIDAK SAH</span>'}</h4>`;
    if (!k.sahFormat) out += `<div class="aksi"><button class="utama" data-aksi="salinPerbaikiKritik" data-key="${key}">Salin prompt "Perbaiki format penilaian"</button></div><p class="kecil">Tempel prompt itu di <b>percakapan kritikus yang sama</b> (bukan percakapan baru). Kritikus hanya membetulkan bagian yang salah, lalu tempel jawabannya di kotak penilaian seperti biasa.</p>` + viewIsu(k.isu, key);
    else { const cat = (k.isu || []).filter((x) => x.tingkat === 'PERINGATAN' && ['kutipan_palsu', 'kutipan_mirip', 'kritik_tanpa_alasan'].includes(x.kode)); if (cat.length) out += `<details><summary class="kecil">Catatan format kritikus (${cat.length}), tidak membatalkan penilaian</summary><ul>${cat.map((x) => `<li class="kecil">${h(x.pesan)}${x.kutipan ? `<div class="kutip">${h(x.kutipan)}</div>` : ''}</li>`).join('')}</ul></details>`; }
    (k.isu || []).filter((x) => x.kode === 'ambang_bab_gratis').forEach((x) => { out += `<p class="kecil"><b>Catatan:</b> ${h(x.pesan)}</p>`; });
    if (k.nilai && k.nilai.skor) out += `<table class="tabel"><tr><th>Aspek</th><th>Skor</th><th>Ambang</th><th>Bukti</th></tr>${aspek.map((a) => { const s = k.nilai.skor[a.id]; return `<tr class="${s < a.min ? 'baris-merah' : ''}"><td>${h(a.label)}</td><td><b>${h(s)}</b></td><td>${a.min}</td><td class="kecil">${h(k.nilai.bukti ? k.nilai.bukti[a.id] : '')}</td></tr>`; }).join('')}</table>`;
    if (k.nilai && Array.isArray(k.nilai.masalah) && k.nilai.masalah.length) out += `<h5>Masalah dari editor</h5><ul>${k.nilai.masalah.map((m) => `<li><span class="kode">${h(m.aspek)}</span> ${h(m.masalah)} <div class="kutip">${h(m.kutipan)}</div><div class="kecil">Saran: ${h(m.saran)}</div></li>`).join('')}</ul>`;
    if (k.nilai && k.nilai.catatan_editor) out += `<p class="kecil"><i>${h(k.nilai.catatan_editor)}</i></p>`;
    return out + '</div>';
  }

  function viewHasil(p, key, d, t) {
    if (!d.hasil) return '';
    if (key === 'glosarium') { const g = d.hasil.glosarium; return `<details open><summary>Isi glosarium (draf terakhir)</summary><dl class="dl"><dt>Judul</dt><dd><b>${h(g.judul)}</b> <span class="kecil">(alt: ${h((g.judul_alternatif || []).join('; '))})</span></dd><dt>Tagline</dt><dd>${h(g.tagline)}</dd><dt>Judul bab</dt><dd>${(g.judul_bab || []).map((x, i) => `<div>${i + 1}. ${h(x)} <span class="kecil">(${h(p.sumber.bab[i] ? p.sumber.bab[i].judul : '')})</span></div>`).join('')}</dd></dl><table class="tabel"><tr><th>Asli</th><th>Inggris</th><th>Perlakuan</th><th>Catatan</th></tr>${(g.glosarium || []).map((x) => `<tr><td>${h(x.asli)}</td><td>${h(x.en)}</td><td>${h(x.perlakuan)}</td><td class="kecil">${h(x.catatan || '')}</td></tr>`).join('')}</table></details>`; }
    if (key === 'konsep') return `<details ${t.status !== 'terkunci' ? 'open' : ''}><summary>Isi konsep (draf terakhir)</summary>${viewKonsep(d.hasil.konsep)}</details>`;
    if (key === 'kerangka') return `<details open><summary>Isi kerangka (draf terakhir)</summary>${viewKerangka(p, d.hasil.kerangka)}</details>`;
    if (key === 'blurb') { const b = d.hasil.blurb; return `<details open><summary>Isi blurb (draf terakhir)</summary><dl class="dl"><dt>Tagline</dt><dd>${h(b.tagline)}</dd><dt>Blurb pendek</dt><dd>${h(b.blurb_pendek)}</dd><dt>Blurb panjang</dt><dd>${h(b.blurb_panjang)}</dd><dt>Sinopsis (untuk platform)</dt><dd>${h(b.sinopsis)}</dd><dt>Kata kunci</dt><dd>${h((b.kata_kunci || []).join(', '))}</dd><dt>Catatan penulis</dt><dd>${h(b.catatan_penulis)}</dd></dl></details>`; }
    if (key === 'promosi') { const x = d.hasil.promosi; return `<details open><summary>Isi materi promosi (draf terakhir)</summary><dl class="dl"><dt>Hook</dt><dd>${h(x.hook)}</dd><dt>Premis</dt><dd>${h(x.premis)}</dd><dt>Kutipan</dt><dd>${(x.kutipan || []).map((q) => `<div class="kutip">Bab ${h(q.bab)}: ${h(q.teks)}</div>`).join('')}</dd><dt>Ajakan</dt><dd>${h(x.cta)}</dd><dt>Caption IG</dt><dd>${h(x.caption_ig)}</dd><dt>Utas Threads</dt><dd>${(x.threads || []).map((t, i) => `<div>${i + 1}. ${h(t)}</div>`).join('')}</dd><dt>TikTok</dt><dd>${h(x.caption_tiktok)}</dd><dt>Tagar</dt><dd>${h((x.tagar || []).join(' '))}</dd><dt>Teaser per bab</dt><dd>${(x.teaser_bab || []).length} kartu</dd></dl></details>`; }
    if (key === 'rekap') { const x = d.hasil.rekap; let t0 = 0; return `<details open><summary>Isi promosi tamat (draf terakhir, sampai Bab ${h(x.batas_bab)})</summary><dl class="dl"><dt>Hook</dt><dd>${h(x.hook)}</dd><dt>Carousel</dt><dd>${(x.carousel || []).map((s, i) => `<div>${i + 1}. <b>${h(s.judul)}</b>: ${h(s.isi)}</div>`).join('')}</dd><dt>Pertanyaan</dt><dd>${h(x.pertanyaan)}</dd><dt>Kutipan</dt><dd>${(x.kutipan || []).map((q) => `<div class="kutip">Bab ${h(q.bab)}: ${h(q.teks)}</div>`).join('') || '-'}</dd><dt>Story</dt><dd>${(x.story || []).map((s, i) => `<div>${i + 1}. ${h(s)}</div>`).join('')}</dd><dt>Reels</dt><dd>${((x.reels && x.reels.adegan) || []).map((a) => { const a0 = t0; t0 += a.detik || 0; return `<div>[${a0}-${t0} dtk] <b>${h(a.teks_layar)}</b> · ${h(a.visual)}${a.narasi ? ` · <i>${h(a.narasi)}</i>` : ''}</div>`; }).join('')}</dd><dt>Caption feed</dt><dd>${h(x.caption_feed)}</dd><dt>Caption reels</dt><dd>${h(x.caption_reels)}</dd><dt>Tagar</dt><dd>${h((x.tagar || []).join(' '))}</dd></dl></details>`; }
    if (key === 'adegan') { const x = d.hasil.adegan; return `<details open><summary>Isi paket adegan (draf terakhir, sampai Bab ${h(x.batas_bab)})</summary><dl class="dl"><dt>Nada</dt><dd>${h(x.nada)}</dd><dt>Tokoh</dt><dd>${(x.tokoh || []).map((t) => `<div><b>${h(t.nama)}</b>: ${h(t.tampilan)} · ${h(t.sifat)} · suara ${h(t.suara)}</div>`).join('')}</dd><dt>Lokasi</dt><dd>${(x.lokasi || []).map((l) => `<div><b>${h(l.nama)}</b> (${h(l.id)}): ${h(l.deskripsi)}</div>`).join('')}</dd><dt>Adegan</dt><dd>${(x.adegan || []).map((a) => `<div>Bab ${h(a.bab)}. <b>${h(a.judul)}</b>: ${h(a.ringkasan)} <i>[${h(a.latar)}, ${h(a.kondisi)}; ${h((a.tokoh || []).join(', '))}; ${h(a.emosi)}]</i>${a.kutipan ? `<div class="kutip">${h(a.kutipan)}</div>` : ''}</div>`).join('')}</dd><dt>Visual</dt><dd>${h([x.visual && x.visual.gaya, x.visual && x.visual.palet, x.visual && x.visual.sampul, x.visual && x.visual.acuan].filter(Boolean).join(' · '))}</dd></dl></details>`; }
    const a = d.hasil.analisis || {}; const gerbang = typeof key === 'number' && NV.perluGerbang(p, key);
    const metrik = a.kata ? `<div class="metrik"><span>${a.kata} kata</span><span>${a.adegan} adegan</span><span>dialog ${(a.rasio_dialog * 100).toFixed(0)}%</span><span>rerata kalimat ${a.rerata_kalimat.toFixed(1)}</span><span>variasi ${a.simpangan_kalimat.toFixed(1)}</span><span>tanda seru ${a.seru}</span></div>` : '';
    const naskah = (t.final ? t.final.naskah : NV.rapikanKutip(d.hasil.naskah, p.snap.bahasa.id)).split(/\n\s*\n/).map((x) => /^(\*\s*){3}$/.test(x.trim()) ? '<p class="adegan">* * *</p>' : `<p>${h(x)}</p>`).join('');
    return `${metrik}<details ${gerbang && t.status === 'lulus' ? 'open' : ''}><summary>Baca naskah${gerbang ? ' (WAJIB dibaca: gerbang penulis)' : ''}</summary><div class="naskah">${naskah}</div></details>${d.hasil.ringkasan ? `<details><summary>Ringkasan untuk mesin</summary><pre>${h(JSON.stringify(d.hasil.ringkasan, null, 2))}</pre></details>` : ''}`;
  }

  // Perbaikan ringan & sunting langsung untuk bab yang sudah LULUS kritikus
  function panelRingan(p, key, t) {
    const d = NV.drafTerakhir(t); const masalah = NV.masalahEditor(t); const hasil = S.ringan && S.ringan.key === key ? S.ringan : null;
    const isu = hasil ? `${hasil.ok ? `<p class="ok">${h(hasil.pesan)}</p>` : `<p class="isu gagal">${h(hasil.pesan)}</p>`}${(hasil.isu || []).filter((x) => x.tingkat !== 'INFO').map((x) => `<div class="isu ${x.tingkat === 'GAGAL' ? 'gagal' : 'peringatan'}"><b>${x.tingkat}</b> ${h(x.pesan)}${x.kutipan ? ` <span class="kecil">(${h(NV.potong(x.kutipan, 25))})</span>` : ''}</div>`).join('')}` : '';
    return `<div class="panel ringan"><h4>Perbaikan ringan${d && d.ringan ? ' <span class="kecil">(sudah diterapkan sekali: masalah editor ditangani)</span>' : ''}</h4>
    <p class="kecil">Untuk masalah kecil yang dicatat editor walau bab sudah lulus. Hanya bagian yang bermasalah diubah (minimal 80% naskah tetap sama). Diperiksa mesin, tidak perlu kritikus ulang.</p>
    ${masalah.length ? `<div class="aksi"><button data-aksi="salinRingan" data-key="${key}">Salin prompt perbaikan ringan (${masalah.length} masalah)</button></div>
    <label>Tempel jawaban Gemini<textarea id="ringan-${key}" rows="4" placeholder="===BAB ${key}=== ===NASKAH=== ... ===SELESAI==="></textarea></label>
    <div class="aksi"><button class="utama kecil" data-aksi="terapkanRingan" data-key="${key}">Terapkan perbaikan</button></div>` : '<p class="kecil">Editor tidak mencatat masalah.</p>'}
    <details><summary>Sunting langsung (satu-dua kalimat)</summary><textarea id="sunting-${key}" rows="16">${h(d ? d.hasil.naskah : '')}</textarea><div class="aksi"><button class="kecil" data-aksi="simpanSunting" data-key="${key}">Simpan suntingan</button></div></details>${isu}</div>`;
  }
  function aksiTahap(p, key, t) {
    const out = [];
    if (t.status === 'lulus') {
      if (typeof key === 'number' && NV.perluGerbang(p, key)) out.push(`<label class="cek"><input type="checkbox" id="gerbang-${key}"> Saya sudah membaca Bab ${key} dan menyetujuinya.</label>`);
      out.push(`<button class="utama" data-aksi="kunci" data-key="${key}">Kunci ${NV.labelTahap(key)}</button>`);
      if (typeof key === 'number' || key === 'BONUS') out.push(panelRingan(p, key, t));
    }
    if (['gagal', 'kritik_gagal', 'konfirmasi', 'macet', 'menunggu_kritik'].includes(t.status)) out.push(`<button class="sekunder" data-aksi="ulang" data-key="${key}">Ulangi dari awal (prompt baru)</button>`);
    if (t.status === 'macet') { const c = NV.bisaDikecualikan(p, key); if (c.bisa) out.push(`<div class="kecualikan"><input id="alasan-${key}" placeholder="Alasan pengecualian (dicatat)"><button class="peringatan" data-aksi="kecualikan" data-key="${key}">Kecualikan & loloskan</button></div>`); else out.push(`<p class="kecil">Pengecualian: ${h(c.alasan)}</p>`); }
    if (t.status === 'terkunci') { out.push(`<p class="hijau">🔒 Terkunci.</p>`);
      if ((typeof key === 'number' || key === 'BONUS') && t.final) out.push(`<button class="kecil" data-aksi="salinBab" data-key="${key}">Salin teks bab</button><button class="kecil" data-aksi="unduhBab" data-key="${key}">Unduh bab (.txt)</button>`); if (NV.bisaBukaKunci(p, key)) out.push(`<button class="sekunder kecil" data-aksi="bukaKunci" data-key="${key}">Buka kunci</button>`); }
    return out.length ? `<div class="aksi">${out.join(' ')}</div>` : '';
  }

  function viewKonsep(k) {
    if (!k) return '';
    return `<dl class="dl"><dt>Judul</dt><dd><b>${h(k.judul)}</b> <span class="kecil">(alt: ${h((k.judul_alternatif || []).join('; '))})</span></dd><dt>Logline</dt><dd>${h(k.logline)}</dd><dt>Janji pembaca</dt><dd>${h(k.janji_pembaca)}</dd>
    <dt>Emosi · Trope</dt><dd>${h((k.emosi_dijanjikan || []).join(', '))} · ${h((k.trope_dipakai || []).join(', '))}</dd><dt>Simpul uang</dt><dd>${h(k.simpul_uang)}</dd><dt>Latar</dt><dd>${h(k.latar && `${k.latar.tempat}, ${k.latar.waktu}. ${k.latar.deskripsi}`)}</dd>${Array.isArray(k.nama_tempat) && k.nama_tempat.length ? `<dt>Nama tempat (fiktif)</dt><dd>${k.nama_tempat.map(tautanCekNama).join('<br>')}<br><span class="kecil">Cek nama: pastikan tidak sama dengan tempat atau usaha nyata. Bila ternyata ada, minta perbaikan konsep.</span></dd>` : ''}${k.dinamika_hubungan ? `<dt>Poros hubungan</dt><dd><b>${h(NV.labelDinamika(PAKET.KATALOG, k.dinamika_hubungan.jenis))}</b> (${h(k.dinamika_hubungan.pasangan.join(' & '))}). Tarikan: ${h(k.dinamika_hubungan.tarikan)} Halangan: ${h(k.dinamika_hubungan.halangan)}<br><span class="kecil">Momen kunci: ${h(k.dinamika_hubungan.momen_kunci.join('; '))}</span></dd>` : ''}${k.profesi_protagonis ? `<dt>Kunci pembeda</dt><dd>Protagonis: ${h(k.profesi_protagonis)}${k.mekanisme_uang ? ' · Uang: ' + h(NV.labelMekanisme(PAKET.KATALOG, k.mekanisme_uang)) : ''} · Latar: ${h(k.jenis_latar)}${k.jenis_teka_teki ? ' · Teka-teki: ' + h(NV.labelTekaTeki(PAKET.KATALOG, k.jenis_teka_teki)) : ''}</dd>` : ''}
    <dt>Hook</dt><dd>${h(k.hook_pembuka)}</dd><dt>Titik tengah</dt><dd>${h(k.titik_tengah)}</dd><dt>Twist</dt><dd>${h(k.twist)}</dd><dt>Akhir</dt><dd>${h(k.akhir)}</dd><dt>Punchline</dt><dd>${h(k.punchline_akhir)}</dd></dl>
    <table class="tabel"><tr><th>Tokoh</th><th>Peran</th><th>Keinginan / Kebutuhan</th><th>Luka / Rahasia</th><th>Suara</th></tr>${(k.tokoh || []).map((t) => `<tr><td><b>${h(t.nama)}</b><br><span class="kecil">${h(t.id)}, ${h(t.usia)} th</span></td><td>${h(t.peran)}</td><td>${h(t.keinginan)}<br><span class="kecil">${h(t.kebutuhan)}</span></td><td>${h(t.luka)}<br><span class="kecil">${h(t.rahasia)}</span></td><td class="kecil">${h((t.penanda_suara || []).join('; '))}</td></tr>`).join('')}</table>`;
  }

  function viewKerangka(p, kr) {
    if (!kr || !Array.isArray(kr.bab)) return '';
    const maks = 10; const w = 600, hh = 120; const n = kr.bab.length;
    const titik = kr.bab.map((b, i) => `${(i / Math.max(1, n - 1)) * (w - 20) + 10},${hh - 10 - ((b.intensitas || 0) / maks) * (hh - 20)}`).join(' ');
    return `<svg viewBox="0 0 ${w} ${hh}" class="kurva"><polyline points="${titik}" fill="none" stroke="currentColor" stroke-width="2"/>${kr.bab.map((b, i) => `<circle cx="${(i / Math.max(1, n - 1)) * (w - 20) + 10}" cy="${hh - 10 - ((b.intensitas || 0) / maks) * (hh - 20)}" r="4"/><text x="${(i / Math.max(1, n - 1)) * (w - 20) + 10}" y="${hh}" font-size="9" text-anchor="middle">${b.no}</text>`).join('')}</svg>
    <table class="tabel"><tr><th>#</th><th>Judul · Beat</th><th>Rencana</th><th>Nilai</th><th>Int.</th><th>Setup / Bayar</th><th>Akhir</th></tr>${kr.bab.map((b) => `<tr><td>${b.no}</td><td><b>${h(b.judul)}</b><br><span class="kecil">${h(b.beat)} · POV ${h(b.pov)}${b.simpul_uang ? ' · 💰' : ''}</span></td><td class="kecil">${h(b.rencana)}</td><td class="kecil">${h(b.pergeseran_nilai && b.pergeseran_nilai.dari)} → ${h(b.pergeseran_nilai && b.pergeseran_nilai.ke)}</td><td>${h(b.intensitas)}</td><td class="kecil">${h((b.setup_baru || []).map((s) => s.id).join(', '))}${(b.bayaran || []).length ? ' / ' + h(b.bayaran.join(', ')) : ''}</td><td class="kecil">${h(b.cliffhanger)}</td></tr>`).join('')}</table>`;
  }

  function panelHubungan(p) {
    if (!NV.adaKatalog(p)) return '<div class="panel"><p class="kecil">Proyek ini dibuat sebelum v1.2: pemeriksa kemiripan dan kunci pembeda tidak aktif.</p></div>';
    const K = p.snap.katalog; const b = p.setelan.benih || {}; const mode = NV.modeHubungan(p);
    const label = { baru: 'Karya baru (wajib berbeda)', semesta: 'Semesta yang sama', lanjutan: 'Lanjutan / volume berikutnya' }[mode];
    return `<div class="panel"><h3>Pembeda & hubungan karya</h3><ul class="rapat"><li>Hubungan: <b>${h(label)}</b>${p.acuan ? ` dengan "${h(p.acuan.judul)}"` : ''}</li>
    <li>Peran uang: <b>${NV.peranUang(p) === 'lapisan' ? 'lapisan (genre jadi poros)' : 'inti'}</b>${p.setelan.arah_rasa ? ` · Arah rasa: <b>${h(p.setelan.arah_rasa)}</b>` : ''}</li>
    <li>Kunci pembeda: ${b.dinamika ? `dinamika <b>${h(NV.labelDinamika(K, b.dinamika))}</b> · ` : ''}protagonis <b>${h(b.profesi || 'bebas')}</b>${NV.peranUang(p) === 'inti' ? ` · uang <b>${h(b.mekanisme_uang ? NV.labelMekanisme(K, b.mekanisme_uang) : 'bebas')}</b>` : ''} · latar <b>${h(b.jenis_latar || 'bebas')}</b>${b.jenis_teka_teki ? ` · teka-teki <b>${h(NV.labelTekaTeki(K, b.jenis_teka_teki))}</b>` : ''}</li>
    <li>Arsip yang dibandingkan: ${(p.arsip || []).length ? (p.arsip || []).map((a) => `"${h(a.judul)}"`).join(', ') : '(kosong)'}</li></ul>
    ${p.konsep.status !== 'terkunci' ? '<button class="sekunder kecil" data-aksi="perbaruiArsip">Perbarui arsip dari data terbaru</button>' : ''}</div>`;
  }
  function tabKonsep(p) {
    let out = panelHubungan(p) + panelTahap(p, 'konsep');
    if (p.konsep.status === 'terkunci') out += `<div class="panel"><h3>Konsep terkunci</h3>${viewKonsep(p.konsep.final)}</div>`;
    return out;
  }

  // ------------------------------------------------------------------ BAB
  function tabBab(p) {
    if (p.kerangka.status !== 'terkunci') return '<div class="panel"><p class="info">Kunci kerangka terlebih dahulu.</p></div>';
    const babs = NV.pastikanBab(p); const N = babs.length;
    if (S.babPilih > N) S.babPilih = N;
    const daftar = babs.map((b) => `<button class="pil st-${b.status} ${S.babPilih === b.no ? 'aktif' : ''}" data-aksi="pilihBab" data-n="${b.no}" title="${LABEL_STATUS[b.status]}">${b.no}</button>`).join('');
    const r = p.kerangka.final.bab[S.babPilih - 1];
    if (NV.adaptasi(p)) return `<div class="panel"><div class="pilbab">${daftar}</div><p class="kecil">Adaptasi berurutan. Bab 1 dan Bab ${N} wajib dibaca sebelum dikunci.</p><div class="rencana"><b>Bab ${r.no}: ${h(NV.judulBab(p, r.no))}</b> <span class="kecil">(sumber: ${h(r.judul)} · ${NV.jumlahKata(p.sumber.bab[r.no - 1].naskah)} kata)</span></div></div>${panelTahap(p, S.babPilih)}`;
    return `<div class="panel"><div class="pilbab">${daftar}</div><p class="kecil">Bab dikerjakan berurutan. Bab 1 dan Bab ${N} memiliki gerbang penulis (wajib dibaca sebelum dikunci).</p>
    <div class="rencana"><b>Rencana Bab ${r.no}: ${h(r.judul)}</b> · <span class="kecil">${h(r.beat)} · intensitas ${r.intensitas} · ${h(r.pergeseran_nilai.dari)} → ${h(r.pergeseran_nilai.ke)} · akhir: ${h(r.cliffhanger)}</span><br>${h(r.rencana)}</div></div>${panelTahap(p, S.babPilih)}`;
  }

  // ------------------------------------------------------------------ KELENGKAPAN
  function tabKelengkapan(p) {
    const semua = NV.syaratTahap(p, 'blurb') === null;
    if (!p.konsep.final) return '<div class="panel"><p class="info">Kunci konsep terlebih dahulu.</p></div>';
    const s = p.sampul || (p.sampul = { teks: {} }); const ge = NV.genreEfektif(p);
    if (!s.konsep && p.snap.katalog && p.snap.katalog.sampul) s.konsep = NV.konsepSampul(p);
    const tag = s.teks.tagline != null ? s.teks.tagline : ((p.blurb.final && p.blurb.final.tagline) || '');
    const kutipanBawaan = (p.blurb.final && p.blurb.final.tagline) || p.konsep.final.hook_pembuka;
    return `${semua ? panelTahap(p, 'blurb') : '<div class="panel"><h2>Blurb & metadata</h2><p class="info">Tersedia setelah semua bab terkunci (blurb ditulis dari cerita yang sudah jadi).</p></div>'}
    <div class="panel"><h2>Sampul</h2>
    <div class="grid2"><div>
      <h4>1. Konsep visual & ilustrasi di Gemini</h4><p class="kecil">Atur konsep visual (atau acak), lalu salin prompt ke Gemini (mode gambar) di <b>chat baru</b>. Simpan hasilnya dan unggah di langkah 2. Judul tidak boleh ada di gambar; dashboard yang menambahkan.</p>
      ${formKonsepSampul(p)}
      <textarea readonly rows="7" id="prompt-sampul">${h(NV.promptSampul(p))}</textarea><button data-aksi="salinSampul">Salin prompt ilustrasi</button>
      ${S.varianSampul && S.varianSampul.length ? `<div class="angle-daftar">${S.varianSampul.map((v, i) => `<div class="kartu angle"><b>Varian ${'ABC'[i]}</b> ${swatch(NV.itemSampul(PAKET.KATALOG, 'palet', v.palet).warna)}<br><span class="kecil">${h(ringkasKonsep(v))}</span><div class="aksi"><button class="sekunder kecil" data-aksi="pakaiVarian" data-i="${i}">Pakai varian ini</button><button class="kecil" data-aksi="salinVarian" data-i="${i}">Salin prompt varian ${'ABC'[i]}</button></div></div>`).join('')}</div>` : ''}
      <h4>2. Susun sampul</h4>
      <label class="cek"><input type="radio" name="mode-sampul" value="ilustrasi" data-aksi="modeSampul" ${s.mode !== 'tipografi' ? 'checked' : ''}> Pakai ilustrasi</label>
      <label class="cek"><input type="radio" name="mode-sampul" value="tipografi" data-aksi="modeSampul" ${s.mode === 'tipografi' ? 'checked' : ''}> Sampul tipografi (tanpa ilustrasi)</label>
      <label>Unggah ilustrasi<input type="file" id="unggah-ilustrasi" accept="image/*"></label>${s.ilustrasi ? '<p class="kecil hijau">✓ Ilustrasi tersimpan.</p>' : ''}
      <label class="cek"><input type="checkbox" id="ilustrasi-ai" ${s.ilustrasi_ai === true ? 'checked' : ''} data-aksi="ilustrasiAI"> Ilustrasi dibuat dengan AI (dicatat untuk pengungkapan)</label>
      <label>Judul di sampul (tekan Enter untuk pindah baris sendiri)<textarea id="sampul-judul" rows="2">${h(s.teks.judul || NV.judulBuku(p))}</textarea></label>
      ${formTata(p)}
      <label>Tagline di sampul (kosongkan untuk tanpa tagline)<input id="sampul-tagline" value="${h(tag)}"></label>
      <label class="cek"><input type="checkbox" id="sampul-warna-oto" ${s.warna_judul ? '' : 'checked'}> Warna judul otomatis (menyesuaikan kecerahan ilustrasi/latar agar selalu terbaca)</label>
      <label>Warna judul manual<input id="sampul-warna" type="color" value="${h(s.warna_judul || EX.palet(p)[2])}"></label>
      <div class="aksi"><button data-aksi="perbaruiSampul">Perbarui pratinjau</button><button class="utama" data-aksi="finalSampul">Jadikan sampul final</button></div>
    </div><div class="tengah"><img id="pratinjau-sampul" class="pratinjau seret" alt="Pratinjau sampul" title="Seret untuk memindahkan judul"><p class="kecil">Seret judul langsung di pratinjau untuk memindahkannya.</p>${s.gambar_final ? '<p class="hijau kecil">✓ Sampul final tersimpan</p>' : '<p class="kecil">Belum ada sampul final; ekspor memakai sampul otomatis.</p>'}
      <div class="aksi"><button data-aksi="unduhSampul" data-w="1600" data-h="2560">Sampul ebook 1600×2560</button><button data-aksi="unduhSampul" data-w="1600" data-h="1600">Kotak 1600×1600</button><button data-aksi="unduhMockup">Mockup ponsel</button></div></div></div></div>
    <div class="panel"><h2>Kartu promosi</h2><div class="grid2"><div><label>Kutipan/hook<textarea id="promo-kutipan" rows="3">${h(kutipanBawaan)}</textarea></label>
    <label>Ukuran<select id="promo-ukuran"><option value="1080x1350">Feed IG 1080×1350</option><option value="1080x1920">Story/Reels/TikTok 1080×1920</option></select></label>
    <div class="aksi"><button data-aksi="pratinjauPromo">Pratinjau</button><button class="utama" data-aksi="unduhPromo">Unduh PNG</button></div></div><div class="tengah"><img id="pratinjau-promo" class="pratinjau" alt=""></div></div></div>
    <div class="panel"><h2>Halaman persembahan (opsional)</h2><p class="kecil">Satu atau dua baris setelah halaman hak cipta, misalnya "Untuk Ibu, yang selalu menghitung dengan sabar." Kosongkan jika tidak perlu.</p>
    <textarea id="persembahan" rows="2" placeholder="Untuk …">${h(p.persembahan || '')}</textarea><button data-aksi="simpanPersembahan">Simpan persembahan</button></div>
    ${p.blurb.final ? `<div class="panel"><h2>Sampul belakang</h2><p class="kecil">Dibuat otomatis dari tagline, blurb panjang, sampul mini, monogram byLia, dan handle. Warna latar mengikuti palet; warna teks otomatis dipilih agar terbaca. Otomatis masuk PDF; untuk EPUB bisa dipilih di tab Ekspor.</p>
    <div class="baris"><label class="cek"><input type="checkbox" id="bl-oto" data-warna="1" ${s.warna_belakang ? '' : 'checked'}> Latar otomatis (warna gelap palet)</label><label>Latar belakang & kartu promosi<input type="color" id="bl-latar" data-warna="1" value="${h(EX.warnaBelakang(p).latar)}"></label></div>
    <div class="baris"><label class="cek"><input type="checkbox" id="bl-teks-oto" data-warna="1" ${s.warna_teks_belakang ? '' : 'checked'}> Warna teks otomatis (kontras)</label><label>Warna teks belakang<input type="color" id="bl-teks" data-warna="1" value="${h(EX.warnaBelakang(p).teks)}"></label></div>
    <div class="aksi"><button data-aksi="pratinjauBelakang">Pratinjau</button><button data-aksi="unduhBelakang">Unduh 1600×2560</button></div><div class="tengah"><img id="pratinjau-belakang" class="pratinjau" alt=""></div></div>` : ''}
    ${semua ? `<div class="panel"><h2>Epilog bonus (opsional, untuk edisi lengkap)</h2><p class="kecil">Bab tambahan eksklusif agar pembeli edisi lengkap mendapat lebih dari pembaca per bab.</p></div>${panelTahap(p, 'BONUS')}` : ''}`;
  }

  const swatch = (warna) => `<span class="swatch">${(warna || []).map((c) => `<i style="background:${h(c)}"></i>`).join('')}</span>`;
  const ringkasKonsep = (v) => { const K = PAKET.KATALOG; const lb = (j, id) => NV.itemSampul(K, j, id).label; return `${lb('gaya', v.gaya)} · ${lb('komposisi', v.komposisi)} · ${lb('cahaya', v.cahaya)} · ${lb('sudut', v.sudut)} · palet ${lb('palet', v.palet)}${v.simbol ? ' · simbol: ' + v.simbol : ''}`; };
  function formKonsepSampul(p) {
    const K = PAKET.KATALOG; const v = NV.konsepSampul(p) || {}; const sim = NV.kandidatSimbol(p);
    const sel = (j, arr) => `<select data-ks="${j}">${arr.map((x) => `<option value="${x.id}" ${v[j] === x.id ? 'selected' : ''}>${h(x.label)}</option>`).join('')}</select>`;
    return `<fieldset><legend>Konsep visual sampul</legend>
    <div class="baris"><label>Gaya${sel('gaya', K.sampul.gaya)}</label><label>Komposisi${sel('komposisi', K.sampul.komposisi)}</label></div>
    <div class="baris"><label>Cahaya & suasana${sel('cahaya', K.sampul.cahaya)}</label><label>Sudut pandang${sel('sudut', K.sampul.sudut)}</label></div>
    <label>Palet warna (dipakai di prompt, sampul tipografi, sampul belakang, dan kartu promosi) ${swatch(EX.palet(p))}<select data-ks="palet"><option value="" ${!(p.sampul.konsep && p.sampul.konsep.palet) ? 'selected' : ''}>Warna bawaan genre</option>${K.palet.map((x) => `<option value="${x.id}" ${p.sampul.konsep && p.sampul.konsep.palet === x.id ? 'selected' : ''}>${h(x.label)}</option>`).join('')}</select></label>
    <label>Benda/simbol utama (dari cerita; boleh ditulis sendiri)<input data-ks="simbol" list="dl-simbol" value="${h(v.simbol || '')}"><datalist id="dl-simbol">${sim.map((x) => `<option value="${h(x)}">`).join('')}</datalist></label>
    <div class="aksi"><button class="sekunder kecil" data-aksi="acakSampul">Acak konsep</button><button class="sekunder kecil" data-aksi="varianSampul">Tampilkan 3 varian lain</button></div></fieldset>`;
  }
  function formTata(p) {
    const t = EX.tataSampul(p); const fBawaan = NV.genreEfektif(p).sampul.font_judul;
    return `<fieldset><legend>Tata letak judul</legend>
    <div class="baris"><label>Font judul<select id="tata-font" data-tata="1"><option value="">Gaya byLia (${h(fBawaan)})</option>${PAKET.KONFIG.font_sampul.map((f) => `<option value="${h(f)}" ${t.font_judul === f ? 'selected' : ''} style="font-family:'${h(f)}'">${h(f)}</option>`).join('')}</select></label>
    <label>Perataan<select id="tata-rata" data-tata="1">${[['center', 'Tengah'], ['left', 'Kiri'], ['right', 'Kanan']].map(([v, l]) => `<option value="${v}" ${t.rata === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <label>Ukuran judul <span class="kecil" id="tata-ukuran-lbl">${Math.round(t.ukuran * 100)}%</span><input type="range" id="tata-ukuran" data-tata="1" min="0.6" max="1.5" step="0.05" value="${t.ukuran}"></label>
    <div class="baris"><label>Posisi<select id="tata-posisi" data-tata="1"><option value="">(manual/seret)</option><option value="0.1">Atas</option><option value="0.38">Tengah</option><option value="0.66">Bawah</option></select></label>
    <label>Bayangan<select id="tata-bayangan" data-tata="1">${[['otomatis', 'Otomatis'], ['kuat', 'Kuat'], ['tidak', 'Tanpa bayangan']].map(([v, l]) => `<option value="${v}" ${t.bayangan === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <label class="cek"><input type="checkbox" id="tata-garis" data-tata="1" ${t.garis_tepi ? 'checked' : ''}> Garis tepi pada huruf (agar terbaca di atas ilustrasi ramai)</label>
    <button class="sekunder kecil" data-aksi="tataBawaan">Kembalikan ke Gaya byLia</button></fieldset>`;
  }
  function bacaTata(p) {
    const t = EX.tataSampul(p); const pos = nilai('tata-posisi');
    return { font_judul: nilai('tata-font'), rata: nilai('tata-rata') || 'center', ukuran: +nilai('tata-ukuran') || 1, bayangan: nilai('tata-bayangan') || 'otomatis', garis_tepi: cek('tata-garis'), x: pos ? 0.5 : t.x, y: pos ? +pos : t.y };
  }
  // seret judul di pratinjau sampul
  let seret = null; let jadwalGambar = null;
  function pasangSeret() {
    document.addEventListener('pointerdown', (e) => { const img = e.target.closest && e.target.closest('#pratinjau-sampul'); if (!img) return; const p = proyekAktif(); if (!p) return; seret = { img }; e.preventDefault(); pindahJudul(e); });
    document.addEventListener('pointermove', (e) => { if (seret) pindahJudul(e); });
    document.addEventListener('pointerup', async () => { if (!seret) return; seret = null; const p = proyekAktif(); if (p) await simpan(p); });
  }
  function pindahJudul(e) {
    const p = proyekAktif(); const r = seret.img.getBoundingClientRect(); if (!r.width) return;
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); const y = Math.max(0, Math.min(0.92, (e.clientY - r.top) / r.height));
    p.sampul.tata = Object.assign(EX.tataSampul(p), { x, y: Math.max(0.02, y - 0.04) }); const pos = document.getElementById('tata-posisi'); if (pos) pos.value = '';
    gambarUlangSampul(p);
  }
  function gambarUlangSampul(p) {
    if (jadwalGambar) return; jadwalGambar = setTimeout(async () => { jadwalGambar = null; try { await perbaruiTeksSampul(p); const c = await EX.gambarSampul(p, 400, 640); const img = document.getElementById('pratinjau-sampul'); if (img) img.src = c.toDataURL('image/jpeg', 0.8); } catch (err) { console.error(err); } }, 60);
  }

  // ------------------------------------------------------------------ PROMOSI
  function panelAjakan(p) {
    const r = p.rilis || {}; const cara = NV.caraAjakan(p); const t = r.tautan_ajakan || '';
    return `<div class="panel"><h3>Ajakan & tautan</h3><p class="kecil">Dipakai di prompt promosi, kartu ajakan, dan caption folder posting. Perubahan cara ajakan berlaku untuk prompt berikutnya; pemeriksa hanya memberi peringatan.</p>
    <div class="baris"><label>Cara ajakan<select id="aj-cara" data-ajak="1"><option value="bio" ${cara === 'bio' ? 'selected' : ''}>Link di bio (bawaan)</option><option value="komen" ${cara === 'komen' ? 'selected' : ''}>Komentar, lalu dikirimi lewat DM</option></select></label>
    <label>Tautan di kartu ajakan<select id="aj-tautan" data-ajak="1"><option value="" ${!t ? 'selected' : ''}>Tidak ada (tulis "Link di bio")</option><option value="lynk" ${t === 'lynk' ? 'selected' : ''}>lynk (${h(p.snap.dna.tautan_toko)})</option><option value="karyakarsa" ${t === 'karyakarsa' ? 'selected' : ''}>KaryaKarsa</option><option value="kustom" ${t === 'kustom' ? 'selected' : ''}>Tautan lain</option></select></label></div>
    <div class="baris">${t === 'karyakarsa' ? `<label>Tautan KaryaKarsa<input id="aj-kk" data-ajak="1" value="${h(r.url_karyakarsa || '')}" placeholder="karyakarsa.com/..."></label>` : `<input type="hidden" id="aj-kk" value="${h(r.url_karyakarsa || '')}">`}${t === 'kustom' ? `<label>Tautan<input id="aj-kustom" data-ajak="1" value="${h(r.url_kustom || '')}" placeholder="https://..."></label>` : `<input type="hidden" id="aj-kustom" value="${h(r.url_kustom || '')}">`}</div>
    <p class="kecil">Teks di kartu ajakan: <b>${h(EX.subteksAjakan(p))}</b></p></div>`;
  }
  function tabPromosi(p) {
    const syarat = NV.syaratTahap(p, 'promosi');
    let out = panelAjakan(p) + panelTahap(p, 'promosi');
    if (!syarat && p.promosi && p.promosi.status === 'terkunci') {
      const pr = p.promosi.final;
      out += `<div class="panel"><h2>Materi siap pakai</h2><p class="kecil">Carousel IG (${(pr.kutipan || []).length + 4} slide), story 1080×1920, ${pr.teaser_bab.length} kartu teaser per bab, plus teks caption IG, utas Threads, caption TikTok, dan tagar.</p>
      <div class="aksi"><button class="utama" data-aksi="unduhPromosi">Unduh paket promosi (.zip)</button><button class="utama" data-aksi="unduhPosting">Unduh folder posting (.zip)</button><button data-aksi="pratinjauPromosi">Pratinjau slide</button></div>
      <p class="kecil">Folder posting: satu folder per unggahan (rilis Bab 1-${(p.rilis && p.rilis.gratis) || 3} berisi sampul feed 4:5, hook, premis, teaser, ajakan; lalu satu folder per bab; lalu tamat), masing-masing dengan caption.txt. Jadwal opsional: tanpa jadwal, caption menulis "Bab N sudah tayang".</p><div id="galeri-promosi" class="galeri"></div>
      <details><summary>Teks caption & utas</summary><pre>${h(EX.teksPromosi(p))}</pre></details></div>`;
    }
    return out + panelTamat(p);
  }
  // Promosi novel tamat (v1.9): rangkuman sampai pertengahan tanpa membuka akhir
  function panelTamat(p) {
    const r = TM.rilis(p); const N = p.setelan.target_bab; const Bt = TM.batas(p); const t = NV.tahap(p, 'rekap');
    let out = `<h2>Promosi novel tamat</h2><div class="panel"><p class="kecil">Untuk novel yang sudah tamat di KaryaKarsa: carousel rangkuman, story untuk sorotan Instagram, dan naskah reels 20-30 detik. Rangkuman berhenti di bab batas; twist, jawaban misteri, dan akhir cerita diperiksa mesin agar tidak bocor.</p>
    <div class="baris"><label>Rangkum sampai bab<input type="number" id="tm-batas" min="1" max="${N - 1}" value="${Bt}" ${t.status === 'terkunci' || NV.tahap(p, 'adegan').status === 'terkunci' ? 'disabled' : ''}></label><label>Nama sorotan IG<input id="tm-sorotan" maxlength="15" value="${h(TM.namaSorotan(p))}"></label></div>
    <div class="baris"><label>Tautan KaryaKarsa (seri)<input id="tm-kk" value="${h(r.url_karyakarsa || '')}" placeholder="https://karyakarsa.com/..."></label><label>Tautan Google Play Books (edisi lengkap, opsional)<input id="tm-gpb" value="${h(r.url_gpb || '')}" placeholder="https://play.google.com/store/books/details?id=..."></label></div>
    <label class="cek"><input type="checkbox" id="tm-tamat" ${r.tamat || TM.tamat(p) ? 'checked' : ''}> Sudah tamat di KaryaKarsa</label>
    <button data-aksi="simpanTamat">Simpan</button> <span class="kecil">Bab gratis: 1-${NV.babGratis(p)} (atur di tab Rilis). Tautan dipakai di kartu "di mana membaca", teks stiker story, dan caption; bisa diisi belakangan lalu unduh ulang.</span></div>`;
    out += panelTahap(p, 'rekap');
    if (!NV.syaratTahap(p, 'rekap') && t.status === 'terkunci') out += `<div class="panel"><h3>Materi siap unggah</h3><div class="aksi"><button class="utama" data-aksi="unduhTamat">Unduh promosi tamat (.zip)</button><button data-aksi="pratinjauTamat">Pratinjau</button></div><div id="galeri-tamat" class="galeri"></div><details><summary>Teks caption & naskah reels</summary><pre>${h(TM.teks(p))}</pre></details></div>`;
    return out + panelAdegan(p);
  }
  // Paket adegan untuk Shorts di Studio Animasi (format "paket-adegan-novel" versi 1)
  function panelAdegan(p) {
    const t = NV.tahap(p, 'adegan');
    let out = `<h2>Paket adegan untuk Shorts</h2><div class="panel"><p class="kecil">Bahan video pendek di Studio Animasi: tampilan tokoh, lokasi, adegan kunci Bab 1-${TM.batas(p)}, dan gaya visual. Batasnya sama dengan promosi tamat; twist, rahasia tokoh, dan akhir cerita masuk daftar larangan, bukan isi. Unduh berkas .json lalu muat di Studio Animasi.</p></div>`;
    out += panelTahap(p, 'adegan');
    if (!NV.syaratTahap(p, 'adegan') && t.status === 'terkunci') { const pk = TM.paketAdegan(p); out += `<div class="panel"><h3>Paket siap</h3><p class="kecil">${pk.adegan.length} adegan dari Bab 1-${pk.batas_aman.bab_sampai}, ${pk.tokoh.length} tokoh, ${pk.lokasi.length} lokasi. Status novel: ${h(pk.novel.status)}. Tautan dan status ikut setelan terbaru saat diunduh.</p><div class="aksi"><button class="utama" data-aksi="unduhAdegan">Unduh ${h(TM.namaBerkasAdegan(p))}</button></div><details><summary>Isi berkas</summary><pre>${h(JSON.stringify(pk, null, 2))}</pre></details></div>`; }
    return out;
  }

  // ------------------------------------------------------------------ EKSPOR
  function tabEkspor(p) {
    const isu = NV.cekKelengkapanAkhir(p); const siap = !NV.adaGagal(isu);
    const lain = karyaLain(p).map((x) => x.judul);
    return `<div class="panel"><h2>Pemeriksaan akhir</h2>${isu.length ? viewIsu(isu, 'akhir') : '<div class="isu ok">✓ Semua lengkap.</div>'}</div>
    <div class="panel"><h2>Opsi</h2>
    <label class="cek"><input type="checkbox" id="ex-bonus" checked> Sertakan epilog bonus (jika terkunci)</label>
    <label class="cek"><input type="checkbox" id="ex-ai"> Cantumkan pernyataan AI singkat di halaman hak cipta</label>
    <label class="cek"><input type="checkbox" id="ex-belakang-pdf" checked> Sampul belakang di PDF</label>
    <label class="cek"><input type="checkbox" id="ex-belakang-epub"> Sampul belakang di EPUB (tidak lazim untuk ebook)</label>
    <label>Tahun hak cipta<input id="ex-tahun" type="number" value="${new Date().getFullYear()}"></label>
    <label>Tautan edisi lengkap (untuk sampel)<input id="ex-tautan" value="${h((p.rilis && p.rilis.tautan_lengkap) || p.snap.dna.tautan_toko)}"></label>
    <p class="kecil">Halaman "Karya lain" (kartu bersampul, ditutup ajakan ke Instagram ${h(p.snap.dna.handle)}): ${lain.length ? h(lain.join('; ')) : '(belum ada karya lain berbahasa sama yang punya blurb)'}</p></div>
    <div class="panel"><h2>Unduh</h2>${siap ? '' : '<p class="info">Ekspor edisi lengkap aktif setelah pemeriksaan akhir bersih. Sampel dan TXT per bab tersedia untuk bab yang sudah terkunci.</p>'}
    <div class="aksi"><button class="utama" data-aksi="ekspor" data-f="epub" ${siap ? '' : 'disabled'}>EPUB (Play Books, KDP, pembaca ebook)</button>
    <button class="utama" data-aksi="ekspor" data-f="pdf" ${siap ? '' : 'disabled'}>PDF A5 (lynk, Gumroad)</button>
    <button data-aksi="ekspor" data-f="docx" ${siap ? '' : 'disabled'}>DOCX</button>
    <button data-aksi="ekspor" data-f="txt">TXT per bab (platform bab berbayar)</button>
    <button data-aksi="ekspor" data-f="sampel">PDF sampel (Bab 1–2)</button>
    <button data-aksi="ekspor" data-f="paket" ${siap ? '' : 'disabled'}>Paket lengkap (.zip)</button></div>
    <p class="kecil">PDF A5 langsung terunduh (nomor halaman, daftar isi bernomor, kepala halaman, ornamen byLia). Paket lengkap berisi PDF, EPUB, DOCX, TXT per bab, sampul depan & belakang, mockup, blurb, metadata, pernyataan AI, paket promosi (jika sudah dikunci), dan folder unggah platform.</p></div>
    <div class="panel"><h2>Paket unggah platform (KaryaKarsa & Novelah)</h2><p class="kecil">Berisi panduan langkah demi langkah, teks siap salin untuk seri, paket, dan setiap bab (judul, deskripsi dari teaser promosi, tipe, harga, tag), naskah per bab, jadwal terbit, sampul 1200×1800, serta pemeriksaan syarat Novelah (15 bab, 20.000 kata).</p>
    <div class="baris"><label>Bab gratis<input type="number" id="pl-gratis" min="1" max="${Math.max(1, p.setelan.target_bab - 1)}" value="${NV.babGratis(p)}"></label><label>Harga per bab (Kakoin)<input type="number" id="pl-bab" min="0" value="40"></label><label>Harga paket (Kakoin)<input type="number" id="pl-paket" min="0" value="199"></label></div>
    <button class="utama" data-aksi="ekspor" data-f="platform" ${p.blurb.final ? '' : 'disabled'}>Unduh paket unggah platform (.zip)</button>${p.promosi && p.promosi.status === 'terkunci' ? '' : '<p class="kecil">Kunci tahap Promosi dulu agar deskripsi tiap bab terisi dari teaser.</p>'}</div>${panelLaman(p)}`;
  }
  // Rak novel di littlefindsbylia.my.id/novel (js/laman.js)
  function panelLaman(p) {
    const o = LM.setelan(p); const ada = LM.token(); const m = p.laman || {}; const alamat = m.slug ? `${LM.SITUS}novel/${m.slug}/` : '';
    return `<div class="panel" id="panel-laman"><h2>Ekspor ke laman byLia</h2><p class="kecil">Menaruh novel ini di rak littlefindsbylia.my.id/novel: sampul, sinopsis, bab gratis yang bisa dibalik seperti buku, dan tombol beli. Naskah bab berbayar tidak pernah ikut dalam bentuk terbaca. Tekan lagi setiap kali status, sampul, atau jumlah bab gratis berubah.</p>
    ${m.terkirim ? `<p class="ok">Terakhir dikirim ${h(m.terkirim)}: <a href="${h(alamat)}" target="_blank" rel="noopener">${h(alamat)}</a></p>` : ''}
    <div class="baris"><label>Status<select id="lm-status">${LM.STATUS.map(([v, t]) => `<option value="${v}" ${o.status === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Perkiraan rilis (untuk coming soon)<input id="lm-estimasi" value="${h(o.estimasi)}" placeholder="Februari 2027"></label></div>
    <p class="kecil">Bab gratis: ${NV.babGratis(p)} bab (ubah di tab Rilis). Sinopsis diambil dari blurb panjang, bukan dari sinopsis lengkap yang memuat akhir cerita. Coming soon boleh berapa pun judulnya, tampil dari rilis terdekat; kalau bulan rilisnya belum pasti, kosongkan dan labelnya menjadi "Segera".</p>
    <label>Kalimat pancingan<textarea id="lm-hook" rows="2">${h(o.hook)}</textarea></label>
    <div class="baris"><label>Tautan produk lynk<input id="lm-lynk" value="${h(o.lynk)}" placeholder="https://lynk.id/..."></label><label>Tautan seri KaryaKarsa<input id="lm-kk" value="${h(o.karyakarsa)}" placeholder="https://karyakarsa.com/bylia/series/..."></label></div>
    <label class="cek"><input type="checkbox" id="lm-unggulan" ${o.unggulan ? 'checked' : ''}> Jadikan novel utama di laman depan</label>
    <label class="cek"><input type="checkbox" id="lm-laraya" ${o.laraya ? 'checked' : ''}> Diterbitkan oleh LARAYA</label><label>Halaman buku di LARAYA (opsional)<input id="lm-tlaraya" value="${h(o.tautan_laraya)}" placeholder="https://larayabooks.com/buku/..."></label>
    <label class="cek"><input type="checkbox" id="lm-ai" ${o.pernyataan ? 'checked' : ''}> Cantumkan pernyataan AI singkat</label>
    <label class="cek"><input type="checkbox" id="lm-yakin"> Khusus status Gratis: saya setuju seluruh bab dibuka untuk umum</label>
    ${kotakKunci(p, o)}
    <div class="aksi"><button class="utama" data-aksi="lamanKirim" ${ada ? '' : 'disabled'}>Kirim ke laman</button><button data-aksi="lamanZip">Unduh ZIP (unggah sendiri)</button>${m.terkirim ? '<button data-aksi="lamanTurun">Turunkan dari laman</button>' : ''}</div>
    <details ${ada ? '' : 'open'}><summary>${ada ? 'Token GitHub tersimpan di perangkat ini' : 'Sekali saja: pasang token GitHub untuk tombol Kirim'}</summary><p class="kecil">GitHub → Settings → Developer settings → Fine-grained tokens → Generate. Resource owner: littlefindsbylia. Repository access: hanya beranda. Permissions: Contents = Read and write. Token disimpan di browser ini saja dan tidak ikut cadangan. Tanpa token pun bisa: unduh ZIP, ekstrak, lalu unggah isinya ke repo beranda.</p><label>Token<input type="password" id="lm-token" autocomplete="off" placeholder="${ada ? 'Tersimpan. Isi hanya untuk mengganti.' : 'github_pat_…'}"></label><button data-aksi="lamanToken">Simpan token</button>${ada ? ' <button data-aksi="lamanTokenHapus">Hapus token</button>' : ''}</details></div>`;
  }
  // Cara buka bab terkunci di rak: traktir seikhlasnya, atau kode lewat DM Instagram
  function kotakKunci(p, o) {
    const k = LM.kunciBawaan(p), c = LM.caraBuka(p, o.status), segera = o.status === 'segera'; const r = LM.babTeracak(p, segera ? 'segera' : 'tamat'); const siap = r.bab.length > 0; const T = c === 'dm' && k.kode && siap ? LM.teksDM(p) : '';
    const pilih = [['gratis', 'Gratis, semua bab langsung terbuka', segera], ['traktir', segera ? 'Traktir seikhlasnya (bisa dipilih setelah rilis)' : 'Traktir seikhlasnya, lalu semua bab terbuka', segera], ['dm', 'Lewat DM Instagram, pakai kode', false], ['tutup', 'Tetap terkunci, tanpa cara buka di rak', false]];
    const isi = siap ? `Bab ${r.dari} sampai ${r.sampai} dari ${r.total}${r.epilog ? ', ditambah epilog' : ''}` : '';
    const ket = c === 'gratis' ? '<p class="kecil">Semua bab tampil langsung di rak. Centang persetujuannya di atas sebelum mengirim.</p>' : c === 'tutup' ? '<p class="kecil">Bab berbayar hanya tampil judulnya, dan pembaca diarahkan ke tautan beli di atas.</p>'
      : !siap ? `<p class="peringatan">Belum ada bab yang bisa dibuka: Bab ${r.dari} belum dikunci di studio.</p>` : `<p class="kecil">Yang terbuka: <b>${isi}</b>.${r.sampai < r.total ? ` Bab ${r.sampai + 1} belum dikunci di studio; pembaca diberi tahu bahwa sisanya menyusul. Kirim lagi setelah babnya bertambah, dan bab barunya terbuka sendiri untuk pembaca lama.` : ''}</p>`;
    const traktir = c === 'traktir' && siap ? `<p class="kecil">Pembaca menekan "Traktir seikhlasnya, lalu baca", halaman Trakteer Bapak terbuka, dan saat ia kembali semua bab di atas bisa dibaca di website. Rak tidak bisa tahu apakah ia benar-benar mentraktir. Bab yang juga dijual di KaryaKarsa ikut terbuka.</p>${k.kode ? '<p class="kecil">Kode lama novel ini tersimpan dan berlaku lagi kalau Bapak kembali ke DM.</p>' : ''}` : '';
    const dm = c === 'dm' ? `${k.umum ? '<p class="peringatan">Novel ini pernah dibuka lewat traktir. Pengiriman berikutnya memakai kunci baru, tetapi yang sudah sempat membaca atau menyimpan isinya tidak bisa ditarik kembali.</p>' : ''}<div class="baris"><label>Kode<input id="lk-kode" readonly value="${h(k.kode)}" placeholder="Belum dibuat"></label></div>
      <div class="aksi"><button data-aksi="${k.kode ? 'kunciGanti' : 'kunciBuat'}" ${siap ? '' : 'disabled'}>${k.kode ? 'Ganti kode' : 'Buat kode'}</button></div>
      ${T ? `<label>Balasan DM, kirim setelah pembayarannya masuk<textarea readonly rows="11" id="lk-dm">${h(T)}</textarea></label><button class="kecil" data-aksi="salinId" data-id="lk-dm">Salin balasan DM</button><p class="kecil">Setelah mengganti kode, tekan Kirim ke laman supaya kode barunya berlaku. Pembaca yang sudah membuka tetap bisa membaca.</p>` : siap ? '<p class="kecil">Buat kodenya dulu. Selama belum ada kode, tombol DM belum muncul di rak.</p>' : ''}` : '';
    return `<fieldset id="lm-kunci" style="margin:14px 0;padding:12px 16px;border:1px solid #cbbfae;border-radius:10px"><legend><b>Cara membuka bab terkunci</b></legend>
      <label>Cara buka<select id="lk-cara">${pilih.map(([v, t, mati]) => `<option value="${v}" ${c === v ? 'selected' : ''} ${mati ? 'disabled' : ''}>${t}</option>`).join('')}</select></label>
      ${ket}${(c === 'traktir' || c === 'dm') && p.bonus && p.bonus.final ? `<label class="cek"><input type="checkbox" id="lk-epilog" ${k.epilog ? 'checked' : ''}> Sertakan epilog setelah bab terakhir</label>` : ''}${traktir}${dm}</fieldset>`;
  }
  // Pilihan "gratis" adalah status novelnya, jadi tidak disimpan sebagai cara. Coming soon selalu DM, dan tidak mengubah pilihan untuk nanti.
  const isianKunci = (p) => { const k = LM.kunciBawaan(p); if (!document.getElementById('lm-kunci')) return p.laman && p.laman.kunci; const c = nilai('lk-cara'); if (c !== 'gratis') { k.aktif = c !== 'tutup'; if (k.aktif && LM.setelan(p).status !== 'segera') k.cara = c; } if (document.getElementById('lk-epilog')) k.epilog = cek('lk-epilog'); return k; };
  const isianLaman = () => ({ status: nilai('lm-status'), estimasi: nilai('lm-estimasi').trim(), hook: nilai('lm-hook').trim(), lynk: nilai('lm-lynk').trim(), karyakarsa: nilai('lm-kk').trim(), unggulan: cek('lm-unggulan'), laraya: cek('lm-laraya'), tautan_laraya: nilai('lm-tlaraya').trim(), pernyataan: cek('lm-ai') });
  async function jalankanLaman(p, a, el) {
    if (a === 'lamanTurun' && !confirm(`Turunkan "${NV.judulBuku(p)}" dari rak laman? Halamannya akan hilang dari situs, data di studio tetap ada.`)) return;
    const label = el.textContent; el.disabled = true; const lapor = (t) => { el.textContent = t; };
    try {
      if (a === 'lamanTurun') { await LM.turunkan(p.laman.slug, lapor); delete p.laman.terkirim; NV.catatLog(p, 'Laman', 'turunkan', p.laman.slug); await simpan(p); render(); toast('Novel diturunkan dari rak. Laman berubah dalam 1-2 menit.', 'ok'); return; }
      const kk = isianKunci(p); p.laman = Object.assign({}, p.laman, isianLaman(), kk ? { kunci: kk } : {}); const st = p.laman.status;
      if (LM.kunciAktif(p, st) && LM.caraBuka(p, st) === 'traktir' && !(kk && kk.umum) && !confirm(`Buka "${NV.judulBuku(p)}" lewat traktir seikhlasnya?\n\nSemua bab yang sudah dikunci di studio akan bisa dibaca siapa pun yang menekan tombol traktir, dan ini tidak bisa ditarik sepenuhnya. Kalau tidak jadi, tekan Batal, lalu pilih cara buka lain.`)) { await simpan(p); return; }
      LM.siapkanKunci(p, st); await simpan(p); const o = Object.assign({}, p.laman, { yakin_gratis: cek('lm-yakin') }); lapor('Menyiapkan…');
      if (a === 'lamanZip') { const z = await LM.zip(p, o); p.laman.slug = z.meta.slug; await simpan(p); EX.unduhBlob(z.blob, `laman-${z.meta.slug}.zip`); toast('ZIP siap. Ekstrak, lalu unggah isinya ke repo beranda.', 'ok'); return; }
      const m = await LM.kirim(p, o, lapor); p.laman.slug = m.slug; p.laman.terkirim = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); NV.catatLog(p, 'Laman', 'kirim', `${m.slug} (${m.status}, ${m.bab_gratis} bab gratis)`); await simpan(p); render(); toast('Terkirim. Laman berubah dalam 1-2 menit.', 'ok');
    } catch (e) { toast(e.message, 'gagal'); } finally { if (el.isConnected) { el.disabled = false; el.textContent = label; } }
  }

  // ------------------------------------------------------------------ RILIS
  function tabRilis(p) {
    const R = p.rilis || (p.rilis = { mulai: '', pola: '3', gratis: 3, terbit: {}, tautan_lengkap: '' });
    const babs = NV.pastikanBab(p); const jadwal = hitungJadwal(R, babs.length);
    const st = NV.analisisStatistik(p.statistik);
    return `<div class="panel"><h2>Jadwal rilis bersambung</h2><p class="kecil">Prinsip: semua bab selesai dulu, baru bab 1 terbit. Bab awal gratis sebagai umpan, sisanya berbayar. Setelah tamat, rilis edisi lengkap + epilog bonus.</p>
    <div class="baris"><label>Mulai<input type="date" id="rl-mulai" value="${h(R.mulai)}"></label><label>Pola<select id="rl-pola">${[['7', 'Setiap hari'], ['s2', '2 hari sekali'], ['3', '3×/minggu (Sen, Rab, Jum)'], ['2', '2×/minggu (Sen, Kam)'], ['1', '1×/minggu (Senin)']].map(([v, l]) => `<option value="${v}" ${R.pola === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Bab gratis<input type="number" id="rl-gratis" min="1" max="${Math.max(1, babs.length - 1)}" value="${NV.babGratis(p)}"></label><button data-aksi="simpanRilis">Simpan jadwal</button></div>
    <label>Tautan edisi lengkap (lynk/Gumroad)<input id="rl-tautan" value="${h(R.tautan_lengkap)}"></label>
    ${jadwal.length ? `<table class="tabel"><tr><th>Bab</th><th>Tanggal</th><th>Akses</th><th>Status</th><th>Terbit</th></tr>${jadwal.map((j) => `<tr><td>${j.no}</td><td>${j.tanggal}</td><td>${j.no <= R.gratis ? 'Gratis' : 'Berbayar'}</td><td>${badge(babs[j.no - 1].status)}</td><td><input type="checkbox" data-aksi="terbit" data-n="${j.no}" ${R.terbit[j.no] ? 'checked' : ''}></td></tr>`).join('')}</table>` : '<p class="kecil">Isi tanggal mulai untuk membuat jadwal.</p>'}</div>
    <div class="panel"><h2>Statistik per bab (input manual dari platform)</h2><table class="tabel"><tr><th>Bab</th><th>Pembaca</th><th>Pembelian/buka</th></tr>${babs.map((b) => { const x = p.statistik.find((y) => y.no === b.no) || {}; return `<tr><td>${b.no}</td><td><input type="number" min="0" data-stat="pembaca" data-n="${b.no}" value="${h(x.pembaca == null ? '' : x.pembaca)}"></td><td><input type="number" min="0" data-stat="beli" data-n="${b.no}" value="${h(x.beli == null ? '' : x.beli)}"></td></tr>`; }).join('')}</table>
    <button data-aksi="simpanStat">Simpan & analisis</button>
    ${st.retensi.length ? `<div class="pita">${st.retensi.map((r) => `<span class="sel" style="opacity:${Math.max(0.25, r.retensi)}" title="Bab ${r.no}: ${(r.retensi * 100).toFixed(0)}%">${r.no}<br><small>${(r.retensi * 100).toFixed(0)}%</small></span>`).join('')}</div>${st.penurunan_terbesar ? `<p><b>Penurunan terbesar:</b> dari Bab ${st.penurunan_terbesar.dari} ke Bab ${st.penurunan_terbesar.ke} (${(st.penurunan_terbesar.turun * 100).toFixed(0)}%). Pelajari bab ini dan catat temuannya untuk menyetel paket genre berikutnya.</p>` : ''}
    <p><b>Bertahan dari bab sebelumnya:</b> ${NV.retensiBertahap(p.statistik).map((r) => `Bab ${r.dari}→${r.ke}: <b>${r.persen == null ? '-' : r.persen + '%'}</b>${r.ke <= R.gratis + 1 ? '' : ''}`).join(' · ')}</p>` : ''}
    ${panelRetensiLintas(p)}</div>${panelBabGratis(p)}`;
  }
  // Bab gratis terakhir: pemeriksaan (saran saja) + prompt dorongan untuk mempertajam penutupnya
  function panelBabGratis(p) {
    const G = NV.babGratis(p); const N = p.setelan.target_bab; const b = p.bab[G - 1];
    const isu = TM.cekBabGratisTerakhir(p); const akhir = TM.paragrafAkhir(p, G, 1)[0] || '';
    return `<div class="panel"><h2>Bab gratis terakhir: Bab ${G}</h2><p class="kecil">Di akhir Bab ${G} pembaca memutuskan membeli Bab ${G + 1}. Jumlah bab gratis berlaku untuk jadwal, paket KaryaKarsa (tipe Gratis/berbayar, ajakan di akhir bab), materi promosi, dan untuk proyek yang kerangkanya belum dikunci juga kerangka, prompt bab, dan kritikus.${p.kerangka.status === 'terkunci' ? ' Kerangka novel ini sudah dikunci, jadi perubahan jumlah bab gratis tidak mengubah naskah; pakai pemeriksaan dan prompt di bawah.' : ''}</p>
    ${G < N && b && b.final ? `<p><b>Paragraf terakhir Bab ${G}:</b></p><div class="kutip">${h(akhir)}</div>` : ''}
    ${isu.length ? viewIsu(isu, 'gratis') : (b && b.final ? '<div class="isu ok">✓ Akhir Bab ' + G + ' sudah menggantung.</div>' : '')}
    ${G < N && b && b.final ? `<details><summary>Prompt: pertajam penutup Bab ${G}</summary><p class="kecil">Tempel ke Gemini (/penulis-bylia). Tempel hasilnya di bawah: dashboard memeriksa batas konten dan panjangnya, lalu mengganti paragraf penutup Bab ${G} (paket KaryaKarsa ikut berubah; bila bab ini sudah diunggah, perbarui juga di platform).</p><textarea readonly rows="6" id="prompt-pertajam">${h(TM.promptPertajam(p))}</textarea><button data-aksi="salinId" data-id="prompt-pertajam">Salin prompt</button>
    <label><b>Tempel paragraf pengganti dari Gemini</b><textarea rows="5" id="tempel-pertajam" placeholder="Hanya paragraf penutup yang baru"></textarea></label><button class="utama" data-aksi="terapkanPertajam">Periksa & ganti penutup Bab ${G}</button>${b.final.naskah_sebelum_pertajam ? ' <button class="sekunder" data-aksi="batalPertajam">Kembalikan penutup lama</button>' : ''}
    ${S.pertajam && S.pertajam.id === p.id ? `<p class="${S.pertajam.ok ? 'ok' : 'isu gagal'}">${h(S.pertajam.pesan)}</p>${(S.pertajam.isu || []).length ? viewIsu(S.pertajam.isu, 'pertajam') : ''}` : ''}</details>` : ''}</div>`;
  }
  // Perbandingan antarnovel: berapa persen pembaca bertahan di bab-bab awal
  function panelRetensiLintas(p) {
    const data = S.proyek.filter((x) => (x.statistik || []).length >= 2).map((x) => ({ x, r: NV.retensiBertahap(x.statistik).slice(0, 3) }));
    if (data.length < 1) return '';
    return `<h3>Perbandingan antarnovel (bab awal)</h3><table class="tabel"><tr><th>Novel</th><th>Bab 1→2</th><th>Bab 2→3</th><th>Bab 3→4</th></tr>${data.map(({ x, r }) => `<tr${x.id === p.id ? ' class="baris-tebal"' : ''}><td>${h(NV.judulBuku(x))}</td>${[0, 1, 2].map((i) => `<td>${r[i] && r[i].persen != null ? r[i].persen + '%' : '-'}</td>`).join('')}</tr>`).join('')}</table><p class="kecil">Bab 1→2 menunjukkan kekuatan rasa penasaran di akhir bab 1; Bab 3→4 menunjukkan keputusan membeli.</p>`;
  }
  function hitungJadwal(R, N) {
    if (!R.mulai) return []; const hari = { '7': [0, 1, 2, 3, 4, 5, 6], '3': [1, 3, 5], '2': [1, 4], '1': [1] }[R.pola] || [1, 3, 5];
    const out = []; const d = new Date(R.mulai + 'T00:00:00'); let guard = 0;
    if (R.pola === 's2') { while (out.length < N && guard++ < 400) { out.push({ no: out.length + 1, tanggal: d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) }); d.setDate(d.getDate() + 2); } return out; }
    while (out.length < N && guard++ < 400) { if (hari.includes(d.getDay())) out.push({ no: out.length + 1, tanggal: d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) }); d.setDate(d.getDate() + 1); }
    return out;
  }

  // ------------------------------------------------------------------ BIBLE & LOG
  function tabBible(p) {
    if (!p.konsep.final) return '<div class="panel"><p class="info">Story Bible terisi setelah konsep dikunci.</p></div>';
    const janji = NV.bukuJanji(p); const terkunci = p.bab.filter((b) => b && b.status === 'terkunci' && b.final);
    const emosi = {}; const tahu = {}; const fakta = [];
    terkunci.forEach((b) => { Object.assign(emosi, b.final.ringkasan.kondisi_emosi || {}); (b.final.ringkasan.pengetahuan_baru || []).forEach((x) => (tahu[x.tokoh] = tahu[x.tokoh] || []).push(`Bab ${b.no}: ${x.fakta}`)); (b.final.ringkasan.fakta_baru || []).forEach((f) => fakta.push(`Bab ${b.no}: ${f}`)); });
    return `<div class="panel"><h2>Tokoh</h2><table class="tabel"><tr><th>Tokoh</th><th>Emosi terakhir</th><th>Yang diketahui</th></tr>${p.konsep.final.tokoh.map((t) => `<tr><td><b>${h(t.nama)}</b><br><span class="kecil">${h(t.peran)} · ${h((t.sapaan || []).join(', '))}</span></td><td>${h(emosi[t.id] || '—')}</td><td class="kecil">${(tahu[t.id] || []).map(h).join('<br>') || '—'}</td></tr>`).join('')}</table></div>
    ${p.kerangka.final ? `<div class="panel"><h2>Buku janji (setup → bayaran)</h2><table class="tabel"><tr><th>ID</th><th>Janji</th><th>Tanam</th><th>Bayar</th><th>Status</th></tr>${janji.map((s) => `<tr><td>${s.id}</td><td>${h(s.deskripsi)}</td><td>Bab ${s.bab_tanam}</td><td>Bab ${s.bab_bayar}</td><td>${s.dibayar ? '✓ lunas' : s.ditanam ? '⏳ tertanam' : '—'}</td></tr>`).join('')}</table></div>
    <div class="panel"><h2>Kurva intensitas</h2>${viewKerangka(p, p.kerangka.final).split('<table')[0]}</div>` : ''}
    <div class="panel"><h2>Fakta tetap</h2><ul class="rapat">${fakta.map((f) => `<li>${h(f)}</li>`).join('') || '<li class="kosong">Belum ada.</li>'}</ul></div>
    <div class="panel"><h2>Istilah/nama tambahan yang diizinkan</h2><p class="kecil">Kata berhuruf kapital yang Anda izinkan saat konfirmasi.</p>${p.istilah.length ? p.istilah.map((x) => `<span class="chip">${h(x)} <button class="x" data-aksi="hapusIstilah" data-token="${h(x)}">×</button></span>`).join(' ') : '<span class="kosong">Belum ada.</span>'}</div>`;
  }

  function tabLog(p) {
    return `<div class="panel"><h2>Pernyataan penggunaan AI</h2><p class="kecil">Dihasilkan dari log proyek. Pakai bila platform meminta pengungkapan.</p>
    <h4>Singkat</h4><textarea readonly rows="2" id="ai-singkat">${h(NV.pernyataanAI(p, 'singkat'))}</textarea><button data-aksi="salinId" data-id="ai-singkat">Salin</button>
    <h4>Rinci</h4><textarea readonly rows="7" id="ai-rinci">${h(NV.pernyataanAI(p, 'rinci'))}</textarea><button data-aksi="salinId" data-id="ai-rinci">Salin</button></div>
    ${p.pengecualian.length ? `<div class="panel"><h2>Pengecualian yang pernah diberikan</h2><ul>${p.pengecualian.map((x) => `<li>${new Date(x.waktu).toLocaleString('id-ID')} · ${h(x.tahap)}: ${h(x.alasan)} <span class="kecil">(${h(x.isu.join(', '))})</span></li>`).join('')}</ul></div>` : ''}
    <div class="panel"><h2>Log proses (${p.log.length})</h2><table class="tabel kecil"><tr><th>Waktu</th><th>Tahap</th><th>Aksi</th><th>Keterangan</th></tr>${p.log.slice().reverse().slice(0, 300).map((l) => `<tr><td>${new Date(l.waktu).toLocaleString('id-ID')}</td><td>${h(l.mode)}</td><td>${h(l.aksi)}</td><td>${h(l.ket)}</td></tr>`).join('')}</table></div>`;
  }

  // ------------------------------------------------------------------ PENGATURAN DNA
  function viewPengaturan() {
    const d = PAKET.DNA;
    return `<h1>DNA penulis byLia</h1><p class="kecil">Perubahan di sini hanya berlaku untuk <b>proyek baru</b>. Proyek yang sudah berjalan memakai salinan DNA saat proyek dibuat.</p>
    <p class="kecil">Kata sandi dashboard: <button class="sekunder kecil" data-aksi="keluarGerbang">Kunci lagi perangkat ini</button> · ganti kata sandi lewat <a href="alat/ganti-sandi.html" target="_blank">alat/ganti-sandi.html</a></p>
    <div class="panel form"><label>Nama pena<input id="dna-pen" value="${h(d.pen_name)}"></label><label>Handle media sosial<input id="dna-handle" value="${h(d.handle)}"></label>
    <label>Tautan toko<input id="dna-toko" value="${h(d.tautan_toko)}"></label><label>Bio (halaman "Tentang")<textarea id="dna-bio" rows="3">${h(d.bio)}</textarea></label>
    <label>Aturan gaya suara (satu per baris)<textarea id="dna-gaya" rows="8">${h(d.gaya_suara.aturan.join('\n'))}</textarea></label>
    <label class="cek"><input type="checkbox" id="dna-semesta" ${d.semesta_bersama.aktif ? 'checked' : ''}> Aktifkan semesta bersama (cameo lintas buku)</label>
    <label>Elemen semesta bersama<input id="dna-semesta-el" value="${h(d.semesta_bersama.elemen)}" placeholder="mis. Warung Bu Tini yang selalu buka sampai larut"></label>
    <div class="aksi"><button class="utama" data-aksi="simpanDNA">Simpan DNA</button><button class="sekunder" data-aksi="resetDNA">Kembalikan bawaan</button></div></div>
    <div class="panel"><h3>Pilar (tetap)</h3><ul>${d.pilar.map((x) => `<li>${h(x)}</li>`).join('')}</ul><h3>Batas konten (aturan global, tidak bisa diubah dari sini)</h3>
    <div class="grid3"><div><h4 class="hijau">Boleh</h4><ul class="rapat">${d.batas_konten.boleh.map((x) => `<li>${h(x)}</li>`).join('')}</ul></div><div><h4 class="kuning">Disebut, tidak digambarkan</h4><ul class="rapat">${d.batas_konten.disebut_tidak_digambarkan.map((x) => `<li>${h(x)}</li>`).join('')}</ul></div><div><h4 class="merah">Dilarang (eksplisit & tersirat)</h4><ul class="rapat">${d.batas_konten.dilarang.map((x) => `<li>${h(x)}</li>`).join('')}</ul></div></div>
    <p class="kecil">${d.batas_konten.leksikon.length} pola leksikon pemeriksa aktif.</p></div>`;
  }

  // ------------------------------------------------------------------ PAKET GENRE
  function viewGenre() {
    const g = Object.values(PAKET.GENRE);
    const dr = S.genreDraf;
    return `<h1>Paket Genre</h1><p class="kecil">Genre adalah data. Menambah genre tidak mengubah kode, dan proyek lama tetap memakai versi paket saat proyek dibuat.</p>
    <div class="grid2"><div>${g.map((x) => `<div class="kartu"><div class="kartu-judul">${h(x.nama)} <span class="kecil">${h(x.id)} v${h(x.versi)}${S.genreKustom[x.id] ? ' · kustom' : ' · bawaan'}</span></div><p class="kecil">${h(x.deskripsi)}</p>
    <details><summary>Lihat isi</summary><pre>${h(JSON.stringify(x, null, 2))}</pre></details><div class="aksi"><button class="kecil" data-aksi="unduhGenre" data-id="${x.id}">Unduh JSON</button>${S.genreKustom[x.id] ? `<button class="kecil bahaya" data-aksi="hapusGenre" data-id="${x.id}">Hapus kustom</button>` : ''}</div></div>`).join('')}</div>
    <div class="panel"><h2>Tambah genre baru</h2><label>Nama genre<input id="gn-nama" placeholder="mis. Horor Ringan Keluarga" value="${h(dr ? dr.nama : '')}"></label><label>Catatan (opsional)<textarea id="gn-catatan" rows="2">${h(dr ? dr.catatan : '')}</textarea></label>
    <button data-aksi="promptGenre">Buat & salin prompt paket genre</button>
    <label><b>Tempel jawaban AI</b><textarea id="gn-tempel" rows="6" placeholder="===PAKET_GENRE=== … ===SELESAI==="></textarea></label><button class="utama" data-aksi="periksaGenre">Periksa paket</button>
    ${dr && dr.isu ? viewIsu(dr.isu, 'genre') + (dr.paket && !NV.adaGagal(dr.isu) ? `<button class="utama" data-aksi="simpanGenre">Simpan paket "${h(dr.paket.id)}" v${h(dr.paket.versi)}</button>` : '') : ''}
    <hr><label>Atau impor berkas JSON paket<input type="file" id="impor-genre" accept=".json"></label></div></div>`;
  }

  // ------------------------------------------------------------------ CATATAN GLOBAL
  function viewCatatan() {
    const semua = [...S.catatanGlobal.map((c) => Object.assign({ sumber: 'Umum' }, c)), ...S.proyek.flatMap((p) => p.catatan.map((c) => Object.assign({ sumber: p.konsep.final ? p.konsep.final.judul : p.setelan.judul_kerja }, c)))].sort((a, b) => b.waktu.localeCompare(a.waktu));
    return `<h1>Catatan Perbaikan</h1><p class="kecil">Kumpulan temuan untuk rilis dashboard berikutnya (dikerjakan berkala, bukan setiap ada catatan).</p>
    <div class="panel"><div class="baris"><select id="cg-jenis"><option>dashboard</option><option>prompt</option><option>validator</option><option>paket genre</option><option>skill Gemini</option><option>lainnya</option></select><input id="cg-teks" placeholder="Catatan umum…"><button data-aksi="tambahCatatanGlobal">Tambah</button></div></div>
    <div class="panel"><button data-aksi="unduhCatatan">Unduh semua catatan (.md)</button><ul class="catatan">${semua.map((c) => `<li><span class="kecil">${new Date(c.waktu).toLocaleString('id-ID')} · ${h(c.sumber)} · ${h(c.jenis || '')}</span><br>${h(c.teks)}</li>`).join('') || '<li class="kosong">Belum ada catatan.</li>'}</ul></div>`;
  }

  // ------------------------------------------------------------------ BRIEF RUANG ANALIS (modul tambahan)
  const BR = window.NVBrief;
  const LABEL_BRIEF = { diterima: 'Diterima', disiapkan: 'Disiapkan', terbit: 'Terbit', dilaporkan: 'Dilaporkan' };
  const simpanBrief = async () => { await Store.simpan('brief_intel', S.brief); };
  const briefAktif = () => S.brief.find((r) => r.id === S.briefPilih) || null;
  function viewBrief() {
    const r = briefAktif(); if (r) return viewBriefDetail(r);
    const isu = S.briefIsu ? `<div class="panel">${S.briefIsu.ok ? `<p class="ok">${h(S.briefIsu.ok)}</p>` : ''}${(S.briefIsu.isu || []).map((x) => `<div class="isu ${x.tingkat === 'GAGAL' ? 'gagal' : 'peringatan'}"><b>${x.tingkat}</b> ${h(x.pesan)}</div>`).join('')}</div>` : '';
    const baris = S.brief.slice().sort((a, b) => (b.diterima || '').localeCompare(a.diterima || '')).map((x) => { const p = S.proyek.find((q) => q.id === x.proyek_id);
      return `<tr><td><b>${h(x.id)}</b></td><td>${h(x.brief.tanggal)}</td><td>${h(x.brief.kampanye)}</td><td>${h(p ? BR.judul(p) : x.brief.novel.judul)}</td><td>${h(x.brief.peran)}${x.brief.sisi ? ' · ' + h(x.brief.sisi) : ''}</td><td><span class="badge st-${x.status === 'dilaporkan' ? 'terkunci' : x.status === 'diterima' ? 'belum' : 'lulus'}">${LABEL_BRIEF[x.status]}</span></td><td><button class="kecil" data-aksi="briefBuka" data-id="${h(x.id)}">Buka</button></td></tr>`; }).join('');
    return `<h1>Brief Ruang Analis</h1>
    <p class="kecil">Modul tambahan: Ruang Analis memberi arahan (BRIEF-INTEL v1.2-v1.4), dashboard menyusun bahan promosi dari novel yang sudah siap, lalu menyiapkan LAPOR-INTEL. Tidak mengubah tahapan menulis. ID hanya dari Ruang Analis.</p>
    <div class="panel"><h3>Tempel brief atau pola</h3><textarea id="br-teks" rows="10" placeholder="===BRIEF-INTEL v1.4=== ... ===AKHIR-BRIEF===  atau  ===POLA-INTEL v1=== ... ===AKHIR-POLA==="></textarea>
    <div class="aksi"><button class="utama" data-aksi="briefTerima">Periksa & terima</button></div></div>${isu}
    <div class="panel"><h3>Riwayat brief</h3>${baris ? `<table class="tabel"><tr><th>ID</th><th>Tanggal</th><th>Kampanye</th><th>Novel</th><th>Peran</th><th>Status</th><th></th></tr>${baris}</table>` : '<p class="kosong">Belum ada brief.</p>'}</div>
    <div class="panel"><h3>Bank pola (${S.pola.length})</h3>${S.pola.length ? S.pola.map((x) => `<details><summary><b>${h(x.kode)}</b> ${h(x.nama)} <span class="kecil">(${h(x.berlaku.join('; '))})</span></summary><p>${h(x.aturan)}</p>${x.contoh ? `<p class="kecil">Contoh: ${h(x.contoh)}</p>` : ''}</details>`).join('') : '<p class="kecil">Tempel blok POLA-INTEL v1 di kotak di atas untuk menyimpan pola.</p>'}</div>`;
  }
  function viewBriefDetail(r) {
    const b = r.brief; const p = S.proyek.find((q) => q.id === r.proyek_id);
    if (!p) return `<p><button data-aksi="briefTutup">← Kembali</button></p><div class="panel"><p>Novel untuk brief ini tidak ditemukan lagi di dashboard.</p><button class="bahaya" data-aksi="briefHapus">Hapus brief</button></div>`;
    const kode = (b.pola.match(/^P-\d+/i) || [''])[0].toUpperCase(); const pola = S.pola.find((x) => x.kode === kode);
    const dipakai = BR.kutipanDipakai(S.brief, r.id);
    const ep = b.episode.map((e) => {
      const pos = r.posting.filter((x) => x.no === e.no);
      return `<div class="panel"><h3>Episode ${e.no} · ${h(e.tanggal)}</h3><p><b>${h(e.hook)}</b><br><span class="kecil">${h(e.isi)}</span></p>${pos.map((ps) => {
        const kand = BR.kandidatKutipan(p, b, ps.platform, dipakai, 5); const pil = (r.pilihan || {})[ps.kunci] || kand[0] || null; const cap = BR.caption(p, b, e, ps.platform, pil);
        return `<div class="subpanel"><h4>${h(ps.platform)} <span class="kecil">(saringan sentuhan: ${BR.tingkatPromo(b, ps.platform)})</span></h4>
        <p class="kecil">Pilih kutipan (kalimat asli dari Bab ${b.bab_sumber_teks}; yang sudah dipakai brief lain tidak ditawarkan):</p>
        ${kand.length ? kand.map((k, i) => `<label class="cek"><input type="radio" name="kut-${h(ps.kunci)}" data-br-kutipan="${h(ps.kunci)}" data-i="${i}" ${pil && pil.teks === k.teks ? 'checked' : ''}> <span>Bab ${k.bab}: "${h(k.teks)}"</span></label>`).join('<br>') : '<p class="kecil">Tidak ada kandidat yang lolos saringan.</p>'}
        <label>Caption (${cap.panjang}/${cap.batas} karakter)<textarea rows="${ps.platform === 'story' ? 3 : 7}" readonly>${h(cap.teks)}</textarea></label>${cap.peringatan ? `<p class="isu peringatan">${h(cap.peringatan)}</p>` : ''}
        ${['reels', 'reels-sudut', 'video'].includes(ps.platform) ? `<p class="kecil">Teks layar: ${BR.teksLayar(p, b, e, pil).map(h).join(' / ')}</p>` : ''}
        <div class="aksi"><button class="kecil" data-aksi="briefSalinCaption" data-k="${h(ps.kunci)}">Salin caption</button></div></div>`; }).join('')}</div>`;
    }).join('');
    let trailer = '';
    if (b.trailer) { const t = BR.trailer(p, b, (r.pilihan || {}).trailer || BR.kandidatKutipan(p, b, 'carousel', dipakai, 1)[0] || null, r.trailer_ubah); const u = r.trailer_ubah || {};
      trailer = `<div class="panel"><h3>Paket trailer ${h(b.id)} (untuk ruang komik ${h(b.id_dasar.replace(/A$/i, 'B'))})</h3>
      <p class="kecil">Terisi otomatis dari konsep, kerangka, dan naskah. Ubah bila perlu; kutipan wajib persis dari naskah sampai Bab ${b.batas_bab}.</p>
      ${['KONFLIK', 'ADEGAN', 'KUTIPAN', 'PERTANYAAN'].map((k) => `<label>${k}<textarea rows="2" data-br-trailer="${k}">${h(u[k] || t.kolom[k])}</textarea></label>`).join('')}
      <label>Terjawab di bab<input type="number" min="1" max="${b.batas_bab}" data-br-trailer="TERJAWAB" value="${h(u.TERJAWAB || String(t.kolom.TERJAWAB_DI).replace(/\D/g, ''))}"></label>
      ${t.isu.map((x) => `<div class="isu ${x.tingkat === 'GAGAL' ? 'gagal' : 'peringatan'}">${h(x.pesan)}</div>`).join('')}
      <textarea rows="10" readonly id="br-trailer">${h(t.teks)}</textarea><div class="aksi"><button data-aksi="briefSalin" data-sumber="br-trailer">Salin blok trailer</button></div></div>`; }
    const lp = r.lapor || {}; const hariIni = new Date().toISOString().slice(0, 10);
    const terbit = r.posting.map((ps) => `<tr><td>${ps.no}</td><td>${h(ps.platform)}</td><td><input type="checkbox" data-br-post="${h(ps.kunci)}" data-f="terbit" ${ps.terbit ? 'checked' : ''}></td><td><input type="date" data-br-post="${h(ps.kunci)}" data-f="tanggal" value="${h(ps.tanggal)}"></td><td><input data-br-post="${h(ps.kunci)}" data-f="tautan" value="${h(ps.tautan)}" placeholder="tautan posting"></td></tr>${ps.terbit ? `<tr><td></td><td colspan="4"><div class="metrik">${BR.METRIK.map((m) => `<label>${m.replace(/_/g, ' ').toLowerCase()}<input type="number" min="0" data-br-post="${h(ps.kunci)}" data-f="m:${m}" value="${h((ps.metrik || {})[m] == null ? '' : ps.metrik[m])}"></label>`).join('')}</div></td></tr>` : ''}`).join('');
    const laporTeks = BR.lapor(r, p, Object.assign({ tanggal_data: hariIni, waktu_ukur: '48 jam', bab_terbit: (p.statistik || []).length || '' }, lp));
    return `<p><button data-aksi="briefTutup">← Riwayat brief</button></p>
    <h1>Brief ${h(b.id)} · ${h(b.kampanye)}</h1>
    <div class="panel"><dl class="dl"><dt>Tujuan</dt><dd>${h(b.tujuan)}</dd><dt>Novel</dt><dd>${h(BR.judul(p))} (${h(b.novel_id)}) · ${h(b.status_novel)} · ${h(b.novel.platform || '-')} ${b.novel.tautan ? `· <a href="${h(b.novel.tautan)}" target="_blank" rel="noopener">tautan</a>` : ''}</dd>
    <dt>Peran</dt><dd>${h(b.peran)}${b.sisi ? ' · sisi ' + h(b.sisi) : ''} · ajakan ${h(b.cara_ajakan)}${b.kata_kunci ? ' · kata kunci <b>' + h(b.kata_kunci) + '</b>' : ''}</dd>
    <dt>Bahan</dt><dd>Bab ${h(b.bab_sumber_teks)} · tidak ada bocoran setelah Bab ${b.batas_bab}</dd><dt>Pola</dt><dd>${h(b.pola)}${pola ? `<br><span class="kecil">${h(pola.aturan)}</span>` : ''}</dd>
    <dt>Jam · Ukur</dt><dd>${h(b.jam || '-')} · ${h(b.ukur.join('; ') || '-')}</dd><dt>Hindari</dt><dd>${h(b.hindari.join('; ') || '-')}</dd><dt>Status</dt><dd>${LABEL_BRIEF[r.status]}</dd></dl>
    <div class="aksi"><button class="utama" data-aksi="briefUnduh">Unduh paket brief (.zip)</button><button class="bahaya kecil" data-aksi="briefHapus">Hapus brief</button></div></div>
    ${trailer}${ep}
    <div class="panel"><h3>Posting & angka</h3><p class="kecil">Centang posting yang sudah terbit, isi tautannya, lalu angka setelah 48 jam atau 7 hari.</p><table class="tabel"><tr><th>Ep</th><th>Platform</th><th>Terbit</th><th>Tanggal</th><th>Tautan</th></tr>${terbit}</table></div>
    <div class="panel"><h3>LAPOR-INTEL v1.2</h3><div class="baris"><label>Tanggal data<input type="date" data-br-lapor="tanggal_data" value="${h(lp.tanggal_data || hariIni)}"></label><label>Waktu ukur<select data-br-lapor="waktu_ukur">${['48 jam', '7 hari'].map((x) => `<option ${((lp.waktu_ukur || '48 jam') === x) ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Bab terbit<input type="number" min="0" data-br-lapor="bab_terbit" value="${h(lp.bab_terbit == null ? '' : lp.bab_terbit)}"></label></div>
    <div class="baris"><label>Penjualan (jumlah)<input type="number" min="0" data-br-lapor="penjualan_jumlah" value="${h(lp.penjualan_jumlah == null ? '' : lp.penjualan_jumlah)}"></label><label>Penjualan (nominal)<input data-br-lapor="penjualan_nominal" value="${h(lp.penjualan_nominal || '')}" placeholder="mis. Rp120.000"></label></div>
    <label>Catatan<input data-br-lapor="catatan" value="${h(lp.catatan || '')}"></label>
    <p class="kecil">PEMBACA_PER_BAB diambil dari tab Statistik novel ini (${h(BR.pembacaPerBab(p))}).</p>
    <textarea rows="14" readonly id="br-lapor">${h(laporTeks)}</textarea><div class="aksi"><button class="utama" data-aksi="briefSalinLapor">Salin LAPOR untuk Ruang Analis</button></div></div>`;
  }
  async function briefTerima() {
    const teks = nilai('br-teks'); if (!teks.trim()) return toast('Tempel brief atau pola dulu.', 'galat');
    const pola = BR.uraiPola(teks); if (pola.length) { pola.forEach((x) => { S.pola = S.pola.filter((y) => y.kode !== x.kode).concat([x]); }); await Store.simpan('pola_intel', S.pola); }
    if (!/BRIEF-INTEL/.test(teks)) { S.briefIsu = pola.length ? { ok: `${pola.length} pola disimpan: ${pola.map((x) => x.kode).join(', ')}.`, isu: [] } : { isu: [{ tingkat: 'GAGAL', pesan: 'Tidak ditemukan blok BRIEF-INTEL atau POLA-INTEL.' }] }; return render(); }
    const u = BR.uraiBrief(teks); if (!u.brief) { S.briefIsu = { isu: u.isu }; return render(); }
    const v = BR.validasi(u.brief, S.proyek, S.brief); const isu = u.isu.concat(v.isu);
    if (isu.some((x) => x.tingkat === 'GAGAL')) { S.briefIsu = { isu }; return render(); }
    const r = BR.rekam(u.brief, v.proyek); S.brief.push(r); await simpanBrief();
    if (v.proyek && !v.proyek.novel_id) { v.proyek.novel_id = u.brief.novel_id; await simpan(v.proyek); }
    S.briefIsu = { ok: `Brief ${r.id} diterima.${pola.length ? ` ${pola.length} pola disimpan.` : ''}`, isu }; S.briefPilih = r.id; render();
  }

  function viewArsip() {
    const K = PAKET.KATALOG; const daftar = arsipSekarang(null);
    const baris = daftar.map((a) => { const m = S.arsipManual[a.id] || {};
      return `<tr><td><b>${h(a.judul)}</b><br><span class="kecil">${a.sumber === 'eksternal' ? 'impor' : 'proyek di browser ini'}</span></td><td class="kecil">${h((a.tokoh || []).map((t) => t.nama).join(', '))}</td>
      <td><input data-arsip="${h(a.id)}" data-f="profesi" list="dl-prof-arsip" value="${h(m.profesi || a.profesi || '')}" placeholder="profesi protagonis"></td>
      <td><select data-arsip="${h(a.id)}" data-f="mekanisme_uang"><option value="">(belum diketahui)</option>${K.mekanisme_uang.map((x) => `<option value="${x.id}" ${(m.mekanisme_uang || a.mekanisme_uang) === x.id ? 'selected' : ''}>${h(x.label)}</option>`).join('')}</select></td>
      <td><select data-arsip="${h(a.id)}" data-f="jenis_teka_teki"><option value="">(tidak ada)</option>${K.jenis_teka_teki.map((x) => `<option value="${x.id}" ${(m.jenis_teka_teki || a.jenis_teka_teki) === x.id ? 'selected' : ''}>${h(x.label)}</option>`).join('')}</select></td>
      <td class="kecil">${h(a.latar_tempat || '')}</td><td>${a.sumber === 'eksternal' ? `<button class="bahaya kecil" data-aksi="hapusEksternal" data-id="${h(a.id)}">Hapus</button>` : ''}</td></tr>`; }).join('');
    return `<h1>Arsip karya byLia</h1><div class="panel"><p class="kecil">Setiap konsep baru dibandingkan dengan arsip ini: nama tokoh, profesi protagonis, mekanisme uang, latar, kombinasi trope, dan inti cerita. Proyek yang konsepnya sudah dikunci di browser ini otomatis masuk. Karya dari perangkat lain bisa ditambahkan dengan mengimpor berkas proyek (.json) atau cadangan.</p>
    <p class="kecil">Untuk karya lama (sebelum v1.2), profesi dan mekanisme uang ditebak otomatis dari teks konsep. Periksa dan betulkan bila perlu, lalu simpan.</p>
    ${daftar.length ? `<table class="tabel"><tr><th>Judul</th><th>Tokoh</th><th>Profesi protagonis</th><th>Mekanisme uang</th><th>Teka-teki</th><th>Latar</th><th></th></tr>${baris}</table><datalist id="dl-prof-arsip">${K.profesi.map((x) => `<option value="${h(x)}">`).join('')}</datalist><button class="utama" data-aksi="simpanArsip">Simpan arsip</button>` : '<p class="kosong">Arsip masih kosong.</p>'}
    <label class="tombol sekunder">Impor karya dari berkas proyek/cadangan (.json)<input type="file" id="impor-arsip" accept=".json" multiple hidden></label></div>`;
  }
  function viewPanduan() {
    return `<h1>Panduan singkat</h1><div class="panel panduan">
    <ol><li><b>Proyek baru</b>: isi genre, jumlah bab, dan kata per bab. Pilih hubungan dengan karya sebelumnya (baru, semesta yang sama, atau lanjutan). Klik <b>Buat prompt riset pasar</b>, jalankan di ChatGPT dengan penelusuran web, tempel hasilnya, pilih satu angle: pembaca sasaran, pembanding (opsional), tren, arahan, latar, dan kunci pembeda terisi otomatis.</li>
    <li><b>Anti-kemiripan</b>: setiap konsep dibandingkan dengan <b>Arsip Karya</b> (nama tokoh, profesi, mekanisme uang, latar, trope, inti cerita) dan wajib memakai <b>kunci pembeda</b>. Konsep yang terlalu mirip ditolak otomatis. Gunakan percakapan Gemini baru untuk setiap novel.</li>
    <li><b>Konsep</b>: buka chat Gemini, ketik <code>/penulis-bylia</code> untuk memanggil skill, tempel prompt → salin seluruh jawaban → tempel → <i>Periksa</i>. Jika lolos mesin, salin prompt <b>kritikus</b> ke <b>percakapan baru</b>, tempel penilaiannya. Lulus → Kunci.</li>
    <li><b>Kerangka</b>: sama, tanpa kritikus. Mesin memeriksa beat, kurva intensitas, setup–bayaran, dan simpul uang.</li>
    <li><b>Bab 1…N</b>: berurutan. Setiap bab: prompt → jawaban → mesin → kritikus (percakapan baru) → kunci. Bab 1 dan bab terakhir wajib Anda baca (gerbang penulis). Gemini menulis jawaban bab di dalam <b>blok kode</b>: salin dengan tombol salin di pojok kanan atas blok kode. Tempelan biasa (tanpa blok kode) tetap diterima.</li>
    <li>Jika ditolak, dashboard membuat <b>prompt perbaikan</b> otomatis. Maksimal ${PAKET.KONFIG.batas_percobaan} perbaikan; setelah itu <b>macet</b>: ulangi dari awal, atau kecualikan dengan alasan (hanya untuk masalah gaya; pelanggaran batas konten tidak pernah bisa dikecualikan).</li>
    <li><b>Kelengkapan</b>: blurb & metadata, sampul depan (ilustrasi Gemini + teks dashboard) dan belakang, persembahan, kartu promosi, epilog bonus.</li>
    <li><b>Promosi</b>: Gemini memilih kutipan & menulis caption; dashboard memeriksa kutipan dan menggambar carousel, story, dan teaser per bab.</li>
    <li><b>Ekspor</b>: PDF A5 bernomor halaman, EPUB, DOCX, TXT per bab, sampel, paket lengkap, dan <b>paket unggah platform</b> (KaryaKarsa & Novelah: teks siap salin per seri, paket, dan bab). <b>Rilis</b>: jadwal bersambung dan statistik per bab.</li></ol>
    <h3>Kata sensitif dan kiasan</h3><p>Kata seperti "memukul" atau "mencekik" bisa berupa kiasan ("hujan memukul kaca", "cicilan mencekik"). Dashboard menandainya untuk dikonfirmasi; klik <b>Ini kiasan/benda</b> jika memang bukan kekerasan. Kata seksual, umpatan, zat, dan sejenisnya tetap ditolak mutlak.</p>
    <h3>Perbaikan otomatis</h3><p>Tanda pisah panjang (—) dan en dash (–) diganti otomatis dengan koma, titik, atau elipsis di semua teks dan ekspor. Kesalahan mekanis lain (ejaan baku seperti hutang→utang, di/ke yang harus dipisah, pemisah adegan, tanda baca ganda, judul bab atau "Bersambung" yang ikut tertulis) dibetulkan dashboard tanpa AI dan dicatat, jadi tidak menghabiskan jatah percobaan.</p>
    <h3>Aturan emas</h3><ul><li>Selalu tempel jawaban AI <b>utuh</b>, termasuk semua penanda <code>===…===</code>.</li><li>Kritikus selalu di <b>percakapan baru</b> agar netral.</li><li>Jangan mengedit naskah di luar dashboard; perbaikan selalu lewat prompt perbaikan agar Story Bible tetap sinkron.</li><li>Cadangkan data secara rutin (menu Proyek → Cadangan).</li></ul></div>`;
  }

  // ------------------------------------------------------------------ AKSI
  async function klik(e) {
    const el = e.target.closest('[data-aksi]'); if (!el || el.tagName === 'INPUT' && el.type !== 'button') return;
    const a = el.dataset.aksi; const p = proyekAktif();
    const key = el.dataset.key ? (/^\d+$/.test(el.dataset.key) ? +el.dataset.key : el.dataset.key) : null;
    try {
      switch (a) {
        case 'briefTerima': await briefTerima(); break;
        case 'briefBuka': S.briefPilih = el.dataset.id; render(); break;
        case 'briefTutup': S.briefPilih = null; render(); break;
        case 'briefHapus': { const r = briefAktif(); if (r && confirm(`Hapus brief ${r.id} dari riwayat?`)) { S.brief = S.brief.filter((x) => x.id !== r.id); S.briefPilih = null; await simpanBrief(); render(); } break; }
        case 'briefSalin': { const t = document.getElementById(el.dataset.sumber); if (t && await salinTeks(t.value)) toast('Disalin.', 'ok'); break; }
        case 'briefSalinCaption': { const r = briefAktif(); const pp = S.proyek.find((q) => q.id === r.proyek_id); const ps = r.posting.find((x) => x.kunci === el.dataset.k); const e = r.brief.episode.find((x) => x.no === ps.no); const pil = (r.pilihan || {})[ps.kunci] || BR.kandidatKutipan(pp, r.brief, ps.platform, BR.kutipanDipakai(S.brief, r.id), 5)[0] || null; if (await salinTeks(BR.caption(pp, r.brief, e, ps.platform, pil).teks)) toast('Caption disalin.', 'ok'); break; }
        case 'briefSalinLapor': { const r = briefAktif(); const t = document.getElementById('br-lapor'); if (await salinTeks(t.value)) { if (r.posting.some((x) => x.terbit)) { r.status = 'dilaporkan'; await simpanBrief(); render(); } toast('LAPOR disalin. Tempel di Ruang Analis.', 'ok'); } break; }
        case 'briefUnduh': { const r = briefAktif(); const pp = S.proyek.find((q) => q.id === r.proyek_id); el.disabled = true; try { EX.unduhBlob(await BR.zip(r, pp), `brief-${r.id}-${EX.namaBerkas(BR.judul(pp))}.zip`); if (r.status === 'diterima') { r.status = 'disiapkan'; await simpanBrief(); render(); } } finally { el.disabled = false; } break; }
        case 'view': S.view = el.dataset.v; if (S.view !== 'proyek') S.aktif = S.aktif; render(); break;
        case 'buka': S.aktif = el.dataset.id; S.view = 'proyek'; S.tab = 'ringkasan'; render(); break;
        case 'tutup': S.aktif = null; render(); break;
        case 'tab': S.tab = el.dataset.t; if (S.tab === 'bab' && p) { const b = NV.pastikanBab(p).find((x) => x.status !== 'terkunci'); S.babPilih = b ? b.no : p.setelan.target_bab; } render(); window.scrollTo(0, 0); break;
        case 'pilihBab': S.babPilih = +el.dataset.n; render(); break;
        case 'buatProyek': return buatProyek();
        case 'acakBenih': S.benihDraf = NV.acakBenih(PAKET.KATALOG, arsipSekarang(null), { misteri: true, inti: nilai('np-uang') === 'inti', romance: true }); { const b = S.benihDraf; const set = (id, v) => { const x = document.getElementById(id); if (x) x.value = v; }; set('nb-profesi', b.profesi); set('nb-mekanisme', b.mekanisme_uang); set('nb-dinamika', [nilai('np-genre'), nilai('np-genre2')].includes('romance_realistis') ? b.dinamika : ''); set('nb-latar', b.jenis_latar); set('nb-teka', NV.adaMisteri(nilai('np-genre'), nilai('np-genre2')) ? b.jenis_teka_teki : ''); } break;
        case 'bukaRiset': { const inp = inputRiset(); const ac = inp.hubungan.acuan_id ? S.proyek.find((x) => x.id === inp.hubungan.acuan_id) : null; S.riset = { input: inp, prompt: NV.promptRiset(PAKET, inp, arsipSekarang(null), ac ? { judul: ac.konsep.final.judul } : null), mentah: '', hasil: null, pilih: 0 }; S.modal = 'riset'; renderModal(); break; }
        case 'tutupModal': S.modal = null; renderModal(); break;
        case 'salinRiset': if (await salinTeks(S.riset.prompt)) toast('Prompt riset disalin. Tempel ke ChatGPT dengan penelusuran web aktif.', 'ok'); break;
        case 'salinRisetFormat': { const inp = S.riset.input; const ac = inp.hubungan.acuan_id ? S.proyek.find((x) => x.id === inp.hubungan.acuan_id) : null; if (await salinTeks(NV.promptRisetFormat(PAKET, inp, arsipSekarang(null), ac ? { judul: ac.konsep.final.judul } : null))) toast('Prompt "Ubah ke format" disalin. Kirim di chat ChatGPT yang sama.', 'ok'); break; }
        case 'periksaRiset': { S.riset.mentah = nilai('riset-tempel'); if (!S.riset.mentah.trim()) return toast('Tempel jawaban ChatGPT dulu.', 'peringatan'); S.riset.hasil = NV.validasiRiset(PAKET, S.riset.input, S.riset.mentah, arsipSekarang(null)); renderModal(); break; }
        case 'terapkanRiset': { const r = S.riset.hasil.riset; const pilih = document.querySelector('input[name="angle"]:checked'); const i = pilih ? +pilih.value : 0; const st = NV.setelanDariRiset(r, i); const set = (id, v) => { const x = document.getElementById(id); if (x) x.value = v || ''; };
          set('np-sasaran', st.pembaca_sasaran); set('np-banding1', st.pembanding[0]); set('np-banding2', st.pembanding[1]); set('np-banding3', st.pembanding[2]); set('np-tren', st.catatan_tren); set('np-arahan', st.arahan); set('np-latar', st.latar);
          S.benihDraf = st.benih; set('nb-profesi', st.benih.profesi); set('nb-mekanisme', st.benih.mekanisme_uang); set('nb-latar', st.benih.jenis_latar); set('nb-teka', st.benih.jenis_teka_teki); set('nb-dinamika', st.benih.dinamika);
          S.risetTerapan = { waktu: new Date().toISOString(), input: S.riset.input, riset: r, angle: i }; S.modal = null; renderModal(); toast(`Angle "${r.angle[i].nama}" diterapkan. Periksa isian, lalu Buat proyek.`, 'ok'); break; }
        case 'perbaruiArsip': { p.arsip = arsipSekarang(p.id); NV.catatLog(p, 'Konsep', 'perbarui_arsip', `${p.arsip.length} karya`); await simpan(p); toast(`Arsip diperbarui: ${p.arsip.length} karya.`, 'ok'); render(); break; }
        case 'simpanArsip': { document.querySelectorAll('[data-arsip]').forEach((el2) => { const id = el2.dataset.arsip; S.arsipManual[id] = S.arsipManual[id] || {}; S.arsipManual[id][el2.dataset.f] = el2.value.trim(); if (!S.arsipManual[id][el2.dataset.f]) delete S.arsipManual[id][el2.dataset.f]; }); await Store.simpan('arsip_manual', S.arsipManual); toast('Arsip disimpan. Berlaku untuk proyek baru (atau tombol "Perbarui arsip" di tab Konsep).', 'ok'); render(); break; }
        case 'hapusEksternal': { if (!confirm('Hapus karya ini dari arsip?')) return; S.arsipEksternal = S.arsipEksternal.filter((x) => x.id !== el.dataset.id); await Store.simpan('arsip_eksternal', S.arsipEksternal); render(); break; }
        case 'tataBawaan': p.sampul.tata = null; NV.catatLog(p, 'Sampul', 'tata_bawaan', ''); await simpan(p); render(); break;
        case 'salinPrompt': { const ta = document.getElementById('prompt-' + key); if (await salinTeks(ta.value)) toast(el.dataset.jenis === 'kritik' ? 'Prompt kritikus disalin. Buka PERCAKAPAN BARU di Gemini, panggil /penulis-bylia, lalu tempel.' : 'Prompt disalin. Tempel ke Gemini (dengan skill /penulis-bylia).', 'ok'); NV.catatLog(p, NV.labelTahap(key), 'salin_prompt', el.dataset.jenis); await simpan(p); break; }
        case 'unduhPrompt': unduhTeks(document.getElementById('prompt-' + key).value, `prompt-${String(key).toLowerCase()}.txt`); break;
        case 'tempel': { const v = nilai('tempel-' + key); if (!v.trim()) return toast('Tempel jawaban AI dulu.', 'peringatan'); const r = NV.terimaDraf(p, key, v); if (!r.ok) return toast(r.pesan, 'galat'); await simpan(p); toast(`Diperiksa: ${LABEL_STATUS[r.status]}`, r.status === 'menunggu_kritik' || r.status === 'lulus' ? 'ok' : 'peringatan'); render(); break; }
        case 'tempelKritik': { const v = nilai('tempel-' + key); if (!v.trim()) return toast('Tempel penilaian kritikus dulu.', 'peringatan'); const r = NV.terimaKritik(p, key, v); if (!r.ok) return toast(r.pesan, 'galat'); await simpan(p); toast(r.kritik.sahFormat ? (r.kritik.lulus ? 'Kritikus: LULUS' : 'Kritikus: di bawah ambang') : 'Penilaian tidak sah. Salin prompt "Perbaiki format penilaian" dan tempel di percakapan kritikus yang sama.', r.kritik.lulus ? 'ok' : 'peringatan'); render(); break; }
        case 'izinkan': { const tk = el.dataset.token; const st = tk.startsWith('kiasan:') ? NV.izinkanKiasan(p, key, tk.slice(7)) : NV.izinkanIstilah(p, key, tk); await simpan(p); toast(`"${tk.replace(/^kiasan:/, '')}" diizinkan. Status: ${LABEL_STATUS[st] || st}`, 'ok'); render(); break; }
        case 'salinPerbaikiKritik': { if (await salinTeks(NV.promptPerbaikiKritik(p, key))) toast('Prompt perbaikan format disalin. Tempel di percakapan kritikus yang sama.', 'ok'); break; }
        case 'salinRingan': { if (await salinTeks(NV.promptPerbaikanRingan(p, key))) toast('Prompt perbaikan ringan disalin. Tempel ke Gemini (percakapan yang sama boleh).', 'ok'); break; }
        case 'terapkanRingan': case 'simpanSunting': {
          const manual = a === 'simpanSunting'; const isi = nilai((manual ? 'sunting-' : 'ringan-') + key); if (!isi.trim()) return toast('Kosong.', 'galat');
          const r = NV.terimaPerbaikanRingan(p, key, isi, { sumber: manual ? 'manual' : 'gemini' });
          S.ringan = { key, ok: r.ok, pesan: r.ok ? (manual ? 'Suntingan disimpan dan lolos pemeriksaan mesin.' : 'Perbaikan diterapkan dan lolos pemeriksaan mesin.') : r.pesan, isu: r.isu || [] };
          if (r.ok) await simpan(p); render(); break;
        }
        case 'kunci': {
          const tk = NV.tahap(p, key); const fakta = NV.masalahFakta(tk);
          if (fakta.length && !confirm(`Editor mencatat ${fakta.length} masalah logika/konsistensi yang belum diperbaiki:\n\n${fakta.map((m, i) => `${i + 1}. ${m.masalah}`).join('\n')}\n\nOK = kunci saja (sudah saya pertimbangkan). Batal = perbaiki dulu lewat "Perbaikan ringan".`)) return;
          if (fakta.length) NV.catatLog(p, NV.labelTahap(key), 'kunci_dengan_catatan', `${fakta.length} masalah logika/konsistensi diabaikan penulis`);
          const r = NV.kunci(p, key, { dibaca: cek('gerbang-' + key) }); if (!r.ok) return toast(r.pesan, 'galat'); await simpan(p); toast(`${NV.labelTahap(key)} dikunci.${key === 'konsep' && p.setelan.pov === 'otomatis' ? ' POV: ' + NV.labelPOV(NV.pov(p)) + '.' : ''}`, 'ok'); if (typeof key === 'number' && key < p.setelan.target_bab) S.babPilih = key + 1; render(); break; }
        case 'ulang': { if (!confirm('Mulai ulang tahap ini dengan prompt baru? Draf lama tetap tersimpan di riwayat.')) return; NV.ulangDariAwal(p, key, 'diminta penulis'); await simpan(p); render(); break; }
        case 'kecualikan': { const r = NV.kecualikan(p, key, nilai('alasan-' + key)); if (!r.ok) return toast(r.pesan, 'galat'); await simpan(p); toast('Dikecualikan dan dicatat.', 'peringatan'); render(); break; }
        case 'bukaKunci': { if (!confirm('Buka kunci tahap ini?')) return; const r = NV.bukaKunci(p, key, 'diminta penulis'); if (!r.ok) return toast(r.pesan, 'galat'); await simpan(p); render(); break; }
        case 'salinBab': case 'unduhBab': { const t = NV.tahap(p, key); const jd = key === 'BONUS' ? EX.label(p).epilog : `${EX.label(p).bab} ${key}: ${NV.judulBab(p, key)}`; const teks = `${jd}\n\n${EX.bersih(t.final.naskah)}\n`; if (a === 'salinBab') { if (await salinTeks(teks)) toast('Teks bab disalin.', 'ok'); } else unduhTeks(teks, `${EX.namaBerkas(jd)}.txt`); break; }
        case 'tambahCatatan': { const t = nilai('cat-teks').trim(); if (!t) return; p.catatan.push({ waktu: new Date().toISOString(), teks: t, jenis: nilai('cat-jenis') }); await simpan(p); render(); break; }
        case 'tambahCatatanGlobal': { const t = nilai('cg-teks').trim(); if (!t) return; S.catatanGlobal.push({ waktu: new Date().toISOString(), teks: t, jenis: nilai('cg-jenis') }); await Store.simpan('catatan_global', S.catatanGlobal); render(); break; }
        case 'unduhCatatan': { const md = ['# Catatan Perbaikan Novela Studio', `Diunduh ${new Date().toLocaleString('id-ID')}`, '', ...S.catatanGlobal.map((c) => `- [Umum · ${c.jenis}] ${c.teks}`), ...S.proyek.flatMap((p2) => p2.catatan.map((c) => `- [${p2.konsep.final ? p2.konsep.final.judul : p2.setelan.judul_kerja} · ${c.jenis || ''}] ${c.teks}`))].join('\n'); unduhTeks(md, 'catatan-perbaikan.md', 'text/markdown'); break; }
        case 'eksporProyek': unduhTeks(JSON.stringify(p, null, 1), `proyek-${EX.namaBerkas(p.konsep.final ? p.konsep.final.judul : p.setelan.judul_kerja)}.json`, 'application/json'); break;
        case 'hapusProyek': { if (prompt('Ketik HAPUS untuk menghapus proyek ini secara permanen.') !== 'HAPUS') return; await Store.hapusProyek(p.id); S.proyek = S.proyek.filter((x) => x.id !== p.id); S.aktif = null; render(); break; }
        case 'cadangkan': { const data = { jenis: 'cadangan_novela_studio', versi: PAKET.KONFIG.versi_aplikasi, waktu: new Date().toISOString(), proyek: S.proyek, genre_kustom: S.genreKustom, dna_kustom: S.dnaKustom, catatan_global: S.catatanGlobal, brief_intel: S.brief, pola_intel: S.pola }; unduhTeks(JSON.stringify(data), `cadangan-novela-${new Date().toISOString().slice(0, 10)}.json`, 'application/json'); S.cadanganTerakhir = new Date().toISOString(); await Store.simpan('cadangan_terakhir', S.cadanganTerakhir); render(); break; }
        case 'simpanPersembahan': p.persembahan = nilai('persembahan').trim(); NV.catatLog(p, 'Kelengkapan', 'persembahan', p.persembahan ? 'diisi' : 'dikosongkan'); await simpan(p); toast('Persembahan disimpan.', 'ok'); break;
        case 'pratinjauBelakang': { const c = await EX.sampulBelakang(p, 500, 800); document.getElementById('pratinjau-belakang').src = c.toDataURL('image/jpeg', 0.85); if (c.peringatan) toast(c.peringatan, 'peringatan'); break; }
        case 'unduhBelakang': await EX.unduhKanvas(await EX.sampulBelakang(p, 1600, 2560), 'sampul-belakang-1600x2560.jpg', 'image/jpeg'); break;
        case 'keluarGerbang': if (window.NV_GERBANG_KELUAR) window.NV_GERBANG_KELUAR(); break;
        case 'unduhPosting': { el.disabled = true; try { EX.unduhBlob(await EX.zipPosting(p), `posting - ${EX.namaBerkas(NV.judulBuku(p))}.zip`); NV.catatLog(p, 'Promosi', 'unduh_posting', ''); await simpan(p); } finally { el.disabled = false; } break; }
        case 'buatAdaptasi': { if (!confirm('Buat proyek baru: adaptasi bahasa Inggris dari novel ini? Novel ini tidak berubah.')) return; const r = NV.buatAdaptasi(p, PAKET, { bahasa: 'en' }); if (!r.proyek) return toast(r.isu.map((x) => x.pesan).join(' | '), 'galat'); await simpan(r.proyek); S.proyek.unshift(r.proyek); S.aktif = r.proyek.id; S.tab = 'glosarium'; render(); toast('Proyek adaptasi dibuat. Mulai dari Glosarium & judul.', 'ok'); break; }
        case 'terapkanPertajam': { const r = TM.terapkanPertajam(p, nilai('tempel-pertajam')); S.pertajam = Object.assign({ id: p.id }, r); if (r.ok) await simpan(p); render(); break; }
        case 'batalPertajam': { if (!confirm('Kembalikan penutup lama?')) return; if (TM.batalPertajam(p)) { S.pertajam = null; await simpan(p); toast('Penutup lama dikembalikan.', 'ok'); } render(); break; }
        case 'simpanTamat': { const r = TM.rilis(p); const bt = Math.round(+nilai('tm-batas')); if (NV.tahap(p, 'rekap').status !== 'terkunci' && bt >= 1 && bt < p.setelan.target_bab) r.rekap_batas = bt; r.nama_sorotan = nilai('tm-sorotan').trim().slice(0, 15); r.url_karyakarsa = nilai('tm-kk').trim(); r.url_gpb = nilai('tm-gpb').trim(); r.tamat = !!(document.getElementById('tm-tamat') || {}).checked; NV.catatLog(p, 'Promosi novel tamat', 'setelan', `batas Bab ${TM.batas(p)}`); await simpan(p); toast('Disimpan. Prompt menyesuaikan.', 'ok'); render(); break; }
        case 'unduhTamat': { el.disabled = true; try { EX.unduhBlob(await TM.zip(p), `promosi tamat - ${EX.namaBerkas(NV.judulBuku(p))}.zip`); NV.catatLog(p, 'Promosi novel tamat', 'unduh', ''); await simpan(p); } finally { el.disabled = false; } break; }
        case 'unduhAdegan': { const pk = TM.paketAdegan(p); EX.unduhBlob(new Blob([JSON.stringify(pk, null, 2)], { type: 'application/json' }), TM.namaBerkasAdegan(p)); NV.catatLog(p, 'Paket adegan Shorts', 'unduh', `${pk.adegan.length} adegan`); await simpan(p); break; }
        case 'pratinjauTamat': { el.disabled = true; try { const g = await TM.gambar(p); document.getElementById('galeri-tamat').innerHTML = g.map((x) => `<figure><img src="${x.kanvas.toDataURL('image/jpeg', 0.7)}" alt=""><figcaption>${h(x.nama)}</figcaption></figure>`).join(''); } finally { el.disabled = false; } break; }
        case 'unduhPromosi': { el.disabled = true; try { EX.unduhBlob(await EX.zipPromosi(p), `promosi - ${EX.namaBerkas(NV.judulBuku(p))}.zip`); NV.catatLog(p, 'Promosi', 'unduh', ''); await simpan(p); } finally { el.disabled = false; } break; }
        case 'pratinjauPromosi': { const g = await EX.gambarPromosi(p); document.getElementById('galeri-promosi').innerHTML = g.map((x) => `<figure><img src="${x.kanvas.toDataURL('image/jpeg', 0.7)}" alt=""><figcaption>${h(x.nama)}</figcaption></figure>`).join(''); break; }
        case 'salinSampul': if (await salinTeks(nilai('prompt-sampul'))) toast('Prompt ilustrasi disalin. Tempel di chat Gemini yang baru.', 'ok'); break;
        case 'acakSampul': p.sampul.konsep = NV.acakKonsepSampul(p); await simpan(p); render(); perbaruiSampul(p); break;
        case 'varianSampul': S.varianSampul = NV.variasiSampul(p, 3); render(); break;
        case 'pakaiVarian': p.sampul.konsep = Object.assign({}, S.varianSampul[+el.dataset.i]); S.varianSampul = null; await simpan(p); render(); perbaruiSampul(p); toast('Varian dipakai. Salin promptnya ke Gemini.', 'ok'); break;
        case 'salinVarian': if (await salinTeks(NV.promptSampul(p, S.varianSampul[+el.dataset.i]))) toast(`Prompt varian ${'ABC'[+el.dataset.i]} disalin.`, 'ok'); break;
        case 'perbaruiSampul': await perbaruiSampul(p, false); break;
        case 'finalSampul': await perbaruiSampul(p, true); break;
        case 'unduhSampul': { await perbaruiTeksSampul(p); const w = +el.dataset.w, hh = +el.dataset.h; const c = await EX.gambarSampul(p, w, hh); await EX.unduhKanvas(c, `sampul-${w}x${hh}.jpg`, 'image/jpeg'); break; }
        case 'unduhMockup': { const c = await EX.mockup(p, 1600); await EX.unduhKanvas(c, 'mockup-ponsel.png'); break; }
        case 'pratinjauPromo': case 'unduhPromo': { const [w, hh] = nilai('promo-ukuran').split('x').map(Number); const c = await EX.kartuPromo(p, w, hh, nilai('promo-kutipan')); if (a === 'unduhPromo') await EX.unduhKanvas(c, `promo-${w}x${hh}.png`); else document.getElementById('pratinjau-promo').src = c.toDataURL('image/jpeg', 0.85); break; }
        case 'ekspor': return ekspor(p, el.dataset.f, el);
        case 'lamanKirim': case 'lamanZip': case 'lamanTurun': return jalankanLaman(p, a, el);
        case 'kunciBuat': case 'kunciGanti': {
          if (a === 'kunciGanti' && !confirm('Ganti kode? Setelah Bapak menekan Kirim ke laman, kode lama tidak berlaku lagi untuk pembaca baru.')) break;
          const kk = isianKunci(p); p.laman = Object.assign({}, p.laman, isianLaman(), { kunci: kk }); LM.pasangKode(p); await simpan(p); render(); toast('Kode siap. Tekan Kirim ke laman supaya berlaku di rak.', 'ok'); break; }
        case 'lamanToken': { const t = nilai('lm-token').trim(); if (!t) { toast('Tempel tokennya dulu.', 'peringatan'); break; } LM.simpanToken(t); p.laman = Object.assign({}, p.laman, isianLaman()); await simpan(p); render(); toast('Token tersimpan di perangkat ini.', 'ok'); break; }
        case 'lamanTokenHapus': LM.simpanToken(''); render(); toast('Token dihapus.', 'ok'); break;
        case 'simpanRilis': { p.rilis.mulai = nilai('rl-mulai'); p.rilis.pola = nilai('rl-pola'); p.rilis.gratis = Math.max(1, Math.min(p.setelan.target_bab - 1, Math.round(+nilai('rl-gratis')) || 1)); p.rilis.tautan_lengkap = nilai('rl-tautan'); p.rilis.jadwal_teks = {}; hitungJadwal(p.rilis, p.setelan.target_bab).forEach((j) => (p.rilis.jadwal_teks[j.no] = j.tanggal)); await simpan(p); render(); break; }
        case 'simpanStat': { const baris = {}; document.querySelectorAll('[data-stat]').forEach((i) => { const n = +i.dataset.n; baris[n] = baris[n] || { no: n }; if (i.value !== '') baris[n][i.dataset.stat] = +i.value; }); p.statistik = Object.values(baris).filter((x) => x.pembaca != null).sort((x, y) => x.no - y.no); await simpan(p); render(); break; }
        case 'hapusIstilah': p.istilah = p.istilah.filter((x) => x !== el.dataset.token); NV.catatLog(p, 'Story Bible', 'hapus_istilah', el.dataset.token); await simpan(p); render(); break;
        case 'salinId': if (await salinTeks(nilai(el.dataset.id))) toast('Disalin.', 'ok'); break;
        case 'simpanDNA': { const dna = { pen_name: nilai('dna-pen').trim() || 'byLia', handle: nilai('dna-handle').trim(), tautan_toko: nilai('dna-toko').trim(), bio: nilai('dna-bio').trim(), gaya_suara: Object.assign({}, PAKET.DNA.gaya_suara, { aturan: nilai('dna-gaya').split('\n').map((x) => x.trim()).filter(Boolean) }), semesta_bersama: { aktif: cek('dna-semesta'), elemen: nilai('dna-semesta-el').trim() } }; S.dnaKustom = dna; await Store.simpan('dna_kustom', dna); PAKET.DNA = Object.assign(JSON.parse(JSON.stringify(window.NOVELA_PAKET.DNA)), dna); toast('DNA disimpan (berlaku untuk proyek baru).', 'ok'); render(); break; }
        case 'resetDNA': if (!confirm('Kembalikan DNA ke bawaan?')) return; S.dnaKustom = null; await Store.simpan('dna_kustom', null); PAKET.DNA = JSON.parse(JSON.stringify(window.NOVELA_PAKET.DNA)); render(); break;
        case 'unduhGenre': unduhTeks(JSON.stringify(PAKET.GENRE[el.dataset.id], null, 2), `genre-${el.dataset.id}.json`, 'application/json'); break;
        case 'hapusGenre': { if (!confirm('Hapus paket kustom ini? Proyek lama tidak terpengaruh.')) return; delete S.genreKustom[el.dataset.id]; await Store.simpan('genre_kustom', S.genreKustom); PAKET.GENRE = Object.assign(JSON.parse(JSON.stringify(window.NOVELA_PAKET.GENRE)), S.genreKustom); render(); break; }
        case 'promptGenre': { const nama = nilai('gn-nama').trim(); if (!nama) return toast('Isi nama genre.', 'peringatan'); S.genreDraf = { nama, catatan: nilai('gn-catatan') }; if (await salinTeks(NV.promptPaketGenre(PAKET, nama, S.genreDraf.catatan))) toast('Prompt paket genre disalin. Tempel ke Gemini (dengan skill /penulis-bylia).', 'ok'); break; }
        case 'periksaGenre': { const r = NV.validasiPaketGenre(null, PAKET, nilai('gn-tempel')); S.genreDraf = Object.assign(S.genreDraf || { nama: nilai('gn-nama'), catatan: nilai('gn-catatan') }, { paket: r.paket, isu: r.isu }); render(); break; }
        case 'simpanGenre': { const pk = S.genreDraf.paket; S.genreKustom[pk.id] = pk; PAKET.GENRE[pk.id] = pk; await Store.simpan('genre_kustom', S.genreKustom); S.genreDraf = null; toast(`Paket "${pk.nama}" disimpan.`, 'ok'); render(); break; }
        default: break;
      }
    } catch (err) { console.error(err); toast('Terjadi galat: ' + err.message, 'galat'); }
  }

  function ketik(e) {
    const el = e.target; const p = proyekAktif(); if (!p || S.view !== 'proyek' || S.tab !== 'kelengkapan') return;
    if (el.id === 'tata-ukuran') { const l = document.getElementById('tata-ukuran-lbl'); if (l) l.textContent = Math.round(+el.value * 100) + '%'; p.sampul.tata = bacaTata(p); gambarUlangSampul(p); }
    if (el.id === 'sampul-judul' || el.id === 'sampul-tagline') gambarUlangSampul(p);
  }
  async function imporArsip(files) {
    let n = 0;
    for (const file of files) {
      try { const data = JSON.parse(await file.text()); const daftar = data.jenis === 'cadangan_novela_studio' ? data.proyek : [data];
        daftar.forEach((pp) => { const sd = NV.sidikKarya(pp, PAKET.KATALOG); if (!sd) return; sd.sumber = 'eksternal'; S.arsipEksternal = S.arsipEksternal.filter((x) => x.id !== sd.id); S.arsipEksternal.push(sd); n++; });
      } catch (err) { toast(`Berkas ${file.name} tidak terbaca.`, 'galat'); }
    }
    await Store.simpan('arsip_eksternal', S.arsipEksternal); toast(`${n} karya ditambahkan ke arsip.`, n ? 'ok' : 'peringatan'); render();
  }
  async function ubah(e) {
    const el = e.target; const p = proyekAktif();
    try {
      if (el.id === 'pulihkan' && el.files[0]) return pulihkan(el.files[0]);
      if ((el.id === 'lm-status' || el.id === 'lk-cara') && p) { // kotak cara buka mengikuti status, jadi panelnya digambar ulang
        const kk = isianKunci(p); const isi = isianLaman(); if (el.id === 'lk-cara') { if (el.value === 'gratis') isi.status = 'gratis'; else if (isi.status === 'gratis') isi.status = LM.setelan(Object.assign({}, p, { laman: {} })).status; }
        if (el.id === 'lk-cara' && isi.status === 'segera' && el.value === 'traktir') { kk.aktif = true; kk.cara = 'traktir'; }
        const y = scrollY; p.laman = Object.assign({}, p.laman, isi, kk ? { kunci: kk } : {}); await simpan(p); render(); scrollTo(0, y); return;
      }
      if (el.dataset.brKutipan || el.dataset.brTrailer || el.dataset.brPost || el.dataset.brLapor) {
        const r = briefAktif(); if (!r) return; const pp = S.proyek.find((q) => q.id === r.proyek_id);
        if (el.dataset.brKutipan) { const ps = r.posting.find((x) => x.kunci === el.dataset.brKutipan); const kand = BR.kandidatKutipan(pp, r.brief, ps.platform, BR.kutipanDipakai(S.brief, r.id), 5); r.pilihan = r.pilihan || {}; r.pilihan[ps.kunci] = kand[+el.dataset.i]; if (!r.pilihan.trailer) r.pilihan.trailer = kand[+el.dataset.i]; }
        if (el.dataset.brTrailer) { r.trailer_ubah = r.trailer_ubah || {}; r.trailer_ubah[el.dataset.brTrailer] = el.value.trim(); }
        if (el.dataset.brPost) { const ps = r.posting.find((x) => x.kunci === el.dataset.brPost); const f = el.dataset.f; if (f === 'terbit') ps.terbit = el.checked; else if (f.startsWith('m:')) ps.metrik[f.slice(2)] = el.value === '' ? null : +el.value; else ps[f] = el.value.trim(); if (ps.terbit && ['diterima', 'disiapkan'].includes(r.status)) r.status = 'terbit'; }
        if (el.dataset.brLapor) { r.lapor = r.lapor || {}; r.lapor[el.dataset.brLapor] = el.type === 'number' ? (el.value === '' ? null : +el.value) : el.value.trim(); }
        await simpanBrief(); render(); return;
      }
      if (el.id === 'impor-arsip' && el.files.length) return imporArsip(el.files);
      if (el.dataset.tata && p) { p.sampul.tata = bacaTata(p); await simpan(p); gambarUlangSampul(p); return; }
      if (el.dataset.ks && p) { p.sampul.konsep = Object.assign({}, NV.konsepSampul(p) || {}, p.sampul.konsep || {}); p.sampul.konsep[el.dataset.ks] = el.value; await simpan(p); render(); perbaruiSampul(p); return; }
      if (el.dataset.warna && p) {
        p.sampul.warna_belakang = cek('bl-oto') ? '' : nilai('bl-latar'); p.sampul.warna_teks_belakang = cek('bl-teks-oto') ? '' : nilai('bl-teks');
        await simpan(p); const img = document.getElementById('pratinjau-belakang'); if (img && p.blurb.final) { const c = await EX.sampulBelakang(p, 500, 800); img.src = c.toDataURL('image/jpeg', 0.85); } return;
      }
      if (el.id === 'unggah-ilustrasi' && el.files[0]) { const url = await bacaGambar(el.files[0], 2000); p.sampul.ilustrasi = url; p.sampul.mode = 'ilustrasi'; p.sampul.ilustrasi_ai = cek('ilustrasi-ai'); NV.catatLog(p, 'Sampul', 'unggah_ilustrasi', p.sampul.ilustrasi_ai ? 'AI' : 'non-AI'); await simpan(p); render(); return; }
      if (el.id === 'impor-genre' && el.files[0]) { const obj = JSON.parse(await el.files[0].text()); const r = NV.validasiPaketGenre(obj, PAKET); S.genreDraf = { nama: obj.nama || '', catatan: '', paket: obj, isu: r.isu }; render(); return; }
      if (el.dataset.aksi === 'modeSampul') { p.sampul.mode = el.value; await simpan(p); render(); return; }
      if (el.dataset.aksi === 'ilustrasiAI') { p.sampul.ilustrasi_ai = el.checked; await simpan(p); return; }
      if (el.dataset.aksi === 'perdana') { p.edisi_perdana = el.checked; await simpan(p); render(); return; }
      if (el.dataset.aksi === 'terbit') { p.rilis.terbit[el.dataset.n] = el.checked; NV.catatLog(p, `Bab ${el.dataset.n}`, el.checked ? 'terbit' : 'batal_terbit', ''); await simpan(p); return; }
      if (el.id === 'np-hubungan') { const a = document.getElementById('np-acuan'); if (a) { a.disabled = el.value === 'baru'; if (el.value === 'baru') a.value = ''; } }
      if (el.id === 'np-lokasi') { const n = document.getElementById('np-negara'); if (n) n.disabled = el.value !== 'luar_negeri'; }
      if (el.id === 'np-genre') { const st = document.getElementById('np-sentuhan'); if (st) st.value = cek('np-dewasa') ? 'manis' : NV.sentuhanBawaan(el.value); const u = document.getElementById('np-uang'); if (u && u.value !== 'inti') u.value = NV.GENRE_ROMANCE.includes(el.value) ? 'tipis' : 'lapisan'; }
      if (el.id === 'np-dewasa' && el.checked) { const st = document.getElementById('np-sentuhan'); if (st) st.value = 'manis'; }
      if (el.id === 'np-genre') { const g2 = document.getElementById('np-genre2'); if (g2) g2.innerHTML = opsiGenre2(el.value, g2.value); }
      if (el.dataset.ajak && p) { p.rilis = p.rilis || {}; p.rilis.cara_ajakan = nilai('aj-cara') || 'bio'; p.rilis.tautan_ajakan = nilai('aj-tautan'); p.rilis.url_karyakarsa = nilai('aj-kk').trim(); p.rilis.url_kustom = nilai('aj-kustom').trim(); await simpan(p); render(); return; }
      if (el.id === 'np-genre') { const g = PAKET.GENRE[el.value]; const pov = document.getElementById('np-pov'); if (g && pov) { [...pov.options].forEach((o) => (o.disabled = o.value !== 'otomatis' && !g.pov_diizinkan.includes(o.value))); if (pov.selectedOptions[0] && pov.selectedOptions[0].disabled) pov.value = 'otomatis'; } }
    } catch (err) { console.error(err); toast('Terjadi galat: ' + err.message, 'galat'); }
  }

  const bacaGambar = (file, maks) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => { const img = new Image(); img.onload = () => { const s = Math.min(1, maks / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.9)); }; img.onerror = rej; img.src = fr.result; }; fr.onerror = rej; fr.readAsDataURL(file); });

  async function perbaruiTeksSampul(p) {
    if (!document.getElementById('sampul-judul')) return;
    p.sampul.teks = { judul: nilai('sampul-judul').replace(/\r/g, '').split('\n').map((x) => x.trim()).filter(Boolean).join('\n'), tagline: nilai('sampul-tagline') };
    if (document.getElementById('tata-font')) p.sampul.tata = bacaTata(p);
    p.sampul.warna_judul = cek('sampul-warna-oto') ? '' : nilai('sampul-warna'); p.sampul.ilustrasi_ai = cek('ilustrasi-ai');
  }
  async function perbaruiSampul(p, final) {
    await perbaruiTeksSampul(p);
    const kecil = await EX.gambarSampul(p, 500, 800); const img = document.getElementById('pratinjau-sampul'); if (img) img.src = kecil.toDataURL('image/jpeg', 0.85);
    if (final) { p.sampul.gambar_final = (await EX.gambarSampul(p, 1600, 2560)).toDataURL('image/jpeg', 0.9); NV.catatLog(p, 'Sampul', 'sampul_final', p.sampul.mode || 'ilustrasi'); toast('Sampul final disimpan.', 'ok'); }
    await simpan(p); if (final) render();
  }

  const opsiPlatform = (p) => { const n = (id, d) => { const v = nilai(id); return v === '' ? d : Math.max(0, Math.round(+v)); }; return { gratis: n('pl-gratis', (p.rilis && Number.isInteger(p.rilis.gratis)) ? p.rilis.gratis : 3), harga_bab: n('pl-bab', 40), harga_paket: n('pl-paket', 199) }; };
  // Karya lain byLia (bahasa sama, bukan sumber/adaptasi novel ini): judul, tagline, sampul final
  function karyaLain(p) {
    const kait = new Set([p.id, p.sumber && p.sumber.id].filter(Boolean));
    return S.proyek.filter((x) => !kait.has(x.id) && !(x.sumber && x.sumber.id === p.id) && x.blurb && x.blurb.final && x.konsep.final && x.snap.bahasa.id === p.snap.bahasa.id)
      .map((x) => ({ judul: (x.sampul && x.sampul.teks && x.sampul.teks.judul ? x.sampul.teks.judul.replace(/\s*\n\s*/g, ' ') : '') || NV.judulBuku(x), tagline: NV.gantiNovela(x.blurb.final.tagline || ''), sampul: (x.sampul && x.sampul.gambar_final) || '' }));
  }
  async function ekspor(p, f, el) {
    const jd = EX.namaBerkas(NV.judulBuku(p));
    const lain = karyaLain(p);
    const opsi = { bonus: cek('ex-bonus'), pernyataan_ai: cek('ex-ai'), sampul_belakang: cek('ex-belakang-pdf'), sampul_belakang_epub: cek('ex-belakang-epub'), tahun: +nilai('ex-tahun') || new Date().getFullYear(), karya_lain: lain, tautan_lengkap: nilai('ex-tautan') };
    el.disabled = true; const label = el.textContent; el.textContent = 'Menyiapkan…';
    try {
      if (f === 'epub') EX.unduhBlob(await EX.epub(p, opsi), `${jd} - byLia.epub`);
      else if (f === 'docx') EX.unduhBlob(await EX.docx(p, opsi), `${jd} - byLia.docx`);
      else if (f === 'pdf') EX.unduhBlob(await EX.pdf(p, opsi), `${jd} - byLia.pdf`);
      else if (f === 'sampel') { if (!(p.bab[0] && p.bab[0].status === 'terkunci')) throw new Error('Bab 1 belum terkunci.'); const akhir = p.bab[1] && p.bab[1].status === 'terkunci' ? 2 : 1; EX.unduhBlob(await EX.pdf(p, Object.assign({}, opsi, { rentang: [1, akhir] })), `${jd} - sampel Bab 1-${akhir}.pdf`); }
      else if (f === 'txt') EX.unduhBlob(await EX.txtPerBab(p), `${jd} - per bab.zip`);
      else if (f === 'platform') EX.unduhBlob(await EX.zipPlatform(p, opsiPlatform(p)), `${jd} - unggah platform.zip`);
      else if (f === 'paket') {
        const zip = new window.JSZip(); const b = p.blurb.final;
        zip.file(`${jd}.pdf`, await EX.pdf(p, opsi)); zip.file(`${jd}.epub`, await EX.epub(p, opsi)); zip.file(`${jd}.docx`, await EX.docx(p, opsi)); zip.file(`${jd} - per bab.zip`, await EX.txtPerBab(p));
        zip.file('sampul-belakang-1600x2560.jpg', await EX.kanvasKeBlob(await EX.sampulBelakang(p, 1600, 2560), 'image/jpeg', 0.92));
        const akhirSampel = p.bab[1] && p.bab[1].status === 'terkunci' ? 2 : 1; zip.file(`${jd} - sampel.pdf`, await EX.pdf(p, Object.assign({}, opsi, { rentang: [1, akhirSampel] })));
        if (p.promosi && p.promosi.status === 'terkunci') zip.file('promosi.zip', await EX.zipPromosi(p));
        { const bel = await EX.sampulBelakang(p, 1600, 2560); if (bel.peringatan) toast(bel.peringatan, 'peringatan'); }
        zip.file('unggah-platform.zip', await EX.zipPlatform(p, opsiPlatform(p)));
        zip.file('sampul-1600x2560.jpg', await EX.sampulBlob(p, 1600, 2560)); zip.file('sampul-kotak-1600.jpg', await EX.kanvasKeBlob(await EX.gambarSampul(p, 1600, 1600), 'image/jpeg', 0.92));
        zip.file('mockup-ponsel.png', await EX.kanvasKeBlob(await EX.mockup(p, 1600), 'image/png'));
        zip.file('blurb-dan-metadata.txt', `JUDUL: ${NV.judulBuku(p)}\nPENULIS: ${p.snap.dna.pen_name}\nTAGLINE: ${b.tagline}\n\nBLURB PENDEK:\n${b.blurb_pendek}\n\nBLURB PANJANG:\n${b.blurb_panjang}\n\nSINOPSIS (untuk platform):\n${b.sinopsis}\n\nKATA KUNCI: ${b.kata_kunci.join(', ')}\n\nGENRE: ${NV.genreEfektif(p).label}\n`);
        zip.file('pernyataan-ai.txt', NV.pernyataanAI(p, 'rinci'));
        zip.file('metadata.json', JSON.stringify({ judul: NV.judulBuku(p), bahasa: p.snap.bahasa.id, penulis: p.snap.dna.pen_name, genre: NV.genreEfektif(p).label, bab: p.setelan.target_bab, kata: p.bab.reduce((s, x) => s + (x && x.final ? NV.jumlahKata(x.final.naskah) : 0), 0), kata_kunci: b.kata_kunci, versi: p.snap }, null, 1));
        EX.unduhBlob(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), `${jd} - paket lengkap.zip`);
      }
      NV.catatLog(p, 'Ekspor', 'ekspor', f); await simpan(p);
    } catch (err) { console.error(err); toast('Ekspor gagal: ' + err.message, 'galat'); }
    finally { el.disabled = false; el.textContent = label; }
  }

  async function buatProyek() {
    const setelan = {
      judul_kerja: nilai('np-judul').trim(), genre_utama: nilai('np-genre'), genre_sekunder: nilai('np-genre2'), bobot_sekunder: +nilai('np-bobot'),
      tingkat_dramatisasi: +nilai('np-drama'), pov: nilai('np-pov'), target_bab: +nilai('np-bab'), kata_per_bab: +nilai('np-kata'), bahasa: nilai('np-bahasa'),
      latar: nilai('np-latar').trim(), pembaca_sasaran: nilai('np-sasaran').trim(), pembanding: [nilai('np-banding1'), nilai('np-banding2'), nilai('np-banding3')].map((x) => x.trim()).filter(Boolean),
      catatan_tren: nilai('np-tren').trim(), arahan: nilai('np-arahan').trim(),
      hubungan: { mode: nilai('np-hubungan') || 'baru', acuan_id: nilai('np-acuan') }, benih: bacaBenih(), peran_uang: nilai('np-uang') || 'lapisan', arah_rasa: nilai('np-arah').trim(),
      sentuhan: cek('np-dewasa') ? 'manis' : (nilai('np-sentuhan') || undefined), romansa_dewasa: cek('np-dewasa') || undefined,
      lokasi: { jenis: nilai('np-lokasi') || 'indonesia', negara: nilai('np-lokasi') === 'luar_negeri' ? nilai('np-negara') : '' }
    };
    if (![setelan.genre_utama, setelan.genre_sekunder].includes('romance_realistis')) setelan.benih.dinamika = '';
    if (setelan.hubungan.mode === 'baru') setelan.hubungan.acuan_id = '';
    if (!NV.adaMisteri(setelan.genre_utama, setelan.genre_sekunder)) setelan.benih.jenis_teka_teki = '';
    if (S.risetTerapan) setelan.riset = S.risetTerapan;
    const pa = setelan.hubungan.acuan_id ? S.proyek.find((x) => x.id === setelan.hubungan.acuan_id) : null;
    const konteks = { arsip: arsipSekarang(null), acuan: pa ? NV.snapAcuan(pa, PAKET.KATALOG, S.arsipManual[pa.id]) : null, pelajaran: NV.pelajaranDari(S.proyek.filter((x) => !NV.adaptasi(x))) };
    const r = NV.buatProyek(setelan, PAKET, konteks);
    if (!r.proyek) { toast('Periksa isian: ' + r.isu.map((x) => x.pesan).join(' | '), 'galat'); return; }
    r.proyek.edisi_perdana = cek('np-perdana');
    { const N = r.proyek.setelan.target_bab; const g = Math.round(+nilai('np-gratis')); r.proyek.rilis = { mulai: '', pola: '7', gratis: Math.max(1, Math.min(N - 1, Number.isFinite(g) && g > 0 ? g : 5)), terbit: {}, tautan_lengkap: '' }; }
    NV.catatLog(r.proyek, 'Proyek', 'dibuat', JSON.stringify({ genre: setelan.genre_utama, sekunder: setelan.genre_sekunder }));
    S.benihDraf = null; S.risetTerapan = null; S.riset = null;
    await simpan(r.proyek); S.proyek.unshift(r.proyek); S.aktif = r.proyek.id; S.tab = 'konsep'; render(); toast('Proyek dibuat. Mulai dari Konsep.', 'ok');
  }

  async function pulihkan(file) {
    const data = JSON.parse(await file.text());
    if (data.jenis !== 'cadangan_novela_studio' && !(data.id && data.snap)) return toast('Berkas bukan cadangan Novela Studio.', 'galat');
    const daftar = data.jenis === 'cadangan_novela_studio' ? data.proyek : [data];
    if (!confirm(`Pulihkan ${daftar.length} proyek? Proyek dengan ID sama akan ditimpa.`)) return;
    for (const p of daftar) await Store.simpanProyek(p);
    if (data.genre_kustom) { S.genreKustom = Object.assign(S.genreKustom, data.genre_kustom); await Store.simpan('genre_kustom', S.genreKustom); Object.assign(PAKET.GENRE, S.genreKustom); }
    if (data.dna_kustom) { S.dnaKustom = data.dna_kustom; await Store.simpan('dna_kustom', data.dna_kustom); }
    if (data.catatan_global) { S.catatanGlobal = data.catatan_global; await Store.simpan('catatan_global', S.catatanGlobal); }
    if (Array.isArray(data.brief_intel)) { data.brief_intel.forEach((r) => { S.brief = S.brief.filter((x) => x.id !== r.id).concat([r]); }); await Store.simpan('brief_intel', S.brief); }
    if (Array.isArray(data.pola_intel)) { data.pola_intel.forEach((x) => { S.pola = S.pola.filter((y) => y.kode !== x.kode).concat([x]); }); await Store.simpan('pola_intel', S.pola); }
    S.proyek = (await Store.semuaProyek()).sort((a, b) => (b.diubah || '').localeCompare(a.diubah || '')); toast('Pemulihan selesai.', 'ok'); render();
  }

  window.addEventListener('DOMContentLoaded', async () => { if (window.NV_GERBANG) await window.NV_GERBANG; init(); });
})();
