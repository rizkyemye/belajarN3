import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERABOT, KAMAR, GRATIS, RUMAH_AWAL, muatDi, cariTempat, rapikanRumah, taruh, simpanPerabot, putarPerabot, cariPerabot, ukuran } from './perabot.mjs';
import { rapikan, beli, saldo, gabungGame, PANGKAT } from './karier.mjs';

const semua = PERABOT.map((p) => p.id);
test('perabot: id unik, tiap barang muat di kamar pertama, satu kamar per pangkat', () => {
  assert.equal(new Set(semua).size, semua.length); assert.equal(KAMAR.length, PANGKAT.length);
  for (const p of PERABOT.filter((x) => x.jenis === 'perabot')) assert.ok(cariTempat([], p.id, 0), p.id);
  assert.deepEqual(rapikanRumah(null, [], 0), RUMAH_AWAL);
});
test('tata letak: tidak keluar kamar, tidak bertumpuk, karpet boleh di bawah, kamar penuh = null', () => {
  const isi = [{ id: 'rm-sofa', x: 0, z: 0, p: 0 }]; assert.equal(muatDi(isi, { id: 'rm-kursi', x: 4, z: 1, p: 0 }, 0), false); assert.equal(muatDi(isi, { id: 'rm-kursi', x: 5, z: 1, p: 0 }, 0), true); assert.equal(muatDi(isi, { id: 'rm-karpet', x: 0, z: 0, p: 0 }, 0), true); assert.equal(muatDi([], { id: 'rm-kursi', x: 7, z: 0, p: 0 }, 0), false);
  assert.equal(muatDi([{ id: 'rm-poster', x: 0, z: 0, p: 0 }], { id: 'rm-lukisan', x: 1, z: 0, p: 0 }, 0), false);
  let r = { ...RUMAH_AWAL, isi: [] }, tak = 0; for (const p of PERABOT.filter((x) => x.jenis === 'perabot')) { const o = cariTempat(r.isi, p.id, 0); if (o) r = taruh(r, o, 0); else tak++; } assert.ok(tak > 0); assert.deepEqual(rapikanRumah(r, semua, 0), r);
});
test('putar: sisi bertukar dan tetap di dalam kamar; yang di dinding tidak berputar', () => {
  const r = { ...RUMAH_AWAL, isi: [{ id: 'rm-sofa', x: 3, z: 6, p: 0 }, { id: 'rm-jam', x: 0, z: 0, p: 0 }] }, s = putarPerabot(r, 'rm-sofa', 0), o = s.isi.find((x) => x.id === 'rm-sofa'); assert.equal(o.p, 1); assert.deepEqual(ukuran(o.id, o.p), [2, 5]); assert.ok(o.z + 5 <= 8); assert.equal(putarPerabot(r, 'rm-jam', 0), r); assert.equal(simpanPerabot(r, 'rm-sofa').isi.length, 1);
});
test('rapikanRumah: barang yang tidak dimiliki, rusak, atau dobel dibuang', () => {
  const r = rapikanRumah({ dinding: 'dd-biru', lantai: 'x', isi: [{ id: 'rm-tv', x: 0, z: 0, p: 0 }, { id: 'rm-futon', x: 1, z: 1, p: 0 }, { id: 'rm-futon', x: 4, z: 1, p: 0 }, { id: 'rm-meja', x: 99, z: 0, p: 0 }, null] }, [], 0); assert.deepEqual(r, { dinding: 'dd-krem', lantai: 'lt-tatami', isi: [{ id: 'rm-futon', x: 1, z: 1, p: 0 }] });
  assert.deepEqual(rapikanRumah({ ...RUMAH_AWAL, isi: [] }, [], 0).isi, []);
});
test('karier: beli perabot mengurangi saldo dan langsung ditata; rumah ikut perangkat terakhir', () => {
  const g = rapikan({ bintang: 0, dapat: 1000, shift: 3 }), a = beli(g, 'rm-kulkas', 5); assert.equal(saldo(a), 300); assert.ok(a.rumah.isi.some((x) => x.id === 'rm-kulkas')); assert.equal(beli(a, 'rm-tv', 6), a);
  const b = beli(a, 'dd-biru', 7); assert.equal(b.rumah.dinding, 'dd-biru'); assert.deepEqual(rapikan(JSON.parse(JSON.stringify(b))), b);
  const lain = { ...g, waktu: 1 }, j = gabungGame(lain, b); assert.equal(j.rumah.dinding, 'dd-biru'); assert.ok(j.beli.includes('rm-kulkas')); for (const id of GRATIS) assert.equal(cariPerabot(id).harga, 0);
});
