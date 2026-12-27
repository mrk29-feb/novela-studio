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
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox']); st = b.new_page(viewport={'width': 1280, 'height': 900}); st.on('pageerror', lambda e: galat.append('studio ' + str(e))); st.on('dialog', lambda d: d.accept())
        st.route(re.compile(r'https://.*'), lambda r: r.abort()); st.route('**/js/kunci.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body='window.NV_GERBANG=Promise.resolve(true);'))
        st.goto('http://localhost:8766/index.html'); st.wait_for_selector('#np-judul'); st.evaluate('p => NVStore.simpanProyek(p)', P); st.reload(); st.wait_for_selector('#np-judul')
        if st.locator('[data-aksi=buka]').count() == 0: st.locator('[data-aksi=nav]').first.click()
        st.locator('[data-aksi=buka]').first.click(); st.click('[data-aksi=tab][data-t=ekspor]'); st.wait_for_selector('#lm-kunci')
        rak = json.load(open(os.path.join(BER, 'novel/daftar.json'))); baca = BERKAS % json.dumps(rak)
        r = st.evaluate(baca, ['tamat', '']); assert not any('terkunci' in k for k in r['o']) and 'kunci' not in json.loads(r['o'][f"novel/{r['slug']}/buku.json"]); print('tanpa kode: sama seperti dulu')
        st.click('[data-aksi=kunciBuat]'); st.wait_for_selector('#lk-tautan'); kode = st.input_value('#lk-kode'); assert re.fullmatch(r'[A-Z]{4,6}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}', kode), kode; assert kode in st.input_value('#lk-ti') and '#buka' in st.input_value('#lk-ti')
        assert st.evaluate("['https://trakteer.id/littlefindsbylia','https://trakteer.id/littlefindsbylia/','http://trakteer.id/a/b','https://trakteer.id.jahat.com/a/b','x'].every(u=>!NVLaman.tautanKarya(u))")
        st.fill('#lk-tautan', 'https://trakteer.id/littlefindsbylia/showcase/uji-abc'); st.fill('#lk-mangkuk', '6'); st.locator('#panel-laman').screenshot(path=OUT + '/studio.png')
        st.evaluate("""async()=>{const p=(await NVStore.semuaProyek())[0];Object.assign(p.laman.kunci,{tautan:'https://trakteer.id/littlefindsbylia/showcase/uji-abc',mangkuk:6});await NVStore.simpanProyek(p)}""")
        r = st.evaluate(baca, ['tamat', '']); semua = ''.join(v for v in r['o'].values() if v); slug = r['slug']
        assert 'Penanda3' in semua and all(f'Penanda{n} ' not in semua for n in range(4, N + 1)) and 'RAHASIAAKHIR' not in semua and kode not in semua and kode[-9:].replace('-', '') not in r['o'][f'novel/{slug}/buku.json'] and r['kunci']['isi'] not in semua; print('publik bersih, kode tidak terkirim'); pasang(r)
        U = f'http://localhost:8767/novel/{slug}/'
        def konteks(w, h, **k): c = b.new_context(viewport={'width': w, 'height': h}, **k); c.route(re.compile(r'https://.*'), lambda r: r.abort()); p = c.new_page(); p.on('pageerror', lambda e: galat.append('laman ' + str(e))); return p
        def isi(p, k): p.fill('#kodeKunci', k); p.click('.gerbang form .tbl'); p.wait_for_function("!document.querySelector('.gerbang')||!/Memeriksa|^$/.test(document.querySelector('.gerbang .pesan').textContent)", timeout=60000)
        hp = konteks(390, 780, has_touch=True, is_mobile=True, device_scale_factor=2); hp.goto(U); hp.wait_for_selector('.daftar-bab'); hp.screenshot(path=OUT + '/hp-novel.png', full_page=True)
        assert hp.locator('.daftar-bab [data-kunci]').count() == N - 3 and 'mangkuk' not in hp.inner_text('body'); hp.locator('.kartu-kunci .tk-tombol').click(); hp.wait_for_selector('.gerbang'); hp.wait_for_timeout(300); hp.screenshot(path=OUT + '/hp-panel.png')
        assert hp.get_attribute('[data-ke-trakteer]', 'href') == 'https://trakteer.id/littlefindsbylia/showcase/uji-abc'
        isi(hp, 'abc'); assert 'belum lengkap' in hp.inner_text('.pesan'); isi(hp, 'UJI-2222-3333'); assert 'tidak cocok' in hp.inner_text('.pesan'); hp.screenshot(path=OUT + '/hp-salah.png')
        isi(hp, ' ' + kode.lower().replace('-', ' ')); hp.wait_for_selector('.baca:not([hidden])'); hp.wait_for_timeout(900); assert 'Bab 4' in hp.inner_text('.bilah .judul'); hp.screenshot(path=OUT + '/hp-baca.png'); print('kode salah ditolak, kode benar membuka bab 4')
        hp.goto(U); hp.wait_for_selector('.daftar-bab'); assert hp.locator('.daftar-bab [data-kunci]').count() == 0 and hp.locator('.daftar-bab [data-buka]').count() == N and 'Sudah terbuka' in hp.inner_text('#app') and 'lynk' not in hp.inner_text('.aksi'); print('tetap terbuka setelah muat ulang')
        # ganti kode: pembeli lama tetap bisa, kode lama mati, kode baru jalan
        r = st.evaluate(baca, ['tamat', 'NVLaman.pasangKode(p)']); baru = r['kunci']['kode']; assert baru != kode; pasang(r); hp.goto(U); hp.wait_for_selector('.daftar-bab'); assert hp.locator('.daftar-bab [data-buka]').count() == N
        tb = konteks(1200, 800, has_touch=True); tb.goto(U + '#buka'); tb.wait_for_selector('.gerbang'); tb.wait_for_timeout(300); tb.screenshot(path=OUT + '/tablet-panel.png'); isi(tb, kode); assert 'tidak cocok' in tb.inner_text('.pesan'); isi(tb, baru); tb.wait_for_selector('.baca:not([hidden])'); tb.wait_for_timeout(900); tb.screenshot(path=OUT + '/tablet-baca.png'); print('ganti kode ok, tautan #buka ok')
        # dari halaman terakhir bab gratis, dua cara membaca
        for mode in ('balik', 'gulir'):
            q = konteks(390, 780); q.goto(U); q.evaluate("m=>localStorage.setItem('byLia:baca',JSON.stringify({mode:m,suara:false}))", mode); q.reload(); q.wait_for_selector('.daftar-bab'); q.click('.aksi [data-buka]'); q.wait_for_selector('.baca:not([hidden])'); q.wait_for_timeout(1200)
            if mode == 'gulir': q.evaluate("document.querySelector('.gulir').scrollTop=1e7")
            else:
                for _ in range(200):
                    if q.locator('.dasar [data-kunci]').count(): break
                    q.keyboard.press('ArrowRight'); q.wait_for_timeout(620)
            q.wait_for_timeout(300); q.screenshot(path=OUT + f'/akhir-{mode}.png'); q.locator('.dasar [data-kunci],.gulir [data-kunci]').first.click(); q.wait_for_selector('.gerbang'); isi(q, baru); q.wait_for_function("!document.querySelector('.gerbang')"); q.wait_for_timeout(600); assert 'Bab 4' in q.inner_text('.bilah .judul'), q.inner_text('.bilah .judul')
        print('buka dari dalam buku ok (balik dan gulir)')
        # segera: sebagian bab, lalu bertambah; pembeli lama otomatis dapat
        r = st.evaluate(baca, ['segera', 'p.bab[5].status="draf"']); B = json.loads(r['o'][f'novel/{slug}/buku.json']); assert B['bab'] == [] and B['kunci']['dari'] == 1 and B['kunci']['sampai'] == 5 and 'Penanda' not in ''.join(v for v in r['o'].values() if v); pasang(r)
        s = konteks(390, 780); s.goto(U); s.wait_for_selector('.kartu-kunci .tk-tombol'); assert 'Kabari saya saat rilis' in s.inner_text('.aksi'); s.screenshot(path=OUT + '/segera-hp.png', full_page=True); s.locator('.kartu-kunci .tk-tombol').click(); s.wait_for_timeout(300); s.screenshot(path=OUT + '/segera-panel.png'); isi(s, baru); s.wait_for_selector('.baca:not([hidden])'); s.goto(U); s.wait_for_selector('.daftar-bab'); assert s.locator('.daftar-bab [data-buka]').count() == 5; s.screenshot(path=OUT + '/segera-terbuka.png', full_page=True)
        r = st.evaluate(baca, ['segera', 'p.bab[5].status="terkunci"']); pasang(r); s.goto(U); s.wait_for_selector('.daftar-bab'); assert s.locator('.daftar-bab [data-buka]').count() == N; print('segera ok, bab susulan terbuka sendiri')
        # rak
        for w, n in ((390, 'rak-hp'), (1200, 'rak-tablet')): k = konteks(w, 800); k.goto('http://localhost:8767/novel/'); k.wait_for_selector('.papan'); k.wait_for_timeout(400); k.screenshot(path=OUT + f'/{n}.png', full_page=True); assert k.locator('.duluan').count() >= 1 and k.locator('#traktir .tk-kucing').count() == 1 and 'mangkuk' not in k.inner_text('body')
        # tamat dengan bab bolong ditolak; aktif dimatikan = kembali seperti dulu
        assert 'padahal statusnya Tamat' in st.evaluate("""async()=>{const p=(await NVStore.semuaProyek())[0];p.bab[6].status='draf';try{await NVLaman.berkas(p,Object.assign({},p.laman,{status:'tamat'}),{novel:[]});return ''}catch(e){return e.message}}""")
        r = st.evaluate(baca, ['tamat', 'p.laman.kunci.aktif=false']); assert not any('terkunci' in k for k in r['o']); pasang(r); s.goto(U); s.wait_for_selector('.daftar-bab'); assert s.locator('[data-kunci]').count() == 0
        # novel yang sudah tayang sekarang
        for d in rak['novel']: k = konteks(390, 780); k.goto(f"http://localhost:8767/novel/{d['slug']}/"); k.wait_for_timeout(500); assert (k.locator('.kartu-kunci').count() == 1) == bool(d.get('buka')) and d['judul'] in k.inner_text('h1'), d['slug']
        assert not galat, galat; print('semua uji kunci lulus')
finally: [x.terminate() for x in srv]
