import test from 'node:test';
import assert from 'node:assert/strict';
import { T, acak, gabung, kelompok, putar, kantong, gumpal } from '../../konbini/bentuk.mjs';
import { barang3d } from '../../konbini/barang.mjs';
import { gedung, sakura, tiang, mesinMinum, kotakPos, torii, mobil } from '../../konbini/kota3d.mjs';
import { TEMPAT_KERJA } from './tempat-kerja.mjs';

/** Jumlah segitiga, kotak pembatas, dan apakah semua angkanya wajar. */
function ukur(o) { let segitiga = 0, sehat = true; o.traverse((m) => { if (!m.isMesh) return; const g = m.geometry; segitiga += (g.index ? g.index.count : g.attributes.position.count) / 3; for (const n of ['position', 'normal', 'color']) if (g.attributes[n] && !g.attributes[n].array.every(Number.isFinite)) sehat = false; }); const b = new T.Box3().setFromObject(o); return { segitiga, sehat, b }; }

test('semua barang di tiga tempat kerja punya bentuk yang sehat, pas di rak, dan tidak berat', () => {
  for (const t of Object.values(TEMPAT_KERJA)) for (const id of Object.keys(t.barang)) { const { segitiga, sehat, b } = ukur(barang3d(id)), s = b.getSize(new T.Vector3()); assert.ok(sehat, id); assert.ok(segitiga > 150 && segitiga < 4500, `${id}: ${segitiga} segitiga`); assert.ok(s.x < 1.05 && s.y > 0.12 && s.y < 0.95 && s.z < 1.05, `${id}: ${s.toArray()}`); assert.ok(b.min.y > -0.08 && b.min.y < 0.08, `${id}: alas ${b.min.y}`); }
});
test('gedung: selalu sama untuk ukuran dan warna yang sama, berbeda untuk yang lain, versi jauh jauh lebih ringan', () => {
  const buat = (h, o) => ukur(gabung(gedung(3.8, h, 3, '#ffe9c9', '#4a5a78', '', '#4a5a78', 'genteng', o))), a = buat(5.2), b = buat(5.2); assert.ok(a.sehat); assert.equal(a.segitiga, b.segitiga); assert.notEqual(a.segitiga, buat(7.7).segitiga); assert.ok(a.segitiga < 9000, `${a.segitiga}`); assert.ok(buat(5.2, { jauh: true }).segitiga < a.segitiga / 3);
  assert.ok(ukur(gabung(gedung(8.4, 5, 4, '#fff4dc', '#58a700', '', '#58a700', 'rata', { toko: true }))).sehat);
});
test('benda jalan sehat dan berdiri di tanah', () => { for (const [n, o] of Object.entries({ sakura: sakura(), tiang: tiang(), mesin: mesinMinum('#e23b3b'), pos: kotakPos(), torii: torii(), kei: mobil('#ff8a5c', 'kei'), taksi: mobil('#ffd24a', 'taksi'), truk: mobil('#49b8a0', 'truk') })) { const { sehat, b } = ukur(gabung(kelompok(o))); assert.ok(sehat, n); assert.ok(Math.abs(b.min.y) < 0.12, `${n}: ${b.min.y}`); } });
test('gabung dengan petak: memecah per lokasi tanpa kehilangan segitiga', () => { const isi = () => kelompok(...[0, 5, 30].map((x) => gumpal(1, 'a', '#ffffff', x))), a = ukur(gabung(isi())), g = gabung(isi(), [], 12); assert.equal(g.children.length, 2); assert.equal(ukur(g).segitiga, a.segitiga); });
test('acak: berurutan sama untuk benih sama', () => { const a = acak('x'), b = acak('x'), c = acak('y'), d = [a(), a()]; assert.deepEqual(d, [b(), b()]); assert.notEqual(d[0], c()); assert.ok(d.every((n) => n >= 0 && n < 1)); });
