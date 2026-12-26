// Cangkang aplikasi: router hash, status global, dan perangkaian modul.
import { muatLevel } from './data.mjs';
import { bukaProgres, simpananLokal, langkahWajib, migrasiWajibBaru } from './progres.mjs';
import { ujianBerikut, nomorHari, selisihHari, runtun } from './peta.mjs';
import { buatSuara } from './suara.mjs';
import { bolehGerak } from './gerak.mjs';
import { sapu } from './ungkap.mjs';
import { renderPeta } from './layar-peta.mjs';
import { bukaLembar, isiPanel } from './lembar-hari.mjs';
import { mulaiAlur } from './layar-alur.mjs';
import { bukaSalah } from './sesi.mjs';
import { bukaLapor } from './lapor.mjs';
import { bukaSinkron } from './sinkron.mjs';
import { renderBelajar, renderLatihan, renderProfil } from './layar-lain.mjs';
import { renderPustaka } from './pustaka.mjs';
import { renderKana, idSelesai } from './layar-kana.mjs';
import { paketKana } from './kana.mjs';
import { mulaiTulis } from './layar-tulis.mjs';
import { renderKanji, bukaRincian } from './layar-kanji.mjs';
import { tinjau } from './pencapaian.mjs';
import { selesaiPelajaran } from './kana.mjs';
import { buatIcs, parseJam } from './pengingat.mjs';
import { mulaiUjian } from './layar-ujian.mjs';
import { hariMulaiKanji, buatPaket } from './soal.mjs';
import { susunUjian, dialogUjian, DIALOG_UJIAN } from './ujian.mjs';
import { uraiKata } from './soal.mjs';
import { kataDipelajari } from './sesi.mjs';
import { simpanKata, hapusKata, tersimpan, catatLatihan, daftarKamus, tempoKamus, kartuKamus, gabungKamus } from './kamus.mjs';
import { renderStrategi } from './strategi.mjs';
import { mulaiPenempatan, muatBahan } from './penempatan.mjs';
import { perluKenalan, adaLangkah, mulaiKenalan } from './kenalan.mjs';
import { catatUjian, ringkasRiwayat } from './riwayat.mjs';
import { bolehSibuk, kataSibuk, sibukHariIni, sisaSibuk, SOAL_SIBUK } from './sibuk.mjs';
import { catatSibuk, catatAktif, catatJawab, catatKataSalah, catatBeres, gabungRekap, ringkasRekap, htmlRekap } from './rekap.mjs';
import { kunciKata, soalPaham, ulangDokkai, ulangChoukai } from './paham-ulang.mjs';
import { paketDengar, paketDialog } from './dengar.mjs';
import { bisaUcap } from './ucap.mjs';
import { bukaKunciSuara, pilihPercakapan } from './suara-mp3.mjs';
import { renderBicara, mulaiBicara } from './layar-bicara.mjs';
import { siapkanKartu } from './bicara-app.mjs';
import { kanjiPerHari, rincianKanji, daftarTulis } from './kanji.mjs';
import * as Terbang from './terbang.mjs';
import { bukaTerbang, stripTerbang, htmlPaspor } from './layar-terbang.mjs';
import { hadiahKota, gabungGame, kunciGame, pangkatDari, satukanGame, rapikan, PANGKAT } from './karier.mjs';
import { catatStat, gabungStat, ringkasStat } from './statistik.mjs';
import { paketKalimat } from './kalimat.mjs';
import { mulaiKalimat } from './layar-kalimat.mjs';
import { wajibHari, semuaLangkah, tglIndah } from './layar-peta.mjs';

const app = document.getElementById('app');
const baca = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const tulis = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* abaikan */ } };
const pengguna = baca('n3_username');
// Aturan sama dengan n3-auth.js (levelN3/kunciN3), dihitung sendiri supaya app tetap
// memakai kunci yang sama walau n3-auth.js gagal dimuat (CDN mati, offline).
const dariAlamat = /[?&]lv=(N[345])/i.exec(location.search);
const level = String(window.N3_LEVEL || (dariAlamat && dariAlamat[1]) || baca('n3_level') || 'N3').toUpperCase();
if (dariAlamat) tulis('n3_level', level);
const kunci = (n) => n + ':' + (pengguna || '-') + ':' + level;
satukanGame({ baca, tulis, hapus: (k) => { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }, pengguna });   // sebelum sinkron, supaya ikut terkirim

const teks = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hariEfektifTeks = () => (window.N3Unlock ? window.N3Unlock.hariEfektif() : teks(new Date(Date.now() - 5 * 3600 * 1000)));

const KUNCI_SUARA = kunci('app_suara'), KUNCI_GERAK = kunci('app_kurangi_gerak');
const suaraAktif = () => baca(KUNCI_SUARA) !== '0';
const kurangiGerak = () => baca(KUNCI_GERAK) === '1';
const sistemKurangi = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const suara = buatSuara({
  aktif: suaraAktif,
  buatKonteks: () => { const A = window.AudioContext || window.webkitAudioContext; return A ? new A() : null; },
});
const terapkanGerak = () => document.body.classList.toggle('diam', !bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }));
terapkanGerak();
document.addEventListener('pointerdown', () => suara.bukaKunci(), { once: true });

// Tanggal mulai khusus Peta v2: progres lama direset, jadi hitungan hari dimulai sendiri.
let mulai = baca(kunci('app_mulai_v2'));
if (!mulai) { mulai = hariEfektifTeks(); tulis(kunci('app_mulai_v2'), mulai); }
const progres = bukaProgres(simpananLokal(kunci('app_progres_v2')));

