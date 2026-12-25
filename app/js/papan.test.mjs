import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bukaPapan, isiPapan } from './papan.mjs';

const klien = (jawab) => { const panggil = []; return { panggil, rpc: async (n, a) => { panggil.push([n, a]); return jawab(n, a); } }; };

test('bukaPapan: hasil shift dikirim hanya bila ada bintang, galat tidak melempar', async () => {
  const k = klien(() => ({ data: true, error: null })), p = bukaPapan(async () => k);
  assert.equal(await p.catat({ bintang: 0, gaji: 20 }, 1), false); assert.equal(await p.catat({ bintang: 2, gaji: 170 }, 1), true);
  assert.deepEqual(k.panggil, [['catat_kerja', { p_bintang: 2, p_koin: 170, p_pangkat: 1 }]]);
  assert.equal(await bukaPapan(async () => { throw new Error('jaringan'); }).catat({ bintang: 2, gaji: 1 }, 0), false);
});
test('bukaPapan: pesan server diteruskan; fungsi belum dipasang = segera dibuka', async () => {
  assert.deepEqual(await bukaPapan(async () => klien(() => ({ data: { ok: false, pesan: 'Nama itu sudah dipakai.' }, error: null }))).ikut('a'), { ok: false, pesan: 'Nama itu sudah dipakai.' });
  assert.equal((await bukaPapan(async () => klien(() => ({ data: null, error: { code: 'PGRST202' } }))).lihat()).galat, 'segera');
  assert.equal((await bukaPapan(async () => klien(() => ({ data: null, error: { code: 'x' } }))).lihat()).galat, 'gagal');
  assert.equal((await bukaPapan(async () => { throw new Error(); }).ikut('a')).ok, false);
});
test('isiPapan: nama tidak bisa menyisipkan HTML, baris sendiri ditandai, posisi di luar 20 besar tetap tampil', () => {
  const b = (no, nama, aku = false) => ({ no, nama, bintang: 9, koin: 100, pangkat: 1, aku });
  const h = isiPapan({ daftar: [b(1, '<img src=x>'), b(2, 'Budi', true)], aku: { nama: 'Budi', no: 2, bintang: 9, koin: 100, pangkat: 1 } });
  assert.ok(!h.includes('<img')); assert.equal((h.match(/class="[^"]*aku/g) || []).length, 1); assert.match(h, /先輩/);
  assert.match(isiPapan({ daftar: [b(1, 'A')], aku: { nama: 'Budi', no: 45, bintang: 1, koin: 5, pangkat: 0 } }), />45</);
  assert.match(isiPapan({ daftar: [], aku: null }), /Belum ada/);
});
