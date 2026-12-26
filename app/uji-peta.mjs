// Uji layar Peta dengan Playwright. Jalankan: node app/uji-peta.mjs
// Server statis kecil + Supabase palsu; tanpa jaringan luar.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { langkahWajib } from './js/progres.mjs';

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/json' };
const server = http.createServer((req, res) => {
  const alamat = decodeURIComponent(new URL(req.url, 'http://x').pathname), p = path.join(akar, alamat.endsWith('/') ? alamat + 'index.html' : alamat);   // folder -> index.html, seperti GitHub Pages
  if (!p.startsWith(akar) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end('tidak ada'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const URL_DASAR = `http://localhost:${server.address().port}`;

const SUPABASE_PALSU = `window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})},from:()=>({select:()=>Promise.resolve({data:[],error:null})})})};`;

// Supabase palsu dengan sesi masuk dan tabel progres_v2 di memori (window.__tabel, window.__tulis).
const supabaseAkun = ({ baris = [], gagalTulis = false, tanpaHapus = false }) => `
window.__tabel = new Map(${JSON.stringify(baris)}.map((b) => [b.kunci, b.nilai])); window.__tulis = [];
const kosong = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (ok) => ok({ data: [], error: null }) : p === 'single' ? () => Promise.resolve({ data: null, error: null }) : () => q), apply: () => q }); return q; };
window.supabase = { createClient: () => ({
  auth: { getSession: async () => ({ data: { session: sessionStorage.getItem('__terhapus') ? null : { user: { id: 'u1', user_metadata: { username: 'tes', display_name: 'Tes', level: 'N3' } } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
  rpc: async (n, a) => n !== 'hapus_akun' ? { data: null, error: null } : ${tanpaHapus} ? { data: null, error: { message: 'Could not find the function public.hapus_akun' } } : { data: a.p_sandi === 'rahasia' ? (sessionStorage.setItem('__terhapus', '1'), { ok: true }) : { ok: false, pesan: 'Sandi salah.' }, error: null },
  from: (t) => t === 'laporan_soal' ? { insert: async (b) => { (window.__lapor ||= []).push(b); return { error: null }; } } : t !== 'progres_v2' ? kosong() : {
    select: () => { const q = { eq: () => q, then: (ok) => ok({ data: [...window.__tabel].map(([kunci, nilai]) => ({ kunci, nilai })), error: null }) }; return q; },
    upsert: async (rows) => { if (${gagalTulis}) return { error: { message: 'jaringan' } }; for (const r of rows) { window.__tabel.set(r.kunci, r.nilai); window.__tulis.push(r.kunci); } return { error: null }; },
  },
}) };`;

const gagal = [];
const cek = (nama, kondisi, info = '') => { if (!kondisi) gagal.push(nama + (info ? ' -> ' + info : '')); else console.log('ok  ', nama); };
const teks = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const efektif = () => new Date(Date.now() - 5 * 3600 * 1000);   // ganti hari jam 05:00

const browser = await chromium.launch(process.env.PERAMBAN ? { channel: process.env.PERAMBAN } : {});   // PERAMBAN=chrome: pakai Chrome yang sudah terpasang
// Tidak ada permintaan ke luar (statistik pengunjung, font, server): tes tidak bergantung jaringan dan tidak mengotori GoatCounter.
const konteksAsli = browser.newContext.bind(browser);
browser.newContext = async (o) => { const c = await konteksAsli(o); await c.route(/^https?:\/\/(?!localhost[:/])/, (r) => r.abort()); return c; };

// Langkah wajib setelah Bunpou: soal bunpou ★ (gerbang nilai).
let gerbangDiuji = false;
async function kerjakanEkstra(page) {
  while (/Soal bunpou/.test(await page.textContent('.alur h1'))) {
    const judul = await page.textContent('.alur h1');
    if (/beres/.test(judul)) { await page.click('#lanjut-hasil'); continue; }   // layar "beres!" setelah gerbang nilai lulus
    cek(`Wajib "${judul}": tidak ada tombol lewati`, (await page.$('#lewati-tambahan')) === null && (await page.$('#lewati')) === null);
    await page.click('#mulai');
    if (!gerbangDiuji) {           // gerbang nilai: jawaban salah semua -> belum lulus, soal diacak ulang, lalu coba lagi
      gerbangDiuji = true;
      const tanyaBp = [], kenapaBp = []; let muatBp = true;
      while (await page.$('.soal')) {
        const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
        tanyaBp.push(await page.textContent('.soal .tanya'));
        await page.click(`.opsi[data-i="${(b + 1) % 4}"]`);
        kenapaBp.push(await page.evaluate(() => (document.querySelector('.umpan .kenapa') || {}).innerText || ''));
        const letak = await page.evaluate(() => { const r = document.querySelector('#lanjut-soal').getBoundingClientRect(); return r.bottom <= innerHeight + 1; });
        if (!letak) muatBp = false;
        await page.click('#lanjut-soal');
      }
      cek('Soal bunpou: pertanyaan tanpa arti Indonesia', tanyaBp.length >= 4 && tanyaBp.every((t) => !/[a-z]{3}/i.test(t)), tanyaBp.join(' '));
      cek('Soal bunpou salah: ada alasan, rumus, contoh (atau urutan benar untuk ★)', kenapaBp.every((t) => (/Kenapa bukan/.test(t) && /Rumus/.test(t) && /Contoh/.test(t)) || /Urutan benar:.*★/.test(t)), kenapaBp.join(' || '));
      cek('Soal bunpou salah: tombol Lanjut tetap terlihat di layar', muatBp);
      cek('Gerbang: nilai di bawah 90% -> "Belum lulus" dan tidak bisa lanjut', /Belum lulus/.test(await page.textContent('.alur h1')) && (await page.$('#lanjut-hasil')) === null);
      await page.click('#ulang'); await page.waitForSelector('.soal');
    }
    let n = 0, label = '';
    while (await page.$('.soal')) {
      label += await page.textContent('.soal .kecil');
      const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
      await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal'); n++;
    }
    cek(`Wajib "${judul}": ${n} soal selesai`, n >= 4, label.slice(0, 80));
    if (/bunpou/.test(judul)) cek('Soal bunpou: ada soal bintang ★ dan lengkapi kalimat', /bintang/.test(label) && /Lengkapi/.test(label), label.slice(0, 120));
    await page.click('#lanjut-hasil');
  }
}

const HARIAN = JSON.parse(fs.readFileSync(new URL('../aset/v2/choukai-harian.json', import.meta.url), 'utf8'));
const INDEKS_HARIAN = [...Object.values(HARIAN.dialog).flat().flatMap((d) => [...d.baris.map((_, i) => `${d.id}-${i + 1}.mp3`), `${d.id}-tanya.mp3`]), ...Object.values(HARIAN.cepat).flat().map((c) => `${c.id}-1.mp3`)];
const WAV_HENING = Buffer.from('UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==', 'base64');

// Node di luar layar muncul sambil membesar (scroll reveal): tunggu animasinya selesai supaya klik tidak meleset.
async function ketukNode(page, hari) {
  const node = page.locator(`.node[data-hari="${hari}"]`);
  await node.evaluate((e) => e.scrollIntoView({ block: 'center' }));   // bukan scrollIntoViewIfNeeded: node hari ini goyang terus
  await page.waitForFunction((h) => {
    const e = document.querySelector(`.node[data-hari="${h}"]`);
    return e && (!e.classList.contains('rv') || (e.classList.contains('tampil') && getComputedStyle(e).scale === '1' && !e.getAnimations().some((a) => a instanceof CSSTransition)));
  }, hari, { timeout: 5000 });
  await node.click({ force: true });
}

// Choukai: 3 soal dengar, transkrip baru muncul sesudah menjawab.
async function kerjakanChoukai(page) {
  const mp3 = []; page.on('request', (r) => { if (r.url().endsWith('.mp3')) mp3.push(r.url().split('/').pop()); });
  cek('Choukai: langkah dimulai setelah dokkai', /Choukai/.test(await page.textContent('.alur h1')), await page.textContent('.alur h1'));
  await page.click('#mulai');
  await page.waitForSelector('.soal');       // percakapan dimuat dulu
  await page.waitForTimeout(400);
  cek('Choukai: percakapan hari itu memakai rekaman mp3', mp3.some((f) => /^hp-n[345]-\d+-(1|tanya)\.mp3$/.test(f)), mp3.join(','));
  let n = 0;
  while (await page.$('.soal')) {
    const s = await page.evaluate(() => ({ b: Number(document.querySelector('.soal').dataset.benar), t: document.querySelector('.soal').dataset.tipe, putar: !!document.querySelector('#putar') }));
    if (s.t !== 'dengar' || !s.putar) cek('Choukai: soal dengar dengan tombol putar', false, JSON.stringify(s));
    await page.click(`.opsi[data-i="${s.b}"]`);
    if (n < 2) cek(`Choukai: soal ${n + 1} menampilkan naskah dengan terjemahan tiap baris`, await page.evaluate(() => { const p = [...document.querySelectorAll('.umpan .naskah p')]; return p.length >= 2 && p.every((x) => x.querySelector('small') && x.querySelector('small').textContent.length > 1); }));
    if (n === 0) {
      const rt = () => page.evaluate(() => { const r = document.querySelector('.soal rt, .umpan rt'); return r ? getComputedStyle(r).display : 'tidak ada'; });
      const awal = await rt(); await page.click('.furi-tombol'); const lain = await rt();
      cek('Furigana: tombol menyembunyikan/menampilkan', awal !== lain && [awal, lain].includes('none') && !/tidak ada/.test(awal + lain), awal + ' -> ' + lain);
      if (awal === 'none' && process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/furi-choukai.png` });
      await page.click('.furi-tombol');
    }
    if (n < 2) cek(`Choukai: soal ${n + 1} menampilkan arti kata hari ini`, / = /.test(await page.textContent('.kata-hari').catch(() => '')));
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/choukai-${n}.png` });
    await page.click('#lanjut-soal'); n++;
  }
  cek('Choukai: 3 soal selesai', n === 3 && /Choukai selesai/.test(await page.textContent('.alur h1')), String(n));
  await page.click('#lanjut-hasil');
  await page.click('#lanjut-hasil').catch(() => {});
}

async function buka(level, { mulaiHariLalu = 12, progres = {}, gagalData = false, hash = '', tanpaAuth = false, akun = null, sekarang = null, kenalan = false, ukuran = { width: 390, height: 844 } } = {}) {
  const ctx = await browser.newContext({ viewport: ukuran, serviceWorkers: 'block' });
  // Rekaman choukai harian dianggap sudah ada (berkasnya dibuat terpisah di PC pemilik).
  await ctx.route('**/aset/suara/indeks.json', async (rt) => { const a = await (await rt.fetch()).json(); await rt.fulfill({ json: [...a, ...INDEKS_HARIAN] }); });
  await ctx.route(/\/aset\/suara\/h[dcp]-.*\.mp3$/, (rt) => rt.fulfill({ contentType: 'audio/wav', body: WAV_HENING }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(2500); page.setDefaultNavigationTimeout(15000);   // membuka halaman boleh lambat di mesin yang sibuk
  const galat = [];
  page.on('pageerror', (e) => galat.push(e.message));
  if (akun) {
    await page.route('**/supabase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.N3_SUPABASE={url:'https://palsu.supabase.co',anonKey:'k'};` }));
    await page.route('**/*supabase*.js*', (r) => { if (r.request().url().includes('config')) return r.fallback(); return r.fulfill({ contentType: 'text/javascript', body: supabaseAkun(akun) }); });
  } else {
    await page.route('**/supabase.js', (r) => r.fulfill({ contentType: 'text/javascript', body: SUPABASE_PALSU }));
    await page.route('**/*supabase*.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: r.request().url().includes('config') ? '' : SUPABASE_PALSU }));
  }
  if (tanpaAuth) await page.route('**/n3-auth.js*', (r) => r.abort());
  if (gagalData) await page.route('**/aset/v2/**', (r) => r.fulfill({ status: 500, body: 'x' }));
  if (sekarang) await page.clock.install({ time: sekarang });
  const mulai = sekarang ? new Date(sekarang.getTime() - 5 * 3600 * 1000) : efektif(); mulai.setDate(mulai.getDate() - mulaiHariLalu);
  await page.addInitScript(({ level, mulai, progres, kenalan }) => {
    if (!kenalan) localStorage.setItem('app_kenalan_v1:tes:semua', '1');
    if (!kenalan || !localStorage.getItem('n3_level')) localStorage.setItem('n3_level', level);
    localStorage.setItem('n3_username', 'tes');
    localStorage.setItem('app_mulai_v2:tes:' + level, mulai);
    if (Object.keys(progres).length) localStorage.setItem('app_progres_v2:tes:' + level, JSON.stringify(progres));
  }, { level, mulai: teks(mulai), progres, kenalan });
  await page.goto(`${URL_DASAR}/app/index.html${hash}`);
  return { page, ctx, galat };
}

// --- N3, hari 13, hari 10 tertinggal
{
  const prog = {};
  const wajib = (h) => langkahWajib(h, { adaBunpou: h <= 35, adaDokkai: true });
  for (const h of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12]) prog[h] = wajib(h);
  const { page, ctx, galat } = await buka('N3', { progres: prog });
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  const status = (h) => page.getAttribute(`[data-hari="${h}"]`, 'data-status').catch(() => null);
  cek('N3: node hari 13 = hari-ini', (await status(13)) === 'hari-ini', String(await status(13)));
  cek('N3: node hari 10 = tertinggal', (await status(10)) === 'tertinggal');
  cek('N3: node 11 dan 12 = selesai', (await status(11)) === 'selesai' && (await status(12)) === 'selesai');
  cek('N3: node hari 14 = terkunci', (await status(14)) === 'terkunci');
  cek('N3: 80 node materi', (await page.locator('[data-fase="materi"]').count()) === 80);
  await page.waitForTimeout(900);
  cek('Scroll reveal: node hari ini sudah tampil, node jauh di luar layar belum', (await page.locator('.node[data-hari="13"]').evaluate((e) => e.classList.contains('tampil'))) && !(await page.locator('.node[data-hari="80"]').evaluate((e) => e.classList.contains('tampil'))));
  await page.locator('.node[data-hari="80"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(900);
  cek('Scroll reveal: node muncul setelah digulir ke sana', await page.locator('.node[data-hari="80"]').evaluate((e) => e.classList.contains('tampil') && getComputedStyle(e).opacity === '1'));
  // Efek harus terjadi di area yang kelihatan, bukan di balik bilah kaca atas/bawah.
  const tersembunyi = await page.evaluate(async () => {
    const g = document.querySelector('#peta');
    const atas = document.querySelector('.kepala').getBoundingClientRect().bottom, bawah = document.querySelector('.aksi').getBoundingClientRect().top;
    let salah = 0, jumlah = 0;
    const mo = new MutationObserver((ms) => ms.forEach((m) => { const t = m.target; if (t.classList.contains('tampil') && t.classList.contains('node')) { jumlah++; const r = t.getBoundingClientRect(); if (r.top < atas - 2 || r.bottom > bawah + 2) salah++; } }));
    document.querySelectorAll('.node.rv').forEach((n) => mo.observe(n, { attributes: true, attributeFilter: ['class'] }));
    g.scrollTop = 0; await new Promise((r) => setTimeout(r, 200));
    for (let y = 0; y < g.scrollHeight; y += 60) { g.scrollTop = y; await new Promise((r) => setTimeout(r, 40)); }
    return { salah, jumlah };
  });
  cek('Scroll reveal: node tidak muncul di balik bilah kaca', tersembunyi.jumlah > 5 && tersembunyi.salah === 0, JSON.stringify(tersembunyi));
  cek('N3: ada node ujian', (await page.locator('[data-status="ujian"]').count()) === 1);
  const kartu = (await page.textContent('#app').catch(() => '')) || '';
  cek('N3: hitung mundur dan progres tampil', /hari lagi/.test(kartu) && /Hari 13 dari 80/.test(kartu), kartu.slice(0, 120));
  await ketukNode(page, 13);
  await page.waitForSelector('.lembar', { timeout: 3000 }).catch(() => {});
  cek('N3: ketuk node membuka lembar hari 13', /Hari 13/.test((await page.textContent('.lembar').catch(() => '')) || ''));
  cek('N3: lembar berisi 9 langkah wajib (termasuk soal bunpou dan choukai, tanpa kuis kanji)', (await page.locator('.lembar .langkah').count()) === 9, String(await page.locator('.lembar .langkah').count()));
  cek('N3: soal bunpou ada di daftar wajib, kuis kanji tidak', (await page.locator('.lembar .langkah[data-langkah="bunpou-soal"]').count()) === 1 && (await page.locator('.lembar .langkah[data-langkah="kanji-soal"]').count()) === 0);
  cek('Lembar hari baru: semua langkah terkunci kecuali yang pertama (Tes kemarin)', (await page.locator('.lembar .langkah:not(.locked)').count()) === 1 && (await page.locator('.lembar .langkah:not(.locked)').first().getAttribute('data-langkah')) === 'tes', await page.locator('.lembar .langkah.locked').count() + ' terkunci');
  cek('N3: tanpa error halaman dari app/', galat.filter((m) => !/supabase/i.test(m)).length === 0, galat.join(' | '));
  await ctx.close();
}

// --- N5: 34 hari materi
{
  const { page, ctx } = await buka('N5', { mulaiHariLalu: 2 });
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  cek('N5: 34 node materi', (await page.locator('[data-fase="materi"]').count()) === 34, String(await page.locator('[data-fase="materi"]').count()));
  cek('N5: hari 35 fase ulang', (await page.getAttribute('[data-hari="35"]', 'data-fase').catch(() => null)) === 'ulang');
  await ctx.close();
}



// --- Alur belajar terpandu: Hari 3 (ada Tes kemarin), jalur penuh sampai hari beres
{
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 2 });
  page.setDefaultTimeout(4000);
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  // gerbang: ketuk sesi pagi di lembar -> yang terbuka tetap Tes kemarin
  await ketukNode(page, 3);
  cek('Alur: sesi pagi terkunci sebelum Tes kemarin lulus', (await page.getAttribute('.langkah[data-langkah="sesi1"]', 'class')).includes('locked'));
  await page.click('.langkah[data-langkah="sesi1"]', { force: true });
  cek('Alur: ketuk baris terkunci tidak membuka apa-apa', !(await page.$('.alur')));
  await page.click('#mulai-hari');
  cek('Alur: tombol Mulai membuka Tes kemarin (gerbang)', /Tes kemarin/.test(await page.textContent('.alur h1')));
  await page.click('#mulai');
  const tipe = new Set();
  const jawab = async (betul) => {
    const info = await page.evaluate(() => { const e = document.querySelector('.soal'); return e ? { benar: Number(e.dataset.benar), tipe: e.dataset.tipe } : null; });
    if (!info) return false;
    tipe.add(info.tipe);
    const pilih = betul ? info.benar : (info.benar + 1) % 4;
    await page.click(`.opsi[data-i="${pilih}"]`);
    if (process.env.FOTO && !globalThis.__f1) { globalThis.__f1 = 1; await page.screenshot({ path: `${process.env.FOTO}/alur-soal.png` }); }
    await page.click('#lanjut-soal');
    return true;
  };
  for (let i = 0; i < 20; i++) await jawab(false);
  cek('Tes: semua salah -> belum lulus', /Belum lulus/.test(await page.textContent('.alur h1')));
  cek('Tes: 5 jenis soal kosakata muncul', ['jp-id', 'id-jp', 'kanji-kana', 'arti-kanji', 'kanji-arti'].every((t) => tipe.has(t)), [...tipe].join(','));
  cek('Tes kemarin memuat soal bunpou (lengkapi/bintang), tanpa soal kanji', !tipe.has('on') && !tipe.has('kun') && tipe.has('lengkapi') && tipe.has('bintang'), [...tipe].join(','));
  await page.click('#ulang');
  for (let i = 0; i < 20; i++) await jawab(i < 17);
  cek('Tes: 17 dari 20 benar (85%) -> belum lulus, butuh 18', /Belum lulus/.test(await page.textContent('.alur h1')) && /minimal 18 benar/.test(await page.textContent('.alur')));
  await page.click('#ulang');
  for (let i = 0; i < 20; i++) await jawab(i < 18);
  cek('Tes: 18 dari 20 benar (90%) -> lulus', /Lulus/.test(await page.textContent('.alur h1')));
  await page.click('#lanjut-hasil');                       // layar "Tes kemarin beres"
  await page.click('#lanjut-hasil');
  // sesi pagi, siang, malam: 10 kartu masing-masing (Ingat semua)
  for (const nama of ['Sesi pagi', 'Sesi siang', 'Sesi malam']) {
    cek(`Alur: ${nama} dimulai`, (await page.textContent('.alur h1')).includes(nama));
    await page.click('#mulai');
    if (process.env.FOTO && nama === 'Sesi pagi') { await page.click('#balik'); await page.screenshot({ path: `${process.env.FOTO}/alur-kartu.png` }); await page.click('#ingat'); }
    for (let i = process.env.FOTO && nama === 'Sesi pagi' ? 1 : 0; i < 10; i++) { await page.click('#balik'); await page.click('#ingat'); }
    await page.click('#lanjut-hasil');
  }
  // bunpou (bila hari 3 punya pola) lalu kuis
  while ((await page.textContent('.alur h1')).includes('Bunpou')) {
    await page.click('#mulai');
    if (process.env.FOTO && !globalThis.__f2) { globalThis.__f2 = 1; await page.screenshot({ path: `${process.env.FOTO}/alur-bunpou.png` }); }
    cek('Bunpou: rumus pola tampil', !!(await page.$('.kartu-kata .rumus')) && /\+/.test(await page.textContent('.kartu-kata .rumus')));
    while (await page.$('#paham')) await page.click('#paham');
    await page.click('#lanjut-hasil');
  }
  await kerjakanEkstra(page);
  if (/Dokkai/.test(await page.textContent('.alur h1'))) {     // N3 kini punya dokkai tiap hari
    await page.click('#mulai'); await page.click('#mulai-soal');
    for (let i = 0; i < 3; i++) {
      const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
      await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal');
    }
    await page.click('#lanjut-hasil');
    await page.click('#lanjut-hasil').catch(() => {});
  }
  await kerjakanChoukai(page);
  cek('Alur: kuis harian dimulai', /Kuis harian/.test(await page.textContent('.alur h1')));
  await page.click('#mulai');
  for (let i = 0; i < 10; i++) await jawab(true);
  await page.click('#lanjut-hasil');
  cek('Alur: hari beres dirayakan', /Hari 3 beres/.test(await page.textContent('.alur h1')));
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/alur-beres.png` });
  cek('Alur: sakura jatuh', (await page.$$('.sakura')).length > 5);
  await page.click('#ke-peta');
  await page.waitForSelector('.node');
  cek('Peta: node Hari 3 hijau setelah beres', (await page.getAttribute('[data-hari="3"]', 'data-status')) === 'selesai');
  cek('Peta: runtun harian tampil', /\d+ hari beruntun/.test(await page.textContent('#runtun')));
  cek('Alur: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}


// --- Sesi berurutan: siang baru terbuka setelah pagi selesai, malam setelah siang (Hari 2, tanpa tes)
{
  const { page, ctx } = await buka('N3', { mulaiHariLalu: 1 });
  page.setDefaultTimeout(4000);
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  await ketukNode(page, 2);
  const kelas = (l) => page.getAttribute(`.langkah[data-langkah="${l}"]`, 'class');
  cek('Sesi: pagi terbuka, siang dan malam terkunci', !(await kelas('sesi1')).includes('locked') && (await kelas('sesi2')).includes('locked') && (await kelas('sesi3')).includes('locked'));
  await page.click('.langkah[data-langkah="sesi1"]');
  await page.click('#mulai');
  for (let i = 0; i < 10; i++) { await page.click('#balik'); await page.click('#ingat'); }
  await page.click('#alur-tutup');                          // tutup di layar "Sesi pagi beres"
  await page.waitForSelector('.node');
  await ketukNode(page, 2);
  cek('Sesi: setelah pagi selesai, siang terbuka, malam masih terkunci', !(await kelas('sesi2')).includes('locked') && (await kelas('sesi3')).includes('locked'));
  await ctx.close();
}


// --- Sinkron akun (2B): tarik dari server, dorong perubahan, status di Profil
{
  const hariLalu = efektif(); hariLalu.setDate(hariLalu.getDate() - 5);
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 2, akun: { baris: [{ kunci: 'hari:1', nilai: ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai'] }, { kunci: 'mulai', nilai: teks(hariLalu) }, { kunci: 'salah', nilai: ['猫'] }] } });
  page.setDefaultTimeout(4000);
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => (localStorage.getItem('app_progres_v2:tes:N3') || '').includes('sesi2'), null, { timeout: 5000 }).catch(() => {});
  const lok = await page.evaluate(() => ({ prog: JSON.parse(localStorage.getItem('app_progres_v2:tes:N3') || '{}'), mulai: localStorage.getItem('app_mulai_v2:tes:N3'), salah: JSON.parse(localStorage.getItem('app_salah_v2:tes:N3') || '[]') }));
  cek('Sinkron: langkah dari akun masuk ke perangkat', lok.prog[1] && lok.prog[1].includes('sesi2'), JSON.stringify(lok.prog));
  cek('Sinkron: tanggal mulai memakai yang paling awal', lok.mulai === teks(hariLalu), lok.mulai);
  cek('Sinkron: kata salah dari akun ikut', lok.salah.includes('猫'));
  const status = async () => { await page.click('.nav a[href="#profil"]'); return page.textContent('#catatan-sinkron'); };
  cek('Profil: status "Tersimpan di akun"', /Tersimpan di akun/.test(await status()));
  cek('Profil: tombol Keluar ada untuk akun masuk', !!(await page.$('#keluar')));
  await page.click('.nav a[href="#peta"]');
  await page.waitForSelector('.node');
  // kuis Hari 1 (semua langkah sebelumnya sudah dari akun, jadi kuis terbuka): selesaikan lalu pastikan terkirim ke akun
  await ketukNode(page, 1);
  await page.click('.langkah[data-langkah="kuis"]');
  await page.click('#mulai');
  for (let i = 0; i < 10; i++) {
    const b = await page.evaluate(() => { const e = document.querySelector('.soal'); return e ? Number(e.dataset.benar) : null; });
    if (b === null) break;
    await page.click(`.opsi[data-i="${b}"]`);
    if (i === 0) {
      await page.click('.lapor-buka');
      if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/lapor.png` });
      await page.click('[data-alasan="arti"]');
      const lp = await page.evaluate(() => ({ kirim: window.__lapor || [], antri: localStorage.getItem('app_lapor_v1:tes:N3') }));
      cek('Laporkan soal: terkirim ke akun dengan soal dan alasan', lp.kirim.length === 1 && lp.kirim[0].alasan === 'arti' && lp.kirim[0].level === 'N3' && !!lp.kirim[0].tanya && lp.antri === '[]', JSON.stringify(lp));
      cek('Laporkan soal: ada ucapan terima kasih', /sudah dicatat/.test(await page.textContent('.lapor')));
    }
    await page.click('#lanjut-soal');
  }
  await page.click('#lanjut-hasil').catch(() => {});
  await page.click('#alur-tutup').catch(() => {});
  await page.waitForFunction(() => window.__tulis.includes('hari:1') && (window.__tabel.get('hari:1') || []).includes('kuis'), null, { timeout: 4000 }).catch(() => {});
  const server = await page.evaluate(() => ({ hari1: window.__tabel.get('hari:1'), mulai: window.__tabel.get('mulai') }));
  cek('Sinkron: kuis yang baru selesai terkirim ke akun', server.hari1 && server.hari1.includes('kuis') && server.hari1.includes('sesi1'), JSON.stringify(server));
  cek('Sinkron: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}
{
  const { page, ctx } = await buka('N3', { mulaiHariLalu: 2, akun: { baris: [], gagalTulis: true } });
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.click('.nav a[href="#profil"]');
  const t = await page.textContent('#catatan-sinkron');
  cek('Profil: server menolak -> "Belum tersinkron", app tetap jalan', /Belum tersinkron/.test(t), t);
  await ctx.close();
}


// --- Fase ulang + checklist H-7 (N5, jam dibekukan 30 Jun 2027; ujian Minggu 4 Jul 2027 = 4 hari lagi)
{
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 39, sekarang: new Date(2027, 5, 30, 10, 0, 0) });   // Hari 40, materi N5 = 34 hari
  page.setDefaultTimeout(4000);
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  cek('Ulang: node hari ini ada di fase ulang', (await page.getAttribute('[data-status="hari-ini"]', 'data-fase')) === 'ulang');
  await page.click('[data-status="hari-ini"]', { force: true });
  cek('Ulang: lembar memuat satu langkah Ulang cerdas', (await page.$$('.lembar .langkah')).length === 1 && /Ulang cerdas/.test(await page.textContent('.lembar .langkah')));
  cek('H-7: checklist tampil di lembar', (await page.$$('#cek-h7 input')).length >= 5);
  await page.check('#cek-h7 input[data-cek="kartu"]');
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/ulang-h7.png` });
  const tersimpan = await page.evaluate(() => JSON.parse(localStorage.getItem('app_cek_v2:tes:N5') || '[]'));
  cek('H-7: centang tersimpan', tersimpan.includes('kartu'), JSON.stringify(tersimpan));
  await page.click('#mulai-hari');
  cek('Ulang: alur dibuka dengan Ulang cerdas', /Ulang cerdas/.test(await page.textContent('.alur h1')));
  await page.click('#mulai');
  const tipe = new Set();
  for (let i = 0; i < 20; i++) {
    const info = await page.evaluate(() => { const e = document.querySelector('.soal'); return e ? { b: Number(e.dataset.benar), t: e.dataset.tipe } : null; });
    if (!info) break;
    tipe.add(info.t);
    await page.click(`.opsi[data-i="${info.b}"]`); await page.click('#lanjut-soal');
  }
  cek('Ulang: soal 5 jenis', tipe.size === 5, [...tipe].join(','));
  await page.click('#lanjut-hasil');
  cek('Ulang: hari ulang dirayakan', /Hari 40 beres/.test(await page.textContent('.alur h1')));
  await page.click('#ke-peta');
  await page.waitForSelector('.node');
  cek('Ulang: node hari 40 hijau', (await page.getAttribute('[data-hari="40"]', 'data-status')) === 'selesai');
  cek('Ulang: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}
// H-7 tidak muncul jauh dari ujian
{
  const { page, ctx } = await buka('N5', { mulaiHariLalu: 12 });
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  await page.click('[data-status="hari-ini"]', { force: true });
  cek('H-7: tidak muncul saat ujian masih jauh', !(await page.$('#cek-h7')));
  await ctx.close();
}


// --- Dokkai: bacaan dari kata hari ini + soal (N5 Hari 1)
{
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 0, progres: { 1: ['sesi1', 'kuis'] } });
  page.setDefaultTimeout(4000);
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  await ketukNode(page, 1);
  cek('Dokkai: langkah Dokkai ada di lembar Hari 1', !!(await page.$('.langkah[data-langkah="dokkai"]')));
  await page.click('#mulai-hari');
  await page.click('#mulai');
  for (const _ of [2, 3]) {
    for (let i = 0; i < 10; i++) { await page.click('#balik'); await page.click('#ingat'); }
    await page.click('#lanjut-hasil');
    if (_ < 3) await page.click('#mulai');
  }
  while ((await page.textContent('.alur h1')).includes('Bunpou')) {
    await page.click('#mulai');
    while (await page.$('#paham')) await page.click('#paham');
    await page.click('#lanjut-hasil');
  }
  await kerjakanEkstra(page);
  cek('Dokkai: langkah Dokkai dimulai setelah bunpou', /Dokkai/.test(await page.textContent('.alur h1')));
  await page.click('#mulai');
  cek('Dokkai: judul dan teks bacaan tampil', /すいぞくかん/.test(await page.textContent('.bacaan h1')) && /水族館/.test(await page.textContent('.teks-bacaan')));
  cek('Dokkai: kata hari ini tampil dengan arti', (await page.$$('.kata-hari .chip')).length >= 5);
  cek('Dokkai: terjemahan tersembunyi dulu', await page.isHidden('#terjemah'));
  await page.click('#lihat-arti');
  cek('Dokkai: terjemahan bisa dibuka', await page.isVisible('#terjemah'));
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/dokkai.png` });
  await page.click('#mulai-soal');
  for (let i = 0; i < 2; i++) {
    const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
    await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal');
  }
  cek('Dokkai: hasil soal bacaan', /Dokkai selesai/.test(await page.textContent('.alur h1')));
  await page.click('#lanjut-hasil');                  // beres -> berikutnya Choukai
  await page.click('#lanjut-hasil').catch(() => {});
  await kerjakanChoukai(page);
  cek('Hari 1: semua tambahan selesai -> hari beres', /Hari 1 beres/.test(await page.textContent('.alur h1')), await page.textContent('.alur h1'));
  cek('Dokkai: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Circular reveal: layar belajar terbuka dari titik ketukan, lalu lapisannya hilang; mati bila gerakan dikurangi
{
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 0 });
  await page.waitForSelector('#lanjut');
  const intip = () => page.evaluate(() => new Promise((r) => { const mulai = performance.now(); const lihat = () => { const l = document.querySelector('.ungkap-warna'), a = l && l.getAnimations()[0]; if (a || performance.now() - mulai > 1500) r(a ? a.effect.getKeyframes().map((k) => k.clipPath) : null); else requestAnimationFrame(lihat); }; lihat(); }));
  const kotak = await (await page.$('#lanjut')).boundingBox(), x = Math.round(kotak.x + 40), y = Math.round(kotak.y + 20);
  const janji = intip(); await page.mouse.click(x, y); const bk = await janji;
  cek('Ungkap: lingkaran warna mulai dari titik ketukan', !!bk && bk[0].includes(`at ${x}px ${y}px`) && /circle\(0px/.test(bk[0]), JSON.stringify(bk));
  if (process.env.FOTO) { await page.waitForTimeout(150); await page.screenshot({ path: `${process.env.FOTO}/ungkap-1.png` }); await page.waitForTimeout(100); await page.screenshot({ path: `${process.env.FOTO}/ungkap-2.png` }); }
  await page.waitForFunction(() => !document.querySelector('.ungkap-warna'), null, { timeout: 4000 });
  cek('Ungkap: selesai tanpa sisa, layar terlihat penuh', await page.evaluate(() => getComputedStyle(document.querySelector('.alur')).clipPath === 'none' && !document.querySelector('.terungkap')));
  const j2 = intip(); await page.click('#mulai'); const m = await j2;
  cek('Ungkap: tombol Mulai juga membuka melingkar', !!m, JSON.stringify(m));
  await page.waitForFunction(() => !document.querySelector('.ungkap-warna'), null, { timeout: 4000 });
  await page.click('#alur-tutup');
  await page.evaluate(() => document.body.classList.add('diam'));
  await page.click('#lanjut'); await page.waitForSelector('.alur');
  cek('Ungkap: kurangi gerakan -> tanpa animasi', !(await page.$('.ungkap-warna')) && !!(await page.$('#mulai')));
  cek('Ungkap: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Menu bawah: menu aktif melebar dan menampilkan label; elemennya dipakai ulang supaya beranimasi
{
  for (const width of [320, 390]) {
    const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 1, ukuran: { width, height: 844 } });
    await page.waitForSelector('.node');
    const ukur = () => page.evaluate(() => [...document.querySelectorAll('.nav a')].map((a) => { const s = a.querySelector('span'), k = a.getBoundingClientRect(), t = s.getBoundingClientRect(); return { n: s.textContent, aktif: a.classList.contains('aktif'), kini: a.getAttribute('aria-current'), l: Math.round(k.width), label: Math.round(t.width), utuh: s.scrollWidth <= s.clientWidth + 1, r: k.right }; }));
    const diam = async () => { await page.waitForTimeout(50); await page.evaluate(() => Promise.all(document.querySelector('.nav').getAnimations({ subtree: true }).map((x) => x.finished.catch(() => {})))); };   // tunggu animasi melebar selesai
    const rapi = (u, n) => u.every((x) => (x.n === n ? x.aktif && x.kini === 'page' && x.label > 20 && x.utuh : !x.aktif && !x.kini && x.label === 0 && x.l >= 40 && x.l < u.find((y) => y.n === n).l)) && u.every((x) => x.r <= width);
    await diam();
    cek(`Menu ${width}: hanya Peta yang melebar dengan label`, rapi(await ukur(), 'Peta'), JSON.stringify(await ukur()));
    await page.evaluate(() => { window.__nav = document.querySelector('.nav'); });
    for (const n of ['Pustaka', 'Latihan', 'Belajar', 'Profil']) {
      await page.click(`.nav a[href="#${n.toLowerCase()}"]`); await diam();
      cek(`Menu ${width}: ${n} melebar, yang lain menciut`, rapi(await ukur(), n), JSON.stringify(await ukur()));
      if (n === 'Latihan' && process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/nav-${width}.png` });
    }
    cek(`Menu ${width}: elemen menu dipakai ulang`, await page.evaluate(() => window.__nav === document.querySelector('.nav')));
    await page.click('.nav a[href="#peta"]'); await page.waitForSelector('.node');
    cek(`Menu ${width}: kembali ke Peta tanpa galat`, galat.length === 0 && !!(await page.$('.isi.peta-layar')), galat.join(' | '));
    await ctx.close();
  }
}

// --- Layar pembuka: tampil selama data dimuat, lalu tersapu ke atas; juga saat data gagal dimuat dan saat gerakan dikurangi
{
  for (const mode of ['biasa', 'gagal', 'diam']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: mode === 'diam' ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage(), galat = []; page.on('pageerror', (e) => galat.push(e.message));
    let lepas; const tahan = new Promise((r) => { lepas = r; });
    await page.route('**/aset/v2/data-n5.json*', async (r) => { await tahan; return mode === 'gagal' ? r.fulfill({ status: 500, body: 'x' }) : r.fallback(); });
    await page.route('**/n3-auth.js*', (r) => r.abort());                    // tanpa akun, halaman akan dialihkan ke login
    await page.addInitScript(() => { localStorage.setItem('n3_level', 'N5'); localStorage.setItem('n3_username', 'tes'); localStorage.setItem('app_kenalan_v1:tes:semua', '1'); });
    await page.goto(`${URL_DASAR}/app/index.html`);
    await page.waitForTimeout(300);
    cek(`Pembuka ${mode}: menutup layar selama memuat`, await page.evaluate(() => { const e = document.elementFromPoint(195, 420); return !!(e && e.closest('#pembuka')) && !document.querySelector('.node'); }));
    if (mode === 'biasa' && process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/muat-0.png` });
    const klip = page.evaluate(() => new Promise((r) => { const t = performance.now(); const lihat = () => { const p = document.getElementById('pembuka'), a = p && p.getAnimations()[0]; if (a || !p || performance.now() - t > 5000) r(a ? a.effect.getKeyframes().map((k) => k.clipPath) : null); else requestAnimationFrame(lihat); }; lihat(); }));
    lepas(); const k = await klip;
    cek(`Pembuka ${mode}: ${mode === 'diam' ? 'langsung hilang tanpa animasi' : 'tersapu ke atas'}`, mode === 'diam' ? k === null : !!k && /100%/.test(k[1]), JSON.stringify(k));
    if (mode === 'biasa' && process.env.FOTO) { await page.waitForTimeout(330); await page.screenshot({ path: `${process.env.FOTO}/muat-1.png` }); }
    await page.waitForFunction(() => !document.getElementById('pembuka'), null, { timeout: 5000 });
    cek(`Pembuka ${mode}: halaman di baliknya siap`, mode === 'gagal' ? !!(await page.$('#coba')) : !!(await page.$('.node')));
    cek(`Pembuka ${mode}: tanpa galat JS`, galat.length === 0, galat.join(' | '));
    await ctx.close();
  }
}

// --- iPhone terpasang yang salah melaporkan tinggi (793 dari 852): menu, layar belajar, dan pembuka memenuhi layar
{
  const ctx = await browser.newContext({ viewport: { width: 393, height: 793 }, screen: { width: 393, height: 852 }, serviceWorkers: 'block' });
  const page = await ctx.newPage(); page.setDefaultTimeout(4000);
  await page.route('**/n3-auth.js*', (r) => r.abort());
  await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true }); localStorage.setItem('n3_level', 'N5'); localStorage.setItem('n3_username', 'tes'); localStorage.setItem('app_kenalan_v1:tes:semua', '1'); });
  let lepas; const tahan = new Promise((r) => { lepas = r; });
  await page.route('**/data-n5.json', async (r) => { await tahan; await r.continue(); });
  await page.goto(`${URL_DASAR}/app/index.html`, { waitUntil: 'commit' }); await page.waitForSelector('#pembuka'); await page.waitForLoadState('domcontentloaded');
  const muat = await page.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), w = (e) => getComputedStyle(e).backgroundColor; return { atas: r('#pembuka').top, bawah: Math.round(r('#pembuka').bottom), lebar: r('#pembuka').width, html: w(document.documentElement), body: w(document.body), teks: w(document.querySelector('#app>.memuat')), t: Math.round(r('#app>.memuat').height) }; });
  cek('Memuat peta: layar hijau penuh sampai tepi, latar dokumen dan layar di baliknya ikut hijau', muat.atas === 0 && muat.bawah >= 852 && muat.lebar === 393 && [muat.html, muat.body, muat.teks].every((x) => x === 'rgb(88, 204, 2)') && muat.t === 852, JSON.stringify(muat));
  lepas();
  await page.waitForSelector('.node');
  await page.waitForFunction(() => !document.getElementById('pembuka'));
  cek('Memuat peta: setelah selesai latar kembali putih', (await page.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(255, 255, 255)');
  const bawah = (q) => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().bottom), q);
  cek('Layar penuh: menu bawah menempel di tepi layar sebenarnya', (await bawah('.nav')) === 852, String(await bawah('.nav')));
  // iPhone hanya menggambar sampai batas dokumen: dokumen harus setinggi layar, dan tidak ada lapisan `fixed` yang keluar darinya.
  cek('Layar penuh: dokumen ikut setinggi layar', await page.evaluate(() => [document.documentElement, document.body, document.getElementById('app')].every((e) => Math.round(e.getBoundingClientRect().height) === 852)));
  await page.waitForFunction(() => !document.getElementById('pembuka'));
  await page.click('#lanjut'); await page.waitForSelector('.alur');
  cek('Layar penuh: tidak ada lapisan fixed yang melewati batas gambar', await page.evaluate(() => ![...document.querySelectorAll('body *')].some((e) => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().bottom > innerHeight)));
  cek('Layar penuh: layar belajar ikut penuh', (await bawah('.alur')) === 852, String(await bawah('.alur')));
  // Halaman kegeser setinggi bilah jam (misalnya setelah papan ketik ditutup): harus kembali sendiri.
  await page.evaluate(() => scrollTo(0, 59)); await page.waitForTimeout(400);
  cek('Layar penuh: halaman yang kegeser kembali ke tempatnya', (await page.evaluate(() => scrollY)) === 0 && (await bawah('.alur')) === 852, String(await bawah('.alur')));
  await page.click('#alur-tutup'); await page.click('.nav a[href="#pustaka"]'); await page.click('#cari');
  await page.evaluate(() => scrollTo(0, 59)); await page.waitForTimeout(400);
  cek('Layar penuh: selama mengetik halaman boleh bergeser', (await page.evaluate(() => scrollY)) === 59);
  await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(500);
  cek('Layar penuh: selesai mengetik, menu kembali ke tepi bawah', (await page.evaluate(() => scrollY)) === 0 && (await bawah('.nav')) === 852, String(await bawah('.nav')));
  await page.setViewportSize({ width: 393, height: 852 }); await page.waitForTimeout(200);
  cek('Layar penuh: tetap pas bila iOS melapor benar', (await bawah('.nav')) === 852);
  await ctx.close();
}

