import test from 'node:test';
import assert from 'node:assert/strict';
import { muatLevel } from './data.mjs';

const kartu = (front, day, jenis = 'kotoba') => ({ front, day, jenis, back: 'b', furi: 'f' });
const isi = [
  ...Array.from({ length: 30 }, (_, i) => kartu('a' + i, 1)),
  ...Array.from({ length: 30 }, (_, i) => kartu('b' + i, 2)),
  kartu('〜について', 1, 'bunpou'),
];
const ambilBagus = (dicatat = []) => async (url) => { dicatat.push(url); return { ok: true, json: async () => isi }; };

test('muatLevel: jumlah hari, kotoba dan bunpou per hari', async () => {
  const d = await muatLevel('N3', ambilBagus());
  assert.equal(d.jumlahHari, 2);
  assert.equal(d.hari(1).kotoba.length, 30);
  assert.equal(d.hari(1).bunpou.length, 1);
  assert.equal(d.hari(2).bunpou.length, 0);
  assert.equal(d.hari(1).adaDokkai, false);
});

test('muatLevel: URL sesuai level dan awalan', async () => {
  const url = [];
  await muatLevel('N3', ambilBagus(url));
  await muatLevel('N4', ambilBagus(url), '/x/');
  assert.deepEqual(url.filter((u) => u.includes('data-')), ['../aset/v2/data-n3.json', '/x/data-n4.json']);
});

test('muatLevel: gagal muat melempar pesan jelas', async () => {
  await assert.rejects(muatLevel('N3', async () => ({ ok: false, json: async () => [] })), /Gagal memuat data N3/);
  await assert.rejects(muatLevel('N5', async () => { throw new Error('offline'); }), /Gagal memuat data N5/);
});

test('muatLevel: hari di luar jangkauan memberi daftar kosong, bukan error', async () => {
  const d = await muatLevel('N3', ambilBagus());
  assert.deepEqual(d.hari(99), { kotoba: [], bunpou: [], adaDokkai: false });
});

test('muatLevel: semua = seluruh kosakata tanpa bunpou', async () => {
  const d = await muatLevel('N3', ambilBagus());
  assert.equal(d.semua.length, 60);
  assert.ok(d.semua.every((k) => k.jenis === 'kotoba'));
});

test('muatLevel: rumus bunpou dibaca bila ada; gagal muat rumus tidak menggagalkan data', async () => {
  const ambil = async (u) => (u.endsWith('rumus.json') ? { ok: true, json: async () => ({ '〜について': '名詞 + について' }) } : { ok: true, json: async () => isi });
  const d = await muatLevel('N3', ambil);
  assert.equal(d.rumus('〜について'), '名詞 + について');
  assert.equal(d.rumus('tidak-ada'), '');
  const ambil2 = async (u) => { if (u.endsWith('rumus.json')) throw new Error('mati'); return { ok: true, json: async () => isi }; };
  const d2 = await muatLevel('N3', ambil2);
  assert.equal(d2.jumlahHari, 2);
  assert.equal(d2.rumus('〜について'), '');
});

test('muatLevel: bacaan dokkai per hari; hari tanpa bacaan tidak punya langkah dokkai', async () => {
  const ambil = async (u) => (u.endsWith('dokkai-n3.json') ? { ok: true, json: async () => [{ hari: 2, judul: 'a', teks: 'b', arti: 'c', kata: [], soal: [] }] } : { ok: true, json: async () => isi });
  const d = await muatLevel('N3', ambil);
  assert.equal(d.hari(2).adaDokkai, true);
  assert.equal(d.hari(1).adaDokkai, false);
  assert.equal(d.dokkai(2).judul, 'a');
  assert.equal(d.dokkai(1), null);
});
test('muatLevel: berkas dokkai gagal/rusak tidak menggagalkan data', async () => {
  const ambil = async (u) => { if (u.includes('dokkai')) return { ok: true, json: async () => ({ bukan: 'array' }) }; return { ok: true, json: async () => isi }; };
  const d = await muatLevel('N3', ambil);
  assert.equal(d.hari(1).adaDokkai, false);
});