let data = null;
let hariDipilih = null, tabPustaka = null;                 // tab Pustaka yang dibuka lagi setelah latihan
const hariSrs = () => Math.floor((Date.now() - 5 * 3600 * 1000) / 86400000);   // ganti hari jam 05:00, sama seperti peta
const salah = bukaSalah(simpananLokal(kunci('app_salah_v2')), { ...simpananLokal(kunci('app_srs_v2')), hariIni: hariSrs });
const ubahRekap = (f, ...isi) => tulis(kunci('app_rekap_v1'), JSON.stringify(f(bacaJson(kunci('app_rekap_v1'), {}), hariEfektifTeks(), ...isi)));
{ const asli = salah.tambah; salah.tambah = (k) => { if (kunciKata(k)) ubahRekap(catatKataSalah, k); return asli.call(salah, k); }; }   // rekap mingguan ikut mencatat kata yang salah
const progresKana = bukaProgres(simpananLokal(kunci('app_kana_v2')));   // kursus Kana (N5): pelajaran -> langkah
let kanaData = null, kanaSvg = null;

// Laporan soal: antri di perangkat, dikirim bila masuk akun.
const laporan = bukaLapor(simpananLokal(kunci('app_lapor_v1')), () => { const N = window.N3; return N && N.pengguna && N.klien ? N.klien() : null; });

// --- Sinkron ke akun (tabel progres_v2). Lokal tetap jadi sumber utama; gagal = jalan terus, coba lagi nanti.
let sink = null, statusSinkron = 'lokal';          // lokal | ok | gagal
const bacaJson = (k, awal) => { try { const v = JSON.parse(baca(k)); return v == null ? awal : v; } catch (e) { return awal; } };
/** Daftar jadwal ulang berisi kata dan juga soal bunpou/kanji dan pemahaman (lihat kunciKata); hitungan 'kata' hanya kata. */
const soalKata = (daftar) => daftar.filter(kunciKata);
/* Terbang ke Jepang: satu perjalanan untuk semua tingkat; waktu belajar di aplikasi menambah jaraknya. */
const KUNCI_TERBANG = 'app_terbang_v1:' + (pengguna || '-') + ':semua', bacaTerbang = () => Terbang.rapikanTerbang(bacaJson(KUNCI_TERBANG, null)), simpanTerbang = (s) => tulis(KUNCI_TERBANG, JSON.stringify(Terbang.rapikanTerbang(s)));
const pelacak = Terbang.buatPelacak(); let tabungan = 0;
const setorTerbang = () => { if (tabungan < 1) return; const d = Math.floor(tabungan), s = bacaTerbang(); tabungan -= d; if (s.rute && !s.manual) simpanTerbang(Terbang.tambahWaktu(s, d, { tgl: hariEfektifTeks(), kini: Date.now() })); };
for (const n of ['pointerdown', 'keydown']) document.addEventListener(n, () => pelacak.sentuh(Date.now()), { capture: true, passive: true });
setInterval(() => { tabungan += pelacak.detak(Date.now(), !document.hidden && !!app.querySelector('.alur')); if (tabungan >= 10) setorTerbang(); jamPelajaran(); }, 1000);
/** Sisa perjalanan di kepala layar pelajaran, supaya terlihat waktunya jalan. */
function jamPelajaran() { const atas = app.querySelector('.alur-atas'), s = atas && bacaTerbang(); if (!s || !s.rute) return; let el = atas.querySelector('.jam-terbang'); if (!el) { el = document.createElement('span'); el.className = 'jam-terbang'; atas.append(el); } const d = Math.max(0, Terbang.sisaJalan(s, Date.now()) - (s.manual ? 0 : tabungan)); el.textContent = d > 0 ? `✈ ${Terbang.teksJam(d)}` : '✈ Tiba!'; }
/** Kalimat di layar "Hari beres". */
const kabarTerbang = () => { setorTerbang(); const s = bacaTerbang(); if (!s.rute || s.hari.tgl !== hariEfektifTeks() || s.hari.detik < 60) return ''; return Terbang.sudahTiba(s) ? `Perjalananmu sampai di ${Terbang.cariKota(s.rute.ke).nama}! Buka dari Peta.` : `Hari ini kamu maju ${Terbang.teksLama(s.hari.detik)}. Sekarang ${Terbang.dekatMana(s)}.`; };
async function layarTerbang(tampil) {
  suara.bukaKunci(); bukaKunciSuara(); setorTerbang(); const h = Math.max(1, nomorHari(mulai, hariEfektifTeks()) - liburHari()), beres = h > data.jumlahHari || progres.hariBeres(h, wajibHari(data, h));
  const mau = await bukaTerbang(app, {
    baca: bacaTerbang, simpan: (s) => { simpanTerbang(s); dorongKeAkun(); }, tgl: hariEfektifTeks, nama: baca('n3_display') || pengguna, pelajaran: h > data.jumlahHari ? `Ulangan ${level}` : `${level} · Hari ${h}`, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), bunyi: (n) => suara.bunyi(n), tampil,
    kuis: async () => { const hari = Array.from({ length: data.jumlahHari }, (_, i) => i + 1).filter((n) => progres.selesaiLangkah(n).some((l) => /^sesi/.test(l))).slice(-3), bahan = hari.flatMap((n) => kataDipelajari(data, n, progres)); if (bahan.length < 5) return null; const r = await mulaiAlur(app, { latihan: { judul: 'Imigrasi', bahan, jumlah: 5 }, data, progres, jumlahHari: data.jumlahHari, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), salah }); return r ? r : false; },
    hadiah: (kota, koin) => { tulis(kunciGame(pengguna), JSON.stringify(hadiahKota(rapikan(bacaJson(kunciGame(pengguna), null)), kota, koin, Date.now()))); dorongKeAkun(); },
  }); render(); if (mau === 'belajar') { if (beres) location.hash = '#latihan'; else mulaiHari(h); }
}
const liburHari = () => Math.max(0, parseInt(baca(kunci('app_libur_v2')) || '0', 10) || 0);
const keadaanLokal = () => ({ mulai: baca(kunci('app_mulai_v2')), hari: bacaJson(kunci('app_progres_v2'), {}), salah: bacaJson(kunci('app_salah_v2'), []), cek: bacaJson(kunci('app_cek_v2'), []), kana: bacaJson(kunci('app_kana_v2'), {}), ujian: bacaJson(kunci('app_ujian_v2'), []), srs: bacaJson(kunci('app_srs_v2'), {}), kanjiTulis: bacaJson(kunci('app_kanji_v2'), []), stat: bacaJson(kunci('app_stat_v2'), {}), rekap: bacaJson(kunci('app_rekap_v1'), {}), kamus: bacaJson(kunci('app_kamus_v1'), {}), game: bacaJson(kunciGame(pengguna), null), terbang: bacaTerbang(), libur: liburHari() });
const simpanKeadaan = (st) => {
  if (st.mulai) { mulai = st.mulai; tulis(kunci('app_mulai_v2'), st.mulai); }
  tulis(kunci('app_progres_v2'), JSON.stringify(st.hari));
  tulis(kunci('app_salah_v2'), JSON.stringify(st.salah));
  tulis(kunci('app_cek_v2'), JSON.stringify(st.cek || []));
  if (st.kana) tulis(kunci('app_kana_v2'), JSON.stringify(st.kana));
  if (st.ujian) tulis(kunci('app_ujian_v2'), JSON.stringify(st.ujian));
  if (st.srs) tulis(kunci('app_srs_v2'), JSON.stringify(st.srs));
  if (st.kanjiTulis) tulis(kunci('app_kanji_v2'), JSON.stringify(st.kanjiTulis));
  if (st.libur > liburHari()) tulis(kunci('app_libur_v2'), String(st.libur));
  if (st.kamus) tulis(kunci('app_kamus_v1'), JSON.stringify(gabungKamus(bacaJson(kunci('app_kamus_v1'), {}), st.kamus)));
  if (st.rekap) tulis(kunci('app_rekap_v1'), JSON.stringify(gabungRekap(bacaJson(kunci('app_rekap_v1'), {}), st.rekap)));
  if (st.game) tulis(kunciGame(pengguna), JSON.stringify(gabungGame(bacaJson(kunciGame(pengguna), null), st.game)));   // game berjalan di halaman lain: jangan menimpa hasil shift terbaru
  if (st.terbang) simpanTerbang(Terbang.gabungTerbang(bacaTerbang(), st.terbang));
  if (st.stat) tulis(kunci('app_stat_v2'), JSON.stringify(gabungStat(bacaJson(kunci('app_stat_v2'), {}), st.stat)));
  migrasiWajib();   // hari lama dari perangkat lain ikut dianggap beres
};
const setStatus = (st) => { if (st !== statusSinkron) { statusSinkron = st; if ((location.hash || '') === '#profil') render(); } };
function dorongKeAkun() {
  if (!sink) return Promise.resolve();
  return sink.dorong().then(() => setStatus('ok'), (e) => { console.warn('[peta] sinkron gagal:', e); setStatus('gagal'); });
}
async function sinkronAkun() {
  const N = window.N3;
  if (!N || !N.tungguSiap) return;                  // n3-auth.js tidak termuat: mode lokal
  await N.tungguSiap(8000);
  const kl = N.klien && N.klien();
  if (!N.pengguna || !kl) return;
  laporan.kirim();
  sink = bukaSinkron({ klien: kl, userId: N.pengguna.id, level, baca: keadaanLokal, tulis: simpanKeadaan });
  try {
    const r = await sink.tarik();
    setStatus('ok');
    if (r.berubah) render();
  } catch (e) { console.warn('[peta] sinkron gagal:', e); setStatus('gagal'); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { setorTerbang(); dorongKeAkun(); } });
