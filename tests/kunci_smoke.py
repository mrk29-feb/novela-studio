"""Uji buka kunci dari studio sampai pembaca (CHROME=... BERANDA=/jalur/beranda python3 tests/kunci_smoke.py [folder_gambar]). Memakai novel tiruan, tanpa naskah asli."""
import json, os, re, shutil, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BER = os.environ['BERANDA']; OUT = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(); os.makedirs(OUT, exist_ok=True)
P = json.loads(subprocess.check_output(['node', '-e', '''
const F=require('./tests/fixtures.js'),K=require('./js/packs.js'),NV=require('./js/core.js');const p=NV.buatProyek(F.setelan,K).proyek;
p.konsep.final=F.konsep;p.konsep.status='terkunci';p.kerangka.final=F.kerangka;p.kerangka.status='terkunci';NV.pastikanBab(p);
for(let n=1;n<=F.N;n++){const t=F.prosa(960,11+n*7).replace(/^/,'Penanda'+n+' ');p.bab[n-1].final={naskah:t,ringkasan:F.ringkasanBab(n,t)};p.bab[n-1].status='terkunci';}
p.blurb.final={tagline:'Rumah itu menyimpan utang',blurb_pendek:'Pendek.',blurb_panjang:'Rina menanggung ibu dan rumah tua keluarganya.',sinopsis:'RAHASIAAKHIR',kata_kunci:['a']};p.blurb.status='terkunci';
p.rilis=Object.assign(p.rilis||{},{gratis:3,mulai:'2026-12-28',pola:'3',terbit:{1:true,2:true,3:true,4:true},jadwal_teks:{},tautan_lengkap:'https://lynk.id/kap29/uji',url_karyakarsa:'https://karyakarsa.com/bylia/series/uji'});
console.log(JSON.stringify(p));'''], cwd=ROOT)); N = P['setelan']['target_bab']
S = tempfile.mkdtemp(); shutil.copytree(BER, S, dirs_exist_ok=True, ignore=shutil.ignore_patterns('.git'))
srv = [subprocess.Popen([sys.executable, '-m', 'http.server', str(p), '--directory', d], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for p, d in ((8766, ROOT), (8767, S))]; time.sleep(1); galat = []
BERKAS = """async ([st,ubah])=>{const p=(await NVStore.semuaProyek())[0];if(ubah)eval(ubah);const h=await NVLaman.berkas(p,Object.assign({},p.laman,{status:st}),%s);await NVStore.simpanProyek(p);const o={};for(const k in h.files){const v=h.files[k];o[k]=typeof v==='string'?v:null;}return {o,kunci:p.laman&&p.laman.kunci,slug:h.meta.slug}}"""
def pasang(r):
    for k, v in r['o'].items():
        if v is not None: f = os.path.join(S, k); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w').write(v)
    d = os.path.join(S, 'novel', r['slug']); t = os.path.join(d, 'terkunci.json')
    if f"novel/{r['slug']}/terkunci.json" not in r['o'] and os.path.exists(t): os.remove(t)
    shutil.copy(os.path.join(BER, 'novel/jadwal-jaga-sore/sampul.jpg'), d)
TRAKTIR = 'https://trakteer.id/littlefindsbylia'; DM = 'https://ig.me/m/littlefindsbylia'; KODE = r'[A-Z]{4,6}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}'
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox']); st = b.new_page(viewport={'width': 1280, 'height': 900}); st.on('pageerror', lambda e: galat.append('studio ' + str(e))); st.on('dialog', lambda d: d.accept())
        st.route(re.compile(r'https://.*'), lambda r: r.abort()); st.route('**/js/kunci.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body='window.NV_GERBANG=Promise.resolve(true);'))
        st.goto('http://localhost:8766/index.html'); st.wait_for_selector('#np-judul'); st.evaluate('p => NVStore.simpanProyek(p)', P); st.reload(); st.wait_for_selector('#np-judul')
        if st.locator('[data-aksi=buka]').count() == 0: st.locator('[data-aksi=nav]').first.click()
        st.locator('[data-aksi=buka]').first.click(); st.click('[data-aksi=tab][data-t=ekspor]'); st.wait_for_selector('#lm-kunci')
        rak = json.load(open(os.path.join(BER, 'novel/daftar.json'))); baca = BERKAS % json.dumps(rak)
        # ---- studio: pilihan cara buka
        assert st.input_value('#lk-cara') == 'traktir' and 'Trakteer' in st.inner_text('#lm-kunci') and 'Rp' not in st.inner_text('#lm-kunci'); st.locator('#lm-kunci').screenshot(path=OUT + '/studio-traktir.png')
        def pilih(id, v): st.select_option(id, v); st.wait_for_timeout(500)
        pilih('#lm-status', 'segera'); assert st.input_value('#lk-cara') == 'dm' and st.locator('#lk-cara option[value=traktir]').is_disabled() and st.locator('#lk-dm').count() == 0
        st.click('[data-aksi=kunciBuat]'); st.wait_for_selector('#lk-dm'); kode = st.input_value('#lk-kode'); T = st.input_value('#lk-dm'); assert re.fullmatch(KODE, kode) and kode in T and '/#buka' in T and 'trakteer' not in T.lower(); st.locator('#panel-laman').screenshot(path=OUT + '/studio-dm.png')
        pilih('#lm-status', 'tamat'); assert st.input_value('#lk-cara') == 'traktir', 'pilihan DM milik coming soon tidak boleh terbawa'; pilih('#lk-cara', 'dm'); assert st.input_value('#lk-kode') == kode
        pilih('#lk-cara', 'tutup'); assert st.input_value('#lk-cara') == 'tutup'; pilih('#lk-cara', 'gratis'); assert st.input_value('#lm-status') == 'gratis'; pilih('#lk-cara', 'traktir'); assert st.input_value('#lm-status') != 'gratis'; pilih('#lm-status', 'tamat'); pilih('#lk-cara', 'traktir'); print('pilihan di studio ok')
        def bersih(r, umum=False): # tidak ada naskah terbuka, kode, atau kunci naskah di berkas yang dikirim
            semua = ''.join(v for v in r['o'].values() if v); assert all(f'Penanda{n} ' not in semua for n in range(4, N + 1)) and 'RAHASIAAKHIR' not in semua
            assert kode not in semua and kode[-9:].replace('-', '') not in r['o'][f"novel/{r['slug']}/buku.json"]; assert (r['kunci']['isi'] in semua) == umum; return json.loads(r['o'][f"novel/{r['slug']}/buku.json"])
        U = lambda: f'http://localhost:8767/novel/{slug}/'
        def konteks(w, h, awal=None, **k):
            c = b.new_context(viewport={'width': w, 'height': h}, **k); c.route(re.compile(r'https://.*'), lambda r: r.fulfill(status=200, content_type='text/html', body='luar') if r.request.is_navigation_request() else r.abort()); p = c.new_page()
            if awal: c.add_init_script(awal)
            p.on('pageerror', lambda e: galat.append('laman ' + str(e))); p.add_init_script("window._ga=[];Object.defineProperty(window,'hitung',{get(){return (n,d)=>_ga.push(n)},set(){}})"); return p
        HP = dict(has_touch=True, is_mobile=True, device_scale_factor=2)
        def isi(p, k): p.fill('#kodeKunci', k); p.click('.gerbang form .tbl'); p.wait_for_function("!document.querySelector('.gerbang')||!/Memeriksa|^$/.test(document.querySelector('.gerbang .pesan').textContent)", timeout=60000)
        def pulang(p): p.evaluate("""()=>{for(const v of ['hidden','visible']){Object.defineProperty(document,'visibilityState',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}}""")
        def terbuka(p, n=None): p.goto(U()); p.wait_for_selector('.daftar-bab'); return p.locator('.daftar-bab [data-buka]').count() == (n or N)
        lebar = lambda p: p.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0
        # ---- traktir seikhlasnya
        r = st.evaluate(baca, ['tamat', '']); slug = r['slug']; B = bersih(r, True); K = B['kunci']; assert K['cara'] == 'traktir' and not {'harga', 'mangkuk', 'tautan', 'garam', 'bungkus'} & set(K) and r['kunci']['umum'] and next(n for n in json.loads(r['o']['novel/daftar.json'])['novel'] if n['slug'] == slug)['buka'] == 'traktir'; pasang(r); umum1 = r['kunci']['isi']
        for nama, w, h, k in (('hp', 390, 780, HP), ('tablet', 820, 1180, dict(has_touch=True))):
            p = konteks(w, h, **k); p.goto(U()); p.wait_for_selector('.kartu-kunci'); t = p.inner_text('#app'); assert 'Traktir seikhlasnya, lalu baca' in t and 'KaryaKarsa' in t and 'Rp' not in t and 'makanan kucing' not in t and 'kode' not in t.lower() and not p.locator('[data-sudah-kembali]').first.is_visible() and lebar(p); p.screenshot(path=OUT + f'/{nama}-traktir.png', full_page=True)
            p.locator('.daftar-bab [data-kunci]').first.click(); p.wait_for_selector('.gerbang'); assert p.locator('#kodeKunci').count() == 0 and p.get_attribute('.gerbang [data-ke-traktir]', 'href') == TRAKTIR; p.wait_for_timeout(300); p.screenshot(path=OUT + f'/{nama}-traktir-panel.png'); p.keyboard.press('Escape')
            with p.context.expect_page() as x: p.locator('.kartu-kunci [data-ke-traktir]').click()
            x.value.close(); assert p.locator('.kartu-kunci [data-sudah-kembali]').is_visible() and 'traktir_novel_ditekan' in p.evaluate('_ga'); p.screenshot(path=OUT + f'/{nama}-traktir-kembali.png')
            if not p.locator('.baca:not([hidden])').count(): pulang(p)
            p.wait_for_selector('.baca:not([hidden])'); p.wait_for_timeout(1500); assert 'terbuka_setelah_traktir' in p.evaluate('_ga') and 'mentraktir' not in p.inner_text('.baca').lower(); p.screenshot(path=OUT + f'/{nama}-traktir-baca.png'); assert terbuka(p) and 'KaryaKarsa' in p.inner_text('.aksi'); p.screenshot(path=OUT + f'/{nama}-traktir-terbuka.png', full_page=True)
        print('traktir: pergi, kembali, tetap terbuka setelah muat ulang')
        # browser dalam aplikasi: halamannya diganti Trakteer, lalu dimuat ulang
        q = konteks(390, 780, **HP); q.goto(U()); q.wait_for_selector('.kartu-kunci'); q.evaluate("document.querySelector('.kartu-kunci [data-ke-traktir]').target='_self'"); q.locator('.kartu-kunci [data-ke-traktir]').click(); q.wait_for_url(TRAKTIR + '**'); q.goto(U()); q.wait_for_selector('.baca:not([hidden])'); assert terbuka(q)
        q = konteks(390, 780, **HP); q.goto(U()); q.wait_for_selector('.kartu-kunci'); q.evaluate("document.querySelector('.kartu-kunci [data-ke-traktir]').target='_self'"); q.locator('.kartu-kunci [data-ke-traktir]').click(); q.wait_for_url(TRAKTIR + '**'); q.go_back(); q.wait_for_selector('.baca:not([hidden])'); print('kembali di tab yang sama ok')
        # tanpa penyimpanan (mode privat): tombol cadangan; luring: gagal dengan jelas, lalu berhasil
        q = konteks(390, 780, awal="Storage.prototype.setItem=()=>{throw new Error('penuh')}"); q.goto(U()); q.wait_for_selector('.kartu-kunci'); q.evaluate("addEventListener('click',e=>{if(e.target.closest('[data-ke-traktir]'))e.preventDefault()})"); q.locator('.kartu-kunci [data-ke-traktir]').click(); q.route('**/terkunci.json', lambda r: r.abort()); q.locator('.kartu-kunci [data-sudah-kembali]').click(); q.wait_for_function("/Periksa internet/.test(document.querySelector('.kartu-kunci [data-kembali] p').textContent)"); q.screenshot(path=OUT + '/hp-luring.png'); q.unroute('**/terkunci.json'); q.locator('.kartu-kunci [data-sudah-kembali]').click(); q.wait_for_selector('.baca:not([hidden])'); print('tombol cadangan dan luring ok')
        # belum menekan traktir = tetap terkunci walau pergi dan kembali
        q = konteks(390, 780); q.goto(U()); q.wait_for_selector('.kartu-kunci'); pulang(q); q.wait_for_timeout(500); assert q.locator('.baca:not([hidden])').count() == 0 and q.locator('.daftar-bab [data-kunci]').count() == N - 3
        def keAkhir(q, mode):
            q.goto(U()); q.evaluate("m=>localStorage.setItem('byLia:baca',JSON.stringify({mode:m,suara:false}))", mode); q.reload(); q.wait_for_selector('.daftar-bab'); q.click('.aksi [data-buka]'); q.wait_for_selector('.baca:not([hidden])'); q.wait_for_timeout(1200)
            if mode == 'gulir': q.evaluate("document.querySelector('.gulir').scrollTop=1e7")
            else:
                for _ in range(200):
                    if q.locator('.dasar .hal-tengah .bab-ini').count(): break
                    q.keyboard.press('ArrowRight'); q.wait_for_timeout(620)
            q.wait_for_timeout(300)
        for mode in ('balik', 'gulir'):
            q = konteks(390, 780); keAkhir(q, mode); q.screenshot(path=OUT + f'/akhir-traktir-{mode}.png'); q.evaluate("addEventListener('click',e=>{if(e.target.closest('[data-ke-traktir]'))e.preventDefault()})"); q.locator('.dasar [data-ke-traktir],.gulir [data-ke-traktir]').first.click(); assert q.locator('.dasar [data-sudah-kembali],.gulir [data-sudah-kembali]').first.is_visible(); q.screenshot(path=OUT + f'/akhir-kembali-{mode}.png'); pulang(q); q.wait_for_timeout(1500); assert 'Bab 4' in q.inner_text('.bilah .judul'), q.inner_text('.bilah .judul')
        print('traktir dari dalam buku ok (balik dan gulir)')
        # ---- pindah ke DM: kunci naskah baru, pembaca traktir terkunci lagi, kode lama milik studio tetap berlaku
        r = st.evaluate(baca, ['tamat', "p.laman.kunci.cara='dm'"]); B = bersih(r); assert r['kunci']['isi'] != umum1 and not r['kunci']['umum'] and r['kunci']['kode'] == kode and B['kunci']['cara'] == 'dm' and 'isi' not in B['kunci'] and umum1 not in ''.join(v for v in r['o'].values() if v); pasang(r); isi2 = r['kunci']['isi']
        assert not terbuka(p) and p.locator('.daftar-bab [data-kunci]').count() == N - 3; hp = konteks(390, 780, **HP); hp.context.grant_permissions(['clipboard-read', 'clipboard-write']); hp.goto(U()); hp.wait_for_selector('.kartu-kunci'); assert 'DM kami' in hp.inner_text('.kartu-kunci') and 'Rp' not in hp.inner_text('#app') and lebar(hp)
        hp.locator('.kartu-kunci [data-kunci]').click(); hp.wait_for_selector('.gerbang'); hp.wait_for_timeout(300); hp.screenshot(path=OUT + '/hp-dm-panel.png'); isi(hp, 'abc'); assert 'belum lengkap' in hp.inner_text('.pesan'); isi(hp, 'UJI-2222-3333'); assert 'tidak cocok' in hp.inner_text('.pesan')
        isi(hp, ' ' + kode.lower().replace('-', ' ')); hp.wait_for_selector('.baca:not([hidden])'); hp.wait_for_timeout(900); assert 'Bab 4' in hp.inner_text('.bilah .judul') and terbuka(hp) and 'lynk' not in hp.inner_text('.aksi'); print('pindah ke DM: kunci baru, kode salah ditolak, kode benar membuka')
        q = konteks(390, 780); keAkhir(q, 'balik'); q.screenshot(path=OUT + '/akhir-dm.png'); assert q.locator('.dasar [data-ke-dm]').count() == 1; q.locator('.dasar [data-kunci]').first.click(); isi(q, kode); q.wait_for_function("!document.querySelector('.gerbang')"); q.wait_for_timeout(600); assert 'Bab 4' in q.inner_text('.bilah .judul')
        lama = kode; r = st.evaluate(baca, ['tamat', 'NVLaman.pasangKode(p)']); kode = r['kunci']['kode']; assert kode != lama and r['kunci']['isi'] == isi2; bersih(r); pasang(r); assert terbuka(hp)
        tb = konteks(820, 1180, has_touch=True); tb.goto(U() + '#buka'); tb.wait_for_selector('.gerbang'); tb.wait_for_timeout(300); tb.screenshot(path=OUT + '/tablet-dm-panel.png'); isi(tb, lama); assert 'tidak cocok' in tb.inner_text('.pesan'); isi(tb, kode); tb.wait_for_selector('.baca:not([hidden])'); print('ganti kode dan tautan #buka ok')
        r = st.evaluate(baca, ['tamat', "p.laman.kunci.cara='traktir'"]); bersih(r, True); pasang(r); assert terbuka(hp) and terbuka(p); print('kembali ke traktir: pembaca lama tetap terbuka')
        # ---- coming soon: selalu DM walau datanya berkata traktir, dan kunci yang pernah terbit diganti
        r = st.evaluate(baca, ['segera', 'p.bab[5].status="draf"']); B = bersih(r); assert r['kunci']['cara'] == 'traktir' and r['kunci']['isi'] != isi2 and B['kunci']['cara'] == 'dm' and B['bab'] == [] and (B['kunci']['dari'], B['kunci']['sampai']) == (1, 5) and 'Penanda' not in ''.join(v for v in r['o'].values() if v); pasang(r)
        assert 'Pengaman' in st.evaluate("""async(s)=>{const p=(await NVStore.semuaProyek())[0];try{NVLaman.periksaKode(p,{['novel/'+s+'/buku.json']:p.laman.kunci.isi},{status:'segera',slug:s});return ''}catch(e){return e.message}}""", slug)
        for nama, w, h, k in (('hp', 390, 780, HP), ('tablet', 820, 1180, dict(has_touch=True))):
            s = konteks(w, h, **k); s.context.grant_permissions(['clipboard-read', 'clipboard-write']); s.goto(U()); s.wait_for_selector('.kartu-kunci'); t = s.inner_text('#app'); assert 'Mau baca duluan? DM kami' in t and 'Sudah punya kode?' in t and 'Rp' not in t and 'rakteer' not in t and 'Kabari saya saat rilis' in t and lebar(s); s.screenshot(path=OUT + f'/{nama}-segera.png', full_page=True)
            with s.context.expect_page() as x: s.locator('.kartu-kunci [data-ke-dm]').click()
            assert x.value.url.startswith(DM); x.value.close(); s.wait_for_timeout(300); assert 'sudah tersalin' in s.inner_text('.kartu-kunci .kabar-dm') and 'dm_novel_ditekan' in s.evaluate('_ga') and s.locator('.baca:not([hidden])').count() == 0; s.screenshot(path=OUT + f'/{nama}-segera-disalin.png'); s.bring_to_front(); c = s.evaluate('navigator.clipboard.readText()'); assert c.startswith('Halo byLia, saya mau baca duluan novel "'), c
            s.locator('.kartu-kunci [data-kunci]').click(); s.wait_for_timeout(300); s.screenshot(path=OUT + f'/{nama}-segera-panel.png'); isi(s, kode); s.wait_for_selector('.baca:not([hidden])'); assert terbuka(s, 5)
        r = st.evaluate(baca, ['segera', 'p.bab[5].status="terkunci"']); pasang(r); assert terbuka(s); print('segera lewat DM ok, bab susulan terbuka sendiri')
        # ---- berkas lama yang sudah tayang (tanpa cara, dengan harga)
        def jadiLama(r):
            f = f"novel/{r['slug']}/buku.json"; B = json.loads(r['o'][f]); B['kunci'].pop('cara'); B['kunci'].update(v=1, mangkuk=6, harga=30000, tautan=TRAKTIR + '/reward/uji-abc'); r['o'][f] = json.dumps(B); return r
        pasang(jadiLama(r)); q = konteks(390, 780); q.goto(U()); q.wait_for_selector('.kartu-kunci'); t = q.inner_text('#app'); assert 'DM kami' in t and 'Rp' not in t and 'makanan kucing' not in t; q.locator('.kartu-kunci [data-kunci]').click(); assert 'Rp' not in q.inner_text('.gerbang'); isi(q, kode); q.wait_for_selector('.baca:not([hidden])'); assert terbuka(q)
        r = st.evaluate(baca, ['tamat', "p.laman.kunci.cara='dm'"]); pasang(jadiLama(r)); q = konteks(390, 780); q.goto(U()); q.wait_for_selector('.kartu-kunci'); assert 'Buka kunci, Rp30.000' in q.inner_text('#app') and '6 makanan kucing' in q.inner_text('#app'); q.locator('.kartu-kunci .tk-tombol').click(); assert q.get_attribute('[data-ke-trakteer]', 'href').endswith('/reward/uji-abc'); isi(q, kode); q.wait_for_selector('.baca:not([hidden])'); print('berkas lama ok')
        # ---- rak
        r = st.evaluate(baca, ['tamat', "p.laman.kunci.cara='traktir'"]); pasang(r)
        for w, n in ((390, 'rak-hp'), (820, 'rak-tablet')): k = konteks(w, 800); k.goto('http://localhost:8767/novel/'); k.wait_for_selector('.papan'); k.wait_for_timeout(400); k.screenshot(path=OUT + f'/{n}.png', full_page=True); t = k.inner_text('body'); assert k.locator('.duluan').count() >= 1 and k.locator('#traktir .tk-kucing').count() == 1 and 'traktir seikhlasnya' in t and 'mangkuk' not in k.content() and 'makanan kucing' not in t and lebar(k)
        # ---- tamat dengan bab bolong ditolak; ongoing tanpa bab lanjutan dan "tetap terkunci" = tanpa buka kunci
        assert 'padahal statusnya Tamat' in st.evaluate("""async()=>{const p=(await NVStore.semuaProyek())[0];p.bab[6].status='draf';try{await NVLaman.berkas(p,Object.assign({},p.laman,{status:'tamat'}),{novel:[]});return ''}catch(e){return e.message}}""")
        r = st.evaluate(baca, ['ongoing', 'p.bab[3].status="draf"']); assert not any('terkunci' in k for k in r['o']); r = st.evaluate(baca, ['tamat', 'p.bab[3].status="terkunci";p.laman.kunci.aktif=false']); assert not any('terkunci' in k for k in r['o']); pasang(r); s.goto(U()); s.wait_for_selector('.daftar-bab'); assert s.locator('[data-kunci],[data-ke-traktir],[data-ke-dm]').count() == 0
        # ---- novel yang sudah tayang sekarang
        for d in rak['novel']:
            for w in (390, 820):
                k = konteks(w, 780); k.goto(f"http://localhost:8767/novel/{d['slug']}/"); k.wait_for_timeout(500); t = k.inner_text('#app'); assert (k.locator('.kartu-kunci').count() == 1) == bool(d.get('buka')) and d['judul'] in k.inner_text('h1') and lebar(k), d['slug']
                if d['status'] == 'segera' and d.get('buka'): assert 'DM kami' in t and 'Rp' not in t, d['slug']
                k.screenshot(path=OUT + f"/tayang-{d['slug'][:12]}-{w}.png", full_page=True)
        assert not galat, galat; print('semua uji kunci lulus')
finally: [x.terminate() for x in srv]
