// Ganti entri dokkai (per hari) pada tools/sumber/dokkai/n3-*.json dengan entri baru dari berkas JSON.
// Pakai: node tools/ganti-entri.mjs n3 <berkas-entri.json>   (kutipan penjelasan wajib ada di teks)
import fs from 'node:fs';
const [lv, baru] = process.argv.slice(2);
const entri = JSON.parse(fs.readFileSync(baru, 'utf8'));
let masalah = 0;
for (const e of entri) {
  for (const s of e.soal) {
    const k = /「(.+?)」とあります/.exec(s.j);
    const potong = k && k[1].replace(/「|」/g, '');
    if (!k || !e.teks.replace(/[「」]/g, '').includes(potong.replace(/^…|…$/g, ''))) { console.log(`hari ${e.hari}: kutipan tidak ada di teks: ${s.j}`); masalah++; }
  }
}
if (masalah) process.exit(1);
for (const f of fs.readdirSync('tools/sumber/dokkai').filter((x) => x.startsWith(lv + '-'))) {
  const p = 'tools/sumber/dokkai/' + f;
  const arr = JSON.parse(fs.readFileSync(p, 'utf8'));
  let ubah = false;
  for (const e of entri) { const i = arr.findIndex((x) => x.hari === e.hari); if (i >= 0) { arr[i] = e; ubah = true; } }
  if (ubah) fs.writeFileSync(p, JSON.stringify(arr, null, 1) + '\n');
}
console.log(entri.length, 'entri diganti');
