"""Uji asap browser: jalankan alur penuh lewat UI + ekspor (python3 tests/browser_smoke.py)"""
import json, base64, subprocess, sys, time, os, zipfile, io
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FX = json.load(open(os.path.join(ROOT, 'tests', 'fixtures.json')))
def NVkontras(wb):
    h = wb['teks'].lstrip('#'); r, g, b = [int(h[i:i+2], 16) for i in (0, 2, 4)]; return (r + g + b) < 300
OUT = '/tmp/novela_out'; os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--directory', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
galat = []
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        pg.on('pageerror', lambda e: galat.append(str(e)))
        pg.on('console', lambda m: galat.append('console: ' + m.text) if m.type == 'error' and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort()); pg.route('**/fonts.gstatic.com/**', lambda r: r.abort())
        # GERBANG KATA SANDI: uji dengan hash sandi uji, lalu ingat di perangkat
        import hashlib, re as _re
        kunci_js = open(os.path.join(ROOT, 'js', 'kunci.js')).read(); garam = 'ab' * 16
        hash_uji = hashlib.pbkdf2_hmac('sha256', b'sandi-uji-123', bytes.fromhex(garam), 210000).hex()
        kunci_uji = _re.sub(r"const GARAM = '[0-9a-f]+'", f"const GARAM = '{garam}'", kunci_js); kunci_uji = _re.sub(r"const HASH = '[0-9a-f]+'", f"const HASH = '{hash_uji}'", kunci_uji)
        pg.route('**/js/kunci.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body=kunci_uji))
        pg.goto('http://localhost:8765/index.html', wait_until='domcontentloaded'); pg.wait_for_selector('#gerbang-sandi')
        pg.fill('#gerbang-sandi', 'salah-sekali'); pg.click('#gerbang button[type=submit]'); pg.wait_for_function("document.getElementById('gerbang-salah').textContent.length > 0")
        pg.fill('#gerbang-sandi', 'sandi-uji-123'); pg.click('#gerbang button[type=submit]'); pg.wait_for_selector('#np-judul')
        pg.reload(wait_until='domcontentloaded'); pg.wait_for_selector('#np-judul', timeout=15000)  # diingat di perangkat
        assert not pg.query_selector('#gerbang'), 'gerbang harus terlewati setelah diingat'
        pg.goto('http://localhost:8765/index.html', wait_until='domcontentloaded'); pg.wait_for_selector('#np-judul')
        s = FX['setelan']
        pg.fill('#np-judul', 'Uji Asap'); pg.select_option('#np-genre', s['genre_utama']); pg.select_option('#np-drama', str(s['tingkat_dramatisasi']))
        pg.select_option('#np-pov', s['pov']); pg.fill('#np-bab', str(s['target_bab'])); pg.fill('#np-kata', str(s['kata_per_bab'])); pg.fill('#np-sasaran', s['pembaca_sasaran'])
        # RISET PASAR (modal ChatGPT)
        pg.click('[data-aksi=bukaRiset]'); pg.wait_for_selector('#riset-prompt')
        assert '===RISET===' in pg.input_value('#riset-prompt')
        pg.fill('#riset-tempel', FX['riset']); pg.click('[data-aksi=periksaRiset]'); pg.wait_for_selector('input[name=angle]')
        pg.screenshot(path=OUT + '/00-riset.png', full_page=True)
        pg.check('input[name=angle][value="1"]'); pg.click('[data-aksi=terapkanRiset]'); time.sleep(.3)
        assert 'Angle 2' in pg.input_value('#np-arahan') and pg.input_value('#nb-mekanisme') == 'warisan_rumah', 'riset harus mengisi formulir'
        assert pg.input_value('#np-banding1') == 'Judul Riset A (KaryaKarsa)'
        # kunci pembeda disesuaikan dengan konsep tiruan
        pg.fill('#nb-profesi', 'pegawai bank'); pg.select_option('#nb-mekanisme', 'sertifikat_digadai'); pg.select_option('#nb-latar', 'gang padat di kota besar'); pg.select_option('#nb-teka', '')
        pg.fill('#np-latar', '')
        pg.fill('#np-gratis', '3')  # cocok dengan fixtures (bab gratis 3)
        pg.click('[data-aksi=buatProyek]'); pg.wait_for_selector('#prompt-konsep')
        assert 'KUNCI PEMBEDA' in pg.input_value('#prompt-konsep') and '"mekanisme_uang"' in pg.input_value('#prompt-konsep')
        pg.screenshot(path=OUT + '/01-konsep.png', full_page=True)
        # KONSEP via UI
        pg.fill('#tempel-konsep', FX['konsep']); pg.click('[data-aksi=tempel][data-key=konsep]')
        pg.wait_for_selector('.kotak-prompt.kritik'); pg.fill('#tempel-konsep', FX['kritikKonsep']); pg.click('[data-aksi=tempelKritik]')
        pg.wait_for_selector('[data-aksi=kunci][data-key=konsep]'); pg.click('[data-aksi=kunci][data-key=konsep]')
        # KERANGKA via UI
        pg.click('[data-aksi=tab][data-t=kerangka]'); pg.fill('#tempel-kerangka', FX['kerangka']); pg.click('[data-aksi=tempel][data-key=kerangka]')
        pg.wait_for_selector('[data-aksi=kunci][data-key=kerangka]'); pg.screenshot(path=OUT + '/02-kerangka.png', full_page=True); pg.click('[data-aksi=kunci][data-key=kerangka]')
        # BAB 1 via UI (dengan gerbang)
        pg.click('[data-aksi=tab][data-t=bab]'); pg.fill('#tempel-1', FX['bab'][0]); pg.click('[data-aksi=tempel][data-key="1"]')
        pg.wait_for_selector('.kotak-prompt.kritik'); pg.fill('#tempel-1', FX['kritikBab'][0]); pg.click('[data-aksi=tempelKritik][data-key="1"]')
        pg.wait_for_selector('#gerbang-1'); pg.click('[data-aksi=kunci][data-key="1"]'); time.sleep(.3)
        assert pg.locator('#gerbang-1').count() == 1, 'gerbang harus menahan kunci'
        pg.check('#gerbang-1'); pg.click('[data-aksi=kunci][data-key="1"]'); pg.wait_for_selector('#tempel-2')
        pg.screenshot(path=OUT + '/03-bab2.png', full_page=True)
        # BAB 2..N via UI loop (singkat)
        N = s['target_bab']
        for n in range(2, N + 1):
            pg.fill(f'#tempel-{n}', FX['bab'][n - 1]); pg.click(f'[data-aksi=tempel][data-key="{n}"]')
            pg.wait_for_selector('.kotak-prompt.kritik', timeout=5000)
            pg.fill(f'#tempel-{n}', FX['kritikBab'][n - 1]); pg.click(f'[data-aksi=tempelKritik][data-key="{n}"]')
            try: pg.wait_for_selector(f'[data-aksi=kunci][data-key="{n}"]', timeout=5000)
            except Exception:
                pg.screenshot(path=OUT + f'/gagal-bab{n}.png', full_page=True); print(pg.inner_text('body')[-3000:]); raise
            if n == N: pg.check(f'#gerbang-{n}')
            pg.click(f'[data-aksi=kunci][data-key="{n}"]'); time.sleep(.15)
        # KELENGKAPAN
        pg.click('[data-aksi=tab][data-t=kelengkapan]'); pg.wait_for_selector('#tempel-blurb')
        pg.fill('#tempel-blurb', FX['blurb']); pg.click('[data-aksi=tempel][data-key=blurb]'); pg.wait_for_selector('[data-aksi=kunci][data-key=blurb]'); pg.click('[data-aksi=kunci][data-key=blurb]')
        pg.wait_for_selector('[data-aksi=finalSampul]')
        # konsep visual sampul: varian, palet, prompt
        p0 = pg.input_value('#prompt-sampul'); assert 'KONSEP VISUAL' in p0
        pg.click('[data-aksi=varianSampul]'); pg.wait_for_selector('[data-aksi=pakaiVarian]'); assert pg.locator('[data-aksi=pakaiVarian]').count() == 3
        pg.click('[data-aksi=pakaiVarian][data-i="1"]'); time.sleep(.4)
        pg.select_option('select[data-ks=palet]', 'plum'); time.sleep(.5)
        assert '#8E4162' in pg.input_value('#prompt-sampul'), 'palet harus masuk prompt'
        pg.select_option('select[data-ks=gaya]', 'risograph'); time.sleep(.4); assert 'risograph' in pg.input_value('#prompt-sampul')
        pg.click('[data-aksi=modeSampul][value=tipografi]'); time.sleep(.5)
        pg.wait_for_selector('[data-aksi=finalSampul]')
        # tata letak judul: font, ukuran, posisi, seret
        pg.select_option('#tata-font', 'Abril Fatface'); time.sleep(.3); pg.select_option('#tata-posisi', '0.66'); time.sleep(.3)
        pg.fill('#tata-ukuran', '1.2'); pg.dispatch_event('#tata-ukuran', 'input'); time.sleep(.4)
        pg.locator('#pratinjau-sampul').scroll_into_view_if_needed(); time.sleep(.3); bx = pg.locator('#pratinjau-sampul').bounding_box(); pg.mouse.move(bx['x'] + bx['width'] * .5, bx['y'] + bx['height'] * .7); pg.mouse.down(); pg.mouse.move(bx['x'] + bx['width'] * .45, bx['y'] + bx['height'] * .3, steps=5); pg.mouse.up(); time.sleep(.6)
        tata = pg.evaluate('async () => { const all = await NVStore.semuaProyek(); return all[0].sampul.tata; }')
        assert tata and tata['font_judul'] == 'Abril Fatface' and tata['y'] < 0.4, tata
        pg.screenshot(path=OUT + '/04a-sampul-tata.png', full_page=False)
        pg.click('[data-aksi=finalSampul]'); time.sleep(1.5)
        pg.click('[data-aksi=pratinjauPromo]'); time.sleep(1)
        pg.fill('#persembahan', 'Untuk Ibu, yang selalu menghitung dengan sabar.'); pg.click('[data-aksi=simpanPersembahan]')
        pg.click('[data-aksi=pratinjauBelakang]'); time.sleep(1)
        # warna sampul belakang: latar terang -> teks otomatis gelap
        pg.uncheck('#bl-oto'); pg.fill('#bl-latar', '#f5f2ea'); pg.dispatch_event('#bl-latar', 'change'); time.sleep(.8)
        wb = pg.evaluate('async () => { const all = await NVStore.semuaProyek(); return NVEkspor.warnaBelakang(all.find(x => x.sampul && x.sampul.warna_belakang)); }')
        assert wb['latar'].lower() == '#f5f2ea' and NVkontras(wb), wb
        pg.screenshot(path=OUT + '/04-kelengkapan.png', full_page=True)
        pg.locator('#pratinjau-belakang').screenshot(path=OUT + '/04b-belakang-terang.png')
        # PROMOSI
        pg.click('[data-aksi=tab][data-t=promosi]'); pg.wait_for_selector('#tempel-promosi')
        pg.fill('#tempel-promosi', FX['promosi']); pg.click('[data-aksi=tempel][data-key=promosi]'); pg.wait_for_selector('[data-aksi=kunci][data-key=promosi]'); pg.click('[data-aksi=kunci][data-key=promosi]')
        pg.wait_for_selector('[data-aksi=pratinjauPromosi]'); pg.click('[data-aksi=pratinjauPromosi]'); pg.wait_for_selector('#galeri-promosi img', timeout=30000); time.sleep(.5)
        pg.screenshot(path=OUT + '/04b-promosi.png', full_page=True)
        # EKSPOR (lewat API halaman agar bisa diperiksa)
        pg.click('[data-aksi=tab][data-t=ekspor]'); pg.screenshot(path=OUT + '/05-ekspor.png', full_page=True)
        res = pg.evaluate('''async () => {
          const all = await NVStore.semuaProyek(); const p = all[0]; const b64 = async (blob) => { const buf = new Uint8Array(await blob.arrayBuffer()); let s=''; for (let i=0;i<buf.length;i++) s+=String.fromCharCode(buf[i]); return btoa(s); };
          return { epub: await b64(await NVEkspor.epub(p, {bonus:true, pernyataan_ai:true, sampul_belakang_epub:true})), docx: await b64(await NVEkspor.docx(p, {bonus:true, pernyataan_ai:true})), txt: await b64(await NVEkspor.txtPerBab(p)), pdf: await b64(await NVEkspor.pdf(p, {bonus:true, pernyataan_ai:true, sampul_belakang:true})), sampel: await b64(await NVEkspor.pdf(p, {rentang:[1,2]})), promosi: await b64(await NVEkspor.zipPromosi(p)), platform: await b64(await NVEkspor.zipPlatform(p, {})), status: NV.ringkasStatus(p), cek: NV.cekKelengkapanAkhir(p) };
        }''')
        for k, ext in (('epub', 'epub'), ('docx', 'docx'), ('txt', 'zip'), ('pdf', 'pdf'), ('sampel', 'sampel.pdf'), ('promosi', 'promosi.zip'), ('platform', 'platform.zip')):
            open(f'{OUT}/hasil.{ext}', 'wb').write(base64.b64decode(res[k]))
        print('promosi zip:', len(zipfile.ZipFile(OUT + '/hasil.promosi.zip').namelist()), 'berkas')
        zp = zipfile.ZipFile(OUT + '/hasil.platform.zip'); nm = zp.namelist(); print('platform zip:', len(nm), 'berkas', nm[:6])
        assert 'karyakarsa/02-paket.txt' in nm and 'novelah/01-info-buku.txt' in nm and 'karyakarsa/sampul-1200x1800.jpg' in nm
        assert all('—' not in zp.read(x).decode('utf-8') for x in nm if x.endswith('.txt')), 'ada tanda pisah panjang di paket platform'
        print('status:', res['status']); print('cek akhir:', res['cek'])
        z = zipfile.ZipFile(OUT + '/hasil.epub'); nama = z.namelist(); assert nama[0] == 'mimetype' and z.getinfo('mimetype').compress_type == 0, 'mimetype harus pertama & STORE'
        print('epub:', len(nama), 'berkas;', [x for x in nama if x.endswith('.xhtml')][:5])
        import xml.dom.minidom as md
        for x in nama:
            if x.endswith(('.xhtml', '.opf', '.ncx', '.xml')): md.parseString(z.read(x))
        print('epub: semua XML valid')
        try:
            import docx as pydocx
            d = pydocx.Document(OUT + '/hasil.docx'); print('docx: paragraf', len(d.paragraphs))
        except ImportError:
            zd = zipfile.ZipFile(OUT + '/hasil.docx'); md.parseString(zd.read('word/document.xml')); print('docx: XML valid')
        print('txt zip:', zipfile.ZipFile(OUT + '/hasil.zip').namelist()[:3])
        # PROYEK NYATA (uji coba Bapak): pulihkan lalu ekspor PDF
        nyata = '/mnt/user-data/uploads/04a149b8-proyek-Menghitung_Pulang_di_Kotabaru.json'
        if os.path.exists(nyata):
            pg.evaluate('async (j) => { await NVStore.simpanProyek(JSON.parse(j)); }', open(nyata).read())
            r3 = pg.evaluate('''async () => { const all = await NVStore.semuaProyek(); const p = all.find(x => x.konsep.final && x.konsep.final.judul.includes('Kotabaru')); const b = await NVEkspor.zipPlatform(p, {}); const buf = new Uint8Array(await b.arrayBuffer()); let s=''; for (let i=0;i<buf.length;i++) s+=String.fromCharCode(buf[i]); return btoa(s); }''')
            open(OUT + '/kotabaru-platform.zip', 'wb').write(base64.b64decode(r3)); print('paket platform proyek nyata ditulis')
            # arsip: muat ulang halaman agar proyek nyata terbaca, buka menu Arsip
            pg.reload(); pg.wait_for_selector('#np-judul'); pg.click('[data-aksi=view][data-v=arsip]'); pg.wait_for_selector('[data-aksi=simpanArsip]')
            assert pg.locator('input[data-f=profesi][value=akuntan]').count() == 1, 'profesi karya lama harus tertebak'
            pg.screenshot(path=OUT + '/07-arsip.png', full_page=True)
            # proyek semesta dari novel nyata
            pg.click('[data-aksi=view][data-v=proyek]'); pg.wait_for_selector('#np-hubungan')
            pg.fill('#np-judul', 'Uji Semesta'); pg.fill('#np-sasaran', 'perempuan pekerja 25-40 tahun'); pg.select_option('#np-hubungan', 'semesta')
            acuan_id = pg.evaluate("() => [...document.querySelectorAll('#np-acuan option')].find(o => o.textContent.includes('Kotabaru')).value"); pg.select_option('#np-acuan', acuan_id)
            pg.click('[data-aksi=buatProyek]'); pg.wait_for_selector('#prompt-konsep'); tp = pg.input_value('#prompt-konsep')
            assert 'SEMESTA YANG SAMA' in tp and 'Nadia Prameswari' in tp, 'prompt semesta harus memuat acuan'
            pg.screenshot(path=OUT + '/08-semesta.png', full_page=True)
            r2 = pg.evaluate('''async () => { const all = await NVStore.semuaProyek(); const p = all.find(x => x.konsep.final && x.konsep.final.judul.includes('Kotabaru')); const b = await NVEkspor.pdf(p, {bonus:true, pernyataan_ai:true, sampul_belakang:true}); const buf = new Uint8Array(await b.arrayBuffer()); let s=''; for (let i=0;i<buf.length;i++) s+=String.fromCharCode(buf[i]); return btoa(s); }''')
            open(OUT + '/kotabaru.pdf', 'wb').write(base64.b64decode(r2)); print('PDF proyek nyata ditulis')
        # v1.5: novel kedua nyata (pemisah, karya lain, posting, sampul A5, mockup, adaptasi)
        nyata2 = '/mnt/user-data/uploads/99b9574f-proyek-Alamat_yang_Salah_di_Blok_C__1_.json'
        if os.path.exists(nyata2) and os.path.exists(nyata):
            pg.evaluate('async (j) => { await NVStore.simpanProyek(JSON.parse(j)); }', open(nyata2).read())
            pg.reload(); pg.wait_for_selector('#np-judul')
            hasil = pg.evaluate('''async () => {
              const all = await NVStore.semuaProyek(); const p = all.find(x => x.konsep.final && x.konsep.final.judul.includes('Blok C')); const k1 = all.find(x => x.konsep.final && x.konsep.final.judul.includes('Kotabaru'));
              const b64 = async (bl) => { const buf = new Uint8Array(await bl.arrayBuffer()); let s=''; for (let i=0;i<buf.length;i+=0x8000) s+=String.fromCharCode.apply(null, buf.subarray(i,i+0x8000)); return btoa(s); };
              const lain = [{ judul: k1.konsep.final.judul, tagline: k1.blurb.final.tagline, sampul: k1.sampul.gambar_final || '' }];
              const B = NVEkspor.susunBuku(p, { karya_lain: lain }); const satuParagraf = B.bagian.every(bg => NVEkspor.paragrafDari(bg.isi).every(x => !/\* \* \*/.test(x) || NVEkspor.adalahPemisah(x)));
              const bel = await NVEkspor.sampulBelakang(p, 1240, 1754); const mock = await NVEkspor.mockup(p, 1200);
              const pdf = await NVEkspor.pdf(p, { bonus: true, pernyataan_ai: true, sampul_belakang: true, karya_lain: lain });
              const epub = await NVEkspor.epub(p, { bonus: true, karya_lain: lain });
              p.rilis = Object.assign({}, p.rilis || {}, { tautan_ajakan: '', cara_ajakan: 'bio' });
              const posting = await NVEkspor.zipPosting(p);
              return { satuParagraf, peringatanBelakang: bel.peringatan || '', belakang: bel.toDataURL('image/jpeg', .85), mockup: mock.toDataURL('image/jpeg', .85), pdf: await b64(pdf), epub: await b64(epub), posting: await b64(posting), subteks: NVEkspor.subteksAjakan(p), karyaIsi: B.belakang.find(x => x.id === 'karya').penutup };
            }''')
            assert hasil['satuParagraf'], 'pemisah adegan harus berdiri sendiri di novel 2'
            assert 'Instagram @littlefindsbylia' in hasil['karyaIsi'] and 'Tersedia' not in hasil['karyaIsi']
            assert hasil['subteks'] == 'Link di bio @littlefindsbylia', hasil['subteks']
            for nm in ('belakang', 'mockup'): open(OUT + f'/blokc-{nm}.jpg', 'wb').write(base64.b64decode(hasil[nm].split(',')[1]))
            open(OUT + '/blokc.pdf', 'wb').write(base64.b64decode(hasil['pdf'])); open(OUT + '/blokc.epub', 'wb').write(base64.b64decode(hasil['epub']))
            zp = zipfile.ZipFile(io.BytesIO(base64.b64decode(hasil['posting']))); nama = zp.namelist()
            assert any(n.startswith('posting/01-rilis-bab-1-3/') and n.endswith('caption.txt') for n in nama), nama[:10]
            assert any('-tamat/' in n for n in nama) and 'posting/sampul-feed-1080x1350.png' in nama
            cap4 = [n for n in nama if '-bab-04/caption.txt' in n]; assert cap4 and 'Bab 4' in zp.read(cap4[0]).decode(), cap4
            teks_epub = ''.join(zipfile.ZipFile(io.BytesIO(base64.b64decode(hasil['epub']))).read(n).decode('utf8', 'ignore') for n in zipfile.ZipFile(io.BytesIO(base64.b64decode(hasil['epub']))).namelist() if n.endswith('.xhtml'))
            assert 'class="karya tunggal"' in teks_epub and 'Novela' not in teks_epub.replace('Novela Studio', ''), 'EPUB: kartu karya lain & tanpa kata Novela'
            zp.extractall(OUT + '/posting-blokc'); print('v1.5 novel 2: posting', len(nama), 'berkas; peringatan sampul belakang:', hasil['peringatanBelakang'] or '-')
            # adaptasi bahasa Inggris lewat UI
            pid = pg.evaluate("async () => (await NVStore.semuaProyek()).find(x => x.konsep.final && x.konsep.final.judul.includes('Blok C')).id")
            pg.click(f'[data-aksi=buka][data-id="{pid}"]'); pg.wait_for_selector('[data-aksi=buatAdaptasi]'); pg.screenshot(path=OUT + '/09-ringkasan-mutu.png', full_page=True)
            assert pg.locator('text=Laporan mutu').count() >= 1
            pg.once('dialog', lambda d: d.accept()); pg.click('[data-aksi=buatAdaptasi]'); pg.wait_for_selector('#prompt-glosarium')
            tg = pg.input_value('#prompt-glosarium'); assert '===GLOSARIUM===' in tg and 'Alamat yang Salah di Blok C' in tg
            pg.screenshot(path=OUT + '/10-adaptasi.png', full_page=True); print('adaptasi EN: tab glosarium tampil')
            # promosi tab: ajakan
            pg.click(f'[data-aksi=tutup]'); pg.click(f'[data-aksi=buka][data-id="{pid}"]'); pg.click('[data-aksi=tab][data-t=promosi]'); pg.wait_for_selector('#aj-tautan')
            pg.select_option('#aj-tautan', 'lynk'); pg.wait_for_function("document.body.innerText.includes('Teks di kartu ajakan: lynk.id/kap29')"); pg.screenshot(path=OUT + '/11-ajakan.png', full_page=True)
        # v1.7: modul Brief Ruang Analis dengan novel kedua
        if os.path.exists(nyata2):
            brief_teks = open(os.path.join(ROOT, 'tests', 'contoh_brief.txt')).read()
            pg.click('[data-aksi=view][data-v=brief]'); pg.wait_for_selector('#br-teks')
            pg.fill('#br-teks', brief_teks); pg.click('[data-aksi=briefTerima]'); pg.wait_for_selector('text=Brief 005A')
            pg.locator('input[data-br-kutipan]').nth(1).check(); pg.wait_for_selector('#br-trailer')
            tr = pg.input_value('#br-trailer'); assert tr.startswith('===TRAILER-NOVEL v1.1===') and 'NOVEL_ID: BLOKC' in tr, tr
            pg.locator('input[data-br-post][data-f=terbit]').first.check(); pg.wait_for_selector('input[data-f="m:TAYANGAN"]')
            pg.fill('input[data-f="m:TAYANGAN"]', '1200'); pg.locator('input[data-f="m:TAYANGAN"]').dispatch_event('change'); pg.wait_for_timeout(1000)
            lap = pg.input_value('#br-lapor'); print(lap[:400]); assert 'TAYANGAN: 1200' in lap, lap; assert 'PEMBACA_PER_BAB:' in lap and lap.count('POSTING:') == 1, lap
            with pg.expect_download() as dl: pg.click('[data-aksi=briefUnduh]')
            zb = zipfile.ZipFile(dl.value.path()); nm = zb.namelist()
            assert any(n.endswith('ep01-threads/caption.txt') for n in nm) and any(n.endswith('trailer-novel.txt') for n in nm) and any('ep02-carousel/' in n and n.endswith('.png') for n in nm), nm
            zb.extractall(OUT + '/brief-005A'); pg.screenshot(path=OUT + '/12-brief.png', full_page=True); print('brief 005A:', len(nm), 'berkas')
            pg.click('[data-aksi=briefTutup]'); pg.wait_for_selector('text=Riwayat brief'); assert pg.locator('text=Disiapkan').count() + pg.locator('text=Terbit').count() >= 1
            pg.click('[data-aksi=view][data-v=proyek]'); pg.wait_for_selector('[data-aksi=tab][data-t=ringkasan]')
        # mobile
        pg.set_viewport_size({'width': 390, 'height': 844}); pg.click('[data-aksi=tab][data-t=ringkasan]'); pg.screenshot(path=OUT + '/06-mobile.png', full_page=True)
        b.close()
finally:
    srv.terminate()
print('GALAT halaman:', galat if galat else 'tidak ada')