window.addEventListener('pagehide', dorongKeAkun);
const lebarDesktop = window.matchMedia('(min-width: 900px)');

const tandaiMenu = (a, ya) => { a.classList.toggle('aktif', ya); if (ya) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); };
const NAV = [['peta', 'Peta', '<path d="M12 21s-6-5.4-6-10a6 6 0 0112 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>'],
  ['pustaka', 'Pustaka', '<path d="M12 6.5C10 5 7.5 4.6 4 4.8v13c3.5-.2 6 .2 8 1.7 2-1.5 4.5-1.9 8-1.7v-13c-3.5-.2-6 .2-8 1.7z"/><path d="M12 6.5v13"/>'],
  ['latihan', 'Latihan', '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'],
  ['belajar', 'Belajar', '<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M7 10.5v5c0 1.4 2.2 2.8 5 2.8s5-1.4 5-2.8v-5"/>'],
  ['profil', 'Profil', '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5"/>']];

/** Kerangka halaman. Menu dipakai ulang saat pindah halaman supaya label yang melebar bisa beranimasi. */
function rangka(aktif) {
  const layar = app.querySelector(':scope > .layar'), nav = layar && layar.querySelector(':scope > .nav');
  if (nav) {
    for (const x of [...app.children]) if (x !== layar) x.remove();
    const isi = document.createElement('div'); isi.className = 'isi'; isi.id = 'isi';
    layar.querySelector(':scope > .isi').replaceWith(isi);
    nav.querySelectorAll('a').forEach((a) => tandaiMenu(a, a.getAttribute('href') === '#' + aktif));
    return isi;
  }
  app.innerHTML = `<div class="layar"><div class="isi" id="isi"></div><nav class="nav" aria-label="Menu utama">${NAV.map(([h, n, p]) =>
    `<a href="#${h}" class="${h === aktif ? 'aktif' : ''}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg><span>${n}</span></a>`).join('')}</nav></div>`;
  app.querySelectorAll('.nav a').forEach((a) => tandaiMenu(a, a.classList.contains('aktif')));
  return app.querySelector('#isi');
}

