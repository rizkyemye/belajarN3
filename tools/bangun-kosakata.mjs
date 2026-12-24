// Bangun aset/v2/kosakata-soal.json (soal kosakata gaya JLPT, N3) dari tools/sumber/kosakata-n3-*.tsv.  node tools/bangun-kosakata.mjs
//   mirip (言い換え): hari|kata|kalimat 【kata】|arti|benar=arti|salah=arti x3
//   pakai (用法):     hari|kata|kalimat benar=arti|kalimat salah>kata yang seharusnya x3
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const AKAR = fileURLToPath(new URL('..', import.meta.url));
const baca = (f) => readFileSync(AKAR + 'tools/sumber/' + f, 'utf8').split('\n').filter((x) => x.trim()).map((b) => b.split('|'));
const belah = (t, p) => { const i = t.lastIndexOf(p); return [t.slice(0, i).trim(), t.slice(i + 1).trim()]; };

export function bangunKosakata() {
  const hasil = {}, isi = (h) => (hasil[h] ||= {});
  for (const [h, k, q, a, ...p] of baca('kosakata-n3-mirip.tsv')) isi(h).m = { k, q, a, p: p.map((x) => { const [t, arti] = belah(x, '='); return { t, a: arti }; }) };
  for (const [h, k, benar, ...p] of baca('kosakata-n3-pakai.tsv')) { const [t, a] = belah(benar, '='); isi(h).u = { k, p: [{ t, a }, ...p.map((x) => { const [s, b] = belah(x, '>'); return { t: s, b }; })] }; }
  return { N3: hasil };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const j = bangunKosakata();
  writeFileSync(AKAR + 'aset/v2/kosakata-soal.json', '{"N3":{\n' + Object.entries(j.N3).map(([h, x]) => `"${h}":${JSON.stringify(x)}`).join(',\n') + '\n}}\n');
  console.log(Object.keys(j.N3).length, 'hari');
}
