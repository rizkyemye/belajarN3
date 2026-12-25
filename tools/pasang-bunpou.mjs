// tools/sumber/bunpou-tambahan.txt -> aset/v2/bunpou-soal.json. Aman diulang: soal yang sudah ada diganti, bukan digandakan.  node tools/pasang-bunpou.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bacaN3 } from './pasang-bunpou-n3.mjs';

const akar = new URL('../', import.meta.url), baca = (f) => fs.readFileSync(new URL(f, akar), 'utf8');
export function bacaTambahan() {
  return baca('tools/sumber/bunpou-tambahan.txt').split('\n').filter((b) => b && !b.startsWith('#')).map((b) => {
    const [level, d, jenis, pola, isi, x, y] = b.split('|');
    if (jenis === 'L') return { level, jenis: 'lengkapi', soal: { d: Number(d), k: isi, p: x.split('/'), t: y, pola } };
    const p = isi.split('^'); if (p.length !== 6) throw new Error('potongan harus 4: ' + b);
    return { level, jenis: 'bintang', soal: { d: Number(d), pre: p[0], c: p.slice(1, 5), post: p[5], t: x, pola } };
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = 'aset/v2/bunpou-soal.json', bank = JSON.parse(baca(f)), id = (s) => (s.k ? s.k : s.pre + s.c.join('') + s.post);
  for (const j of ['lengkapi', 'bintang']) for (const s of bank.N3[j]) if (s.d > 35) s.u = 1;   // u = ulangan pola lama: hanya untuk ujian dan simulasi, bukan soal harian
  for (const { level, jenis, soal } of [...bacaTambahan(), ...bacaN3().soal]) { const a = bank[level][jenis], i = a.findIndex((s) => id(s) === id(soal)); if (i >= 0) a[i] = soal; else a.push(soal); }
  for (const lv of Object.keys(bank)) for (const j of ['lengkapi', 'bintang']) bank[lv][j].sort((a, b) => a.d - b.d);
  const blok = (a) => '[\n' + a.map((x) => JSON.stringify(x)).join(',\n') + '\n]';
  fs.writeFileSync(new URL(f, akar), '{\n' + Object.keys(bank).map((lv) => `"${lv}":{\n` + Object.keys(bank[lv]).map((j) => `"${j}":${blok(bank[lv][j])}`).join(',\n') + '\n}').join(',\n') + '\n}\n');
}
