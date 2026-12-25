import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buatPerjalanan, ucapanJalan, jamKerja, bonusTiba, PATOKAN, KENDARAAN, TIBA } from './perjalanan.mjs';
import { ucapanPerabot } from './perabot.mjs';
import { idGame } from './dengar.mjs';
import { polos, bacaan } from './konbini.mjs';

const banyak = (f) => { for (const tempat of Object.keys(KENDARAAN)) for (const pangkat of [0, 2, 4]) for (let i = 0; i < 150; i++) f(buatPerjalanan({ tempat, pangkat }), tempat, pangkat); };
test('perjalanan: jawaban cocok dengan petunjuknya di 1.350 rute acak', () => banyak(({ kendaraan, langkah }, tempat) => {
  assert.equal(kendaraan, KENDARAAN[tempat]); assert.ok(langkah.filter((l) => l.jenis === 'simpang').length >= 2 && langkah.some((l) => l.jenis === 'lampu')); assert.equal(langkah.some((l) => l.jenis === 'peron'), tempat === 'eki');
  const s = langkah.filter((l) => l.jenis === 'simpang');
  s.forEach((l, i) => {
    const jp = l.perintah.jp, a = /右/.test(jp) ? 'kanan' : /左/.test(jp) ? 'kiri' : 'lurus', tempatnya = Object.keys(PATOKAN).find((k) => jp.startsWith(PATOKAN[k][0])), akhir = !s[i + 1] || s[i + 1].baru; assert.notEqual(l.patokan[0], l.patokan[1]); assert.equal(l.benar, akhir ? a : 'lurus', jp);
    if (tempatnya && !/前/.test(jp)) { assert.equal(l.patokan.includes(tempatnya), akhir); if (akhir) assert.equal(l.patokan[a === 'kiri' ? 0 : 1], tempatnya); }
    if (/前/.test(jp)) assert.equal(l.patokan.includes(tempatnya), l.baru); if (/二/.test(jp)) assert.equal(l.baru, !akhir);
  });
  for (const l of langkah) if (l.opsi) assert.equal(l.opsi.filter((o) => o.jp === l.benar).length, 1);
  const k = langkah.find((l) => l.jenis === 'peron'); if (k) { assert.ok(k.perintah.jp.startsWith(k.benar + '番線')); const t = langkah.filter((l) => l.jenis === 'turun'); t.forEach((l, i) => { const ya = k.perintah.jp.includes(l.jp.split('、')[1]); assert.equal(ya, i === t.length - 1); assert.equal(/^降/.test(l.benar), ya); }); }
}));
test('perjalanan: semua ucapan punya rekaman dan bacaan lengkap', () => {
  const daftar = [...ucapanJalan(), ...ucapanPerabot()], kunci = new Set(daftar.map((x) => x.v + x.jp)), indeks = new Set(JSON.parse(readFileSync(new URL('../../aset/suara/indeks.json', import.meta.url), 'utf8')));
  banyak(({ langkah }) => { for (const l of langkah) { const p = l.perintah || l; if (p.jp) assert.ok(kunci.has(p.siapa + p.jp), p.jp); } }); for (const x of Object.values(TIBA)) assert.ok(kunci.has('pl' + x[2]));
  for (const x of daftar) assert.ok(!/[\u3400-\u9fff]/.test(bacaan(x.jp)), x.jp); const kurang = daftar.filter((x) => !indeks.has(`${idGame(x.v, polos(x.jp).replace(/ /g, ''))}-1.mp3`)); assert.equal(kurang.length, 0, kurang.slice(0, 5).map((x) => x.jp).join(' '));
});
test('jam dan bonus', () => { assert.deepEqual(jamKerja({ detik: 0, salah: 0 }), { teks: '8.45', tepat: true }); assert.deepEqual(jamKerja({ detik: 180, salah: 0 }), { teks: '9.00', tepat: true }); assert.deepEqual(jamKerja({ detik: 60, salah: 4 }), { teks: '9.02', tepat: false }); assert.deepEqual([bonusTiba({ tepat: true, salah: 0 }), bonusTiba({ tepat: true, salah: 1 }), bonusTiba({ tepat: false, salah: 5 })], [50, 30, 0]); });