function pesanGagal() {
  app.innerHTML = '<div class="pesan"><h1>Gagal memuat data</h1><p>Cek koneksi internet, lalu coba lagi.</p><button class="tombol" id="coba" type="button" style="max-width:240px">Coba lagi</button></div>';
  app.querySelector('#coba').addEventListener('click', mulaiApp);
}

const muatKana = () => kanaData ? Promise.resolve(kanaData)
  : fetch('../aset/v2/kana-n5.json').then((r) => { if (!r.ok) throw new Error('status buruk'); return r.json(); }).then((j) => { kanaData = j; return j; });

function tampilKana(isi) {
  if (level !== 'N5') { location.hash = '#belajar'; return; }
  isi.innerHTML = '<p class="memuat">Memuat pelajaran…</p>';
  Promise.all([muatKana(), kanaSvg ? kanaSvg : fetch('../aset/kana-svg.json').then((r) => r.json()).then((j) => { kanaSvg = j; return j; }).catch(() => { kanaSvg = {}; return {}; })]).then(([k]) => {
    if ((location.hash || '') !== '#kana') return;
    const huruf = (pel) => pel.item.filter((i) => kanaSvg && kanaSvg[i.k]).map((i) => ({ ...i, s: kanaSvg[i.k].s }));
    renderKana(isi, {
      pelajaran: k.pelajaran, progres: progresKana, bisaTulis: (pel) => huruf(pel).length > 0,
      tulis: async (id) => {
        suara.bukaKunci();
        const pel = k.pelajaran.find((p) => p.id === id);
        const hasil = await mulaiTulis(app, { judul: 'Tulis ' + pel.judul, daftar: huruf(pel), suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }) });
        if (hasil && hasil.lengkap) { progresKana.tandai(id, 'tulis'); dorongKeAkun(); }
        render();
      },
      mulai: async (id) => {
        suara.bukaKunci();
        const pel = k.pelajaran.find((p) => p.id === id);
        const hasil = await mulaiAlur(app, {
          latihan: { judul: pel.judul, catatan: pel.catatan, kartu: pel.item, paket: paketKana(pel, 12) },
          data, progres, jumlahHari: data.jumlahHari, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), salah: bukaSalah({ baca: () => '[]', tulis: () => {} }),
        });
        if (hasil && hasil.lulus) { progresKana.tandai(id, 'kuis'); dorongKeAkun(); }
        render();
      },
    });
  }, () => { isi.innerHTML = '<div class="pesan"><h1>Gagal memuat pelajaran</h1><p>Cek koneksi internet, lalu coba lagi.</p></div>'; });
}

let kanjiData = null;
const muatKanji = () => kanjiData ? Promise.resolve(kanjiData) : Promise.all(['kanji-harian', 'kanji-contoh', 'kanji', 'kanji-svg'].map((n) => fetch(`../aset/${n}.json`).then((r) => { if (!r.ok) throw new Error('status buruk'); return r.json(); })))
  .then(([harian, contoh, kanji, svg]) => { kanjiData = { harian, contoh, kanji, svg }; return kanjiData; });

function tampilKanji(isi) {
  isi.innerHTML = '<p class="memuat">Memuat kanji…</p>';
  muatKanji().then((kd) => {
    if ((location.hash || '') !== '#kanji') return;
    const info = (k) => rincianKanji(k, kd.contoh, kd.kanji);
    const gerak = () => bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() });
    const hari = kanjiPerHari(kd.harian, level);
    const tulisKanji = async (huruf, judul) => { const daftar = daftarTulis(huruf, kd.svg, info); return daftar.length ? mulaiTulis(app, { judul, daftar, suara, gerak: gerak() }) : null; };
    renderKanji(isi, {
      level, hari,
      ada: (k) => !!(kd.svg[k] && kd.svg[k].s),
      selesai: new Set(bacaJson(kunci('app_kanji_v2'), [])),
      tulisHari: async (n) => {
        suara.bukaKunci();
        const r = await tulisKanji(hari.find((h) => h.hari === n).huruf, `Tulis kanji hari ${n}`);
        if (r && r.lengkap) {   // semua kanji hari itu ditulis lulus tanpa dilewati -> beri tanda
          const sudah = new Set(bacaJson(kunci('app_kanji_v2'), [])); sudah.add(n);
          tulis(kunci('app_kanji_v2'), JSON.stringify([...sudah].sort((a, b) => a - b)));
          dorongKeAkun(); tampilKanji(isi);
        }
      },
      buka: (k) => {
        suara.bukaKunci();
        const rinci = info(k) || { k, kata: [] };
        bukaRincian(app, { info: rinci, s: kd.svg[k] ? kd.svg[k].s : [], suara, gerak: gerak(), tulis: () => tulisKanji([k], 'Tulis ' + k) });
      },
    });
  }, () => { isi.innerHTML = '<div class="pesan"><h1>Gagal memuat kanji</h1><p>Cek koneksi internet, lalu coba lagi.</p></div>'; });
}