// --- iPhone terpasang: innerHeight sudah benar (852) tetapi satuan dvh masih kurang (793)
{
  const ctx = await browser.newContext({ viewport: { width: 393, height: 793 }, screen: { width: 393, height: 852 }, serviceWorkers: 'block' });
  const page = await ctx.newPage(); page.setDefaultTimeout(4000);
  await page.route('**/n3-auth.js*', (r) => r.abort());
  await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true }); Object.defineProperty(window, 'innerHeight', { get: () => 852 }); localStorage.setItem('n3_level', 'N5'); localStorage.setItem('n3_username', 'tes'); localStorage.setItem('app_kenalan_v1:tes:semua', '1'); });
  await page.goto(`${URL_DASAR}/app/index.html`); await page.waitForSelector('.node');
  const b = await page.evaluate(() => Math.round(document.querySelector('.nav').getBoundingClientRect().bottom));
  cek('Layar penuh: menu tetap di tepi walau hanya dvh yang salah', b === 852, String(b));
  await ctx.close();
}

// --- Hapus akun: sandi dicek, data akun ini di perangkat hilang, data akun lain tetap
{
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 2, hash: '#profil', akun: { baris: [] } });
  await page.waitForSelector('#hapus-akun summary', { timeout: 5000 });
  await page.evaluate(() => { for (const k of ['app_progres_v2:tes_dua:N5', 'app_progres_v2:tes:N3', 'n3_level_tes', 'n3_level_tes_dua', 'study_time_tes_2026-01-01', 'study_time_tes_dua_2026-01-01']) localStorage.setItem(k, '1'); });
  cek('Hapus akun: tertutup sampai dibuka', !(await page.isVisible('#hapus-ya')));
  await page.click('#hapus-akun summary');
  if (process.env.FOTO) { await page.locator('#hapus-akun').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.FOTO}/hapus-akun.png` }); }
  await page.fill('#sandi-hapus', 'salah1'); await page.click('#hapus-ya');
  await page.waitForSelector('#pesan-hapus:not([hidden])');
  cek('Hapus akun: sandi salah ditolak, akun tetap', /Sandi salah/.test(await page.textContent('#pesan-hapus')) && (await page.evaluate(() => localStorage.getItem('n3_username'))) === 'tes');
  await page.fill('#sandi-hapus', 'rahasia'); await page.click('#hapus-ya');
  await page.waitForURL(/login\.html\?dihapus=1/, { timeout: 5000 });
  const sisa = (await page.evaluate(() => Object.keys(localStorage))).filter((k) => !['app_mulai_v2:tes:N5', 'app_kenalan_v1:tes:semua'].includes(k));   // yang ini diisi ulang oleh skrip awal tes di tiap halaman
  cek('Hapus akun: data akun ini bersih dari perangkat', !sisa.some((k) => k.includes(':tes:') || ['n3_level_tes', 'study_time_tes_2026-01-01'].includes(k)), sisa.join(' '));
  cek('Hapus akun: data akun lain tetap ada', ['app_progres_v2:tes_dua:N5', 'n3_level_tes_dua', 'study_time_tes_dua_2026-01-01'].every((k) => sisa.includes(k)), sisa.join(' '));
  cek('Hapus akun: halaman masuk memberi kabar', /sudah dihapus/.test(await page.textContent('#lencanaTingkat')));
  cek('Hapus akun: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}
{
  const { page, ctx } = await buka('N5', { mulaiHariLalu: 2, hash: '#profil', akun: { baris: [], tanpaHapus: true } });
  await page.waitForSelector('#hapus-akun summary', { timeout: 5000 });
  await page.click('#hapus-akun summary'); await page.fill('#sandi-hapus', 'rahasia'); await page.click('#hapus-ya');
  await page.waitForSelector('#pesan-hapus:not([hidden])');
  cek('Hapus akun: SQL belum dipasang -> pesan jelas, akun tetap', /belum aktif/.test(await page.textContent('#pesan-hapus')) && (await page.evaluate(() => localStorage.getItem('n3_username'))) === 'tes');
  await ctx.close();
}

// --- Responsif: semua ukuran iPhone
const IPHONE = [[320, 568, 'iPhone 5/SE1'], [375, 667, 'iPhone SE/8'], [375, 812, 'iPhone X/mini'], [390, 844, 'iPhone 12-14'], [393, 852, 'iPhone 15/16'], [402, 874, 'iPhone 16 Pro'], [414, 896, 'iPhone 11/XR'], [428, 926, 'iPhone 12-14 Pro Max'], [430, 932, 'iPhone 15/16 Plus'], [844, 390, 'iPhone landscape']];
for (const [width, height, nama] of IPHONE) {
  const { page, ctx } = await buka('N3', { ukuran: { width, height } });
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  const u = await page.evaluate(() => {
    const r = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
    const nodes = [...document.querySelectorAll('.node')].map((e) => e.getBoundingClientRect());
    return {
      lebarDok: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight,
      nodeKeluar: nodes.filter((b) => b.left < -0.5 || b.right > innerWidth + 0.5).length,
      cta: r('#lanjut'), nav: r('.nav'), hariIni: r('[data-status="hari-ini"]'),
    };
  });
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/hp-${width}x${height}.png` });
  const sel = `${nama} ${width}x${height}`;
  cek(`${sel}: tanpa gulir horizontal`, u.lebarDok <= u.iw, `${u.lebarDok}>${u.iw}`);
  cek(`${sel}: semua node di dalam layar`, u.nodeKeluar === 0, String(u.nodeKeluar));
  cek(`${sel}: tombol utama utuh di layar`, u.cta && u.cta.t >= 0 && u.cta.b <= u.ih + 0.5, JSON.stringify(u.cta));
  cek(`${sel}: navigasi utuh di layar`, u.nav && u.nav.b <= u.ih + 0.5 && u.nav.t >= 0, JSON.stringify(u.nav));
  cek(`${sel}: node hari ini terlihat`, u.hariIni && u.hariIni.t >= 0 && u.hariIni.b <= u.cta.t + 1, JSON.stringify(u.hariIni));
  await ctx.close();
}

