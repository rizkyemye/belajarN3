// Ringkasan kecil per level untuk widget iPhone: jumlah hari materi, serta hari yang punya bunpou dan dokkai.
// Jalankan: node tools/bangun-ringkas.mjs   (menulis aset/v2/ringkas.json)
import fs from 'node:fs';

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

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  fs.writeFileSync(new URL('../aset/v2/ringkas.json', import.meta.url), JSON.stringify(ringkas()) + '\n');
  console.log('aset/v2/ringkas.json ditulis');
}
