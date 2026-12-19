// Bangun aset/v2/dokkai-n{3,4,5}.json dari tools/sumber/dokkai/<level>-*.json lalu periksa semuanya.
// Pakai: node tools/bangun-dokkai.mjs n5 [--sebagian]   (tanpa --sebagian, semua hari harus ada)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { periksaEntri, kembangkan } from './dokkai-lib.mjs';

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SYARAT = {
  n5: { minKata: 5, panjang: [50, 220], minSoal: 2 },
  n4: { minKata: 5, panjang: [80, 300], minSoal: 2 },
  n3: { minKata: 6, panjang: [130, 480], minSoal: 3 },
};

export function bangun(level, { sebagian = false } = {}) {
  const data = JSON.parse(fs.readFileSync(path.join(akar, `aset/v2/data-${level}.json`), 'utf8')).filter((k) => k.jenis === 'kotoba');
  const jumlahHari = Math.max(...data.map((k) => k.day));
  const dir = path.join(akar, 'tools/sumber/dokkai');
  const berkas = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.startsWith(level + '-') && f.endsWith('.json')).sort() : [];
  const semua = berkas.flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).map((e) => ({ ...kembangkan(e), _b: f })));
  const masalah = [], dilihat = new Set();
  for (const e of semua) {
    if (dilihat.has(e.hari)) masalah.push(`hari ${e.hari}: ganda (${e._b})`);
    dilihat.add(e.hari);
    if (!Number.isInteger(e.hari) || e.hari < 1 || e.hari > jumlahHari) { masalah.push(`hari ${e.hari}: di luar 1..${jumlahHari}`); continue; }
    for (const m of periksaEntri(e, data.filter((k) => k.day === e.hari), SYARAT[level])) masalah.push(`hari ${e.hari}: ${m}`);
  }
  const hilang = [];
  for (let h = 1; h <= jumlahHari; h++) if (!dilihat.has(h)) hilang.push(h);
  if (!sebagian && hilang.length) masalah.push(`hari belum ada: ${hilang.join(',')}`);
  const hasil = semua.map(({ _b, ...e }) => e).sort((a, b) => a.hari - b.hari);
  return { hasil, masalah, hilang, jumlahHari };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const level = (process.argv[2] || '').toLowerCase();
  if (!SYARAT[level]) { console.error('pakai: node tools/bangun-dokkai.mjs n5|n4|n3 [--sebagian]'); process.exit(2); }
  const { hasil, masalah, hilang, jumlahHari } = bangun(level, { sebagian: process.argv.includes('--sebagian') });
  if (masalah.length) { console.error(masalah.join('\n')); console.error(`\n${masalah.length} masalah`); process.exit(1); }
  fs.writeFileSync(path.join(akar, `aset/v2/dokkai-${level}.json`), JSON.stringify(hasil));
  console.log(`${level}: ${hasil.length}/${jumlahHari} bacaan ditulis${hilang.length ? ` (belum: ${hilang.length} hari)` : ''}`);
}
