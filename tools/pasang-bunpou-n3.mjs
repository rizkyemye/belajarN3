// tools/sumber/bunpou-n3.txt -> kartu (tools/sumber/bunpou-n3.json), rumus, kelompok fungsi, dan penjelasan pengecoh. Aman diulang.
// Jalankan: node tools/pasang-bunpou-n3.mjs && node tools/cetak-ulang.mjs && node tools/bangun-fungsi.mjs && node tools/pasang-bunpou.mjs && node tools/bangun-ringkas.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const akar = new URL('../', import.meta.url), baca = (f) => fs.readFileSync(new URL(f, akar), 'utf8'), tulis = (f, t) => fs.writeFileSync(new URL(f, akar), t);
const TANDA = /([\u3400-\u9fff々ヶ]+)\[([^\]]*)\]/g;

export function bacaN3() {
  const kartu = [], soal = []; let d = 0, pola = '';
  for (const b of baca('tools/sumber/bunpou-n3.txt').split('\n').filter((x) => x && !x.startsWith('#'))) {
    if (b.startsWith('@')) { d = Number(b.slice(1)); continue; }
    const x = b.split('|');
    if (x[0] === 'K') {
      pola = x[1];
      kartu.push({ d, pola, arti: x[2], rumus: x[3], kelompok: x[4], contoh: x[5].replace(TANDA, '$1'), furi: x[5].replace(TANDA, '<ruby>$1<rt>$2</rt></ruby>'), bacaan: x[5].replace(TANDA, '$2'), terjemah: x[6], pilihan: x[7].split('/') });
    } else if (x[0] === 'L') soal.push({ level: 'N3', jenis: 'lengkapi', soal: { d, k: x[1], p: x[2].split('/'), t: x[3], pola } });
    else {
      const p = x[1].split('^'); if (p.length !== 6) throw new Error('potongan harus 4: ' + b);
      soal.push({ level: 'N3', jenis: 'bintang', soal: { d, pre: p[0], c: p.slice(1, 5), post: p[5], t: x[2], pola } });
    }
  }
  return { kartu, soal };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { kartu } = bacaN3();
  tulis('tools/sumber/bunpou-n3.json', '[\n' + kartu.map((k) => JSON.stringify({ front: k.pola, back: `${k.arti}\n\n【Contoh Kalimat】\n${k.contoh}\n(${k.terjemah})`, day: k.d, furi: k.furi, jenis: 'bunpou' })).join(',\n') + '\n]\n');
  const rumus = JSON.parse(baca('aset/v2/rumus.json')); for (const k of kartu) rumus[k.pola] = k.rumus;
  tulis('aset/v2/rumus.json', '{' + Object.entries(rumus).map(([a, b]) => `${JSON.stringify(a)}: ${JSON.stringify(b)}`).join(', ') + '}');
  const peng = JSON.parse(baca('aset/v2/bunpou-pengecoh.json')), kecil = (s) => s[0].toLowerCase() + s.slice(1);
  for (const k of kartu) for (const p of k.pilihan) if (!peng[p]) peng[p] = { f: `berarti "${kecil(k.arti).replace(/"/g, '')}"`, r: k.rumus, c: k.contoh, a: k.terjemah };
  tulis('aset/v2/bunpou-pengecoh.json', '{\n' + Object.entries(peng).map(([a, b]) => `${JSON.stringify(a)}:${JSON.stringify(b)}`).join(',\n') + '\n}\n');
  const f = 'tools/sumber/bunpou-fungsi.json', fungsi = JSON.parse(baca(f)), AWAL = 140; let t = baca(f).slice(baca(f).indexOf('"N3"'));   // 140 pola lama di Hari 1-35
  const lama = t; for (const [g] of fungsi.kelompok) {
    const no = [...(fungsi.N3[g] || []).filter((i) => i < AWAL), ...kartu.map((k, i) => [k, AWAL + i]).filter(([k]) => k.kelompok === g).map(([, i]) => i)];
    if (!no.length) continue; const re = new RegExp(`"${g}": ?\\[[^\\]]*\\]`);
    t = re.test(t) ? t.replace(re, `"${g}": [${no.join(', ')}]`) : t.replace(/"N3": ?\{/, `$&\n    "${g}": [${no.join(', ')}],`);
  }
  tulis(f, baca(f).replace(lama, t)); JSON.parse(baca(f));
}
