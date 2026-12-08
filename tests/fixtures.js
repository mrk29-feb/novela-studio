'use strict';
// ---------------- data contoh ----------------
const setelan = { judul_kerja: 'Uji', genre_utama: 'drama_keluarga', genre_sekunder: '', bobot_sekunder: 0.3, tingkat_dramatisasi: 3, pov: 'orang_ketiga_terbatas', target_bab: 12, kata_per_bab: 1000, bahasa: 'id', latar: '', pembaca_sasaran: 'perempuan pekerja 25-40 tahun', pembanding: ['Judul A', 'Judul B'], catatan_tren: '', arahan: '' };
const konsep = {
  judul: 'Tabungan Terakhir Ibu', judul_alternatif: ['Rumah di Ujung Gang', 'Utang yang Diam'],
  logline: 'Seorang pegawai bank yang menanggung ibu dan adiknya menemukan bahwa rumah keluarga sudah digadaikan diam-diam oleh kakaknya dan harus memilih antara melapor atau melunasi sendiri.',
  janji_pembaca: 'Cerita keluarga yang membuat pembaca haru sekaligus geram, lalu lega di akhir.',
  emosi_dijanjikan: ['haru', 'marah', 'lega'], trope_dipakai: ['utang_tersembunyi', 'generasi_sandwich'],
  tema: 'tanggung jawab dan batas pengorbanan', simpul_uang: 'Sertifikat rumah dijadikan jaminan pinjaman lima puluh juta rupiah dengan bunga yang terus membengkak setiap bulan.',
  nama_tempat: ['Kota Larasmaya', 'Gang Seruni'],
  latar: { tempat: 'Kota Larasmaya', waktu: 'masa kini', deskripsi: 'Sebuah rumah tua di gang sempit dekat pasar, dihuni tiga generasi keluarga yang saling bergantung.' },
  hook_pembuka: 'Surat peringatan dari koperasi datang atas nama ibu yang tidak pernah berutang.',
  titik_tengah: 'Rina tahu kakaknya memalsukan tanda tangan ibu untuk menggadaikan sertifikat rumah.',
  twist: 'Uang pinjaman ternyata dipakai kakaknya untuk menebus utang ayah yang sudah meninggal.',
  akhir: 'Keluarga menjual sebagian tanah, melunasi utang bersama, dan belajar terbuka soal uang.',
  punchline_akhir: 'Rumah bukan sertifikat, tetapi orang yang mau pulang.',
  tingkat_dramatisasi: 3,
  profesi_protagonis: 'pegawai bank', mekanisme_uang: 'sertifikat_digadai', jenis_latar: 'gang padat di kota besar', jenis_teka_teki: '',
  tokoh: [
    { id: 'rina', nama: 'Rina Kartika', sapaan: ['Rin'], peran: 'protagonis', usia: 32, keinginan: 'menjaga rumah keluarga tetap aman', kebutuhan: 'berhenti menanggung semuanya sendirian', luka: 'merasa selalu dianggap anak yang kuat', rahasia: 'diam-diam melamar kerja di kota lain', penanda_suara: ['bicara singkat dan rapi', 'suka menghitung dengan suara pelan'], deskripsi_fisik: 'rambut diikat, kacamata tipis, seragam kantor' },
    { id: 'bagas', nama: 'Bagas Pratama', sapaan: ['Mas Bagas'], peran: 'antagonis', usia: 38, keinginan: 'menutup utang lama tanpa ketahuan', kebutuhan: 'mengakui kesalahan kepada keluarganya', luka: 'selalu dibandingkan dengan almarhum ayah', rahasia: 'menebus utang ayah', penanda_suara: ['bercanda saat terdesak', 'memanggil semua orang Bos'], deskripsi_fisik: 'badan besar, jaket ojek pudar' },
    { id: 'sumi', nama: 'Sumiati', sapaan: ['Ibu'], peran: 'pendukung', usia: 63, keinginan: 'melihat anak-anaknya akur kembali', kebutuhan: 'jujur tentang masa lalu suaminya', luka: 'ditinggal suami dengan utang', rahasia: 'tahu soal utang suaminya', penanda_suara: ['menjawab dengan pertanyaan', 'menyebut harga dengan teliti'], deskripsi_fisik: 'kerudung cokelat, tangan kasar' }
  ]
};
const N = 12;
const beatUrut = ['luka_awal', 'pemicu', 'tekanan_naik', 'tekanan_naik', 'tekanan_naik', 'titik_tengah', 'titik_tengah', 'kejatuhan', 'kejatuhan', 'keputusan', 'keputusan', 'resolusi'];
const ints = [5, 6, 6, 7, 5, 7, 8, 6, 9, 8, 10, 7];
const ch = ['pengungkapan', 'ancaman_finansial', 'kedatangan', 'keputusan_menggantung', 'kalimat_kunci', 'pengungkapan', 'ancaman_finansial', 'kedatangan', 'kalimat_kunci', 'pengungkapan', 'keputusan_menggantung', 'penutup'];
const kerangka = { jumlah_bab: N, bab: Array.from({ length: N }, (_, i) => ({
  no: i + 1, judul: 'Judul Bab ' + (i + 1), beat: beatUrut[i],
  rencana: 'Rina menghadapi babak baru masalah utang keluarga, menghitung ulang tabungan, berbicara dengan ibu dan kakaknya, lalu menemukan satu fakta kecil yang menggeser cara pandangnya terhadap rumah dan orang-orang di dalamnya.',
  pergeseran_nilai: { dari: 'tenang', ke: 'cemas' }, intensitas: ints[i], emosi_utama: 'haru',
  tokoh_hadir: i % 4 === 3 ? ['rina', 'sumi'] : ['rina', 'bagas', 'sumi'], pov: 'rina',
  setup_baru: i === 0 ? [{ id: 'S1', deskripsi: 'map cokelat di lemari ibu' }] : i === 1 ? [{ id: 'S2', deskripsi: 'kuitansi koperasi bertanggal lama' }] : i === 2 ? [{ id: 'S3', deskripsi: 'kunci motor milik almarhum ayah' }] : [],
  bayaran: i === 6 ? ['S1'] : i === 9 ? ['S2'] : i === 10 ? ['S3'] : [],
  simpul_uang: i % 2 === 0, adegan: ['Rina menemukan petunjuk baru di rumah', 'Rina berbicara dengan keluarganya tentang utang'], cliffhanger: ch[i],
  pertanyaan_dibuka: i === 0 ? [{ id: 'Q1', teks: 'Siapa yang menyimpan map cokelat itu' }, { id: 'Q2', teks: 'Kenapa ibu menyembunyikan kuitansi' }] : [{ id: 'Q' + (i + 2), teks: 'Pertanyaan baru tentang rahasia keluarga nomor ' + (i + 2) }],
  pertanyaan_dijawab: i >= 3 && i < N - 1 ? ['Q' + (i - 1)] : i === N - 1 ? ['Q1', 'Q' + (i - 1)] : [],
  teaser_lanjut: i < N - 1 ? 'Apa yang akan Rina temukan di laci itu besok pagi?' : ''
})) };

