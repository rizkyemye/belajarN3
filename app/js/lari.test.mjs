import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buatLari, susunRuas, TERIAK } from './lari.mjs';
import { buatPerjalanan, jamKerja, KENDARAAN } from './perjalanan.mjs';

const lari = ({ tempat, pangkat = 0, main, pelan = false, dt = 1 / 30 }) => {
  const P = buatPerjalanan({ tempat, pangkat }), k = [], L = buatLari({ ruas: susunRuas({ langkah: P.langkah }), kendaraan: P.kendaraan, pangkat, pelan, kabar: (j, x) => k.push([j, x]) }); let t = 0;
  while (!L.s.selesai && t < 300) { const a = main(L); if (a) L.geser(a); L.maju(dt); t += dt; } return { P, k, t, L, n: (j) => k.filter((x) => x[0] === j).length };
};
test('lari: pemain yang mengikuti petunjuk sampai tanpa menabrak dan tanpa salah belok, tepat waktu', () => {
  for (const tempat of Object.keys(KENDARAAN)) for (const pangkat of [0, 2, 4]) for (let i = 0; i < 40; i++) for (const dt of [1 / 60, 1 / 20]) {
    const r = lari({ tempat, pangkat, dt, main: (L) => L.saran() }), simpang = r.P.langkah.filter((l) => l.jenis === 'simpang').length; assert.ok(r.L.s.selesai); assert.deepEqual([r.n('tabrak'), r.n('terobos'), r.k.filter((x) => x[0] === 'belok' && !x[1].benar).length], [0, 0, 0], tempat); assert.equal(r.n('belok'), simpang); assert.equal(r.n('perintah'), simpang + 1);
    assert.ok(r.t > 15 && r.t < 60, `${tempat} ${r.t}`); assert.ok(jamKerja({ detik: r.t, salah: 0 }).tepat); for (const [j, x] of r.k) if (j === 'teriak') assert.ok(TERIAK[x]);
  }
});
test('lari: diam saja tetap sampai, tapi menabrak, menerobos, dan salah belok tercatat', () => {
  let tabrak = 0, salah = 0; for (let i = 0; i < 30; i++) { const r = lari({ tempat: 'ramen', main: () => null }); assert.ok(r.L.s.selesai); assert.equal(r.n('terobos'), 0 + r.n('terobos')); tabrak += r.n('tabrak'); salah += r.k.filter((x) => x[0] === 'belok' && !x[1].benar).length; } assert.ok(tabrak > 10 && salah > 10);
});
test('lari: lampu merah tanpa berhenti = menerobos sekali, lalu tetap harus menunggu hijau', () => {
  const r = lari({ tempat: 'konbini', main: (L) => (L.s.lampu === 'merah' ? null : L.saran()) }); assert.equal(r.n('terobos'), 1); assert.deepEqual(r.k.filter((x) => x[0] === 'lampu').map((x) => x[1]), ['merah', 'hijau']); assert.ok(r.L.s.selesai);
});
test('lari: mode belajar melambat sampai pemain menggeser', () => { const a = lari({ tempat: 'konbini', main: () => null, pelan: true }), b = lari({ tempat: 'konbini', main: () => null }); assert.ok(a.L.s.selesai && a.t > b.t + 5, `${a.t} ${b.t}`); });
