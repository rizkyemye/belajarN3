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
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(akar, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(akar) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end('tidak ada'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const URL_DASAR = `http://localhost:${server.address().port}`;

const SUPABASE_PALSU = `window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})},from:()=>({select:()=>Promise.resolve({data:[],error:null})})})};`;

const gagal = [];
const cek = (nama, kondisi, info = '') => { if (!kondisi) gagal.push(nama + (info ? ' -> ' + info : '')); else console.log('ok  ', nama); };
const teks = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const efektif = () => new Date(Date.now() - 5 * 3600 * 1000);   // ganti hari jam 05:00

const browser = await chromium.launch();

async function buka(level, { mulaiHariLalu = 12, progres = {}, gagalData = false, hash = '', tanpaAuth = false, ukuran = { width: 390, height: 844 } } = {}) {
  const ctx = await browser.newContext({ viewport: ukuran, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(2500);
  const galat = [];
  page.on('pageerror', (e) => galat.push(e.message));
  await page.route('**/supabase.js', (r) => r.fulfill({ contentType: 'text/javascript', body: SUPABASE_PALSU }));
  await page.route('**/*supabase*.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: r.request().url().includes('config') ? '' : SUPABASE_PALSU }));
  if (tanpaAuth) await page.route('**/n3-auth.js*', (r) => r.abort());
  if (gagalData) await page.route('**/aset/v2/**', (r) => r.fulfill({ status: 500, body: 'x' }));
  const mulai = efektif(); mulai.setDate(mulai.getDate() - mulaiHariLalu);
  await page.addInitScript(({ level, mulai, progres }) => {
    localStorage.setItem('n3_level', level);
    localStorage.setItem('n3_username', 'tes');
    localStorage.setItem('app_mulai_v2:tes:' + level, mulai);
    if (Object.keys(progres).length) localStorage.setItem('app_progres_v2:tes:' + level, JSON.stringify(progres));
  }, { level, mulai: teks(mulai), progres });
  await page.goto(`${URL_DASAR}/app/index.html${hash}`);
  return { page, ctx, galat };
}

// --- N3, hari 13, hari 10 tertinggal
{
  const prog = {};
  const wajib = (h) => langkahWajib(h, { adaBunpou: h <= 35, adaDokkai: false });
  for (const h of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12]) prog[h] = wajib(h);
  const { page, ctx, galat } = await buka('N3', { progres: prog });
  await page.waitForSelector('.node', { timeout: 5000 }).catch(() => {});
  const status = (h) => page.getAttribute(`[data-hari="${h}"]`, 'data-status').catch(() => null);
  cek('N3: node hari 13 = hari-ini', (await status(13)) === 'hari-ini', String(await status(13)));
  cek('N3: node hari 10 = tertinggal', (await status(10)) === 'tertinggal');
  cek('N3: node 11 dan 12 = selesai', (await status(11)) === 'selesai' && (await status(12)) === 'selesai');
  cek('N3: node hari 14 = terkunci', (await status(14)) === 'terkunci');
  cek('N3: 80 node materi', (await page.locator('[data-fase="materi"]').count()) === 80);
  cek('N3: ada node ujian', (await page.locator('[data-status="ujian"]').count()) === 1);
  const kartu = (await page.textContent('#app').catch(() => '')) || '';
  cek('N3: hitung mundur dan progres tampil', /hari lagi/.test(kartu) && /Hari 13 dari 80/.test(kartu), kartu.slice(0, 120));
  await page.click('[data-hari="13"]', { force: true });
  await page.waitForSelector('.lembar', { timeout: 3000 }).catch(() => {});
  cek('N3: ketuk node membuka lembar hari 13', /Hari 13/.test((await page.textContent('.lembar').catch(() => '')) || ''));
  cek('N3: lembar berisi 6 langkah', (await page.locator('.lembar .langkah').count()) === 6, String(await page.locator('.lembar .langkah').count()));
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
  await page.click('[data-hari="3"]', { force: true });
  await page.click('.langkah[data-langkah="sesi1"]');
  cek('Alur: sesi pagi diarahkan ke Tes kemarin (gerbang)', /Tes kemarin/.test(await page.textContent('.alur h1')));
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
  cek('Tes: 5 jenis soal muncul', tipe.size === 5, [...tipe].join(','));
  await page.click('#ulang');
  for (let i = 0; i < 20; i++) await jawab(i < 14);
  cek('Tes: 14 dari 20 benar -> lulus', /Lulus/.test(await page.textContent('.alur h1')));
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
    while (await page.$('#paham')) await page.click('#paham');
    await page.click('#lanjut-hasil');
  }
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
  cek('Alur: tanpa galat JS', galat.length === 0, galat.join(' | '));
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
  const { page, ctx } = await buka('N3', { ukuran: { width, height }, progres: { 1: langkahWajib(1, { adaBunpou: true, adaDokkai: false }) } });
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
  cek(`${sel}: panel berisi 6 langkah hari ini`, u.langkah === 6, String(u.langkah));
  cek(`${sel}: tanpa tirai/lembar bawah`, !u.tirai);
  await page.click('[data-hari="1"]', { force: true });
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