let dialogData = null;
const muatDialog = () => dialogData ? Promise.resolve(dialogData) : fetch('../aset/v2/dengar-dialog.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((j) => { dialogData = j; return j; });
let bicaraMod = null, kartuBicaraCache = null;
const muatBicara = () => bicaraMod ? Promise.resolve(bicaraMod) : Promise.all([import('../../aset/bicara.mjs'), import('../../aset/bicara-mic.mjs')]).then(([a, b]) => { bicaraMod = { terbaik: a.terbaik, entriCocok: a.entriCocok, dengar: b.dengar }; return bicaraMod; });

function tampilBicara(isi, hariBuka) {
  isi.innerHTML = '<p class="memuat">Memuat…</p>';
  muatBicara().then((B) => {
    if ((location.hash || '') !== '#bicara') return;
    kartuBicaraCache = kartuBicaraCache || siapkanKartu(data.semua.filter((e) => e.jenis === 'kotoba'));
    renderBicara(isi, {
      kartu: kartuBicaraCache, hariBuka, salahDaftar: () => soalKata(salah.sering()),
      mulai: async (judul, daftar) => {
        if (!daftar.length) return;
        suara.bukaKunci();
        await mulaiBicara(app, { judul, daftar, suara, B, catat: (kata, benar) => { if (!benar) salah.tambah(kata); } });
        dorongKeAkun(); render();
      },
    });
  }, () => { isi.innerHTML = '<div class="pesan"><h1>Gagal memuat Bicara</h1><p>Cek koneksi internet, lalu coba lagi.</p></div>'; });
}

function render() {
  if (!data) return;
  const layar = (location.hash || '#peta').slice(1);
  const isi = rangka(layar === 'kana' || layar === 'kanji' || layar === 'bicara' ? 'belajar' : layar === 'strategi' ? 'latihan' : NAV.some(([h]) => h === layar) ? layar : 'peta');
  if (layar === 'strategi') { const s = ringkasStat(bacaJson(kunci('app_stat_v2'), {})); return renderStrategi(isi, { level, lemah: s.fokus ? s.fokus.kunci : null }); }
  if (layar === 'kana') return tampilKana(isi);
  if (layar === 'kanji') return tampilKanji(isi);
  const hariBuka = Math.max(0, Math.min(data.jumlahHari, Math.max(1, nomorHari(mulai, hariEfektifTeks()) - liburHari())));
  if (layar === 'bicara') return tampilBicara(isi, hariBuka);
  if (layar === 'belajar') {
    const kanaSelesai = level === 'N5' && kanaData ? idSelesai(kanaData.pelajaran, progresKana).length : 0;
    if (level === 'N5' && !kanaData) muatKana().then(() => { if ((location.hash || '') === '#belajar') render(); }, () => {});
    return renderBelajar(isi, { level, kanaSelesai, kanaTotal: kanaData ? kanaData.pelajaran.length : 10 });
  }
  if (layar === 'pustaka') { const tab = tabPustaka || 'kata'; tabPustaka = null; return renderPustaka(isi, { data, sampai: hariBuka, tab }); }
  if (layar === 'latihan') {
    return renderLatihan(isi, {
      kerja: { alamat: '../konbini/?lv=' + level, pangkat: PANGKAT[pangkatDari(rapikan(bacaJson(kunciGame(pengguna), null)).bintang)].id },
      sampai: hariBuka, jumlahSalah: soalKata(salah.daftarTempo()).length, jumlahSalahSemua: soalKata(salah.sering()).length, level,
      kamus: { jumlah: daftarKamus(data.kamus.isi()).length, tempo: data.kamus.tempo().length, latih: data.kamus.latih },
      mulaiDengar: bisaUcap() ? async () => {
        suara.bukaKunci(); bukaKunciSuara();
        const bahan = Array.from({ length: hariBuka }, (_, i) => data.hari(i + 1).kotoba).flat();
        const dd = await muatDialog();
        const paket = [...paketDialog(dd[level], 6), ...paketDengar(bahan, 4, data.semua)];   // 6 percakapan + 4 kalimat
        if (!paket.length) return;
        await mulaiAlur(app, { latihan: { judul: 'Latihan mendengar', paket }, data, progres, jumlahHari: data.jumlahHari, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), salah });
        render();
      } : null,
      jumlahPaham: salah.daftarTempo().filter((k) => soalPaham(k) && (bisaUcap() || k.startsWith('dk:'))).length,
      mulaiPaham: async () => {
        suara.bukaKunci(); bukaKunciSuara();
        const tempo = salah.daftarTempo();
        const paket = [...ulangDokkai({ data, tempo, maks: 6 }), ...(bisaUcap() ? ulangChoukai({ harian: await data.muatChoukai(), tempo, maks: 6 }) : [])];
        if (!paket.length) return;
        await mulaiAlur(app, { latihan: { judul: 'Ulang bacaan dan choukai', paket }, data, progres, jumlahHari: data.jumlahHari, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), salah });
        dorongKeAkun(); render();
      },
      mulaiKalimat: data.bunpouSoal ? async () => {
        const paket = paketKalimat(data.bunpouSoal, hariBuka, 8, Math.random, salah.daftarTempo());
        if (!paket.length) return;
        await mulaiKalimat(app, { paket, suara, salahkan: (k) => salah.tambah(k), benarkan: (k) => salah.benar(k), catat: (b) => data.catatStat('kalimat', b) });
        dorongKeAkun(); render();
      } : null,
      mulaiUjian: async () => {
        suara.bukaKunci(); bukaKunciSuara();
        const [dd, harian] = await Promise.all([muatDialog(), data.muatChoukai()]);
        const hasilUjian = await mulaiUjian(app, { level, ujian: susunUjian(data, level, hariBuka, Math.random, { dengar: bisaUcap(), dialog: dialogUjian({ umum: dd[level], panjang: harian && harian.dialog, hariBuka, jumlah: DIALOG_UJIAN[level] }), jenis: harian && harian.jenis, cepat: data.tanggapCepat, bunpouSoal: data.bunpouSoal, panjang: data.bacaanPanjang, ke: bacaJson(kunci('app_ujian_v2'), []).length }), suara, pengecoh: data.bunpouPengecoh, lapor: data.lapor, salahkan: (k) => salah.tambah(k) });
        if (hasilUjian) tulis(kunci('app_ujian_v2'), JSON.stringify([...bacaJson(kunci('app_ujian_v2'), []), catatUjian(hasilUjian, Date.now())].slice(-50)));
        dorongKeAkun(); render();
      },
      bahan: (jenis, h) => {
        const kotoba = (n) => data.hari(n).kotoba;
        if (jenis === 'salah') { const t = salah.daftarTempo(); const s = new Set(t.length ? t : salah.daftar()); return data.semua.filter((k) => s.has(k.front)); }
        if (jenis === 'hari') return kotoba(h);
        if (jenis === 'lama') return Array.from({ length: Math.max(0, hariBuka - 7) }, (_, i) => kotoba(i + 1)).flat();   // lebih dari seminggu lalu
        return Array.from({ length: hariBuka }, (_, i) => kotoba(i + 1)).flat();
      },
      mulaiLatihan: async (latihan) => {
        suara.bukaKunci();
        await mulaiAlur(app, { latihan, data, progres, jumlahHari: data.jumlahHari, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), salah });
        render();
      },
    });
  }
  if (layar === 'profil') {
    let hariBeres = 0, kata = 0;
    const beres = [];
    for (let h = 1; h <= data.jumlahHari; h++) if (progres.hariBeres(h, wajibHari(data, h))) { hariBeres++; beres.push(h); kata += kataDipelajari(data, h, progres).length; }
    const riwayatUjian = bacaJson(kunci('app_ujian_v2'), []);
    let kanaSelesai = 0;
    for (let i = 1; i <= 10; i++) if (selesaiPelajaran(progresKana.selesaiLangkah(i))) kanaSelesai++;
    return renderProfil(isi, { paspor: { html: htmlPaspor(bacaTerbang()), jumlah: bacaTerbang().cap.length, buka: () => layarTerbang('paspor') },
      statistik: { hariBeres, kata, salah: soalKata(salah.sering()).length },
      riwayat: ringkasRiwayat(riwayatUjian),
      tesPenempatan: async () => { const lv = await tesPenempatan(); if (lv && lv !== level) location.href = '?lv=' + lv; else if (lv) location.hash = '#peta'; },
      rekap: (() => {
        const isiRekap = (g) => ringkasRekap(bacaJson(kunci('app_rekap_v1'), {}), hariEfektifTeks(), g), kataDari = new Map(data.semua.map((k) => [k.front, k]));
        return {
          awal: !isiRekap(0).ada && isiRekap(1).ada ? 1 : 0,     // Senin pagi: tampilkan minggu lalu dulu
          html: (g) => htmlRekap(isiRekap(g), g, (f) => (kataDari.has(f) ? uraiKata(kataDari.get(f)).arti.split(';')[0] : '')),
          latih: async (g) => {
            const bahan = isiRekap(g).kata.map((x) => kataDari.get(x.kata)).filter(Boolean);
            if (!bahan.length) return;
            suara.bukaKunci();
            await mulaiAlur(app, { latihan: { judul: 'Kata minggu ini', bahan, jumlah: Math.min(10, bahan.length * 2) }, data, progres, jumlahHari: data.jumlahHari, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), salah });
            dorongKeAkun(); render();
          },
        };
      })(),
      kemampuan: ringkasStat(bacaJson(kunci('app_stat_v2'), {})),
      pencapaian: tinjau({ hariBeres, kata, runtunTerbaik: runtun(beres, hariBuka).terbaik, kanaSelesai, ujianSelesai: riwayatUjian.length, ujianLulus: riwayatUjian.filter((u) => u.lulus).length }),
      level, pengguna, suaraAktif: suaraAktif(), kurangiGerak: kurangiGerak(),
      sinkron: statusSinkron, masukHref: '../fitur/login.html?kembali=' + encodeURIComponent(location.pathname + location.search),
      keluar: () => (window.N3Keluar ? window.N3Keluar() : undefined),
      hapusAkun: window.N3 && window.N3.hapusAkun ? async (sandi) => { await window.N3.hapusAkun(sandi); location.replace('../fitur/login.html?dihapus=1'); } : null,
      pengingat: (() => {
        const ujian = ujianBerikut(new Date());
        return {
          jam: baca(kunci('app_pengingat')) || '19:00', sampai: tglIndah(ujian),
          simpanJam: (v) => { if (parseJam(v)) tulis(kunci('app_pengingat'), v); },
          tambah: (v) => {
            const j = parseJam(v); if (!j) return;
            tulis(kunci('app_pengingat'), v);
            const url = new URL('./?lv=' + level, location.href).href;
            const ics = buatIcs({ ...j, mulai: new Date(), sampai: ujian, judul: 'Belajar ' + level + ' hari ini', url, uid: `${level}-${Date.now().toString(36)}` });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
            a.download = `pengingat-belajar-${level}.ics`;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 10000);
          },
        };
      })(),
      ubahSuara: (a) => tulis(KUNCI_SUARA, a ? '1' : '0'),
      ubahGerak: (a) => { tulis(KUNCI_GERAK, a ? '1' : '0'); terapkanGerak(); },
    });
  }
  const efektif = hariEfektifTeks();
  const [y, m, d] = efektif.split('-').map(Number);
  const sekarang = new Date(y, m - 1, d);
  const ujian = ujianBerikut(sekarang);
  const hariIni = Math.max(1, nomorHari(mulai, efektif) - liburHari());
  const ctx = {
    geserJadwal: (n) => { tulis(kunci('app_libur_v2'), String(liburHari() + n)); dorongKeAkun(); render(); },
    level, data, progres, hariIni, ujian, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }),
    hariUjianKe: hariIni + selisihHari(sekarang, ujian),
    mulai: mulaiHari, terbang: { ...stripTerbang(bacaTerbang(), Date.now()), buka: () => layarTerbang() },
    sibuk: (() => {
      const rekap = bacaJson(kunci('app_rekap_v1'), {}), beres = hariIni <= data.jumlahHari && progres.hariBeres(hariIni, wajibHari(data, hariIni));
      const kata = kataSibuk(data, hariIni, progres, soalKata(salah.daftarTempo()));
      return { hariIni: sibukHariIni(rekap, efektif), sisa: sisaSibuk(rekap, efektif), boleh: bolehSibuk({ rekap, tgl: efektif, hari: hariIni, jumlahHari: data.jumlahHari, beres, adaKata: kata.length >= 4 }), mulai: () => mulaiSibuk(hariIni, kata) };
    })(),
    bukaLembar: (hari) => {
      hariDipilih = hari;
      const opsi = {
        hari, data, progres, jumlahHari: data.jumlahHari, suara, mulai: ctx.mulai,
        hariUjian: Math.max(ctx.hariUjianKe, data.jumlahHari + 1), cek: bacaJson(kunci('app_cek_v2'), []),
        ubahCek: (id, aktif) => {
          const a = bacaJson(kunci('app_cek_v2'), []).filter((x) => x !== id);
          tulis(kunci('app_cek_v2'), JSON.stringify(aktif ? [...a, id] : a));
          suara.bunyi('klik');
          dorongKeAkun();
        },
      };
      if (!lebarDesktop.matches) return bukaLembar(app, { ...opsi, tutup: () => {} });
      isiPanel(app.querySelector('#panel'), opsi);       // desktop: panel kanan, tanpa tirai
      app.querySelectorAll('.node').forEach((n) => n.classList.toggle('dipilih', Number(n.dataset.hari) === hari));
    },
  };
  renderPeta(isi, ctx);
  if (lebarDesktop.matches) ctx.bukaLembar(hariDipilih && hariDipilih <= hariIni ? hariDipilih : hariIni);
}