// --- Desktop
for (const [width, height] of [[1024, 768], [1280, 800], [1440, 900], [1920, 1080]]) {
  const { page, ctx } = await buka('N3', { ukuran: { width, height }, progres: { 1: langkahWajib(1, { adaBunpou: true, adaDokkai: true }) } });
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  const u = await page.evaluate(() => {
    const r = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width }; };
    return { lebarDok: document.documentElement.scrollWidth, iw: innerWidth, nav: r('.nav'), panel: r('#panel'), peta: r('#peta'), tirai: !!document.querySelector('.tirai'),
      langkah: document.querySelectorAll('#panel .langkah').length, teksPanel: (document.querySelector('#panel') || {}).textContent || '' };
  });
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/desktop-${width}x${height}.png` });
  const sel = `Desktop ${width}x${height}`;
  cek(`${sel}: tanpa gulir horizontal`, u.lebarDok <= u.iw);
  cek(`${sel}: menu di sisi kiri`, u.nav && u.nav.l < 40 && u.nav.w < 320 && u.nav.t < 60, JSON.stringify(u.nav));
  cek(`${sel}: panel hari ini di kanan`, u.panel && u.peta && u.panel.l >= u.peta.r - 1 && /Hari 13/.test(u.teksPanel), JSON.stringify(u.panel));
  cek(`${sel}: panel berisi 9 langkah hari ini`, u.langkah === 9, String(u.langkah));
  cek(`${sel}: tanpa tirai/lembar bawah`, !u.tirai);
  await ketukNode(page, 1);
  const teks1 = (await page.textContent('#panel h1')).trim();
  cek(`${sel}: ketuk node mengganti panel (Hari 1)`, teks1 === 'Hari 1', teks1);
  if (width === 1280) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const nav = await page.evaluate(() => document.querySelector('.nav').getBoundingClientRect().top);
    cek('Ubah ukuran 1280 -> 390: menu pindah ke bawah', nav > 500, String(nav));
  }
  await ctx.close();
}

// --- Profil: saklar suara tersimpan, juga saat n3-auth.js gagal dimuat (CDN mati/offline)
for (const tanpaAuth of [false, true]) {
  const { page, ctx } = await buka('N3', { hash: '#profil', tanpaAuth });
  await page.waitForSelector('#saklar-suara', { timeout: 5000 }).catch(() => {});
  await page.click('#saklar-suara').catch(() => {});
  const nilai = await page.evaluate(() => localStorage.getItem('app_suara:tes:N3'));
  cek(`Profil${tanpaAuth ? ' (tanpa n3-auth)' : ''}: saklar suara menyimpan pilihan`, nilai === '0', String(nilai));
  await page.reload();
  await page.waitForSelector('#saklar-suara', { timeout: 5000 }).catch(() => {});
  cek(`Profil${tanpaAuth ? ' (tanpa n3-auth)' : ''}: pilihan tetap setelah muat ulang`, (await page.isChecked('#saklar-suara').catch(() => true)) === false);
  await ctx.close();
}

// --- Pustaka, Latihan, Profil (N5, hari ke-5; hari 1-4 sudah beres)
{
  const prog = {};
  for (const h of [1, 2, 3, 4]) prog[h] = langkahWajib(h, { adaBunpou: true, adaDokkai: true });
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 4, progres: prog, hash: '#pustaka' });
  await page.waitForSelector('#cari');
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/pustaka.png` });
  cek('Pustaka: kosakata hari terbuka tampil', (await page.$$('.baris-kata')).length >= 100);
  cek('Pustaka: hari belum terbuka tidak tampil', !(await page.$('.grup[data-hari="6"]')));
  await page.fill('#cari', 'zzzzzz');
  cek('Pustaka: pencarian tanpa hasil memberi pesan', /Tidak ada yang cocok/.test(await page.textContent('#isi-pustaka')));
  await page.fill('#cari', '');
  await page.click('[data-tab="bunpou"]');
  cek('Pustaka: tab Bunpou tampil', (await page.$$('#isi-pustaka details')).length > 0);
  await page.click('[data-tab="dokkai"]');
  cek('Pustaka: tab Dokkai memuat bacaan', (await page.$$('#isi-pustaka details')).length >= 1);
  await page.goto(page.url().replace('#pustaka', '#latihan'));
  await page.waitForSelector('#lat-acak');
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/latihan.png` });
  await page.click('#lat-acak');
  await page.waitForSelector('.soal');
  cek('Latihan: kuis acak menampilkan soal', !!(await page.$('.soal')));
  for (let i = 0; i < 20; i++) {
    const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
    await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal');
  }
  cek('Latihan: hasil kuis tampil', /Kuis acak selesai/.test(await page.textContent('.alur h1')));
  await page.click('#selesai-latihan');
  cek('Latihan: kembali ke menu setelah selesai', !!(await page.$('#lat-acak')) && !(await page.$('.alur')));
  await page.goto(page.url().replace('#latihan', '#profil'));
  await page.waitForSelector('#statistik');
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/profil.png` });
  cek('Profil: statistik hari beres', /4\s*hari beres/.test(await page.textContent('#statistik')));
  cek('Profil: pencapaian menampilkan level dan lencana', /Level \d+/.test(await page.textContent('#pencapaian')) && (await page.$$('.lencana-i.didapat')).length >= 1);
  cek('Pustaka/Latihan/Profil: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Pembelajaran: kana hanya N5, kanji membawa level
{
  const { page, ctx, galat } = await buka('N5', { hash: '#belajar' });
  await page.waitForSelector('.daftar .tautan');
  const href = () => page.$$eval('.daftar .tautan', (a) => a.map((x) => x.getAttribute('href')));
  const n5 = await href();
  cek('Belajar N5: ada Kana', n5.includes('#kana'));
  cek('Belajar: kanji dibuka di dalam app', n5.includes('#kanji'));
  cek('Belajar: bicara dibuka di dalam app', n5.includes('#bicara') && !n5.some((h) => /bicara\.html/.test(h)));
  cek('Belajar: tidak ada tautan ke halaman lama untuk kanji/tulis', !n5.some((h) => /tulis\.html|fitur\/kanji\.html/.test(h)));
  await ctx.close();
  const b4 = await buka('N4', { hash: '#belajar' });
  await b4.page.waitForSelector('.daftar .tautan');
  const n4 = await b4.page.$$eval('.daftar .tautan', (a) => a.map((x) => x.textContent));
  cek('Belajar N4: Kana tidak muncul', !n4.some((t) => /^Kana/.test(t)));
  await b4.ctx.close();
}

// --- Kursus Kana (N5): daftar berurutan, kartu huruf, kuis, buka pelajaran berikutnya
{
  const { page, ctx, galat } = await buka('N5', { hash: '#belajar' });
  await page.waitForSelector('.daftar .tautan');
  cek('Kana: kartu Kana di tab Belajar membuka #kana', (await page.$$eval('.daftar .tautan', (a) => a.map((x) => x.getAttribute('href')))).includes('#kana'));
  await page.click('.daftar .tautan[href="#kana"]');
  await page.waitForSelector('.pelajaran');
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/kana-daftar.png` });
  cek('Kana: 10 pelajaran', (await page.$$('.pelajaran')).length === 10);
  cek('Kana: hanya pelajaran 1 yang terbuka', (await page.$$('.pelajaran:not(.terkunci)')).length === 1);
  cek('Kana: nav Belajar tetap aktif', /Belajar/.test(await page.textContent('.nav a.aktif')));
  await page.click('.pelajaran[data-id="1"]');
  cek('Kana: pelajaran 1 membuka intro', /Hiragana 1/.test(await page.textContent('.alur h1')));
  await page.click('#mulai');
  for (let i = 0; i < 15; i++) {
    if (i === 0 && process.env.FOTO) { await page.click('#balik'); await page.screenshot({ path: `${process.env.FOTO}/kana-kartu.png` }); await page.click('#ingat'); continue; }
    await page.click('#balik'); await page.click('#ingat');
  }
  await page.waitForSelector('.soal');
  cek('Kana: kuis tampil setelah 15 kartu', !!(await page.$('.soal')));
  for (let i = 0; i < 12; i++) {
    if (i === 0 && process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/kana-soal.png` });
    const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
    await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal');
  }
  cek('Kana: lulus kuis', /Lulus/.test(await page.textContent('.alur h1')));
  await page.click('#selesai-latihan');
  cek('Kana: pelajaran 1 ditandai selesai, 2 terbuka', (await page.$$('.pelajaran.beres')).length === 1 && (await page.$$('.pelajaran:not(.terkunci)')).length === 2);
  const tersimpan = await page.evaluate(() => localStorage.getItem('app_kana_v2:tes:N5'));
  cek('Kana: progres tersimpan lokal', /"1":\["kuis"\]/.test(tersimpan || ''), String(tersimpan));
  cek('Kana: kata salah kosakata tidak tercemar huruf kana', !(await page.evaluate(() => localStorage.getItem('app_salah_v2:tes:N5'))));
  cek('Kana: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
  const b4 = await buka('N4', { hash: '#kana' });
  await b4.page.waitForTimeout(500);
  cek('Kana: N4 diarahkan kembali ke Belajar', /#belajar/.test(b4.page.url()));
  await b4.ctx.close();
}

// --- Latihan tulis kana: demo urutan, jiplak, tulis tanpa panduan, penilaian
{
  const { page, ctx, galat } = await buka('N5', { hash: '#kana' });
  await page.waitForSelector('.pelajaran');
  cek('Tulis: tombol tulis hanya di pelajaran yang terbuka', (await page.$$('.tulis-pel')).length === 1);
  await page.click('.tulis-pel[data-id="1"]');
  await page.waitForSelector('#mulai-tulis');
  cek('Tulis: demo menampilkan goresan bernomor', (await page.$$('.papan .nomor text')).length >= 1 && /urutan/i.test(await page.textContent('.tulis .kecil')));
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/tulis-demo.png` });
  const gambar = async (acak) => {       // gambar tepat di atas panduan (atau coret-coret bila acak)
    const goresan = await page.evaluate(() => {
      const k = document.querySelector('#kanvas').getBoundingClientRect();
      return [...document.querySelectorAll('.panduan path')].map((p) => {
        const n = p.getTotalLength(), a = [];
        for (let l = 0; l <= n; l += 3) { const t = p.getPointAtLength(l); a.push([k.left + (t.x / 109) * k.width, k.top + (t.y / 109) * k.height]); }
        return a;
      });
    });
    const pakai = acak ? [goresan[0].slice(0, 2)] : goresan;
    for (const g of pakai) {
      await page.mouse.move(g[0][0], g[0][1]); await page.mouse.down();
      for (const [x, y] of g.slice(1)) await page.mouse.move(x, y);
      if (acak) await page.mouse.move(g[0][0] + 1, g[0][1] + 1);
      await page.mouse.up();
    }
  };
  // percobaan gagal dulu: coretan pendek -> pesan jumlah goresan -> Lewati
  await page.click('#mulai-tulis');
  await page.waitForSelector('#kanvas');
  await gambar(true);
  await page.click('#periksa');
  cek('Tulis: coretan asal ditolak dengan petunjuk', /Jumlah goresan|Kemiripan/.test(await page.textContent('#umpan-tulis')) && !!(await page.$('#lewati')));
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/tulis-gagal.png` });
  await page.click('#lewati');                         // huruf pertama dilewati -> hasil akhir "selesai", bukan "rapi"
  for (let i = 1; i < 15; i++) {
    await page.click('#mulai-tulis'); await page.waitForSelector('#kanvas');
    await gambar(false); await page.click('#periksa');
    if (i === 1) cek('Tulis: jiplak tepat lulus', /Bagus/.test(await page.textContent('#umpan-tulis')), await page.textContent('#umpan-tulis'));
    await page.click('#lanjut-tulis');
    await page.waitForSelector('#kanvas');
    cek(`Tulis ${i}: putaran tanpa panduan menyembunyikan garis`, await page.isHidden('.panduan'));
    await gambar(false); await page.click('#periksa'); await page.click('#lanjut-tulis');
  }
  cek('Tulis: huruf yang dilewati = latihan selesai (bukan rapi)', /Latihan selesai/.test(await page.textContent('.alur h1')));
  await page.click('#selesai-tulis');
  cek('Tulis: belum ditandai sudah karena ada yang dilewati', !(await page.$('.tulis-pel.beres')));
  // ulang penuh dan lulus semua
  await page.click('.tulis-pel[data-id="1"]');
  for (let i = 0; i < 15; i++) {
    await page.click('#mulai-tulis'); await page.waitForSelector('#kanvas');
    await gambar(false); await page.click('#periksa'); await page.click('#lanjut-tulis'); await page.waitForSelector('#kanvas');
    await gambar(false); await page.click('#periksa'); await page.click('#lanjut-tulis');
  }
  cek('Tulis: semua lulus = Tulisanmu rapi', /rapi/.test(await page.textContent('.alur h1')));
  await page.click('#selesai-tulis');
  cek('Tulis: pelajaran ditandai sudah ditulis', !!(await page.$('.tulis-pel.beres')));
  cek('Tulis: progres tersimpan', /tulis/.test((await page.evaluate(() => localStorage.getItem('app_kana_v2:tes:N5'))) || ''));
  cek('Tulis: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Kanji di dalam app: daftar per hari, rincian, latihan tulis
{
  const { page, ctx, galat } = await buka('N5', { hash: '#kanji' });
  await page.waitForSelector('.kj');
  cek('Kanji: 20 hari untuk N5', (await page.$$('.kj-hari')).length === 20);
  cek('Kanji: hari 1 berisi 10 kanji', (await page.$$('.kj-hari:first-child .kj')).length === 10);
  cek('Kanji: tidak ada kuis kanji lagi (kartu campur maupun tombol per hari)', (await page.$('#kj-kuis-campur')) === null && (await page.$('.kj-kuis-hari')) === null);
  cek('Kanji: belum ada tanda sebelum hari ditulis semua', (await page.$$('.kj-tanda')).length === 0);
  await page.evaluate(() => localStorage.setItem('app_kanji_v2:tes:N5', '[1,3]'));
  await page.reload(); await page.waitForSelector('.kj');
  cek('Kanji: hari yang sudah ditulis semua diberi tanda ✓ (hari 1 dan 3)', (await page.$$('.kj-tanda')).length === 2 && /Hari ini sudah selesai/.test(await page.textContent('.kj-hari:first-child')) && !/Hari ini sudah selesai/.test(await page.textContent('.kj-hari:nth-child(2)')));
  cek('Kanji: nav Belajar tetap aktif', /Belajar/.test(await page.textContent('.nav a.aktif')));
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/kanji-daftar.png` });
  await page.click('.kj[data-k="中"]');
  await page.waitForSelector('.kj-besar .papan');
  cek('Kanji: rincian menampilkan bacaan on dan contoh kata', /チュウ/.test(await page.textContent('.alur')) && (await page.$$('.kj-kata li')).length >= 1);
  cek('Kanji: goresan bernomor', (await page.$$('.papan .nomor text')).length === 4);
  if (process.env.FOTO) { await page.waitForTimeout(2200); await page.screenshot({ path: `${process.env.FOTO}/kanji-rincian.png` }); }
  await page.click('#kj-tulis');
  await page.waitForSelector('#mulai-tulis');
  cek('Kanji: latihan tulis membuka demo goresan', (await page.$$('.papan .nomor text')).length === 4);
  await page.click('.tutup');
  cek('Kanji: tutup latihan kembali ke daftar', !!(await page.$('.kj-hari')) && !(await page.$('.alur')));
  await page.click('.kj-tulis[data-hari="1"]');
  await page.waitForSelector('#mulai-tulis');
    await page.click('.tutup');
  cek('Kanji: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
  const b3 = await buka('N3', { hash: '#kanji' });
  await b3.page.waitForSelector('.kj');
  cek('Kanji: N3 memuat 42 hari', (await b3.page.$$('.kj-hari')).length === 42);
  await b3.ctx.close();
}

// --- Bicara di dalam app: pilih hari, nilai sendiri (mic tidak ada di peramban uji), kata salah tercatat
{
  const { page, ctx, galat } = await buka('N5', { hash: '#bicara' });
  await page.waitForSelector('#bc-hari');
  cek('Bicara: nav Belajar tetap aktif', /Belajar/.test(await page.textContent('.nav a.aktif')));
  cek('Bicara: tombol kata salah mati saat belum ada', await page.isDisabled('#bc-salah'));
  await page.click('#bc-mulai-hari');
  await page.waitForSelector('#bc-mic');
  cek('Bicara: kartu menampilkan terjemahan dan kata target', /Pakai kata/.test(await page.textContent('.alur-badan')));
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/bicara.png` });
  // Pengenal suara tiruan supaya hasilnya sama di peramban mana pun: `galat` kosong = terus mendengarkan.
  const micTiruan = (galat) => page.evaluate((g) => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { if (g) setTimeout(() => { this.onerror && this.onerror({ error: g }); this.onend && this.onend(); }, 0); } stop() {} abort() {} }; }, galat);
  await micTiruan('');
  await page.click('#bc-mic');
  cek('Bicara: selama mendengarkan, tombol mic menjadi Kirim voice', /Kirim voice/.test(await page.textContent('#bc-mic')));
  await page.click('#bc-manual');          // bosan bicara: pindah ke penilaian sendiri saat mendengarkan
  await page.waitForSelector('#bc-belum');
  cek('Bicara: pindah ke penilaian sendiri dengan kalimat benar', !!(await page.$('.bc-benar')));
  await page.click('#bc-sudah');
  await micTiruan('not-allowed');
  await page.waitForSelector('#bc-mic'); await page.click('#bc-mic');
  await page.waitForSelector('#bc-belum');
  cek('Bicara: mic ditolak -> otomatis ke penilaian sendiri', /Mic tidak bisa dipakai/.test(await page.textContent('.alur-badan')) && !!(await page.$('.bc-benar')));
  await page.click('#bc-belum');
  for (let i = 0; i < 80 && !(await page.$('#bc-beres')); i++) {
    await page.waitForSelector('#bc-manual, #bc-beres');
    if (await page.$('#bc-beres')) break;
    await page.click('#bc-manual'); await page.click('#bc-sudah');
  }
  cek('Bicara: layar selesai menampilkan ringkasan', /Selesai/.test(await page.textContent('.alur h1')) && /1<\/b> belum|belum/.test(await page.textContent('.hasil')));
  await page.click('#bc-beres');
  const salahTersimpan = await page.evaluate(() => localStorage.getItem('app_salah_v2:tes:N5'));
  cek('Bicara: kata yang belum ingat masuk daftar salah', /\[".+"\]/.test(salahTersimpan || ''), String(salahTersimpan));
  cek('Bicara: tombol kata salah aktif sekarang', !(await page.isDisabled('#bc-salah')));
  cek('Bicara: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Simulasi ujian: terkunci sebelum Hari 3, tiga bagian berwaktu, penilaian, pembahasan, waktu habis
{
  const prog = {};
  for (const h of [1, 2, 3, 4]) prog[h] = langkahWajib(h, { adaBunpou: true, adaDokkai: true });
  const baru = await buka('N5', { mulaiHariLalu: 1, hash: '#latihan' });
  await baru.page.waitForSelector('#lat-ujian');
  cek('Ujian: terkunci sebelum Hari 3', await baru.page.isDisabled('#lat-ujian'));
  await baru.ctx.close();
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 4, progres: prog, hash: '#latihan' });
  await page.waitForSelector('#lat-ujian');
  cek('Ujian: terbuka setelah Hari 3', !(await page.isDisabled('#lat-ujian')));
  const salahLokal = () => page.evaluate(() => localStorage.getItem('app_salah_v2:tes:N5'));
  const mp3Ujian = new Set(); page.on('request', (r) => { const m = /suara\/((?:hp|nd)-n5-\d+)-/.exec(r.url()); if (m) mp3Ujian.add(m[1]); });
  const jalankan = async (jawab) => {          // jawab(benar) -> indeks yang diklik
    await page.click('#lat-ujian');
    await page.waitForSelector('#mulai-ujian');
    cek('Ujian: intro menyebut bagian dan syarat lulus', /Kosakata/.test(await page.textContent('.alur')) && /60%/.test(await page.textContent('.alur')));
    await page.click('#mulai-ujian');
    for (let b = 0; ; b++) {
      await page.waitForSelector('#mulai-bagian, #selesai-ujian');
      if (await page.$('#selesai-ujian')) break;
      await page.click('#mulai-bagian');
      for (;;) {
        await page.waitForSelector('.soal');
        if (process.env.FOTO && b === 2) await page.screenshot({ path: `${process.env.FOTO}/ujian-dokkai.png` });
        const benar = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
        const jumlahOpsi = await page.$$eval('.opsi', (e) => e.length);
        await page.click(`.opsi[data-i="${jawab(benar, jumlahOpsi)}"]`);
        const akhir = /Selesai bagian/.test(await page.textContent('#lanjut-ujian'));
        await page.click('#lanjut-ujian');
        if (akhir) break;
      }
    }
  };
  await jalankan((b) => b);
  await page.waitForSelector('#selesai-ujian');
  cek('Ujian: semua benar = lulus simulasi', /Lulus simulasi/.test(await page.textContent('.alur h1')));
  { const p = [...mp3Ujian].filter((x) => x.startsWith('hp-')), u = [...mp3Ujian].filter((x) => x.startsWith('nd-')); cek('Ujian: mendengar mencampur percakapan panjang (hari yang sudah lewat) dan pendek', p.length === 2 && u.length === 2 && p.every((x) => Number(x.split('-')[2]) < 5), [...mp3Ujian].join()); }
  cek('Ujian: ringkasan per bagian', (await page.$$('.ujian-bagian li')).length >= 3);
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/ujian-hasil.png` });
  await page.click('#selesai-ujian');
  cek('Ujian: kembali ke menu', !!(await page.$('#lat-ujian')) && !(await page.$('.alur')));
  const s1 = await salahLokal();
  cek('Ujian: tanpa kesalahan tidak menambah kata salah', !s1 || s1 === '[]', String(s1));
  await jalankan((b, n) => (b + 1) % n);
  await page.waitForSelector('#lihat-salah');
  cek('Ujian: semua salah = belum lulus', /Belum lulus/.test(await page.textContent('.alur h1')));
  await page.click('#lihat-salah');
  cek('Ujian: pembahasan punya tombol laporkan', (await page.$$('.ujian-bahas .lapor-buka')).length > 10);
  cek('Ujian: pembahasan bunpou yang salah memuat alasan', (await page.$$('.ujian-bahas .kenapa')).length >= 1);
  cek('Ujian: pembahasan menampilkan jawaban benar', (await page.$$('.ujian-bahas li')).length > 10 && (await page.$$('.benar-teks')).length > 10);
  await page.click('#tutup-bahas');
  cek('Ujian: kosakata yang salah masuk daftar salah', /\["/.test((await salahLokal()) || ''));
  // waktu habis: jam dimajukan melewati batas bagian pertama
  await page.clock.install();
  await page.click('#lat-ujian'); await page.click('#mulai-ujian'); await page.click('#mulai-bagian');
  await page.waitForSelector('.soal');
  await page.click('.opsi[data-i="0"]'); await page.click('#lanjut-ujian');
  await page.clock.fastForward('20:30');
  await page.waitForSelector('#mulai-bagian');
  cek('Ujian: waktu habis memindahkan ke bagian berikutnya', /Tata bahasa/.test(await page.textContent('.alur h1')));
  await page.click('.tutup');
  cek('Ujian: tutup di tengah ujian kembali ke menu', !!(await page.$('#lat-ujian')) && !(await page.$('.alur')));
  cek('Ujian: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Pengingat harian: berkas kalender (.ics) dengan alarm, jam tersimpan
{
  const { page, ctx, galat } = await buka('N3', { hash: '#profil' });
  await page.waitForSelector('#jam-pengingat');
  cek('Pengingat: jam awal 19:00', (await page.inputValue('#jam-pengingat')) === '19:00');
  await page.fill('#jam-pengingat', '06:45');
  await page.dispatchEvent('#jam-pengingat', 'change');
  const [unduh] = await Promise.all([page.waitForEvent('download'), page.click('#tambah-pengingat')]);
  cek('Pengingat: nama berkas memuat tingkat', /pengingat-belajar-N3\.ics$/.test(unduh.suggestedFilename()), unduh.suggestedFilename());
  const fs = await import('node:fs');
  const isi = fs.readFileSync(await unduh.path(), 'utf8');
  cek('Pengingat: ics berisi acara harian pukul 06:45', /BEGIN:VCALENDAR/.test(isi) && /DTSTART:\d{8}T064500/.test(isi) && /RRULE:FREQ=DAILY;UNTIL=\d{8}T235959/.test(isi), isi.slice(0, 200));
  cek('Pengingat: ada alarm', /BEGIN:VALARM/.test(isi) && /TRIGGER:PT0S/.test(isi));
  cek('Pengingat: jam tersimpan di perangkat', (await page.evaluate(() => localStorage.getItem('app_pengingat:tes:N3'))) === '06:45');
  await page.reload();
  await page.waitForSelector('#jam-pengingat');
  cek('Pengingat: jam dipulihkan setelah muat ulang', (await page.inputValue('#jam-pengingat')) === '06:45');
  cek('Pengingat: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Latihan mendengar: kalimat diputar, pilih terjemahan; tanpa dukungan suara tombolnya mati
{
  const prog = {};
  for (const h of [1, 2, 3, 4]) prog[h] = langkahWajib(h, { adaBunpou: true, adaDokkai: true });
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 4, progres: prog, hash: '#latihan' });
  await page.waitForSelector('#lat-dengar');
  if (await page.isDisabled('#lat-dengar')) {
    cek('Dengar: tanpa dukungan suara tombol mati dengan keterangan', /tidak didukung/.test(await page.textContent('#lat-dengar')));
  } else {
    await page.click('#lat-dengar');
    await page.waitForSelector('.soal[data-tipe="dengar"]');
    cek('Dengar: ada tombol putar di soal dengar', !!(await page.$('#putar')));
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/dengar.png` });
    for (let i = 0; i < 10; i++) {
      const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
      await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal');
    }
    cek('Dengar: hasil tampil setelah 10 soal', /Latihan mendengar selesai/.test(await page.textContent('.alur h1')));
    await page.click('#selesai-latihan');
  }
  cek('Dengar: tanpa galat JS', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Transisi elemen bersama: kartu level di landing -> lencana di halaman masuk
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(4000);
  await page.addInitScript(() => {
    addEventListener('pagereveal', (e) => { sessionStorage.setItem('vt-reveal', e.viewTransition ? '1' : '0'); });
  });
  await page.route('**/supabase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.N3_SUPABASE={url:'https://palsu.supabase.co',anonKey:'k'};` }));
  await page.route('**/*supabase*.js*', (r) => r.request().url().includes('config') ? r.fallback() : r.fulfill({ contentType: 'text/javascript', body: SUPABASE_PALSU }));
  await page.goto(`${URL_DASAR}/index.html`);
  await page.evaluate(() => addEventListener('pageswap', () => { const el = document.querySelector('.level .lv[style*="view-transition-name"]'); if (el) sessionStorage.setItem('vt-nama', el.textContent); }));   // dipasang setelah pendengar milik halaman
  await page.locator('.level .kartu.n4 .tb').click();
  await page.waitForURL(/login\.html\?level=N4/);
  await page.waitForTimeout(800);
  const vt = await page.evaluate(() => ({ reveal: sessionStorage.getItem('vt-reveal'), nama: sessionStorage.getItem('vt-nama'), tujuan: getComputedStyle(document.getElementById('lencanaTingkat')).viewTransitionName }));
  cek('Transisi level: halaman masuk menerima view transition, angka N4 jadi elemen bersama', vt.reveal === '1' && vt.nama === 'N4' && vt.tujuan === 'tingkat', JSON.stringify(vt));
  await ctx.close();
}

// --- Halaman depan: coba 5 soal tanpa akun
{
  for (const akun of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const page = await ctx.newPage(), galat = [], mp3 = []; page.setDefaultTimeout(4000);
    page.on('pageerror', (e) => galat.push(e.message)); page.on('request', (r) => { if (r.url().endsWith('.mp3')) mp3.push(r.url().split('/').pop()); });
    if (akun) await page.addInitScript(() => localStorage.setItem('n3_username', 'tes'));
    await page.goto(`${URL_DASAR}/index.html`); await page.click('#cta-coba'); await page.waitForSelector('.cb-opsi');
    for (let i = 0; i < 5; i++) {
      if (await page.$('.cb-putar')) await page.click('.cb-putar');
      await page.click(i === 1 ? '.cb-opsi button[data-b="0"]' : '.cb-opsi button[data-b="1"]');
      if (i === 1) { cek('Coba soal: salah -> jawaban dan penjelasannya', /Jawaban: から/.test(await page.textContent('.cb-umpan')) && /dari … sampai/.test(await page.textContent('.cb-umpan'))); if (process.env.FOTO && !akun) await page.screenshot({ path: `${process.env.FOTO}/coba-1.png` }); }
      await page.click('#cb-lanjut');
      if (i === 2 && process.env.FOTO && !akun) await page.locator('#coba').screenshot({ path: `${process.env.FOTO}/coba-2.png` });
    }
    cek('Coba soal: hasil 4 dari 5, ' + (akun ? 'lanjut belajar' : 'ajakan daftar'), /4 dari 5/.test(await page.textContent('.cb-hasil')) && (await page.getAttribute('#cb-daftar', 'href')) === (akun ? 'app/' : 'fitur/login.html?daftar=1'));
    if (process.env.FOTO && !akun) await page.locator('#coba').screenshot({ path: `${process.env.FOTO}/coba-3.png` });
    cek('Coba soal: rekaman diputar, tidak menyimpan apa pun, tidak melebar, tanpa galat', mp3.includes('kl-3b02bbc3-1.mp3') && (await page.evaluate(() => Object.keys(localStorage).filter((k) => k !== 'n3_username').length)) === 0 && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && galat.length === 0, galat.join(' | ') + mp3);
    await page.click('button.cb-ulang'); cek('Coba soal: bisa diulang', /1\/5/.test(await page.textContent('.cb-atas')));
    await ctx.close();
  }
}

// --- Tes level publik (tes/): tanpa akun -> daftar dengan tingkat terpilih; bisa dibagikan
{
  for (const akun of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const page = await ctx.newPage(), galat = [], unduh = []; page.setDefaultTimeout(4000);
    page.on('pageerror', (e) => galat.push(e.message)); page.on('request', (r) => { if (/aset\/v2\//.test(r.url())) unduh.push(r.url().split('/').pop()); });
    await page.addInitScript((a) => { window.__hitung = []; window.goatcounter = { count: (x) => window.__hitung.push(x.path) }; Object.defineProperty(navigator, 'share', { value: async (x) => { window.__bagi = x; } }); if (a) localStorage.setItem('n3_username', 'tes'); }, akun);
    await page.goto(`${URL_DASAR}/index.html`); await page.click('#cta-tes'); await page.waitForURL(/\/tes\/$/); await page.waitForSelector('#pn-mulai');
    if (process.env.FOTO && !akun) await page.screenshot({ path: `${process.env.FOTO}/tespublik-1.png` });
    await page.click('#pn-mulai'); await page.waitForSelector('#penempatan .soal'); let n = 0;
    while (await page.$('#penempatan .soal')) { const b = await page.evaluate(() => Number(document.querySelector('#penempatan .soal').dataset.benar)); await page.click(n++ < 6 ? `#penempatan .opsi[data-i="${b}"]` : '#pn-tidak'); }
    if (process.env.FOTO && !akun) await page.screenshot({ path: `${process.env.FOTO}/tespublik-2.png` });
    await page.click('#pn-sendiri'); const s = await page.evaluate(() => ({ b: window.__bagi, h: window.__hitung, w: document.documentElement.scrollWidth <= innerWidth }));
    cek(`Tes level publik (${akun ? 'punya akun' : 'tamu'}): hasil N4, bisa dibagikan, dihitung tanpa data pribadi`, /N4/.test(await page.textContent('#penempatan h1')) && /N4/.test(s.b.text) && /\/tes\/$/.test(s.b.url) && s.h.join() === 'tes-selesai-N4,tes-dibagikan' && s.w, JSON.stringify(s));
    cek('Tes level publik: hanya mengunduh bahan tes yang kecil', unduh.join() === 'penempatan.json', unduh.join());
    await Promise.all([page.waitForURL(akun ? /app\/\?lv=N4/ : /login\.html\?level=N4/), page.click('#pn-pakai')]);
    cek('Tes level publik: lanjut dengan tingkat terpilih, tanpa galat', galat.length === 0, galat.join(' | '));
    await ctx.close();
  }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), page = await ctx.newPage(); page.setDefaultTimeout(4000);
  await page.goto(`${URL_DASAR}/tes/`); await page.waitForSelector('#pn-tutup'); await Promise.all([page.waitForURL((u) => !/tes/.test(u.pathname)), page.click('#pn-tutup')]);
  cek('Tes level publik: ditutup -> halaman depan', !!(await page.$('#cta-coba')));
  await ctx.close();
}

// --- Halaman masuk (fitur/login.html): tampilan, tautan, tanpa galat
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(2500);
  const galat = [], hilang = [];
  page.on('pageerror', (e) => galat.push(e.message));
  page.on('response', (r) => { if (r.status() === 404 && r.url().startsWith(URL_DASAR)) hilang.push(r.url()); });
  await page.route('**/supabase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.N3_SUPABASE={url:'https://palsu.supabase.co',anonKey:'k'};` }));
  await page.route('**/*supabase*.js*', (r) => r.request().url().includes('config') ? r.fallback() : r.fulfill({ contentType: 'text/javascript', body: SUPABASE_PALSU }));
  await page.goto(`${URL_DASAR}/fitur/login.html?level=N4`);
  await page.waitForSelector('#kotakLogin', { state: 'attached' });
  await page.waitForTimeout(600);
  cek('Login: logo + maskot Ollie tampil', (await page.locator('.cap img').count()) === 1 && (await page.locator('#ollie svg').count()) >= 1);
  cek('Login: "Intip isinya dulu" ke landing page (app/ butuh akun)', (await page.getAttribute('a.tombol-samar', 'href')) === '../#intip');
  cek('Login: tautan Sociabuzz aman (noopener)', /sociabuzz\.com\/ruang_kiki26/.test((await page.getAttribute('a.tombol-dukung', 'href')) || '') && /noopener/.test((await page.getAttribute('a.tombol-dukung', 'rel')) || ''));
  cek('Login: tautan kredit ada', (await page.locator('a[href="./kredit.html"]').count()) === 1);
  cek('Login: tanpa sesi, kotak isian terisi (bukan kosong)', ((await page.innerHTML('#kotakLogin')) || '').length > 20);
  cek('Login: tanpa galat JS & tanpa 404', galat.length === 0 && hilang.length === 0, galat.concat(hilang).join(' | '));
  await ctx.close();
}

// --- Latihan menulis kalimat, statistik kemampuan, penjelasan jawaban, jadwal ulang semua materi
{
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 40, hash: '#latihan' });
  await page.waitForSelector('#lat-kalimat');
  cek('Latihan: kartu "Tulis kalimat" aktif', !(await page.isDisabled('#lat-kalimat')));
  cek('Latihan: kartu "Ulang kata lama" aktif setelah Hari 8', !(await page.isDisabled('#lat-lama')));
  const bank = await page.evaluate(async () => (await (await fetch('../aset/v2/bunpou-soal.json')).json()).N5);
  const jawabanDari = (arti) => { const a = bank.lengkapi.find((x) => x.t === arti); if (a) return a.k.replace('＿', a.p[0]); const b = bank.bintang.find((x) => x.t === arti); return b.pre + b.c.join('') + b.post; };
  await page.click('#lat-kalimat');
  await page.waitForSelector('#kl-isi');
  await page.fill('#kl-isi', 'x'); await page.click('#kl-periksa');
  cek('Menulis kalimat: jawaban salah -> contoh jawaban + tombol "Jawabanku juga benar"', (await page.$('.umpan.gagal')) !== null && (await page.$('#kl-juga')) !== null);
  cek('Menulis kalimat: bagian yang beda ditandai', (await page.$$('.umpan .beda mark')).length >= 1);
  await page.click('#kl-lanjut');
  let n = 1;
  while (await page.$('#kl-isi')) {
    const arti = await page.textContent('.soal .tanya');
    await page.fill('#kl-isi', jawabanDari(arti)); await page.press('#kl-isi', 'Enter');
    if (!(await page.$('.umpan.ok'))) cek('Menulis kalimat: jawaban tepat dinilai benar', false, arti);
    await page.click('#kl-lanjut'); n++;
  }
  cek('Menulis kalimat: 8 soal selesai', n === 8, String(n));
  await page.click('#kl-tutup');
  const st = await page.evaluate(() => ({ stat: JSON.parse(localStorage.getItem('app_stat_v2:tes:N5') || '{}'), srs: JSON.parse(localStorage.getItem('app_srs_v2:tes:N5') || '{}'), salah: JSON.parse(localStorage.getItem('app_salah_v2:tes:N5') || '[]') }));
  cek('Statistik: kemampuan "menulis" tercatat 8 soal, 7 benar', st.stat.menulis && st.stat.menulis.t === 8 && st.stat.menulis.b === 7, JSON.stringify(st.stat));
  cek('Jadwal ulang: kalimat yang benar sejak awal ikut terjadwal, salah masuk daftar', Object.keys(st.srs).filter((k) => k.startsWith('kl:')).length === 8 && st.salah.filter((k) => k.startsWith('kl:')).length === 1, JSON.stringify(st.salah));
  await page.click('.nav a[href="#profil"]');
  await page.waitForSelector('#kemampuan');
  cek('Profil: kartu akurasi per kemampuan menampilkan baris Menulis kalimat', /Menulis kalimat/.test(await page.textContent('#kemampuan')) && (await page.$$('#kemampuan .kmp')).length >= 1, await page.textContent('#kemampuan'));
  cek('Profil: "kata perlu diulang" tidak menghitung kalimat/soal bunpou', (await page.textContent('#statistik .statistik div:nth-child(3) b')) === '0', await page.textContent('#statistik .statistik'));
  cek('Tanpa galat skrip (menulis kalimat)', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Geser jadwal bila tertinggal >= 3 hari
{
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 9 });
  await page.waitForSelector('.node');
  page.on('dialog', (d) => d.accept());
  cek('Geser jadwal: tombol muncul saat tertinggal >= 3 hari', (await page.$('#geser')) !== null, await page.textContent('.aksi'));
  await page.click('#geser');
  await page.waitForFunction(() => /Hari 1 ·/.test(document.querySelector('.aksi').textContent), null, { timeout: 4000 }).catch(() => {});
  const libur = await page.evaluate(() => localStorage.getItem('app_libur_v2:tes:N3'));
  cek('Geser jadwal: hari ini kembali ke hari pertama yang belum beres, tersimpan sebagai libur', /Hari 1 ·/.test(await page.textContent('.aksi')) && Number(libur) >= 3, libur + ' ' + await page.textContent('.aksi'));
  cek('Geser jadwal: tombol hilang setelah digeser', (await page.$('#geser')) === null);
  cek('Tanpa galat skrip (geser jadwal)', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Riwayat nilai ujian di Profil, dan soal dokkai/choukai yang salah kembali keesokan harinya
{
  const kemarin = efektif(); kemarin.setDate(kemarin.getDate() - 1);
  const nilai = (i, g, b, d, c) => ({ tgl: Date.UTC(2026, 10, 3 + i * 4), lulus: g + b + d + c >= 24, b: { goi: [g, 10], bunpou: [b, 10], dokkai: [d, 10], dengar: [c, 10] } });
  const ujian = [{ tgl: 5, lulus: false }, nilai(0, 4, 3, 5, 4), nilai(1, 5, 5, 4, 5), nilai(2, 7, 5, 6, 5), nilai(3, 6, 6, 5, 5), nilai(4, 7, 7, 7, 4), nilai(5, 9, 7, 7, 6)];
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 1, hash: '#profil', akun: { baris: [
    { kunci: 'mulai', nilai: teks(kemarin) }, { kunci: 'ujian', nilai: ujian },
    { kunci: 'hari:1', nilai: ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'] },
    { kunci: 'hari:2', nilai: ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal'] },
    { kunci: 'salah', nilai: ['dk:1:1', 'ck:1:d'] },
    { kunci: 'srs', nilai: { 'dk:1:1': { kotak: 0, jatuh: 2 }, 'ck:1:d': { kotak: 0, jatuh: 2 } } }] } });
  await page.waitForFunction(() => document.querySelectorAll('.rw-kolom').length === 6, null, { timeout: 5000 }).catch(() => {});
  cek('Riwayat ujian: 6 batang (catatan lama tanpa nilai tidak digambar)', (await page.$$('.rw-kolom')).length === 6);
  const isi = await page.textContent('#riwayat-ujian');
  cek('Riwayat ujian: 4 bagian, naik, dan tetap', (await page.$$('.rw-bagian .kmp')).length === 4 && /▲ naik 20/.test(isi) && /= tetap/.test(isi), isi.slice(0, 200));
  await page.click('.rw-tabel summary');
  cek('Riwayat ujian: tabel berisi semua ujian', (await page.$$('.rw-tabel tbody tr')).length === 6);
  cek('Riwayat ujian: halaman tidak melebar', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  cek('Kata perlu diulang tidak menghitung soal dokkai/choukai', /0\s*kata perlu diulang/.test(await page.textContent('#statistik')), await page.textContent('#statistik'));
  await page.waitForSelector('#pembuka', { state: 'detached' });
  if (process.env.FOTO) await page.locator('#riwayat-ujian').screenshot({ path: `${process.env.FOTO}/riwayat.png` });
  await page.evaluate(() => { location.hash = '#latihan'; });
  await page.waitForSelector('#lat-paham');
  cek('Latihan: 2 soal bacaan & choukai menunggu', /2 soal yang pernah salah/.test(await page.textContent('#lat-paham')) && !(await page.isDisabled('#lat-paham')), await page.textContent('#lat-paham'));
  await page.evaluate(() => { location.hash = '#peta'; });
  await page.waitForSelector('.node');
  await ketukNode(page, 2); await page.click('#mulai-hari'); await page.click('#mulai');
  await page.click('#mulai-soal');
  const jawab = async () => {
    const hasil = [];
    while (await page.$('.soal')) {
      const label = await page.textContent('.soal .kecil');
      hasil.push([label, (await page.$('.bacaan .teks-bacaan')) !== null]);
      if (process.env.FOTO && /Ulang/.test(label)) await page.screenshot({ path: `${process.env.FOTO}/ulang-${await page.getAttribute('.soal', 'data-tipe')}.png` });
      const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
      await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal');
    }
    return hasil;
  };
  const d = await jawab(), akhir = d[d.length - 1];
  cek('Dokkai Hari 2: soal Hari 1 yang salah muncul lagi beserta bacaannya', d.length === 4 && /Ulang Hari 1/.test(akhir[0]) && akhir[1] && !d[0][1], JSON.stringify(d));
  await page.click('#lanjut-hasil'); await page.click('#lanjut-hasil').catch(() => {});
  if (await page.$('#mulai')) await page.click('#mulai');
  await page.waitForSelector('.soal');
  const c = await jawab();
  cek('Choukai Hari 2: 3 soal hari ini + 1 percakapan Hari 1', c.length === 4 && /Ulang Hari 1 · percakapan/.test(c[3][0]), JSON.stringify(c));
  const srs = await page.evaluate(() => JSON.parse(localStorage.getItem('app_srs_v2:tes:N3') || '{}'));
  cek('Ulang benar: naik ke jeda berikutnya; soal hari ini yang benar tidak dijadwalkan', srs['dk:1:1'].kotak === 1 && srs['ck:1:d'].kotak === 1 && !Object.keys(srs).some((k) => /^(dk|ck):2:/.test(k)), JSON.stringify(Object.keys(srs)));
  cek('Tanpa galat skrip (riwayat dan ulang)', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Choukai panjang: dipakai begitu rekamannya ada; pertanyaan diputar dulu, naskah memakai nama
{
  const d = JSON.parse(fs.readFileSync(new URL('../aset/v2/choukai-panjang.json', import.meta.url), 'utf8')).N3[0];
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 0, progres: { 1: ['sesi1', 'kuis', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai'] } });
  const mp3 = []; page.on('request', (r) => { if (r.url().endsWith('.mp3')) mp3.push(r.url().split('/').pop()); });
  await ctx.route('**/aset/suara/indeks.json', (rt) => rt.fulfill({ json: [...INDEKS_HARIAN, ...d.baris.map((_, i) => `${d.id}-${i + 1}.mp3`), `${d.id}-tanya.mp3`] }));
  await ctx.route(/\/aset\/suara\/hp-.*\.mp3$/, (rt) => rt.fulfill({ contentType: 'audio/wav', body: WAV_HENING }));
  await page.waitForSelector('.node');
  await ketukNode(page, 1); await page.click('#mulai-hari'); await page.click('#mulai');
  await page.waitForSelector('.soal');
  await page.waitForFunction(() => performance.getEntriesByType('resource').some((r) => /hp-n3-1-2\.mp3/.test(r.name)), null, { timeout: 4000 }).catch(() => {});
  cek('Choukai panjang: pertanyaan dibacakan dulu, lalu percakapannya', mp3.slice(0, 3).join() === `${d.id}-tanya.mp3,${d.id}-1.mp3,${d.id}-2.mp3`, mp3.join(','));
  cek('Choukai panjang: pertanyaan menyebut nama', (await page.textContent('.soal .tanya')).replace(/\s/g, '').includes('さん'), await page.textContent('.soal .tanya'));
  const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar));
  await page.click(`.opsi[data-i="${b}"]`);
  const nama = await page.$$eval('.umpan .naskah b', (e) => e.map((x) => x.textContent));
  cek('Choukai panjang: naskah lengkap dengan nama pembicara', nama.join() === d.baris.map((x) => x.p).join(), nama.join());
  const letak = await page.evaluate(() => { const t = document.querySelector('#lanjut-soal'); t.scrollIntoView({ block: 'end' }); const r = t.getBoundingClientRect(); return { bawah: r.bottom, tinggi: innerHeight, lebar: document.documentElement.scrollWidth <= innerWidth }; });
  cek('Choukai panjang: tombol Lanjut terjangkau dan halaman tidak melebar', letak.bawah <= letak.tinggi + 1 && letak.lebar, JSON.stringify(letak));
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/panjang.png` });
  await page.click('#lanjut-soal');
  cek('Choukai panjang: lanjut ke soal kedua', /2\/3/.test(await page.textContent('.soal .kecil')));
  await page.click('.opsi[data-i="0"]'); await page.click('#lanjut-soal');
  const opsi = () => page.$$eval('.opsi', (e) => e.map((x) => x.textContent.trim()));
  cek('Inti pembicaraan: pilihan hanya angka, pertanyaannya tidak bocor', (await opsi()).join() === '1,2,3,4' && !/何について/.test(await page.textContent('.soal')), (await opsi()).join());
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/inti-1.png` });
  await page.click(`.opsi[data-i="${await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar))}"]`);
  cek('Inti pembicaraan: sesudah menjawab teks pilihan, isi, dan pertanyaannya muncul', (await opsi()).every((t, i) => t.startsWith(`${i + 1}. `) && t.length > 4) && /何について/.test((await page.textContent('.umpan')).replace(/なに|なん/g, '')), (await opsi()).join());
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/inti-2.png` });
  cek('Tanpa galat skrip (choukai panjang)', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Suara di mana-mana: kata saat kartu dibalik, tombol contoh kalimat, dan Dengarkan di dokkai
{
  const { idKata, idKalimat, bacaanKata, pecahKalimat } = await import('./js/dengar.mjs');
  const { uraiKata } = await import('./js/soal.mjs');
  const baca = (f) => JSON.parse(fs.readFileSync(new URL('../aset/v2/' + f, import.meta.url), 'utf8'));
  const hari1 = baca('data-n5.json').filter((k) => k.day === 1).map(uraiKata), bacaan = pecahKalimat(baca('dokkai-n5.json')[0].teks);
  const semua = [...hari1.flatMap((u) => [idKata(bacaanKata(u.kana || u.front)), idKalimat(u.contoh)]), ...bacaan.map(idKalimat)].map((x) => `${x}-1.mp3`);
  const siapkan = async (o) => {
    const h = await buka('N5', { mulaiHariLalu: 0, ...o }), mp3 = [];
    h.page.on('request', (r) => { if (r.url().endsWith('.mp3')) mp3.push(r.url().split('/').pop()); });
    await h.ctx.route('**/aset/suara/indeks.json', (rt) => rt.fulfill({ json: semua }));
    await h.ctx.route(/\/aset\/suara\/k[tl]-.*\.mp3$/, (rt) => rt.fulfill({ contentType: 'audio/wav', body: WAV_HENING }));
    await h.page.waitForSelector('.node');
    await ketukNode(h.page, 1); await h.page.click('#mulai-hari'); await h.page.click('#mulai');
    const tunggu = async (n) => { for (let i = 0; i < 40 && mp3.length < n; i++) await h.page.waitForTimeout(50); };
    return { ...h, mp3, tunggu };
  };
  {
    const { page, ctx, galat, mp3, tunggu } = await siapkan({});
    await page.click('#balik'); await tunggu(1);
    const kata = await page.evaluate(() => document.querySelector('.kartu-kata .besar').textContent), u = hari1.find((x) => [x.kanji, x.kana, x.front].includes(kata));
    cek('Suara kartu: katanya berbunyi saat dibalik', mp3[0] === `${idKata(bacaanKata(u.kana || u.front))}-1.mp3`, `${kata} ${mp3}`);
    await page.click('.kartu-kata .ucap'); await tunggu(2);
    cek('Suara kartu: tombol memutar contoh kalimatnya', mp3[1] === `${idKalimat(u.contoh)}-1.mp3`, String(mp3));
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/suara-kartu.png` });
    await page.evaluate(() => localStorage.setItem('app_suara:tes:N5', '0'));
    const n = mp3.length; await page.click('#ingat'); await page.click('#balik'); await page.waitForTimeout(400);
    cek('Suara kartu: "Suara nyala" dimatikan -> kata tidak berbunyi sendiri', mp3.length === n && (await page.$('#ingat:not([disabled])')) !== null, String(mp3));
    cek('Tanpa galat skrip (suara kartu)', galat.length === 0, galat.join(' | '));
    await ctx.close();
  }
  {
    const { page, ctx, galat, mp3, tunggu } = await siapkan({ progres: { 1: ['sesi1', 'kuis', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal'] } });
    await page.click('#dengar-bacaan'); await tunggu(bacaan.length);
    cek('Dokkai: Dengarkan memutar semua kalimat berurutan', mp3.join() === bacaan.map((t) => `${idKalimat(t)}-1.mp3`).join(), String(mp3));
    await page.waitForFunction(() => /Dengarkan/.test(document.querySelector('#dengar-bacaan').textContent), null, { timeout: 3000 }).catch(() => {});
    cek('Dokkai: tombolnya kembali setelah selesai', /Dengarkan/.test(await page.textContent('#dengar-bacaan')));
    if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/suara-dokkai.png` });
    cek('Tanpa galat skrip (suara dokkai)', galat.length === 0, galat.join(' | '));
    await ctx.close();
  }
}

// --- Kuis harian N3: dua soal terakhir gaya JLPT (kata mirip dan pemakaian kata) dengan penjelasan
{
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 0, progres: { 1: ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai'] } });
  await page.waitForSelector('.node');
  await ketukNode(page, 1); await page.click('#mulai-hari'); await page.click('#mulai'); await page.waitForSelector('.soal');
  const tipe = [], alasan = [];
  while (await page.$('.soal')) {
    const { t, b } = await page.evaluate(() => ({ t: document.querySelector('.soal').dataset.tipe, b: Number(document.querySelector('.soal').dataset.benar) }));
    tipe.push(t);
    const jlpt = t === 'mirip' || t === 'pakai';
    if (jlpt && process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/kosakata-${t}.png` });
    await page.click(`.opsi[data-i="${jlpt ? (b + 1) % 4 : b}"]`);
    if (jlpt) { alasan.push(await page.textContent('.umpan .kenapa')); if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/kosakata-${t}-umpan.png` }); }
    await page.click('#lanjut-soal');
  }
  cek('Kuis N3: tetap 10 soal, diakhiri kata mirip dan pemakaian kata', tipe.length === 10 && tipe.slice(8).join() === 'mirip,pakai', tipe.join());
  cek('Kuis N3: penjelasan arti pilihan dan kata yang seharusnya', / = /.test(alasan[0]) && /seharusnya/.test(alasan[1]), alasan.join(' || '));
  const salah = await page.evaluate(() => JSON.parse(localStorage.getItem('app_salah_v2:tes:N3') || '[]'));
  cek('Kuis N3: kata yang salah masuk jadwal ulang', salah.length === 2, JSON.stringify(salah));
  await page.click('#lanjut-hasil'); await page.waitForSelector('#ke-peta, #lanjut-hasil');
  if (!(await page.$('#ke-peta'))) await page.click('#lanjut-hasil');
  await page.click('#ke-peta'); await page.waitForSelector('.node');
  await page.evaluate(() => { location.hash = '#profil'; }); await page.waitForSelector('#rekap .rk-hari');
  const rk = async () => (await page.textContent('#rekap')).replace(/\s+/g, ' ');
  const r0 = await rk();
  cek('Rekap: minggu ini terisi dari kuis (1 hari belajar, 1 hari beres, 10 soal, 80%, 2 kata salah)', (await page.$$('.rk-hari .ya')).length === 1 && /1hari beres/.test(r0) && /10soal/.test(r0) && /80%/.test(r0) && (await page.$$('.rk-kata li')).length === 2, r0);
  cek('Rekap: bagian terlemah dan sarannya', /Paling lemah: Kosakata/.test(r0) && (await page.$('.rk-saran a')) !== null, r0);
  cek('Rekap: tidak membuat halaman melebar', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.env.FOTO) await page.locator('#rekap').screenshot({ path: `${process.env.FOTO}/rekap.png` });
  await page.click('#rk-lalu');
  cek('Rekap: tombol minggu sebelumnya', /Rekap minggu lalu/.test(await rk()) && /Tidak ada catatan/.test(await rk()));
  await page.click('#rk-maju'); await page.click('#rk-latih'); await page.waitForSelector('.soal');
  cek('Rekap: Latih kata ini membuka latihan', /1\/4/.test(await page.textContent('.soal .kecil')), await page.textContent('.soal .kecil'));
  cek('Tanpa galat skrip (kuis N3)', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Akun baru: perkenalan 3 layar -> Hari 1 ringan (10 kartu + kuis 5 soal) -> tambahan boleh dilewati
{
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 40, kenalan: true });   // akun lama dibuat, belum pernah belajar
  page.setDefaultTimeout(4000);
  const foto = async (n) => { if (process.env.FOTO) { await page.waitForTimeout(500); await page.screenshot({ path: `${process.env.FOTO}/${n}.png` }); } };
  await page.waitForSelector('#kenalan', { timeout: 12000 });
  cek('Kenalan: tingkat akun sudah terpilih', (await page.getAttribute('.kn-level[data-lv="N3"]', 'aria-checked')) === 'true');
  const jawabTes = async (betul) => { await page.click('#pn-mulai'); await page.waitForSelector('#penempatan .soal'); let n = 0; while (await page.$('#penempatan .soal')) { const b = await page.evaluate(() => Number(document.querySelector('#penempatan .soal').dataset.benar)); await page.click(betul(n++) ? `#penempatan .opsi[data-i="${b}"]` : '#pn-tidak'); } return n; };
  await page.click('#kn-tes'); await foto('tes-awal');
  const nTes = await jawabTes((i) => i < 6);
  cek('Penempatan: lulus N5, N4 belum -> disarankan N4 setelah 9 soal', nTes === 9 && /N4/.test(await page.textContent('#penempatan h1')), String(nTes)); await foto('tes-hasil');
  await page.click('#pn-sendiri');
  cek('Penempatan: pilih sendiri kembali ke perkenalan', !(await page.$('#penempatan')) && !!(await page.$('.kn-level')));
  await page.click('#kn-tes'); await page.click('#pn-mulai'); await page.waitForSelector('#penempatan .soal'); await foto('tes-soal'); await page.click('#pn-tutup');
  await page.click('.kn-level[data-lv="N5"]'); await foto('kenalan-1');
  await Promise.all([page.waitForURL(/lv=N5/), page.click('#kn-lanjut')]);
  await page.waitForSelector('#kenalan', { timeout: 12000 });
  cek('Kenalan: ganti tingkat -> dimuat ulang dan lanjut ke layar 2', /Satu lingkaran/.test(await page.textContent('#kenalan h1')) && /N5/.test(await page.textContent('.kepala')));
  await foto('kenalan-2'); await page.click('#kn-lanjut'); await foto('kenalan-3');
  cek('Kenalan: N5 ditanya soal kana', !!(await page.$('#kn-kana')));
  cek('Kenalan: tidak melebar', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click('#kn-mulai'); await page.click('#mulai');
  let kartu = 0; while (await page.$('#balik')) { await page.click('#balik'); await page.click('#ingat'); kartu++; }
  await page.click('#lanjut-hasil');
  cek('Hari 1: setelah 10 kartu langsung kuis', kartu === 10 && /Kuis harian/.test(await page.textContent('.alur h1')));
  await page.click('#mulai'); let soal = 0;
  while (await page.$('.soal')) { const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar)); await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal'); soal++; }
  await page.click('#lanjut-hasil'); await page.waitForSelector('#lanjut-tambahan');
  cek('Hari 1: kuis 5 soal lalu dirayakan', soal === 5 && /Hari pertama beres/.test(await page.textContent('.alur h1')), String(soal)); await foto('hari1-beres');
  await page.click('#ke-peta'); await page.waitForSelector('.node');
  cek('Hari 1: dihitung selesai di peta', (await page.getAttribute('[data-hari="1"]', 'data-status')) === 'selesai' && /1 hari/.test(await page.textContent('#runtun')));
  await foto('hari1-peta'); await ketukNode(page, 1); await foto('hari1-lembar');
  cek('Hari 1: lembar memisahkan tambahan, Sesi siang terbuka', /Tambahan/.test(await page.textContent('.tambahan')) && !(await page.getAttribute('.langkah[data-langkah="sesi2"]', 'class')).includes('locked'));
  await page.click('.lembar [data-tutup]'); await page.click('.nav a[href="#profil"]');
  cek('Profil: 1 hari beres, 10 kata', /^\s*1\s*hari beres\s*10\s*kata/.test(await page.textContent('#statistik .statistik')), await page.textContent('#statistik .statistik'));
  const progresSebelum = await page.evaluate(() => JSON.stringify([localStorage.getItem('app_stat_v2:tes:N5'), localStorage.getItem('app_salah_v2:tes:N5')]));
  await page.click('#tes-penempatan'); await jawabTes(() => true);
  cek('Penempatan dari Profil: semua benar -> N3, statistik tidak berubah', /N3/.test(await page.textContent('#penempatan h1')) && progresSebelum === await page.evaluate(() => JSON.stringify([localStorage.getItem('app_stat_v2:tes:N5'), localStorage.getItem('app_salah_v2:tes:N5')])));
  await Promise.all([page.waitForURL(/lv=N3/), page.click('#pn-pakai')]); await page.waitForSelector('.node');
  cek('Penempatan dari Profil: Mulai di N3 mengganti tingkat', /N3/.test(await page.textContent('.kepala')));
  await page.goto(`${URL_DASAR}/app/index.html`); await page.waitForSelector('.node'); await page.waitForTimeout(1200);
  cek('Kenalan: tidak muncul lagi', !(await page.$('#kenalan')));
  cek('Tanpa galat skrip (akun baru)', galat.length === 0, galat.join(' | '));
  await ctx.close();
}
{
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 0, kenalan: true });
  await page.waitForSelector('#kenalan', { timeout: 12000 });
  await page.click('#kn-lanjut'); await page.click('#kn-lanjut'); await page.click('#kn-kana');
  await page.waitForFunction(() => location.hash === '#kana' && !document.querySelector('#kenalan'));
  cek('Kenalan: belum bisa kana -> kursus Kana', galat.length === 0, galat.join(' | '));
  await ctx.close();
}
{
  const { page, ctx } = await buka('N3', { mulaiHariLalu: 3, kenalan: true, progres: { 1: ['sesi1', 'kuis'] } });
  await page.waitForSelector('#tambahan'); await page.waitForTimeout(1200);
  cek('Kenalan: yang sudah punya progres tidak melihatnya; tambahan Hari 1 ditawarkan', !(await page.$('#kenalan')) && /6 langkah/.test(await page.textContent('#tambahan')), await page.textContent('#tambahan'));
  await ctx.close();
}

// --- Mode sibuk: 10 soal ulang -> runtun aman, materi hari ini pindah ke besok
{
  const penuh = ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'];
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 4, progres: { 1: penuh, 2: penuh, 3: penuh, 4: penuh } });
  page.setDefaultTimeout(4000);
  await page.waitForSelector('#sibuk'); const tanya = []; page.on('dialog', (d) => { tanya.push(d.message()); d.accept(); });
  if (process.env.FOTO) { await page.waitForTimeout(900); await page.screenshot({ path: `${process.env.FOTO}/sibuk-1.png` }); }
  await page.click('#sibuk'); await page.waitForSelector('.soal'); await page.click('#alur-tutup'); await page.waitForSelector('.node');
  cek('Sibuk: ditutup di tengah -> jadwal tidak berubah', (await page.getAttribute('[data-hari="5"]', 'data-status')) === 'hari-ini' && !!(await page.$('#sibuk')));
  await page.click('#sibuk'); await page.waitForSelector('.soal'); let n = 0;
  while (await page.$('.soal')) { const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar)); await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal'); n++; }
  cek('Sibuk: penjelasan dulu, 10 soal, lalu pesan runtun aman', n === 10 && /Hari 5 pindah ke besok/.test(tanya[0]) && /Besok lanjut Hari 5/.test(await page.textContent('.alur .hasil')), `${n} ${tanya[0]}`);
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/sibuk-2.png` });
  await page.click('#selesai-latihan'); await page.waitForSelector('.node');
  cek('Sibuk: runtun tetap 4, Hari 5 menunggu besok, tombol hilang hari ini', /4 hari/.test(await page.textContent('#runtun')) && (await page.getAttribute('[data-hari="5"]', 'data-status')) === 'terkunci' && /Besok Hari 5/.test(await page.textContent('.aksi')) && !(await page.$('#sibuk')), await page.textContent('.aksi'));
  if (process.env.FOTO) { await page.waitForTimeout(900); await page.screenshot({ path: `${process.env.FOTO}/sibuk-3.png` }); }
  cek('Tanpa galat skrip (mode sibuk)', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Kamusku: ketuk kata di Dokkai -> simpan -> Pustaka -> latihan -> ikut ke akun
{
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 1, akun: { baris: [] }, progres: { 1: ['sesi1', 'kuis', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal'] } });
  page.setDefaultTimeout(4000); await page.waitForSelector('#pembuka', { state: 'detached' });
  await ketukNode(page, 1); await page.click('.langkah[data-langkah="dokkai"]'); await page.click('#mulai'); await page.waitForSelector('.ketuk');
  await page.waitForFunction(() => !document.querySelector('.ungkap-warna'));
  cek('Kamus: kata di bacaan bisa diketuk', (await page.locator('.ketuk').count()) > 8);
  await page.locator('.ketuk', { hasText: '水族館' }).first().click().catch(async () => { await page.locator('.ketuk').first().click(); });
  const tulis = await page.textContent('.kata-lembar b'); await page.click('#simpan-kata');
  cek('Kamus: arti tampil dan tersimpan', (await page.textContent('.kata-lembar p')).length > 2 && /Tersimpan/.test(await page.textContent('#simpan-kata')), tulis);
  if (process.env.FOTO) { await page.waitForTimeout(350); await page.screenshot({ path: `${process.env.FOTO}/kamus-1.png` }); }
  await page.evaluate(() => Promise.all(document.querySelector('.kata-lembar').getAnimations().map((x) => x.finished.catch(() => {}))));   // kartunya naik dulu
  const kotak = await page.evaluate(() => { const r = document.querySelector('.kata-lembar').getBoundingClientRect(); return r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
  await page.click('.kata-lembar .tutup'); cek('Kamus: kartu arti di dalam layar dan bisa ditutup', kotak && !(await page.$('.kata-lembar')));
  const beda = await page.evaluate((t) => { const a = [...document.querySelectorAll('.ketuk')], x = a.find((e) => e.textContent === t || e.classList.contains('pilih')) || a[0]; return a.findIndex((e) => e.dataset.kata !== x.dataset.kata && !e.textContent.includes(t)); }, tulis);
  await page.locator('.ketuk').nth(beda).click(); const lain = await page.textContent('.kata-lembar b'); await page.click('#simpan-kata'); await page.click('#simpan-kata');
  cek('Kamus: ketuk lagi menghapus', /Simpan ke/.test(await page.textContent('#simpan-kata')));
  await page.click('.kata-lembar .tutup'); await page.click('#alur-tutup');
  await page.click('.nav a[href="#pustaka"]'); await page.waitForSelector('.simpan'); await page.locator('.simpan').first().click();
  await page.click('[data-tab="kamus"]');
  cek('Kamusku: dua kata, yang dihapus tidak ada', (await page.locator('#isi-pustaka .baris-kata').count()) === 2 && (await page.textContent('#isi-pustaka')).includes(tulis) && (lain === tulis || !(await page.locator('#isi-pustaka .baris-kata b', { hasText: new RegExp(`^${lain}$`) }).count())), lain);
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/kamus-2.png` });
  for (const w of [320, 390]) { await page.setViewportSize({ width: w, height: 844 }); cek(`Pustaka ${w}: empat tab muat, bintang di dalam baris`, await page.evaluate(() => document.querySelector('#isi').scrollWidth <= innerWidth && [...document.querySelectorAll('.simpan')].every((b) => { const r = b.getBoundingClientRect(), p = b.parentNode.getBoundingClientRect(); return r.right <= p.right && r.top >= p.top - 6 && r.bottom <= p.bottom + 6; }))); }
  await page.waitForTimeout(300); await page.click('[data-tab="kamus"]');
  await page.click('#latih-kamus'); let n = 0; await page.waitForSelector('.soal');
  while (await page.$('.soal')) { const b = await page.evaluate(() => Number(document.querySelector('.soal').dataset.benar)); await page.click(`.opsi[data-i="${b}"]`); await page.click('#lanjut-soal'); n++; }
  await page.click('#selesai-latihan'); await page.waitForSelector('#isi-pustaka .baris-kata');
  const st = await page.evaluate(() => ({ k: JSON.parse(localStorage.getItem('app_kamus_v1:tes:N5')), s: localStorage.getItem('app_salah_v2:tes:N5') }));
  cek('Kamusku: latihan 2 soal menaikkan jadwal, kembali ke tab Kamusku, daftar salah tidak tersentuh', n === 2 && Object.values(st.k).filter((e) => !e.h).every((e) => e.kotak === 1) && (await page.getAttribute('[data-tab="kamus"]', 'aria-selected')) === 'true' && !JSON.parse(st.s || '[]').length, JSON.stringify(st));
  await page.click('.nav a[href="#latihan"]'); cek('Latihan: kartu Kamusku', /2 kata tersimpan/.test(await page.textContent('#lat-kamus')), await page.textContent('#lat-kamus'));
  cek('Kamusku: tidak melebar, tanpa galat', await page.evaluate(() => document.querySelector('#isi').scrollWidth <= innerWidth) && galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Pustaka: bunpou per fungsi
{
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 19, hash: '#pustaka' });
  await page.waitForSelector('#pembuka', { state: 'detached' });
  const utuh = () => page.evaluate(() => [...document.querySelectorAll('.kepala, .tab-pustaka, .tab-pustaka .pil, .cari, #urut:not([hidden])')].every((e) => e.scrollHeight <= e.clientHeight + 1 && e.getBoundingClientRect().height >= 26 && e.getBoundingClientRect().bottom <= (e.closest('.tab-pustaka') || e).getBoundingClientRect().bottom + 1));
  for (const height of [844, 560]) for (const t of ['kata', 'bunpou', 'dokkai', 'kamus']) { await page.setViewportSize({ width: 390, height }); await page.evaluate((x) => document.querySelector(`[data-tab="${x}"]`).click(), t); cek(`Pustaka ${t} (tinggi ${height}): tab dan kotak cari tidak kegencet daftar panjang`, await utuh()); }
  await page.setViewportSize({ width: 390, height: 844 }); await page.click('[data-tab="kata"]'); if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/tab.png` });
  cek('Pustaka: pilihan urutan hanya di tab Bunpou', !(await page.isVisible('#urut')));
  await page.click('[data-tab="bunpou"]'); const jumlahHari = await page.locator('#isi-pustaka [data-cari]').count();
  await page.click('[data-urut="fungsi"]'); await page.waitForSelector('.fungsi');
  cek('Pustaka per fungsi: semua pola yang terbuka ada, kelompok tertutup dulu', (await page.locator('#isi-pustaka [data-cari]').count()) === jumlahHari && (await page.locator('.fungsi[open]').count()) === 0, String(jumlahHari));
  await page.locator('.fungsi>summary', { hasText: 'Sebab' }).click();
  cek('Pustaka per fungsi: kelompok Sebab memuat おかげで dan せいで berikut harinya', /おかげで/.test(await page.textContent('.fungsi[open]')) && /せいで/.test(await page.textContent('.fungsi[open]')) && /Hari \d+/.test(await page.textContent('.fungsi[open] .baris-kata summary small')));
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/fungsi.png` });
  await page.fill('#cari', 'tentang');
  cek('Pustaka per fungsi: hasil cari langsung terbuka', (await page.locator('.fungsi[open]').count()) >= 1 && (await page.locator('#isi-pustaka [data-cari]:visible').count()) >= 1);
  await page.click('[data-tab="kata"]'); await page.fill('#cari', ''); await page.click('[data-tab="bunpou"]');
  cek('Pustaka per fungsi: pilihan diingat, tidak melebar, tanpa galat', (await page.locator('.fungsi').count()) > 3 && await page.evaluate(() => document.querySelector('#isi').scrollWidth <= innerWidth) && galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Strategi ujian: dari tab Latihan, muat di layar sempit
{
  for (const [lv, width] of [['N3', 390], ['N5', 320]]) {
    const { page, ctx, galat } = await buka(lv, { hash: '#latihan', ukuran: { width, height: 844 } });
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ mendengar: { b: 5, t: 20 }, kosakata: { b: 19, t: 20 } })), 'app_stat_v2:tes:' + lv);
    await page.click('#lat-strategi'); await page.waitForSelector('#st-nilai');
    cek(`Strategi ${lv}: nilai, waktu, dan bagian terlemah`, (lv === 'N3' ? /Lulus 95, incar 110/ : /Lulus 80, incar 95/).test(await page.textContent('#st-nilai')) && (lv === 'N3' ? /140 menit/ : /90 menit/).test(await page.textContent('#st-waktu')) && /mendengar/.test(await page.textContent('#st-fokus')));
    cek(`Strategi ${lv}: tidak melebar, tab Latihan aktif, tanpa galat`, await page.evaluate(() => { const i = document.querySelector('#isi'); return i.scrollWidth <= i.clientWidth && document.documentElement.scrollWidth <= innerWidth; }) && (await page.$('.nav a.aktif[href="#latihan"]')) !== null && galat.length === 0, galat.join(' | '));
    await page.waitForSelector('#pembuka', { state: 'detached' });
    if (process.env.FOTO) for (const [i, k] of ['st-nilai', 'st-waktu', 'st-urutan'].entries()) { await page.locator('#' + k).scrollIntoViewIfNeeded(); await page.locator('#' + k).screenshot({ path: `${process.env.FOTO}/strategi-${lv}-${i}.png` }); }
    await ctx.close();
  }
}

