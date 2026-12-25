import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pindahTamu, rapikan, teksPamer } from './karier.mjs';

const gudang = (isi) => { const d = { ...isi }; return { d, baca: (k) => d[k] ?? null, tulis: (k, v) => { d[k] = v; }, hapus: (k) => { delete d[k]; } }; };
const main = (x) => JSON.stringify(rapikan({ shift: 1, waktu: 1, ...x }));

test('pindahTamu: hasil main tanpa akun pindah ke akun di tingkat mana pun, lalu simpanan tamu dihapus', () => {
  const g = gudang({ 'app_game_v1:-:N3': main({ bintang: 3, dapat: 230, beli: ['baju-merah'] }) });
  assert.equal(pindahTamu({ ...g, pengguna: 'budi', level: 'N5' }), true);
  const j = JSON.parse(g.d['app_game_v1:budi:N5']); assert.deepEqual([j.bintang, j.dapat, j.beli], [3, 230, ['baju-merah']]); assert.ok(!('app_game_v1:-:N3' in g.d));
  assert.equal(pindahTamu({ ...g, pengguna: 'budi', level: 'N5' }), false);
});
test('pindahTamu: karier akun yang lebih tinggi tidak turun', () => {
  const g = gudang({ 'app_game_v1:-:N3': main({ bintang: 3, dapat: 100 }), 'app_game_v1:budi:N3': main({ bintang: 20, dapat: 900 }) });
  pindahTamu({ ...g, pengguna: 'budi', level: 'N3' }); const j = JSON.parse(g.d['app_game_v1:budi:N3']); assert.deepEqual([j.bintang, j.dapat], [20, 900]);
});
test('pindahTamu: tanpa akun, data rusak, atau gagal menyimpan tidak menghapus apa pun', () => {
  const isi = { 'app_game_v1:-:N3': main({ bintang: 3 }) }, a = gudang(isi); assert.equal(pindahTamu({ ...a, pengguna: null, level: 'N3' }), false); assert.deepEqual(a.d, isi);
  const penuh = { ...gudang(isi), tulis: () => {} }; assert.equal(pindahTamu({ ...penuh, pengguna: 'budi', level: 'N3' }), false); assert.deepEqual(penuh.d, isi);
  const rusak = gudang({ 'app_game_v1:-:N3': '{x' }); assert.equal(pindahTamu({ ...rusak, pengguna: 'budi', level: 'N3' }), false);
});

test('teksPamer: bintang dan pangkat tanpa penanda furigana', () => {
  assert.equal(teksPamer({ bintang: 2, pangkat: 1, naik: false }), 'Baru selesai satu shift kerja di Jepang ⭐⭐ Pangkatku sekarang 先輩 (senior). Cobain juga, gratis dan tanpa daftar:');
  assert.match(teksPamer({ bintang: 3, pangkat: 4, naik: true }), /^Naik pangkat jadi 店長 \(kepala toko\) di game kerja di Jepang! ⭐⭐⭐/); assert.ok(!/\[|⭐/.test(teksPamer({ bintang: 0, pangkat: 0, naik: false })));
});