/** Mode sibuk: selesai 10 soal -> jadwal mundur satu hari (materi hari ini jadi materi besok). Ditutup di tengah = tidak terjadi apa-apa. */
async function mulaiSibuk(h, kata) {
  suara.bukaKunci();
  const paket = buatPaket(kata, SOAL_SIBUK, data.semua, Math.random, [], { tanpaKanji: h < hariMulaiKanji(level) });
  if (!paket.length) return;
  const hasil = await mulaiAlur(app, { latihan: { judul: 'Mode sibuk', paket, pesan: `Runtunmu aman. Besok lanjut Hari ${h}.` }, data, progres, jumlahHari: data.jumlahHari, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), salah });
  if (hasil) { ubahRekap(catatSibuk); tulis(kunci('app_libur_v2'), String(liburHari() + 1)); }
  dorongKeAkun();
  render();
}

async function mulaiHari(h, dari) {
  suara.bukaKunci();
  const cuplik = () => ({ langkah: baca(kunci('app_progres_v2')), beres: Array.from({ length: data.jumlahHari }, (_, i) => i + 1).filter((n) => progres.hariBeres(n, wajibHari(data, n))) }), sebelum = cuplik();
  await mulaiAlur(app, { hari: h, dari, hariKanji: hariMulaiKanji(level), kerja: '../konbini/?lv=' + level, saatBeres: () => tulis(kunci('app_beres_tgl'), hariEfektifTeks()), kabarTerbang, data, progres, jumlahHari: data.jumlahHari, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), salah });
  const kini = cuplik(), baru = kini.beres.filter((n) => !sebelum.beres.includes(n));
  if (baru.length) ubahRekap(catatBeres, baru); else if (kini.langkah !== sebelum.langkah) ubahRekap(catatAktif);
  dorongKeAkun();
  render();
}