// --- Soal bunpou Hari 7 N3: semuanya dari pola hari itu, walau soal hari lain pernah salah dan sudah waktunya diulang
{
  const penuh = ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'], j = JSON.parse(fs.readFileSync(new URL('../aset/v2/bunpou-soal.json', import.meta.url), 'utf8')).N3;
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 6, progres: { ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((h) => [h, penuh])), 7: ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou'] } });
  await page.evaluate((k) => localStorage.setItem('app_salah_v2:tes:N3', JSON.stringify(k)), j.lengkapi.filter((x) => x.d < 7).map((x) => 'bp:' + x.k)); await page.reload();
  page.setDefaultTimeout(4000); await page.waitForSelector('#pembuka', { state: 'detached' }); await page.click('#lanjut'); await page.click('#mulai'); await page.waitForSelector('.soal');
  const hariDari = new Map([...j.lengkapi.map((x) => [x.k.replace('＿', x.p[0]), x.d]), ...j.bintang.map((x) => [x.pre + x.c.join('') + x.post, x.d])]), hari = [], tipe = [];
  while (await page.$('.soal')) {
    const { b, t } = await page.evaluate(() => ({ b: Number(document.querySelector('.soal').dataset.benar), t: document.querySelector('.soal').dataset.tipe }));
    await page.click(`.opsi[data-i="${b}"]`); const isi = await page.evaluate(() => document.querySelector('.umpan-isi').textContent); hari.push([...hariDari].find(([k]) => isi.includes(k))?.[1]); tipe.push(t);
    if (t === 'bintang' && process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/bintang.png` });
    await page.click('#lanjut-soal');
  }
  cek('Soal bunpou Hari 7: 5 lengkapi + 5 bintang, semuanya pola Hari 7', hari.length === 10 && hari.every((h) => h === 7) && tipe.filter((t) => t === 'bintang').length === 5, `${hari} | ${tipe}`);
  cek('Tanpa galat skrip (soal bunpou harian)', galat.length === 0, galat.join(' | '));
  await ctx.close();
}

// --- Hari 60 N3: ada 2 pola bunpou baru, lengkap dengan rumus dan contohnya
{
  const penuh = ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'];
  const { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 59, progres: { ...Object.fromEntries(Array.from({ length: 59 }, (_, i) => [i + 1, penuh])), 60: ['tes', 'sesi1', 'sesi2', 'sesi3'] } });
  page.setDefaultTimeout(4000); await page.waitForSelector('#pembuka', { state: 'detached' }); await page.click('#lanjut'); await page.waitForSelector('#mulai');
  await page.click('#mulai'); await page.waitForTimeout(900);
  const isi = await page.evaluate(() => document.body.textContent);
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/bunpou60.png` });
  cek('Hari 60 N3: langkah bunpou berisi 2 pola baru dengan rumus', isi.includes('Pola 1 dari 2') && isi.includes('〜んだって') && isi.includes('普通形・な形容詞な・名詞な + んだって'), isi.slice(-400));
  cek('Tanpa galat skrip (bunpou Hari 60)', galat.length === 0, galat.join(' | ')); await ctx.close();
}

