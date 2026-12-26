import { test } from 'node:test';
import assert from 'node:assert/strict';
import { satukanGame, rapikan, teksPamer } from './karier.mjs';

const gudang = (isi) => { const d = { ...isi }; return { d, baca: (k) => d[k] ?? null, tulis: (k, v) => { d[k] = v; }, hapus: (k) => { delete d[k]; } }; };
const main = (x) => JSON.stringify(rapikan({ shift: 1, waktu: 1, ...x }));

test('satukanGame: hasil main tanpa akun dan karier per tingkat jadi satu, lalu simpanan lama dihapus', () => {
  const g = gudang({ 'app_game_v1:-:N3': main({ bintang: 3, dapat: 230, beli: ['baju-merah'] }), 'app_game_v1:budi:N5': main({ bintang: 8, dapat: 100, beli: ['rm-kursi'] }), 'app_game_v1:budi:N4': main({ bintang: 2, dapat: 500 }) });
  assert.equal(satukanGame({ ...g, pengguna: 'budi' }), true); assert.deepEqual(Object.keys(g.d), ['app_game_v1:budi:semua']); const j = JSON.parse(g.d['app_game_v1:budi:semua']); assert.deepEqual([j.bintang, j.dapat, j.beli], [8, 500, ['baju-merah', 'rm-kursi']]); assert.equal(satukanGame({ ...g, pengguna: 'budi' }), false);
});
test('satukanGame: karier yang lebih tinggi tidak turun; tamu tetap punya satu karier', () => {
  const g = gudang({ 'app_game_v1:-:semua': main({ bintang: 3, dapat: 100 }), 'app_game_v1:budi:semua': main({ bintang: 20, dapat: 900 }) }); satukanGame({ ...g, pengguna: 'budi' }); const j = JSON.parse(g.d['app_game_v1:budi:semua']); assert.deepEqual([j.bintang, j.dapat], [20, 900]); assert.ok(!('app_game_v1:-:semua' in g.d));
  const t = gudang({ 'app_game_v1:-:N3': main({ bintang: 4 }) }); assert.equal(satukanGame({ ...t, pengguna: null }), true); assert.deepEqual(Object.keys(t.d), ['app_game_v1:-:semua']); assert.equal(satukanGame({ ...t, pengguna: null }), false);
});
test('satukanGame: data rusak atau gagal menyimpan tidak menghapus apa pun', () => {
  const isi = { 'app_game_v1:-:N3': main({ bintang: 3 }) }, penuh = { ...gudang(isi), tulis: () => {} }; assert.equal(satukanGame({ ...penuh, pengguna: 'budi' }), false); assert.deepEqual(penuh.d, isi); const rusak = gudang({ 'app_game_v1:-:N3': '{x' }); assert.equal(satukanGame({ ...rusak, pengguna: 'budi' }), false);
});
test('teksPamer: bintang dan pangkat tanpa penanda furigana', () => {
  assert.equal(teksPamer({ bintang: 2, pangkat: 1, naik: false }), 'Baru selesai satu shift kerja di Jepang ⭐⭐ Pangkatku sekarang 先輩 (senior). Cobain juga, gratis dan tanpa daftar:');
  assert.match(teksPamer({ bintang: 3, pangkat: 4, naik: true }), /^Naik pangkat jadi 店長 \(kepala toko\) di game kerja di Jepang! ⭐⭐⭐/); assert.ok(!/\[|⭐/.test(teksPamer({ bintang: 0, pangkat: 0, naik: false })));
});
