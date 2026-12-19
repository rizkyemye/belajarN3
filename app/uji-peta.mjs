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

async function buka(level, { mulaiHariLalu = 12, progres = {}, gagalData = false, hash = '', tanpaAuth = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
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
