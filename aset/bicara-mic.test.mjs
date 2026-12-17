import test from 'node:test';
import assert from 'node:assert/strict';
import { dengar } from './bicara-mic.mjs';

// SR palsu: start() menjalankan skenario(r) secara async, lalu r.* bisa dipanggil bebas.
let terakhir;
const bikinSR = (skenario) => class {
  constructor() { terakhir = this; }
  start() { queueMicrotask(() => skenario(this)); }
};
const hasil = (...alts) => ({ results: [alts.map((transcript) => ({ transcript }))] });

test('dengar mengembalikan teks dan alternatif', async () => {
  const SR = bikinSR((r) => r.onresult(hasil('相談です', '相談', 'そうだん')));
  assert.deepEqual(await dengar({ SR }), { teks: '相談です', alternatif: ['相談', 'そうだん'] });
});

test('dengar mengatur lang ja-JP, maxAlternatives 3, tanpa interim dan continuous', async () => {
  await dengar({ SR: bikinSR((r) => r.onresult(hasil('a'))) });
  assert.equal(terakhir.lang, 'ja-JP');
  assert.equal(terakhir.maxAlternatives, 3);
  assert.equal(terakhir.interimResults, false);
  assert.notEqual(terakhir.continuous, true);
});

test('dengar tidakDukung tanpa SR', async () => {
  assert.deepEqual(await dengar({}), { tidakDukung: true });
});

test('dengar membaca webkitSpeechRecognition dari globalThis di dalam fungsi', async () => {
  globalThis.webkitSpeechRecognition = bikinSR((r) => r.onresult(hasil('x')));
  try {
    assert.deepEqual(await dengar(), { teks: 'x', alternatif: [] });
  } finally {
    delete globalThis.webkitSpeechRecognition;
  }
});

test('dengar ditolak untuk not-allowed dan service-not-allowed', async () => {
  for (const error of ['not-allowed', 'service-not-allowed']) {
    assert.deepEqual(await dengar({ SR: bikinSR((r) => r.onerror({ error })) }), { ditolak: true });
  }
});

test('dengar gagal untuk network dan audio-capture', async () => {
  for (const error of ['network', 'audio-capture']) {
    assert.deepEqual(await dengar({ SR: bikinSR((r) => r.onerror({ error })) }), { gagal: true });
  }
});

test('dengar teks kosong untuk no-speech dan aborted', async () => {
  for (const error of ['no-speech', 'aborted']) {
    assert.deepEqual(await dengar({ SR: bikinSR((r) => r.onerror({ error })) }), { teks: '', alternatif: [] });
  }
});

test('dengar teks kosong bila selesai tanpa hasil', async () => {
  assert.deepEqual(await dengar({ SR: bikinSR((r) => r.onend()) }), { teks: '', alternatif: [] });
  assert.deepEqual(await dengar({ SR: bikinSR((r) => r.onresult({ results: [] })) }), { teks: '', alternatif: [] });
});

test('dengar selesai sekali meski onresult lalu onend', async () => {
  const SR = bikinSR((r) => { r.onresult(hasil('はい')); r.onend(); r.onerror({ error: 'network' }); });
  assert.deepEqual(await dengar({ SR }), { teks: 'はい', alternatif: [] });
});

test('dengar memakai onresult pertama saja bila terpanggil dua kali', async () => {
  const SR = bikinSR((r) => { r.onresult(hasil('satu')); r.onresult(hasil('dua')); });
  assert.deepEqual(await dengar({ SR }), { teks: 'satu', alternatif: [] });
});

test('dengar mengabaikan onerror setelah onresult', async () => {
  const SR = bikinSR((r) => { r.onresult(hasil('ok')); r.onerror({ error: 'not-allowed' }); });
  assert.deepEqual(await dengar({ SR }), { teks: 'ok', alternatif: [] });
});

test('dengar melewati alternatif kosong: teks = alternatif tak kosong pertama', async () => {
  const SR = bikinSR((r) => r.onresult(hasil('', 'cadangan', '', 'lain')));
  assert.deepEqual(await dengar({ SR }), { teks: 'cadangan', alternatif: ['lain'] });
});

test('dengar melewati alternatif pertama yang hanya spasi', async () => {
  const SR = bikinSR((r) => r.onresult(hasil('  　', 'cadangan')));
  assert.deepEqual(await dengar({ SR }), { teks: 'cadangan', alternatif: [] });
});

test('dengar teks kosong bila semua alternatif kosong', async () => {
  const SR = bikinSR((r) => r.onresult(hasil('', ' ')));
  assert.deepEqual(await dengar({ SR }), { teks: '', alternatif: [] });
});

test('dengar gagal bila start() melempar sinkron', async () => {
  const SR = class { start() { throw new Error('sudah jalan'); } };
  assert.deepEqual(await dengar({ SR }), { gagal: true });
});

test('dengar gagal bila konstruktor melempar', async () => {
  const SR = class { constructor() { throw new Error('x'); } };
  assert.deepEqual(await dengar({ SR }), { gagal: true });
});