// --- Game tanpa akun: dari halaman depan, ajakan daftar setelah shift, lalu hasilnya pindah ke akun yang masuk
{
  const ctx = await browser.newContext({ viewport: { width: 375, height: 640 }, serviceWorkers: 'block' }), page = await ctx.newPage(), galat = []; page.setDefaultTimeout(25000); page.on('pageerror', (e) => galat.push(e.message));
  await page.addInitScript(() => { window.__hitung = []; window.goatcounter = { count: (x) => window.__hitung.push(x.path) }; Object.defineProperty(navigator, 'share', { value: async (x) => { window.__bagi = x; } }); });
  for (const h of ['index.html', 'tes/', 'konbini/']) { const t = await (await ctx.request.get(`${URL_DASAR}/${h}`)).text(), g = [...t.matchAll(/og:image" content="https:\/\/rizkyemye\.github\.io\/belajarN3\/([^"]+)"/g)].map((x) => x[1]); cek(`Preview link ${h}: satu gambar dan berkasnya ada`, g.length === 1 && (await ctx.request.get(`${URL_DASAR}/${g[0]}`)).ok() && /analitik\.js/.test(t), g.join()); }
  await page.goto(`${URL_DASAR}/index.html`); cek('Halaman depan: dua tombol ke game', await page.getAttribute('#cta-game', 'href') === 'konbini/' && await page.getAttribute('#cta-game2', 'href') === 'konbini/' && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '');
  await page.goto(`${URL_DASAR}/konbini/#uji`); await page.waitForFunction(() => window.__konbini && !document.querySelector('#kerja').disabled); cek('Game tanpa akun: tombol tutup ke halaman depan', await page.getAttribute('#pulang', 'href') === '../', '');
  await page.evaluate(() => window.__konbini.atur({ bintang: 7, dapat: 450, shift: 3, beli: [], waktu: 1 })); await page.click('#kerja'); await page.click('#lewati'); await page.waitForFunction(() => window.__konbini.sedang); cek('Game: pemain yang belum belajar dapat kata dasar, tidak dicatat ke jadwal ulang', await page.evaluate(() => window.__konbini.sedang.awal === true), ''); await page.evaluate(() => { window.__konbini.sedang.nyawa = 0; window.__konbini.sedang.gagal(); }); await page.waitForSelector('#selesai:not([hidden])');
  const ajak = await page.evaluate(() => { const muat = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; }; return { a: muat('#ajak'), l: muat('#lagi'), g: muat('#ke-awal'), h: document.querySelector('#ajak').getAttribute('href') }; });
  if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/game-tamu.png` });
  cek('Game tanpa akun: ajakan daftar tampil utuh di layar kecil', ajak.a && ajak.l && ajak.g && ajak.h === '../fitur/login.html?daftar=1', JSON.stringify(ajak));
  await page.click('#pamer'); const pm = await page.evaluate(() => ({ b: window.__bagi, h: window.__hitung })); cek('Game: hasil bisa dipamerkan dengan alamat game, peristiwa terhitung', /先輩/.test(pm.b.text) && /\/konbini\/$/.test(pm.b.url) && pm.h.join() === 'game-mulai,game-selesai,game-dibagikan', JSON.stringify(pm));
  await page.evaluate(() => localStorage.setItem('n3_username', 'budi')); await page.reload(); await page.waitForFunction(() => window.__konbini && !document.querySelector('#kerja').disabled);
  const pindah = await page.evaluate(() => ({ akun: JSON.parse(localStorage.getItem('app_game_v1:budi:semua')), tamu: localStorage.getItem('app_game_v1:-:N3'), koin: document.querySelector('#ke-toko').textContent }));
  cek('Game: setelah masuk, koin dan pangkat pindah ke akun', pindah.akun.bintang === 7 && pindah.akun.dapat >= 450 && pindah.tamu === null && /45\d/.test(pindah.koin), JSON.stringify(pindah));
  cek('Tanpa galat skrip (game tanpa akun)', galat.length === 0, galat.join(' | ')); await ctx.close();
}
{
  const { page, ctx } = await buka('N3', { akun: {}, mulaiHariLalu: 1 }); const nama = await page.evaluate(() => localStorage.getItem('n3_username'));
  await page.evaluate(() => localStorage.setItem('app_game_v1:-:N3', JSON.stringify({ bintang: 7, dapat: 450, shift: 3, beli: [], waktu: 1 }))); await page.reload(); await page.waitForSelector('.nav');
  cek('Aplikasi: hasil main tanpa akun pindah ke akun yang masuk', await page.evaluate((u) => (JSON.parse(localStorage.getItem(`app_game_v1:${u}:semua`)) || {}).bintang === 7 && !localStorage.getItem('app_game_v1:-:N3'), nama), nama); await ctx.close();
}

// --- Peringkat game: ikut dengan nama panggilan, hasil shift yang baru selesai ikut dihitung; tamu diajak daftar; server belum siap
{
  const PALSU = `const P = JSON.parse(sessionStorage.getItem('__p') || '{"lain":[["Sakura",9,3],["Andi yang namanya panjang",7,2]],"aku":null}'), simpan = () => sessionStorage.setItem('__p', JSON.stringify(P)); window.__rpc = [];
  const urut = () => [...P.lain.map(([nama, bintang, pangkat]) => ({ nama, bintang, pangkat, koin: 10, aku: false })), ...(P.aku && P.aku.bintang ? [{ ...P.aku, koin: 10, aku: true }] : [])].sort((a, b) => b.bintang - a.bintang).map((x, i) => ({ ...x, no: i + 1 }));
  window.supabase = { createClient: () => ({ rpc: async (n, a) => { window.__rpc.push([n, a]); if (window.__belum) return { data: null, error: { code: 'PGRST202' } }; let d = null; if (n === 'lihat_papan') d = { daftar: urut(), aku: P.aku && { ...P.aku, no: (urut().find((x) => x.aku) || {}).no || null } }; if (n === 'ikut_papan') { if (a.p_nama === 'Sakura') d = { ok: false, pesan: 'Nama itu sudah dipakai. Coba yang lain.' }; else { P.aku = { nama: a.p_nama, bintang: 0, pangkat: 0 }; d = { ok: true }; } } if (n === 'catat_kerja') { d = !!P.aku; if (P.aku) { P.aku.bintang += a.p_bintang; P.aku.pangkat = a.p_pangkat; } } if (n === 'keluar_papan') P.aku = null; simpan(); return { data: d, error: null }; } }) };`;
  const ctx = await browser.newContext({ viewport: { width: 375, height: 640 }, serviceWorkers: 'block' }), page = await ctx.newPage(), galat = []; page.setDefaultTimeout(25000); page.on('pageerror', (e) => galat.push(e.message));
  await ctx.route('**/supabase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.N3_SUPABASE={url:'https://palsu.supabase.co',anonKey:'k'};` })); await ctx.route('**/dist/umd/supabase.js', (r) => r.fulfill({ contentType: 'text/javascript', body: PALSU }));
  const siap = () => page.waitForFunction(() => window.__konbini && !document.querySelector('#kerja').disabled), isi = () => page.waitForFunction(() => !/Memuat/.test(document.querySelector('#papan-isi').textContent)).then(() => page.textContent('#papan-isi')), muat = (q) => page.evaluate((x) => { const r = document.querySelector(x).getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; }, q);
  await page.goto(`${URL_DASAR}/konbini/#uji`); await siap(); cek('Peringkat: server tidak dihubungi sebelum dibuka', await page.evaluate(() => !window.supabase), ''); await page.click('#ke-papan'); const tamu = await isi();
  cek('Peringkat tamu: daftar tampil dan diajak daftar, tanpa form', /Sakura/.test(tamu) && await muat('#papan-daftar') && await muat('#tutup-papan') && await page.isHidden('#papan-ikut'), tamu); await page.click('#tutup-papan'); cek('Peringkat: tutup kembali ke menu', await page.isVisible('#kerja'), '');
  await page.evaluate(() => localStorage.setItem('n3_username', 'budi')); await page.reload(); await siap(); await page.click('#kerja'); await page.click('#lewati'); await page.waitForFunction(() => window.__konbini.sedang); await page.evaluate(() => { window.__konbini.sedang.beres = 9; window.__konbini.sedang.gagal(); }); await page.waitForSelector('#selesai:not([hidden])');
  await page.click('#ke-papan2'); await isi(); if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/papan-ikut.png` }); cek('Peringkat: form ikut tampil utuh di layar kecil', await muat('#papan-ikut') && await muat('#tutup-papan') && await page.inputValue('#papan-nama') === 'budi', '');
  await page.fill('#papan-nama', 'Sakura'); await page.click('#papan-ikut button'); await page.waitForFunction(() => /sudah dipakai/.test(document.querySelector('#papan-pesan').textContent)); await page.fill('#papan-nama', 'Budi'); await page.click('#papan-ikut button'); await page.waitForSelector('#papan-isi li.aku');
  const aku = await page.textContent('#papan-isi li.aku'); if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/papan-aku.png` }); cek('Peringkat: shift yang baru selesai langsung dihitung setelah ikut', /Budi/.test(aku) && /3★/.test(aku), aku);
  await page.click('#papan-keluar'); cek('Peringkat: berhenti ikut minta kepastian dulu', await page.isVisible('#papan-isi li.aku') && /Yakin/.test(await page.textContent('#papan-keluar')), ''); await page.click('#papan-keluar'); await page.waitForSelector('#papan-isi li.aku', { state: 'detached' });
  await page.click('#tutup-papan'); cek('Peringkat: tutup kembali ke layar hasil', await page.isVisible('#lagi'), ''); await page.evaluate(() => { window.__belum = true; }); await page.click('#ke-papan2'); cek('Peringkat: server belum dipasang -> pesan ramah', /segera dibuka/.test(await isi()), '');
  cek('Tanpa galat skrip (peringkat)', galat.length === 0, galat.join(' | ')); await ctx.close();
}