/** Tes penempatan: bahannya baru diunduh saat dibuka. Hasil: tingkat yang diterima atau null. */
function tesPenempatan() {
  return mulaiPenempatan(app, { suara, muat: () => muatBahan('../') });
}

/** Akun baru (belum ada progres): perkenalan singkat, lalu Hari 1 dimulai hari ini walau akunnya sudah lama dibuat. */
async function kenalkan() {
  const K = 'app_kenalan_v1:' + (pengguna || '-') + ':semua', simpanan = () => ['N5', 'N4', 'N3'].flatMap((lv) => ['app_progres_v2', 'app_kana_v2'].map((n) => bacaJson(`${n}:${pengguna || '-'}:${lv}`, {})));
  const awal = perluKenalan({ nilai: baca(K), adaProgres: adaLangkah(...simpanan()), gagalSinkron: statusSinkron === 'gagal' });
  if (!awal || app.querySelector('.alur') || !['', '#peta'].includes(location.hash)) return;
  const h = await mulaiKenalan(app, { level, awal, suara, tes: tesPenempatan });
  if (h.aksi === 'ganti') { tulis(K, '2'); location.href = '?lv=' + h.level; return; }
  tulis(K, '1');
  const telat = nomorHari(mulai, hariEfektifTeks()) - 1;
  if (telat > liburHari()) { tulis(kunci('app_libur_v2'), String(telat)); dorongKeAkun(); render(); }
  if (h.aksi === 'kana') location.hash = '#kana';
  if (h.aksi === 'mulai') await mulaiHari(1);
}

/** Hari yang sudah beres sebelum soal bunpou/kuis kanji jadi wajib tetap dianggap beres (batas dicatat sekali per tingkat). */
function migrasiWajib() {
  if (!data || !data.level) return;
  const lama = (h) => (h > data.jumlahHari ? ['ulang'] : langkahWajib(h, { adaBunpou: data.hari(h).bunpou.length > 0, adaDokkai: data.hari(h).adaDokkai }));
  let batas = baca(kunci('app_wajibbaru_v1'));
  if (batas === null || batas === undefined || batas === '') {
    batas = 0;
    for (let h = 1; h <= data.jumlahHari; h++) if (progres.hariBeres(h, lama(h))) batas = h;
    tulis(kunci('app_wajibbaru_v1'), String(batas));
  }
  migrasiWajibBaru(progres, { jumlahHari: data.jumlahHari, batas: Number(batas), wajibLama: lama, wajibBaru: (h) => semuaLangkah(data, h).filter((l) => l.endsWith('-soal')) });
  // Choukai menyusul belakangan. Kuis terkunci sampai choukai selesai, jadi hari yang lengkap tanpa choukai pasti dari versi lama: tetap beres.
  // Hari 1 tidak ikut: di sana choukai hanya tambahan, jadi belum dikerjakan bukan berarti versi lama.
  migrasiWajibBaru(progres, { jumlahHari: data.jumlahHari, batas: data.jumlahHari, wajibLama: (h) => wajibHari(data, h).filter((l) => l !== 'choukai'), wajibBaru: (h) => (h === 1 ? [] : ['choukai']) });
}

