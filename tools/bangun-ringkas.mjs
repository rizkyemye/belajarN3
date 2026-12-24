// Ringkasan kecil per level untuk widget iPhone: jumlah hari materi, serta hari yang punya bunpou dan dokkai.
// Jalankan: node tools/bangun-ringkas.mjs   (menulis aset/v2/ringkas.json dan widget-kata-n{3,4,5}.json)
import fs from 'node:fs';
import { uraiKata } from '../app/js/soal.mjs';

export function ringkas() {
  const hasil = {};
  for (const lv of ['n3', 'n4', 'n5']) {
    const kartu = JSON.parse(fs.readFileSync(new URL(`../aset/v2/data-${lv}.json`, import.meta.url), 'utf8'));
    const dokkai = JSON.parse(fs.readFileSync(new URL(`../aset/v2/dokkai-${lv}.json`, import.meta.url), 'utf8'));
    const urut = (s) => [...s].sort((a, b) => a - b);
    hasil[lv.toUpperCase()] = {
      jumlahHari: Math.max(...kartu.filter((k) => k.jenis === 'kotoba').map((k) => k.day)),
      bunpou: urut(new Set(kartu.filter((k) => k.jenis === 'bunpou').map((k) => k.day))),
      dokkai: urut(new Set(dokkai.map((e) => e.hari))),
    };
  }
  return hasil;
}

/** Kosakata per hari untuk widget: { "1": [[tulisan, kana, arti], ...] }. */
export function kataWidget(lv) {
  const hasil = {};
  for (const k of JSON.parse(fs.readFileSync(new URL(`../aset/v2/data-${lv}.json`, import.meta.url), 'utf8'))) {
    if (k.jenis === 'bunpou') continue;
    const u = uraiKata(k);
    (hasil[k.day] ||= []).push([u.kanji || u.front, u.kana || '', u.arti]);
  }
  return hasil;
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  fs.writeFileSync(new URL('../aset/v2/ringkas.json', import.meta.url), JSON.stringify(ringkas()) + '\n');
  for (const lv of ['n3', 'n4', 'n5']) fs.writeFileSync(new URL(`../aset/v2/widget-kata-${lv}.json`, import.meta.url), JSON.stringify(kataWidget(lv)));
  console.log('ringkas.json dan widget-kata-*.json ditulis');
}