// --- Terbang ke Jepang: lokasi -> bandara terdekat, putar tujuan, sobek tiket, waktu belajar menambah jarak, timer, mendarat, cap, hadiah game
{
  const penuh = ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'], { page, ctx, galat } = await buka('N3', { akun: {}, mulaiHariLalu: 2, progres: { 1: penuh, 2: penuh }, ukuran: { width: 375, height: 667 } }); page.setDefaultTimeout(20000); const k = (f, a) => page.evaluate(f, a), S = () => k(() => JSON.parse(localStorage.getItem('app_terbang_v1:tes:semua') || 'null')), foto = (n) => (process.env.FOTO ? page.screenshot({ path: `${process.env.FOTO}/terbang-${n}.png` }) : null);
  await ctx.grantPermissions(['geolocation']); await ctx.setGeolocation({ latitude: -6.24, longitude: 107.0 }); await page.waitForSelector('#pembuka', { state: 'detached' }); await foto('0'); const strip = await k(() => { const r = document.querySelector('#terbang').getBoundingClientRect(); return { t: document.querySelector('#terbang').textContent, ok: r.height >= 44 && r.right <= innerWidth }; }); cek('Terbang: strip di Peta mengajak pemain baru', /Terbang ke Jepang/.test(strip.t) && strip.ok, JSON.stringify(strip));
  const minta = []; page.on('request', (r) => { if (/6\.24|107\.0/.test(r.url() + (r.postData() || ''))) minta.push(r.url()); });
  await page.click('#terbang'); await page.waitForSelector('#tb-lokasi'); await page.waitForTimeout(600); await foto('1'); await page.click('#tb-lokasi'); await page.waitForSelector('#tb-ya'); cek('Terbang: lokasi Bekasi -> bandara Jakarta (CGK), lokasinya tidak dikirim atau disimpan', /CGK/.test(await page.textContent('.tb-panel')) && !minta.length && await k(() => !Object.values(localStorage).some((v) => /6\.24/.test(v))), minta.join());
  await page.click('#tb-ya'); await page.click('#tb-putar'); await page.waitForSelector('#tb-tiket'); await page.waitForTimeout(700); await foto('2'); await page.click('#tb-tiket'); await page.waitForSelector('#sobekan'); await page.waitForTimeout(500); await foto('3');
  const lama = () => page.textContent('#tb-lama'), a0 = await lama(); await page.click('[data-u="-30"]'); await page.click('[data-u="-30"]'); const a1 = await lama(); cek('Terbang: waktu di tiket bisa dikurangi, tidak bisa lebih dari aslinya', a0 !== a1 && await page.isEnabled('[data-u="30"]'), `${a0} -> ${a1}`); await page.click('[data-u="30"]'); await page.click('[data-u="30"]'); await page.click('[data-u="10"]', { force: true }).catch(() => {}); cek('Terbang: tambah berhenti di lama aslinya', await lama() === a0 && await page.isDisabled('[data-u="10"]'), await lama());
  const t = await k(() => { const r = document.querySelector('#sobekan').getBoundingClientRect(), a = document.querySelector('.tiket').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + 20, ok: a.top >= 50 && r.bottom <= innerHeight }; }); await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x, t.y + 30, { steps: 3 }); await page.mouse.up(); await page.waitForTimeout(400); cek('Terbang: tiket muat di layar kecil dan belum sobek bila ditarik sedikit', t.ok && (await S()).rute === null, JSON.stringify(t));
  await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(t.x + 6, t.y + 120, { steps: 6 }); await page.mouse.up(); await page.waitForSelector('#tb-belajar'); await page.waitForTimeout(1200); await foto('4'); const s1 = await S(); cek('Terbang: tiket disobek -> berangkat dari CGK', s1.rute.dari === 'CGK' && s1.rute.menit > 300, JSON.stringify(s1));
  const jam = () => page.textContent('#tb-jam'), dtk = (x) => x.split(':').reduce((n, v) => n * 60 + Number(v), 0), j0 = dtk(await jam()); await page.waitForTimeout(3000); const j1 = dtk(await jam()); cek('Terbang: jam mundur tiap detik begitu berangkat', j0 - j1 >= 2 && j0 - j1 <= 5 && j0 > 18000, `${j0} ${j1}`); await foto('5');
  await k(() => { const s = JSON.parse(localStorage.getItem('app_terbang_v1:tes:semua')); s.manual.mulai -= 600e3; localStorage.setItem('app_terbang_v1:tes:semua', JSON.stringify(s)); }); await page.click('#tb-jeda'); const p1 = await jam(); await page.waitForTimeout(1500); const s2a = await S(); cek('Terbang: 10 menit layar mati ikut terhitung, dan Jeda menghentikan jam', p1 === await jam() && s2a.rute.detik >= 600 && s2a.rute.detik < 660 && !s2a.manual, `${p1} ${JSON.stringify(s2a.rute)}`);
  await page.click('#tb-jeda'); await page.click('#tb-buka-atur'); await page.click('[data-u="-30"]'); await page.waitForTimeout(400); await foto('8'); cek('Terbang: jam ikut berkurang saat waktunya diatur', Math.abs(dtk(p1) - dtk(await jam()) - 1800) < 10, `${p1} ${await jam()}`); await page.click('#tb-atur-oke'); await page.waitForTimeout(600); const s1b = await S(); cek('Terbang: lama perjalanan bisa diubah saat terbang, lalu jamnya jalan lagi', s1b.rute.menit === s1.rute.menit - 30 && !!s1b.manual, JSON.stringify(s1b));
  await page.click('#tb-belajar'); await page.waitForSelector('.alur'); const s2 = await S(); for (let i = 0; i < 13; i++) { await page.mouse.click(180, 5); await page.waitForTimeout(1000); } const s3 = await S(); const c1 = await page.textContent('.jam-terbang'); await page.mouse.click(180, 5); await page.waitForTimeout(2200); const c2 = await page.textContent('.jam-terbang'), rapi = await k(() => { const r = document.querySelector('.jam-terbang').getBoundingClientRect(); return r.right <= innerWidth && document.querySelector('.alur-atas .bar').getBoundingClientRect().width > 80; }); await foto('9'); cek('Terbang: sisa waktu terlihat jalan di layar pelajaran', c1 !== c2 && rapi, `${c1} ${c2}`); cek('Terbang: waktu di pelajaran harian ikut menambah jarak', s3.rute.detik >= s2.rute.detik + 9 && s3.rute.detik <= s2.rute.detik + 20, `${s2.rute.detik} ${s3.rute.detik}`); await page.click('#alur-tutup'); await page.waitForSelector('#terbang'); cek('Terbang: strip menampilkan rute dan sisa waktu', /CGK → .*jam.*lagi/.test(await page.textContent('#terbang')), await page.textContent('#terbang'));
  await k(() => { const s = JSON.parse(localStorage.getItem('app_terbang_v1:tes:semua')); s.rute.detik = s.rute.menit * 60; localStorage.setItem('app_terbang_v1:tes:semua', JSON.stringify(s)); }); await page.click('#terbang'); await page.click('#tb-kuis'); await page.waitForSelector('.alur .soal'); for (let i = 0; i < 12 && await page.$('.alur .soal'); i++) { const b = await k(() => Number(document.querySelector('.alur .soal').dataset.benar)); await page.click(`.alur .opsi[data-i="${b}"]`); await page.click('#lanjut-soal'); } await page.click('#selesai-latihan');
  await page.waitForSelector('.cap.besar'); await page.waitForTimeout(900); await foto('6'); const s4 = await S(), g = await k(() => JSON.parse(localStorage.getItem('app_game_v1:tes:semua'))); cek('Terbang: mendarat -> cap paspor, koin sebanding lamanya, dan oleh-oleh kota itu di rumah', s4.cap.length === 1 && s4.di === s4.cap[0].id && !s4.rute && g.dapat >= 85 && g.dapat <= 95 && g.beli.includes('rm-oleh-' + s4.di) && g.rumah.isi.some((o) => o.id === 'rm-oleh-' + s4.di), JSON.stringify([s4, g]));
  await page.click('#tb-paspor'); await page.waitForSelector('.cap-kisi'); await foto('7'); cek('Terbang: paspor menampilkan 16 kota, satu bercap', await page.locator('.paspor .cap').count() === 16 && await page.locator('.paspor .cap.ada').count() === 1, ''); await page.click('#tb-tutup'); await page.waitForTimeout(500); cek('Terbang: perjalanan dan karier game terkirim ke akun', await k(() => window.__tabel.has('terbang') && window.__tabel.has('game') && window.__tabel.get('game').dapat >= 85), await k(() => [...window.__tabel.keys()].join()));
  await page.click('.nav a[href="#profil"]'); await page.click('#ke-paspor'); await page.waitForSelector('.cap-kisi'); await page.click('#tb-balik'); cek('Terbang: paspor bisa dibuka dari Profil', await page.isVisible('#ke-paspor'), ''); cek('Tanpa galat skrip (terbang)', galat.length === 0, galat.join(' | ')); await ctx.close();
}
{
  const { page, ctx, galat } = await buka('N5', { mulaiHariLalu: 1, ukuran: { width: 375, height: 667 } }); await page.waitForSelector('#pembuka', { state: 'detached' }); await page.click('#terbang'); await page.waitForSelector('#tb-lokasi'); await page.evaluate(() => { navigator.geolocation.getCurrentPosition = (a, b) => b({ code: 1 }); }); await page.click('#tb-lokasi'); const ket = await page.textContent('#tb-ket'); await page.selectOption('#tb-bandara', 'SUB'); await page.click('#tb-ya'); cek('Terbang: izin lokasi ditolak -> pilih bandara sendiri', /ditolak/.test(ket) && /Surabaya/.test(await page.textContent('.tb-panel')), ket); cek('Tanpa galat skrip (terbang tanpa lokasi)', galat.length === 0, galat.join(' | ')); await ctx.close();
}

