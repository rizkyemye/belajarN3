// Ringkasan kecil per level untuk widget iPhone: jumlah hari materi, serta hari yang punya bunpou dan dokkai.
// Jalankan: node tools/bangun-ringkas.mjs   (menulis aset/v2/ringkas.json dan widget-kata-n{3,4,5}.json)
import fs from 'node:fs';
import { uraiKata } from '../app/js/soal.mjs';
import { KATA_INTI } from '../app/js/penempatan.mjs';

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

/** Bahan tes penempatan: kata inti dan soal lengkapi N5/N4 saja. */
export function bahanPenempatan() {
  const baca = (f) => JSON.parse(fs.readFileSync(new URL('../aset/v2/' + f, import.meta.url), 'utf8')), bank = baca('bunpou-soal.json');
  return Object.fromEntries(['N5', 'N4'].map((lv) => [lv, {
    kartu: baca(`data-${lv.toLowerCase()}.json`).filter((k) => k.jenis !== 'bunpou' && KATA_INTI[lv].includes(uraiKata(k).front)).map((k) => ({ front: k.front, back: k.back.split('\n')[0], kata_kana: k.kata_kana, kata_kanji: k.kata_kanji, jenis: k.jenis })),
    lengkapi: bank[lv].lengkapi, bintang: [],
  }]));
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  fs.writeFileSync(new URL('../aset/v2/ringkas.json', import.meta.url), JSON.stringify(ringkas()) + '\n');
  for (const lv of ['n3', 'n4', 'n5']) fs.writeFileSync(new URL(`../aset/v2/widget-kata-${lv}.json`, import.meta.url), JSON.stringify(kataWidget(lv)));
  fs.writeFileSync(new URL('../aset/v2/penempatan.json', import.meta.url), JSON.stringify(bahanPenempatan()));
  console.log('ringkas.json, widget-kata-*.json, dan penempatan.json ditulis');
}
