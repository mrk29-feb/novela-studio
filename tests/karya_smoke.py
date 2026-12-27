"""Uji halaman Karya Lain di PDF untuk 1-13 judul (CHROME=... python3 tests/karya_smoke.py [folder]). Butuh pymupdf."""
import base64, json, os, re, subprocess, sys, time
import pymupdf
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/karya'; os.makedirs(OUT, exist_ok=True)
P = json.loads(subprocess.check_output(['node', '-e', '''const F=require('./tests/fixtures.js'),K=require('./js/packs.js'),NV=require('./js/core.js');const p=NV.buatProyek(F.setelan,K).proyek;p.konsep.final=F.konsep;p.konsep.status='terkunci';p.kerangka.final=F.kerangka;p.kerangka.status='terkunci';NV.pastikanBab(p);for(let n=1;n<=F.N;n++){const t=F.prosa(500,11+n*7);p.bab[n-1].final={naskah:t,ringkasan:F.ringkasanBab(n,t)};p.bab[n-1].status='terkunci';}p.blurb.final={tagline:'Uji',blurb_pendek:'Pendek.',blurb_panjang:'Panjang.',sinopsis:'x',kata_kunci:['a']};p.blurb.status='terkunci';console.log(JSON.stringify(p));'''], cwd=ROOT))
J = [('Jadwal Jaga Sore', 'Lima tahun berpisah, lalu dipertemukan lagi di satu jadwal jaga sore.'), ('Pacar Pinjaman di Musim Kondangan', 'Empat pesta keluarga, lima aturan ketat, dan satu hati yang melanggar.'), ('Menghitung Pulang di Kotabaru', 'Menghitung selisih kas, menata ulang rasa percaya.'), ('Surat Hujan di Toko Pijar', 'Ketika kotak surat ajaib lebih jujur daripada dua hati yang gengsi.')]
KARYA = [{'judul': J[i % 4][0] + (f' {i}' if i > 3 else ''), 'tagline': J[i % 4][1] if i != 6 else J[3][1] * 3} for i in range(13)]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8768', '--directory', ROOT], stdout=-3, stderr=-3); time.sleep(.8)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox']); g = b.new_page(); g.route(re.compile(r'https://.*'), lambda r: r.abort()); g.route('**/js/kunci.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body='window.NV_GERBANG=Promise.resolve(true);')); g.goto('http://localhost:8768/index.html'); g.wait_for_selector('#np-judul')
        for n in (1, 2, 3, 4, 5, 6, 7, 13):
            d = base64.b64decode(g.evaluate("async([p,k])=>{const b=await NVEkspor.pdf(p,{karya_lain:k,rentang:[1,1],tahun:2026});return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)})}", [P, KARYA[:n]])); f = f'{OUT}/k{n}.pdf'; open(f, 'wb').write(d); D = pymupdf.open(f)
            a = next(i for i in range(len(D) - 1, 0, -1) if 'Karya Lain' in D[i].get_text() and len(D[i].get_images())); z = next(i for i in range(a, len(D)) if 'Temukan karya' in D[i].get_text()); datar = [' '.join(D[i].get_text().split()) for i in range(a, z + 1)]
            assert z - a + 1 == -(-n // 6), (n, a, z)
            for x in KARYA[:n]: assert sum(x['judul'] in t and x['tagline'] in t for t in datar) >= 1 or n > 4 and any(all(w in t for w in x['judul'].split()) and all(w in t for w in x['tagline'].split()) for t in datar), (n, x['judul'])
            assert sum(len(D[i].get_image_info()) for i in range(a, z + 1)) == n
            for i in range(a, z + 1):
                assert all(q['bbox'][3] < 545 for q in D[i].get_image_info()); D[i].get_pixmap(dpi=70).save(f'{OUT}/k{n}-{i - a}.png')
            print(n, 'judul ok,', z - a + 1, 'halaman')
    print('semua uji karya lain lulus')
finally: srv.terminate()