// --- Rumah di game: beli, geser, putar, kegiatan perabot, lalu berangkat naik kereta sampai shift dimulai
{
  const ctx = await browser.newContext({ viewport: { width: 375, height: 640 }, serviceWorkers: 'block' }), page = await ctx.newPage(), galat = []; page.setDefaultTimeout(25000); page.on('pageerror', (e) => galat.push(e.message)); const siap = () => page.waitForFunction(() => window.__konbini && !document.querySelector('#kerja').disabled), k = (f, a) => page.evaluate(f, a);
  await page.goto(`${URL_DASAR}/konbini/#uji`); await siap(); await k(() => window.__konbini.atur({ bintang: 16, dapat: 3000, shift: 6, beli: ['rm-jam'], rumah: { dinding: 'dd-krem', lantai: 'lt-tatami', isi: [{ id: 'rm-meja', x: 4, z: 4, p: 0 }, { id: 'rm-jam', x: 0, z: 0, p: 0 }] }, waktu: 1 }));
  await page.click('#ke-rumah'); await page.click('[data-tab="toko"]'); await page.click('[data-p="rm-tv"]'); await page.click('[data-a="beli"]'); const beli = await k(() => ({ g: window.__konbini.game.rumah.isi.find((o) => o.id === 'rm-tv'), koin: document.querySelector('#tata .koin').textContent, panel: document.querySelector('#tutup-tata').getBoundingClientRect().bottom <= innerHeight }));
  cek('Rumah: beli TV mengurangi koin dan langsung ditaruh di kamar', !!beli.g && beli.koin === '2050' && beli.panel, JSON.stringify(beli)); await page.click('[data-a="putar"]'); cek('Rumah: perabot bisa diputar', await k((p) => window.__konbini.game.rumah.isi.find((o) => o.id === 'rm-tv').p !== p, beli.g.p), '');
  const titik = await k(() => { const { rumah3, kamera, game } = window.__konbini, o = game.rumah.isi.find((x) => x.id === 'rm-meja'); for (let y = 4; y < innerHeight / 2; y += 6) for (let x = 4; x < innerWidth; x += 6) { const j = [x / innerWidth * 2 - 1, 1 - y / innerHeight * 2]; if (rumah3.kena(...j, kamera) === 'rm-meja' && document.elementFromPoint(x, y).id === 'toko') return { x, y, o }; } return null; });
  if (titik) { await page.mouse.move(titik.x, titik.y); await page.mouse.down(); for (const [dx, dy] of [[-14, 10], [-30, 22], [-46, 36]]) await page.mouse.move(titik.x + dx, titik.y + dy); await page.mouse.up(); } const pindah = await k(() => window.__konbini.game.rumah.isi.find((x) => x.id === 'rm-meja')); cek('Rumah: perabot bisa digeser dengan jari', !!titik && (pindah.x !== titik.o.x || pindah.z !== titik.o.z), JSON.stringify([titik, pindah]));
  await page.click('#tutup-tata'); await page.click('[data-f="rm-tv"]'); await page.waitForFunction(() => window.__konbini.soalRumah); await k(() => window.__konbini.soalRumah.click()); await page.click('#kg-oke'); await page.click('[data-f="rm-jam"]'); await page.waitForFunction(() => window.__konbini.soalRumah); await k(() => window.__konbini.soalRumah.click()); await page.click('#kg-oke');
  const bekal = await k(() => ({ s: window.__konbini.siap, d: window.__konbini.game.dapat, mati: document.querySelector('[data-f="rm-tv"]').disabled })); cek('Rumah: ramalan cuaca dan jam memberi bekal, sekali per shift', bekal.d === 3020 && bekal.s.awal === 3 && !!bekal.s.cuaca && bekal.mati, JSON.stringify(bekal));
  await page.reload(); await siap(); cek('Rumah: tata letak dan bekal tersimpan', await k(([a, s]) => { const o = window.__konbini.game.rumah.isi.find((x) => x.id === 'rm-meja'); return o.x === a.x && o.z === a.z && window.__konbini.siap.cuaca === s.cuaca; }, [pindah, bekal.s]), '');
  await k(() => { const t = document.querySelector('#lewati'), o = new MutationObserver(() => { if (!t.hidden) { o.disconnect(); t.click(); } }); o.observe(t, { attributes: true }); }); await page.click('#kerja'); await page.waitForFunction(() => window.__konbini.sedang).catch(() => {}); cek('Perjalanan: tombol Lewati berfungsi sejak detik pertama terlihat', await k(() => !!window.__konbini.sedang), ''); await page.click('#keluar'); await page.waitForSelector('#mulai:not([hidden])');
  await page.click('[data-t="eki"]'); await page.click('#kerja'); await page.waitForFunction(() => window.__konbini.jalan?.lari?.jalan); await page.keyboard.press('ArrowLeft'); const kiri = await k(() => window.__konbini.jalan.lari.s.jalur); await page.mouse.move(200, 330); await page.mouse.down(); await page.mouse.move(260, 334, { steps: 3 }); await page.mouse.up(); const tengah = await k(() => window.__konbini.jalan.lari.s.jalur);
  await page.click('#bantu'); const rambu = await k(() => ({ r: document.querySelector('#rambu').textContent, u: document.querySelector('#ucapan').hidden })); cek('Perjalanan: petunjuk Ollie di papan jalan, tanpa kotak percakapan', rambu.u && /[ぁ-ん].*[a-z]{4}/.test(rambu.r), JSON.stringify(rambu));
  cek('Perjalanan: tombol panah dan geseran jari memindahkan jalur', kiri === -1 && tengah === 0, `${kiri} ${tengah}`);
  await k(() => { let salah = false; window.__telat = ''; setInterval(() => { const L = window.__konbini.jalan?.lari; if (!L || !L.jalan) return; let a = L.saran(); if (a && L.s.zona && !L.s.pilihan && !salah) { salah = true; a = a === 'kiri' ? 'kanan' : 'kiri'; L.geser(a); window.__telat = document.querySelector('#pesan').textContent; return; } if (a) L.geser(a); }, 16); });
  const jenis = new Set(), batas = Date.now() + 80000; while (Date.now() < batas && !(await k(() => !!window.__konbini.sedang))) { const t = await k(() => { const x = window.__konbini.target; if (!x || x.disabled || !x.isConnected) return null; const n = x.parentElement.className + (x.dataset.n || ''); x.click(); return n; }); if (t) jenis.add(t); await page.waitForTimeout(60); }
  const telat = await k(() => window.__telat), tiba = await k(() => ({ sedang: !!window.__konbini.sedang, layar: window.__konbini.layar, nyawa: document.querySelectorAll('#nyawa svg').length })); cek('Perjalanan: salah belok = telat 3 menit, lalu naik kereta sampai shift dimulai', /Telat 3 menit/.test(telat) && tiba.sedang && tiba.layar === 'toko' && tiba.nyawa === 3 && [...jenis].some((x) => /^peron/.test(x)), JSON.stringify([telat, tiba, [...jenis]]));
  await k(() => { window.__konbini.sedang.beres = 8; window.__konbini.sedang.gagal(); }); await page.waitForSelector('#selesai:not([hidden])'); cek('Perjalanan: bonus masuk gaji, bekal habis setelah shift', /bonus perjalanan \d/.test(await page.textContent('#gaji')) && await k(() => window.__konbini.siap.dipakai.length === 0), await page.textContent('#gaji')); await page.click('#ke-awal'); await page.waitForSelector('#mulai:not([hidden])');
  cek('Tanpa galat skrip (rumah dan perjalanan)', galat.length === 0, galat.join(' | ')); await ctx.close();
}

