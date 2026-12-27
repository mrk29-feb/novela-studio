"""Uji Ekspor ke laman byLia dengan GitHub tiruan (python3 tests/laman_smoke.py [folder_hasil])"""
import base64, json, os, subprocess, sys, time, zipfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/laman_out'; os.makedirs(OUT, exist_ok=True)
P = json.loads(subprocess.check_output(['node', '-e', '''
const F=require('./tests/fixtures.js'),K=require('./js/packs.js'),NV=require('./js/core.js');const p=NV.buatProyek(F.setelan,K).proyek;
p.konsep.final=F.konsep;p.konsep.status='terkunci';p.kerangka.final=F.kerangka;p.kerangka.status='terkunci';NV.pastikanBab(p);
for(let n=1;n<=F.N;n++){const t=F.prosa(960,11+n*7).replace(/^/,'Penanda'+n+' ');p.bab[n-1].final={naskah:t,ringkasan:F.ringkasanBab(n,t)};p.bab[n-1].status='terkunci';}
p.blurb.final={tagline:'Rumah itu menyimpan utang',blurb_pendek:'Pendek saja.',blurb_panjang:'Rina menanggung ibu dan rumah tua keluarganya.\\n\\nLalu surat koperasi datang.',sinopsis:'RAHASIAAKHIR seluruh alur sampai tamat',kata_kunci:['a']};p.blurb.status='terkunci';
p.rilis=Object.assign(p.rilis||{},{gratis:3,mulai:'2026-12-28',pola:'3',terbit:{1:true,2:true,3:true,4:true},jadwal_teks:{4:'Sen, 28 Des 2026',5:'Rab, 30 Des 2026'},tautan_lengkap:'https://lynk.id/kap29/uji',url_karyakarsa:'https://karyakarsa.com/bylia/series/uji'});
console.log(JSON.stringify(p));'''], cwd=ROOT))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8766', '--directory', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
RAK = {'versi': 1, 'novel': [{'slug': 'novel-lain', 'judul': 'Novel Lain', 'status': 'ongoing'}]}; blob = {'d': base64.b64encode(json.dumps(RAK).encode()).decode()}; pohon = []; galat = []
def gh(r):
    u, m = r.request.url, r.request.method; j = json.loads(r.request.post_data) if r.request.post_data else {}
    assert r.request.headers.get('authorization') == 'Bearer github_pat_uji'
    if u.endswith('/git/ref/heads/main'): o = {'object': {'sha': 'h0'}}
    elif '/git/commits/' in u: o = {'tree': {'sha': 't0'}}
    elif '/git/trees/' in u: o = {'tree': [{'path': 'novel/daftar.json', 'type': 'blob', 'sha': 'd'}, {'path': 'index.html', 'type': 'blob', 'sha': 'x'}] + [{'path': x['path'], 'type': 'blob', 'sha': 'y'} for x in pohon if x['path'] != 'novel/daftar.json']}
    elif '/git/blobs/' in u: o = {'content': blob['d']}
    elif u.endswith('/git/blobs'): k = 'b%d' % len(blob); blob[k] = j['content']; o = {'sha': k}
    elif u.endswith('/git/trees'): pohon[:] = j['tree']; o = {'sha': 't1'}
    elif u.endswith('/git/commits'): o = {'sha': 'c1'}
    else: assert m == 'PATCH' and j['force'] is False; o = {}
    r.fulfill(status=200, content_type='application/json', body=json.dumps(o))
