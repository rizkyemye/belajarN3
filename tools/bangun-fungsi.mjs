// tools/sumber/bunpou-fungsi.json (nomor urut pola) -> aset/v2/bunpou-fungsi.json (pola -> kelompok).  node tools/bangun-fungsi.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const baca = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
export function bangunFungsi() {
  const s = baca('tools/sumber/bunpou-fungsi.json'), hasil = { kelompok: s.kelompok };
  for (const lv of ['N5', 'N4', 'N3']) {
    const pola = baca(`aset/v2/data-${lv.toLowerCase()}.json`).filter((k) => k.jenis === 'bunpou').map((k) => k.front);
    hasil[lv] = {};
    for (const [k] of s.kelompok) for (const i of s[lv][k] || []) {
      if (!pola[i] || hasil[lv][pola[i]]) throw new Error(`${lv} nomor ${i} tidak ada atau dobel`);
      hasil[lv][pola[i]] = k;
    }
    const kurang = pola.filter((p) => !hasil[lv][p]);
    if (kurang.length) throw new Error(`${lv} belum dikelompokkan: ${kurang.join(', ')}`);
  }
  return hasil;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL('../aset/v2/bunpou-fungsi.json', import.meta.url), JSON.stringify(bangunFungsi()));