async function mulaiApp() {
  app.innerHTML = '<p class="memuat">Memuat peta…</p>';
  try {
    data = await muatLevel(level, (u) => fetch(u));
  } catch (e) {
    return pesanGagal();
  }
  data.level = level;
  data.muatDialog = muatDialog;
  const muatJson = (f) => fetch('../aset/v2/' + f).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  data.suaraNyala = suaraAktif;
  let kb = null;
  const isiK = () => bacaJson(kunci('app_kamus_v1'), {}), ubahK = (s) => tulis(kunci('app_kamus_v1'), JSON.stringify(gabungKamus(s, {})));
  data.kamus = {
    muat: () => (kb ||= muatJson(`kamus-${level.toLowerCase()}.json`).then((j) => { if (!j) kb = null; return j; })),
    isi: isiK, ada: (t) => tersimpan(isiK(), t), tempo: () => tempoKamus(isiK(), hariSrs()),
    simpan: (k) => { ubahK(simpanKata(isiK(), k, hariSrs(), Date.now())); dorongKeAkun(); },
    hapus: (t) => { ubahK(hapusKata(isiK(), t, Date.now())); dorongKeAkun(); },
    latih: async () => {
      const semua = daftarKamus(isiK()), tempo = data.kamus.tempo(), bahan = (tempo.length ? tempo : [...semua].sort((a, b) => a.jatuh - b.jatuh)).slice(0, 10).map(kartuKamus);
      if (!bahan.length) return;
      suara.bukaKunci(); bukaKunciSuara();
      const catat = (t, ya) => ubahK(catatLatihan(isiK(), t, ya, hariSrs(), Date.now()));
      const paket = buatPaket(bahan, bahan.length, [...semua.map(kartuKamus), ...data.semua], Math.random);
      await mulaiAlur(app, { latihan: { judul: 'Kamusku', paket }, data, progres, jumlahHari: data.jumlahHari, suara, gerak: bolehGerak({ kurangi: kurangiGerak(), sistemKurangi: sistemKurangi() }), salah: { tambah: (t) => catat(t, false), benar: (t) => catat(t, true), sering: () => [], daftarTempo: () => [] } });
      dorongKeAkun(); tabPustaka = 'kamus'; render();
    },
  };
  data.muatFungsi = () => muatJson('bunpou-fungsi.json');   // kelompok fungsi bunpou, hanya diunduh saat dibuka di Pustaka
  data.muatChoukai = () => Promise.all([muatJson('choukai-harian.json'), muatJson('choukai-panjang.json'), muatJson('choukai-jenis.json')])
    .then(([j, p, jn]) => j && { dialog: pilihPercakapan(j.dialog[level], p && p[level]), cepat: j.cepat[level], jenis: (jn && jn[level]) || {} });   // gagal -> bank umum
  // Furigana Dokkai/Choukai: pilihan disimpan per tingkat; N5 menyala sejak awal.
  data.muatFurigana = () => fetch(`../aset/v2/furigana-${level.toLowerCase()}.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  data.furigana = { nyala: () => { const v = baca(kunci('app_furigana')); return v === null ? level === 'N5' : v === '1'; }, simpan: (v) => tulis(kunci('app_furigana'), v ? '1' : '0') };
  data.lapor = (l) => laporan.tambah(l);
  data.catatStat = (tipe, betul) => { ubahRekap(catatJawab, tipe, betul); const lama = bacaJson(kunci('app_stat_v2'), {}); const baru = catatStat(lama, tipe, betul); if (baru !== lama) tulis(kunci('app_stat_v2'), JSON.stringify(baru)); };
  // Bank soal bunpou (bintang + lengkapi): tambahan, jadi gagal memuat tidak menghalangi peta.
  // Diambil bersamaan supaya layar pembuka cepat selesai. Tanpa pengecoh, soal tetap jalan, hanya tanpa penjelasan pengecoh.
  const ambil = (f, awal, pilih) => fetch('../aset/v2/' + f).then((r) => (r.ok ? r.json() : null)).then((j) => (j && pilih(j)) || awal).catch(() => awal);
  [data.bunpouSoal, data.bunpouPengecoh, data.bacaanPanjang, data.tanggapCepat, data.kosakataSoal] = await Promise.all([
    ambil('bunpou-soal.json', null, (j) => j[level]), ambil('bunpou-pengecoh.json', null, (j) => j),
    ambil('bacaan-panjang.json', [], (j) => j[level]), ambil('tanggap-cepat.json', [], (j) => j[level]),
    ambil('kosakata-soal.json', null, (j) => j[level])]);
  migrasiWajib();
  render();
  sinkronAkun().then(kenalkan);
}

window.addEventListener('hashchange', render);
// Gambar ulang kalau lebar berubah (putar layar, ubah ukuran jendela); tinggi saja tidak, supaya
// bilah alamat iPhone yang naik-turun tidak mengacak peta.
let lebarTerakhir = window.innerWidth, tundaUkuran = 0;
window.addEventListener('resize', () => {
  clearTimeout(tundaUkuran);
  tundaUkuran = setTimeout(() => { if (window.innerWidth !== lebarTerakhir) { lebarTerakhir = window.innerWidth; render(); } }, 120);
});
mulaiApp().finally(() => sapu(document.getElementById('pembuka')));
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('../sw.js').catch(() => {});