// Generator prosa sintetis bervariasi (untuk menguji jalur LULUS mesin)
function prosa(kataTarget, seed) {
  let s = seed || 7; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const kosa = ('meja kursi piring gelas lemari pintu jendela lantai atap dinding sendok garpu panci wajan kompor kulkas rak lampu kipas tikar bantal selimut sepatu sandal tas dompet koin lembar nota kuitansi struk buku pensil kertas map amplop surat stempel tinta pagar halaman kebun pohon daun ranting batu jalan gang pasar warung toko kios motor sepeda angkot halte terminal sungai jembatan hujan angin awan senja petang malam fajar siang kabar cerita rencana janji hitungan cicilan tagihan bunga denda tabungan gaji upah modal untung rugi harga ongkos biaya sewa listrik air gas pulsa beras gula minyak telur garam kopi teh roti nasi sayur ikan ayam tempe tahu sambal kerupuk').split(' ');
  const kerja = 'menatap mengambil meletakkan membuka menutup menghitung menulis membaca memegang melipat menyimpan mencari menemukan menunggu mendengar menimbang memilih menggeser merapikan menyusun'.split(' ');
  const sifat = 'tua baru kusam rapi kecil besar tipis tebal hangat dingin basah kering ringan berat murah mahal lusuh bersih'.split(' ');
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const nama = ['Rina', 'Bagas', 'Ibu'];
  const out = []; let n = 0; let par = []; let kal = 0; let adeganKe = 0;
  while (n < kataTarget) {
    const panjang = rnd() < 0.3 ? 3 + Math.floor(rnd() * 3) : 6 + Math.floor(rnd() * 16);
    const w = [pick(nama), pick(kerja)]; while (w.length < panjang) w.push(rnd() < 0.3 ? pick(sifat) : pick(kosa));
    let k = w.join(' ') + '.';
    if (rnd() < 0.45) k = '"' + w.slice(2).join(' ').replace(/^./, (c) => c.toUpperCase()) + '," kata ' + pick(nama) + ' ' + pick(sifat) + '.';
    par.push(k); n += panjang + 1; kal++;
    if (par.length >= 2 + Math.floor(rnd() * 3)) { out.push(par.join(' ')); par = []; }
    if (adeganKe < 1 && n > kataTarget / 2) { if (par.length) { out.push(par.join(' ')); par = []; } out.push('* * *'); adeganKe++; }
  }
  if (par.length) out.push(par.join(' '));
  out.push('Rina menyimpan kuitansi itu di dalam dompet.');
  return out.join('\n\n');
}
const ringkasanBab = (no, naskah, extra) => Object.assign({
  ringkasan: 'Rina menemukan petunjuk baru tentang utang keluarga dan mulai mencurigai kakaknya. Ibu menghindar ketika ditanya, sementara Bagas datang membawa kabar yang membuat suasana rumah semakin tegang dan penuh pertanyaan tentang masa lalu keluarga mereka yang selama ini tidak pernah dibicarakan di meja makan.',
  peristiwa_kunci: ['Rina menemukan kuitansi', 'Bagas datang'], pengetahuan_baru: [{ tokoh: 'rina', fakta: 'ada kuitansi koperasi lama' }],
  kondisi_emosi: { rina: 'cemas', sumi: 'gelisah' }, fakta_baru: ['pinjaman lima puluh juta'],
  setup_ditanam: (kerangka.bab[no - 1].setup_baru || []).map((s) => s.id), bayaran_dilunasi: kerangka.bab[no - 1].bayaran,
  jenis_cliffhanger: kerangka.bab[no - 1].cliffhanger, kalimat_penutup: 'Rina menyimpan kuitansi itu di dalam dompet.'
}, extra || {});
const jawabanBab = (no, naskah, ringk) => `===BAB ${no}===\n===NASKAH===\n${naskah}\n===RINGKASAN===\n${JSON.stringify(ringk)}\n===SELESAI===`;


module.exports = { setelan, konsep, kerangka, prosa, ringkasanBab, jawabanBab, N };
