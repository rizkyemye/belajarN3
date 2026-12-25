// Cetak ulang kosakata v2: 30 kata per hari, diacak dengan seed tetap.
// Pakai: node tools/cetak-ulang.mjs  -> menulis aset/v2/data-n{3,4,5}.json
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bagiHari, buangKembar } from './cetak-ulang-lib.mjs';

const SEED = 20261219;
const PER_HARI = 30;
const akar = new URL('../', import.meta.url);
const baca = (p) => JSON.parse(fs.readFileSync(new URL(p, akar), 'utf8'));

const LEVEL = {
  N5: { lama: 'aset/data-n5.json', v2: 'aset/v2/data-n5.json', sumber: ['onomatope-n5', 'tambahan-n5'], bunpou: 'bunpou-n5' },
  N4: { lama: 'aset/data-n4.json', v2: 'aset/v2/data-n4.json', sumber: ['onomatope-n4', 'tambahan-n4'], bunpou: 'bunpou-n4' },
  N3: { lama: 'aset/data.json', v2: 'aset/v2/data-n3.json', sumber: ['tambahan-n3'], bunpou: 'bunpou-n3' },
};

/** Daftar kartu v2 satu level: kotoba diacak per hari, bunpou apa adanya. */
export function buatLevel(level) {
  const c = LEVEL[level];
  const lama = buangKembar(baca(c.lama));
  const kotoba = [
    ...lama.filter((k) => k.jenis === 'kotoba'),
    ...c.sumber.flatMap((s) => baca(`tools/sumber/${s}.json`)),
  ];
  const bunpou = [...lama.filter((k) => k.jenis === 'bunpou'), ...(c.bunpou ? baca(`tools/sumber/${c.bunpou}.json`) : [])];
  const hasil = bagiHari(kotoba, { perHari: PER_HARI, seed: SEED });
  const urut = [...hasil, ...bunpou].map((k, i) => ({ k, i }));
  urut.sort((a, b) => (a.k.day - b.k.day) || ((a.k.jenis === 'bunpou') - (b.k.jenis === 'bunpou')) || (a.i - b.i));
  const koreksi = baca('tools/sumber/koreksi-kotoba.json')[level] || {};   // bacaan/arti/contoh yang salah di sumber lama
  return urut.map(({ k }) => (k.jenis === 'kotoba' && koreksi[k.front] ? { ...k, ...koreksi[k.front] } : k));
}

const keJson = (kartu) => '[\n' + kartu.map((k) => JSON.stringify(k)).join(',\n') + '\n]\n';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(new URL('aset/v2/', akar), { recursive: true });
  for (const [nama, c] of Object.entries(LEVEL)) {
    const kartu = buatLevel(nama);
    fs.writeFileSync(new URL(c.v2, akar), keJson(kartu));
    const kotoba = kartu.filter((k) => k.jenis === 'kotoba');
    const ono = new Map();
    for (const k of kotoba.filter((x) => x.kategori === 'onomatope')) ono.set(k.day, (ono.get(k.day) || 0) + 1);
    const hari = Math.max(...kotoba.map((k) => k.day));
    const per = Array.from({ length: hari }, (_, i) => ono.get(i + 1) || 0);
    console.log(`${nama}: ${hari} hari, ${kotoba.length} kata, ${kartu.length - kotoba.length} bunpou, onomatope/hari ${Math.min(...per)}-${Math.max(...per)} -> ${c.v2}`);
  }
}