// --- Game per tingkat: N5 menulis kana dari kosakata yang dipelajari dengan goresan sungguhan, N4 menulis kanji
for (const lv of ['N5', 'N4']) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 640 }, serviceWorkers: 'block' }), page = await ctx.newPage(), galat = []; page.setDefaultTimeout(25000); page.on('pageerror', (e) => galat.push(e.message)); const k = (f, a) => page.evaluate(f, a);
  await page.addInitScript((l) => { window.__acara = null; localStorage.setItem('app_progres_v2:-:' + l, JSON.stringify({ 1: ['sesi1', 'sesi2', 'sesi3'], 2: ['sesi1', 'sesi2', 'sesi3'] })); if (!localStorage.getItem('app_game_v1:-:semua')) localStorage.setItem('app_game_v1:-:' + l, JSON.stringify({ bintang: 2, dapat: 100, shift: 3, beli: [], waktu: 1 })); }, lv);
  await page.goto(`${URL_DASAR}/konbini/?lv=${lv}#uji`); await page.waitForFunction(() => window.__konbini && !document.querySelector('#kerja').disabled); cek(`Game ${lv}: karier lama per tingkat pindah ke satu karier`, await k((l) => window.__konbini.game.bintang === 2 && !localStorage.getItem('app_game_v1:-:' + l) && !!localStorage.getItem('app_game_v1:-:semua'), lv), '');
  await page.click('#kerja'); await page.click('#lewati'); const batas = Date.now() + 80000; let papan = false;
  while (Date.now() < batas && !(papan = !!(await page.$('.tl-papan canvas'))) && await page.$('#selesai[hidden]')) { await k(() => { const x = window.__konbini, t = x.target; if (x.tumpukan && !x.tumpukan.jatuh) { const u = x.tumpukan; if (u.ke === 1 && u.model?.length === 3 && Math.abs(u.x - (u.jadi.at(-1)?.x ?? 0)) < 0.9) document.querySelector('#toko').dispatchEvent(new PointerEvent('pointerdown')); } else if (t && !t.disabled && t.isConnected && t.tagName !== 'CANVAS') t.click(); }); await page.waitForTimeout(16); }
  const huruf = await k(() => { const s = window.__konbini.tugas.soal; return { cara: s.cara, n: s.huruf.length, k: s.huruf[0].k, jp: s.jp }; }); cek(`Game ${lv}: tugas menulis ${lv === 'N5' ? 'kana' : 'kanji'} dari kata pelajaran`, papan && (lv === 'N5' ? /kana/.test(huruf.cara) && huruf.n >= 2 : huruf.cara === 'kanji' && huruf.jp.includes(huruf.k)), JSON.stringify(huruf));
  const letak = await k(() => { const r = document.querySelector('.tulis').getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight; }); if (process.env.FOTO) await page.screenshot({ path: `${process.env.FOTO}/tulis-${lv}.png` });
  const jalur = await k(() => { const r = document.querySelector('.tl-papan canvas').getBoundingClientRect(); return [...document.querySelectorAll('.tl-papan path')].map((p) => { const n = p.getTotalLength(), h = []; for (let i = 0; i <= 12; i++) { const t = p.getPointAtLength(n * i / 12); h.push([r.left + t.x / 109 * r.width, r.top + t.y / 109 * r.height]); } return h; }); }), sebelum = await page.$('.tl-papan canvas');
  for (const g of jalur) { await page.mouse.move(...g[0]); await page.mouse.down(); for (const t of g.slice(1)) await page.mouse.move(...t); await page.mouse.up(); }
  const lulus = await page.waitForFunction((c) => !c.isConnected, sebelum, { timeout: 6000 }).then(() => true, () => false); cek(`Game ${lv}: goresan jari yang benar dinilai lulus, papan muat di layar kecil`, lulus && letak && await k(() => window.__konbini.sedang.salah === 0), `${lulus} ${letak} ${await page.textContent('#pesan')}`);
  cek(`Tanpa galat skrip (game ${lv})`, galat.length === 0, galat.join(' | ')); await ctx.close();
}

// --- Kerja sambilan: tautan di Latihan, kata pelajaran dipakai, kata salah masuk jadwal ulang, gaji dan belanja tersimpan
{
  const penuh = ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'], { page, ctx, galat } = await buka('N3', { mulaiHariLalu: 2, progres: { 1: penuh, 2: penuh } });
  // Aturan iPhone: elemen audio hanya boleh bunyi otomatis bila pernah diputar di dalam ketukan penuh (click), bukan saat jari baru menempel
  await page.addInitScript(() => { const boleh = new WeakSet(); window.__bunyi = []; window.__tolak = 0; HTMLMediaElement.prototype.play = function () { if (window.event && window.event.type === 'click') boleh.add(this); if (!boleh.has(this)) { window.__tolak++; return Promise.reject(new DOMException('diblokir', 'NotAllowedError')); } if (/\.mp3$/.test(this.src)) window.__bunyi.push(this.src.split('/').pop()); setTimeout(() => this.dispatchEvent(new Event('ended')), 30); return Promise.resolve(); }; });
  page.setDefaultTimeout(25000); await page.waitForSelector('#pembuka', { state: 'detached' }); await page.click('.nav a[href="#latihan"]'); const teksLatihan = await page.textContent('#lat-kerja'); const alamat = await page.getAttribute('#lat-kerja', 'href');
  cek('Latihan: tautan kerja sambilan dengan pangkat', /Anak baru/.test(teksLatihan) && alamat === '../konbini/?lv=N3', `${teksLatihan} ${alamat}`);
  await page.goto(new URL(alamat + '#uji', page.url()).href); await page.waitForFunction(() => window.__konbini && !document.querySelector('#kerja').disabled);
  await page.evaluate(() => window.__konbini.atur({ bintang: 5, dapat: 900, shift: 2, beli: [], waktu: 1 })); cek('Kerja: kedai ramen masih terkunci di pangkat pertama', await page.isDisabled('[data-t="ramen"]') && /900/.test(await page.textContent('#ke-toko')), '');
  await page.click('#ke-toko'); await page.click('[data-b="baju-merah"]'); cek('Kerja: beli celemek mengurangi koin dan langsung dipakai', /700/.test(await page.textContent('#belanja .koin')) && await page.getAttribute('[data-b="baju-merah"]', 'aria-pressed') === 'true', await page.textContent('#belanja .koin')); await page.click('#tutup-toko');
  await page.evaluate(() => { window.__acara = 'kucing'; }); await page.click('#kerja'); await page.click('#lewati'); await page.waitForFunction(() => window.__konbini.sedang); let salahKata = null; const jenisTugas = new Set(); const batas = Date.now() + 100000;
  while (Date.now() < batas && await page.$('#selesai[hidden]')) {
    const st = await page.evaluate(() => { const k = window.__konbini; return { j: k.tugas && k.tugas.jenis, kunci: k.tugas && k.tugas.kunci, siap: !!k.target && !k.target.disabled && k.target.isConnected, peti: !!k.tumpukan && !k.tumpukan.jatuh }; });
    if (st.j) jenisTugas.add(st.j); if (st.peti) await page.evaluate(() => new Promise((r) => { const c = () => { const t = window.__konbini.tumpukan; if (!t) return r(); if (!t.jatuh && t.ke === 1 && t.model && t.model.length === 3 && Math.abs(t.x - ((t.jadi.at(-1) || { x: 0 }).x)) < 0.9) { document.querySelector('#toko').dispatchEvent(new PointerEvent('pointerdown')); return setTimeout(r, 700); } requestAnimationFrame(c); }; c(); }));
    else if (st.siap) { if (st.j === 'arti' && !salahKata) { salahKata = st.kunci; await page.evaluate(() => [...document.querySelectorAll('.pilih')].find((x) => x !== window.__konbini.target).click()); } await page.evaluate(() => { const t = window.__konbini.target; if (t) t.click(); }); }
    await page.waitForTimeout(120);
  }
  const akhir = await page.evaluate(() => { const ambil = (n) => Object.keys(localStorage).filter((k) => k.startsWith(n)).map((k) => JSON.parse(localStorage.getItem(k)))[0]; return { game: ambil('app_game_v1'), salah: ambil('app_salah_v2'), srs: ambil('app_srs_v2'), judul: document.querySelector('#judul').textContent }; });
  const bunyi = await page.evaluate(() => ({ b: window.__bunyi, t: window.__tolak })); cek('Kerja: rekaman ucapan dan kata berbunyi dengan aturan iPhone', bunyi.t === 0 && bunyi.b.filter((x) => /^gm-/.test(x)).length >= 10 && bunyi.b.some((x) => /^kt-/.test(x)), `ditolak ${bunyi.t}, bunyi ${bunyi.b.length}`);
  cek('Kerja: satu shift selesai, gaji dan bintang tercatat, naik pangkat', akhir.game.shift === 3 && akhir.game.dapat > 900 && akhir.game.bintang >= 6 && akhir.judul === 'Naik pangkat!', JSON.stringify(akhir.game) + akhir.judul);
  cek('Kerja: shift punya obrolan dan kejadian kucing', jenisTugas.has('obrol') && jenisTugas.has('kucing'), [...jenisTugas].join());
  cek('Kerja: jumlah shift hari ini tercatat (dipakai untuk mencampur kata)', await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('konbini_hari:') && JSON.parse(localStorage.getItem(k)).n === 1)), '');
  cek('Kerja: kata pelajaran yang salah masuk jadwal ulang aplikasi', !!salahKata && akhir.salah.includes(salahKata) && akhir.srs[salahKata].kotak === 0, `${salahKata} ${JSON.stringify(akhir.salah)}`);
  cek('Tanpa galat skrip (kerja sambilan)', galat.length === 0, galat.join(' | ')); await ctx.close();
}

// --- Data gagal dimuat -> pesan ramah
{
  const { page, ctx } = await buka('N3', { gagalData: true });
  await page.waitForTimeout(800);
  cek('Data gagal: tampil pesan, bukan layar kosong', /Gagal memuat/.test((await page.textContent('#app').catch(() => '')) || ''));
  await ctx.close();
}

await browser.close();
server.close();
if (gagal.length) { console.error('\nGAGAL:\n- ' + gagal.join('\n- ')); process.exit(1); }
console.log('\nSemua pemeriksaan layar lulus');