isi = lambda n: base64.b64decode(blob[next(x['sha'] for x in pohon if x['path'].endswith(n))])
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'] if os.environ.get('CHROME') else []); pg = b.new_page(viewport={'width': 1280, 'height': 900}, accept_downloads=True); pg.on('pageerror', lambda e: galat.append(str(e))); tolak = []; pg.on('dialog', lambda d: d.dismiss() if tolak and tolak.pop() else d.accept())
        pg.route('**/fonts.g*/**', lambda r: r.abort()); pg.route('**/js/kunci.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body='window.NV_GERBANG=Promise.resolve(true);'))
        pg.route('https://api.github.com/**', gh); pg.route('https://raw.githubusercontent.com/**', lambda r: r.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, content_type='application/json', body=json.dumps(RAK)))
        pg.goto('http://localhost:8766/index.html'); pg.wait_for_selector('#np-judul'); pg.evaluate('p => NVStore.simpanProyek(p)', P); pg.reload(); pg.wait_for_selector('#np-judul')
        def buka():
            if pg.locator('[data-aksi=buka]').count() == 0: pg.locator('[data-aksi=nav]').first.click()
            pg.locator('[data-aksi=buka]').first.click(); pg.click('[data-aksi=tab][data-t=ekspor]'); pg.wait_for_selector('#panel-laman')
        buka(); assert pg.locator('[data-aksi=lamanKirim]').is_disabled(); assert pg.input_value('#lm-status') == 'ongoing' and pg.input_value('#lm-lynk') == 'https://lynk.id/kap29/uji'
        pg.fill('#lm-token', 'github_pat_uji'); pg.click('[data-aksi=lamanToken]'); pg.wait_for_selector('[data-aksi=lamanKirim]:not([disabled])'); pg.locator('#panel-laman').screenshot(path=OUT + '/panel.png')
        def kirim(status, **k):
            pohon.clear(); pg.select_option('#lm-status', status); pg.wait_for_timeout(500)
            for a, v in k.items(): pg.check('#' + a.replace('_', '-')) if v is True else pg.fill('#' + a.replace('_', '-'), v)
            pg.click('[data-aksi=lamanKirim]'); pg.wait_for_function("document.querySelector('.toast,#toast')?.textContent.length>0"); pg.wait_for_timeout(1500)
        tolak.append(1); kirim('ongoing'); assert not pohon and pg.input_value('#lk-cara') == 'traktir'; print('traktir pertama kali menunggu persetujuan')
        kirim('ongoing', lm_laraya=True); B = json.loads(isi('buku.json')); D = json.loads(isi('daftar.json')); T = json.dumps(B) + json.dumps(D) + isi('index.html').decode()
        assert [bool(x.get('isi')) for x in B['bab'][:5]] == [True] * 3 + [False] * 2 and 'Penanda3' in T and 'Penanda4' not in T and 'RAHASIAAKHIR' not in T
        assert B['bab'][3]['tanggal'] == 'Di KaryaKarsa' and B['bab'][4]['tanggal'].startswith('Terbit '), B['bab'][3:5]
        assert [n['slug'] for n in D['novel']][1] == 'novel-lain' and D['novel'][0]['penerbit']['nama'] == 'LARAYA'; slug = D['novel'][0]['slug']
        for x in pohon: f = os.path.join(OUT, x['path']); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(base64.b64decode(blob[x['sha']]))
        print('ongoing ok:', slug, [x['path'] for x in pohon])
        kirim('segera', lm_estimasi='Februari 2027'); B = json.loads(isi('buku.json')); assert B['bab'] == [] and 'Penanda' not in json.dumps(B) and B['estimasi'] == 'Februari 2027'; print('segera ok')
        # coming soon tanpa batas: rak sudah berisi 9 judul segera, yang ke-10 tetap masuk; lalu pindah status tanpa sisa ganda
        lama = blob['d']; blob['d'] = base64.b64encode(json.dumps({'versi': 1, 'novel': [{'slug': 'gratisan', 'judul': 'Novel Gratisan', 'status': 'gratis'}] + [{'slug': f's{i}', 'judul': f'S{i}', 'status': 'segera'} for i in range(9)]}).encode()).decode()
        kirim('segera', lm_estimasi=''); D = json.loads(isi('daftar.json')); H = isi('index.html').decode(); assert sum(n['status'] == 'segera' for n in D['novel']) == 10, 'coming soon tidak boleh dibatasi'
        assert 'Ikuti Instagram untuk kabar rilis' in H and 'Sambil menunggu, baca yang gratis' in H and 'href="../gratisan/"' in H and 'novel.css?v=' in H and 'pembaca.js?v=' in H
        for st in ('ongoing', 'tamat'):
            blob['d'] = blob[next(x['sha'] for x in pohon if x['path'] == 'novel/daftar.json')]; kirim(st); D = json.loads(isi('daftar.json')); punya = [n for n in D['novel'] if n['slug'] == slug]
            assert len(punya) == 1 and punya[0]['status'] == st and punya[0]['estimasi'] == '' and len(D['novel']) == 11 and 'Sambil menunggu' not in isi('index.html').decode()
        blob['d'] = lama; print('segera tanpa batas dan pindah status ok')
        n = len(pohon); kirim('gratis'); assert not pohon, 'gratis harus ditolak tanpa persetujuan'; kirim('gratis', lm_yakin=True); assert all(x.get('isi') for x in json.loads(isi('buku.json'))['bab']); print('gratis ok (hanya setelah dicentang)')
        with pg.expect_download() as d: pg.select_option('#lm-status', 'tamat'); pg.wait_for_timeout(500); pg.click('[data-aksi=lamanZip]')
        z = zipfile.ZipFile(d.value.path()); assert 'novel/daftar.json' in z.namelist() and 'Penanda4' not in z.read(f'novel/{slug}/buku.json').decode(); print('zip ok:', z.namelist())
        assert 'melempar' == pg.evaluate("""async()=>{const p=(await NVStore.semuaProyek())[0];p.blurb.final.blurb_panjang=NV.kalimat(p.bab[7].final.naskah).slice(0,8).join(' ');try{NVLaman.data(p,{status:'tamat'});return 'lolos'}catch(e){return /Pengaman/.test(e.message)?'melempar':e.message}}"""); print('pengaman kebocoran ok')
        cad = pg.evaluate('JSON.stringify(NVStore)+JSON.stringify(0)') ; pg.reload(); pg.wait_for_selector('#np-judul'); buka(); blob['d'] = base64.b64encode(json.dumps({'novel': [{'slug': slug}, {'slug': 'novel-lain'}]}).encode()).decode()
        pohon[:] = [{'path': f'novel/{slug}/buku.json'}]; pg.click('[data-aksi=lamanTurun]'); pg.wait_for_timeout(1500); assert any(x['sha'] is None and slug in x['path'] for x in pohon) and [n['slug'] for n in json.loads(isi('daftar.json'))['novel']] == ['novel-lain']; print('turunkan ok')
        assert not galat, galat; print('semua uji laman lulus')
finally: srv.terminate()
