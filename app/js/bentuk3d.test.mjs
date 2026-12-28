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
test('bahan PBR: tekstur lengkap dan seimbang, tiap titik punya bahan yang sah, logam dan kayu dikenali', async () => {
  const { BAHAN, dataTekstur, pakai } = await import('../../konbini/pbr.mjs'), { balok } = await import('../../konbini/bentuk.mjs'), d = dataTekstur(), n = d.length / (256 * 256 * 4); assert.equal(n, new Set(Object.values(BAHAN).map((b) => b[0])).size);
  for (let l = 0; l < n; l++) { const r = [0, 0, 0, 0]; for (let i = 0; i < 65536; i++) for (let k = 0; k < 4; k++) r[k] += d[(l * 65536 + i) * 4 + k]; for (const k of [0, 1, 3]) assert.ok(Math.abs(r[k] / 65536 - 127.5) < 3, `lapisan ${l} saluran ${k}: ${r[k] / 65536}`); }
  for (const [, k, g, u] of Object.values(BAHAN)) assert.ok(k > 0 && k <= 1 && g >= 0 && g <= 1 && u > 0);
  const angka = (o) => [...gabung(kelompok(o)).children[0].geometry.attributes.bahan.array.slice(0, 4)]; assert.ok(angka(balok(1, 1, 1, '#8b98a5', 0, 0, 0))[2] > 0.5); assert.equal(angka(balok(1, 1, 1, '#a9713f', 0, 0, 0))[0], 1); assert.equal(angka(pakai(balok(1, 1, 1, '#ff0000', 0, 0, 0), 'bata'))[0], 3); assert.equal(angka(balok(1, 1, 1, '#ff0000', 0, 0, 0))[2], 0);
});
test('semua perabot dan oleh-oleh: sehat, berdiri di lantai, muat di petaknya, dan tidak berat', async () => {
  globalThis.document ??= { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {}, measureText: () => ({ width: 10 }) }) }) };
  const { perabot3d } = await import('../../konbini/perabot3d.mjs'), { PERABOT } = await import('./perabot.mjs'); for (const p of PERABOT.filter((x) => x.jenis === 'perabot')) { const o = perabot3d(p.id), { segitiga, sehat, b } = ukur(o), s = b.getSize(new T.Vector3()), [w, d] = p.ukuran; assert.ok(sehat, p.id); assert.ok(segitiga > 400 && segitiga < 12000, `${p.id}: ${segitiga} segitiga`); assert.ok(s.x <= w * 0.8 + 0.25, `${p.id}: lebar ${s.x}`); if (p.lapis === 'dinding') assert.ok(b.min.z > -0.1 && s.z < 0.4, `${p.id}: dinding ${b.min.z} ${s.z}`); else { assert.ok(s.z <= d * 0.8 + 0.45, `${p.id}: dalam ${s.z}`); assert.ok(b.min.y > -0.1 && b.min.y < 0.06, `${p.id}: alas ${b.min.y}`); } o.traverse((m) => assert.equal(m.userData.perabot, p.id)); }
});
test('cermin lantai: benda dan titik pantulnya di lantai jatuh di tempat yang sama pada tekstur, juga saat kamera digeser', async () => {
  const { cerminkan } = await import('../../konbini/cermin.mjs'), k = new T.PerspectiveCamera(40, 0.6, 1, 100), v = new T.PerspectiveCamera(), m = new T.Matrix4(); k.position.set(2, 9, 14); k.lookAt(-1, 0.5, -2); k.setViewOffset(400, 800, 60, -90, 400, 800); k.updateMatrixWorld(); cerminkan(k, v, m); const uv = (p) => { const q = new T.Vector4(p.x, p.y, p.z, 1).applyMatrix4(m); return [q.x / q.w, q.y / q.w]; };
  for (const [x, y, z] of [[0, 1, 0], [-2, 3, -4], [1.5, 0.4, 3]]) { const bayang = new T.Vector3(x, -y, z), t = k.position.y / (k.position.y - bayang.y), lantai = k.position.clone().lerp(bayang, t), a = uv(new T.Vector3(x, y, z)), b = uv(lantai), layar = lantai.clone().project(k); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6, `${a} ${b}`); assert.ok(Math.abs(b[0] - (1 - (layar.x + 1) / 2)) < 1e-6 && Math.abs(b[1] - (layar.y + 1) / 2) < 1e-6, `${b} ${layar.toArray()}`); }
});
