import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { potong } from '../app/uji-bagi.mjs';

test('potong: tiap blok masuk tepat satu bagian, kode di luar blok ikut di semua bagian', () => {
  const t = ['awal();', '{', '  a();', '}', '{', '  b();', '}', 'tengah();', '{', '  c();', '}', 'akhir();'].join('\n');
  const [x, y] = [potong(t, 1, 2), potong(t, 2, 2)];
  assert.equal(x.blok, 3);
  assert.deepEqual(['a', 'b', 'c'].map((f) => x.teks.includes(f + '();')), [true, false, true]);
  assert.deepEqual(['a', 'b', 'c'].map((f) => y.teks.includes(f + '();')), [false, true, false]);
  for (const p of [x, y]) assert.match(p.teks, /^awal[\s\S]*tengah[\s\S]*akhir\(\);$/);
  assert.throws(() => potong('{\n a();', 1, 1));
});
test('uji layar nyata: gabungan 4 bagian memuat semua pemeriksaan', () => {
  const t = readFileSync(new URL('../app/uji-peta.mjs', import.meta.url), 'utf8');
  const cek = (s) => new Set(s.split('\n').filter((b) => /\bcek\(/.test(b)));
  const semua = new Set([1, 2, 3, 4].flatMap((k) => [...cek(potong(t, k, 4).teks)]));
  assert.deepEqual([...cek(t)].filter((b) => !semua.has(b)), []);
  assert.ok(potong(t, 1, 4).blok >= 20);
});
