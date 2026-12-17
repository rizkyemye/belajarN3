import test from 'node:test';
import assert from 'node:assert/strict';
import { dengar } from './bicara-mic.mjs';

// SR palsu. Tiap instance dicatat di `semua`. stop() -> (opsional) hasil akhir lalu onend.
// `akhirStop` = dipanggil saat stop(); kalau tak ada, stop() langsung memanggil onend.
let semua;
const bikinSR = ({ saatStart, akhirStop } = {}) => class {
  constructor() { semua.push(this); }
  start() { this.mulai = true; if (saatStart) queueMicrotask(() => saatStart(this)); }
  stop() { queueMicrotask(() => { if (akhirStop) akhirStop(this); this.onend?.(); }); }
  abort() { this.diabort = true; }
};
const hasil = (...alts) => ({ results: [alts.map((transcript) => ({ transcript }))] });
const banyak = (...ucapan) => ({ results: ucapan.map((alts) => alts.map((transcript) => ({ transcript }))) });
const tunggu = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const dep = (SR, tambah = {}) => ({ SR, jedaUlang: 1, tungguStop: 30, ...tambah });
test.beforeEach(() => { semua = []; });

test('dengar mengatur ja-JP, 3 alternatif, continuous, tanpa interim', async () => {
  const p = dengar(dep(bikinSR()));
  const r = semua[0];
  assert.equal(r.lang, 'ja-JP');
  assert.equal(r.maxAlternatives, 3);
  assert.equal(r.continuous, true);
  assert.equal(r.interimResults, false);
  p.kirim(); await p;
});

test('dengar tidak berhenti sendiri saat diam, hanya setelah kirim()', async () => {
  let selesai = false;
  const p = dengar(dep(bikinSR({ saatStart: (r) => r.onresult(hasil('相談です', '相談')) })));
  p.then(() => { selesai = true; });
  await tunggu(30);
  assert.equal(selesai, false);
  p.kirim();
  assert.deepEqual(await p, { teks: '相談です', alternatif: ['相談'] });
});

test('dengar tanpa ucapan: no-speech + onend tidak mengakhiri, sesi dibuka lagi', async () => {
  let selesai = false;
  const SR = bikinSR({ saatStart: (r) => { r.onerror({ error: 'no-speech' }); r.onend(); } });
  const p = dengar(dep(SR));
  p.then(() => { selesai = true; });
  await tunggu(40);
  assert.equal(selesai, false);
  assert.ok(semua.length > 1, 'sesi baru dibuka setelah browser menutup sesi lama');
  p.kirim();
  assert.deepEqual(await p, { teks: '', alternatif: [] });
});

test('dengar menyimpan ucapan dari sesi sebelumnya dan menggabung dengan yang baru', async () => {
  let n = 0;
  const SR = bikinSR({ saatStart: (r) => { n++; if (n === 1) { r.onresult(hasil('今日は')); r.onend(); } } });
  const p = dengar(dep(SR));
  await tunggu(20);
  semua.at(-1).onresult(hasil('いい天気です'));
  p.kirim();
  assert.deepEqual(await p, { teks: '今日はいい天気です', alternatif: [] });
});

test('dengar menggabung beberapa ucapan dalam satu sesi, per peringkat alternatif', async () => {
  const p = dengar(dep(bikinSR({ saatStart: (r) => r.onresult(banyak(['今日は', 'きょうは'], ['雨です', 'あめです'])) })));
  await tunggu();
  p.kirim();
  assert.deepEqual(await p, { teks: '今日は雨です', alternatif: ['きょうはあめです'] });
});

test('dengar kirim() sebelum bicara memberi teks kosong', async () => {
  const p = dengar(dep(bikinSR()));
  p.kirim();
  assert.deepEqual(await p, { teks: '', alternatif: [] });
});

test('dengar kirim() memanggil stop() sehingga hasil akhir ikut terbawa', async () => {
  const SR = bikinSR({ akhirStop: (r) => r.onresult(hasil('最後')) });
  const p = dengar(dep(SR));
  p.kirim();
  assert.deepEqual(await p, { teks: '最後', alternatif: [] });
});

test('dengar tetap selesai bila stop() tak pernah membalas', async () => {
  const SR = class {
    constructor() { semua.push(this); }
    start() { queueMicrotask(() => this.onresult(hasil('ada'))); }
    stop() {}
  };
  const p = dengar(dep(SR, { tungguStop: 10 }));
  await tunggu();
  p.kirim();
  assert.deepEqual(await p, { teks: 'ada', alternatif: [] });
});

test('dengar batal() menutup mic dan menghasilkan kosong', async () => {
  const p = dengar(dep(bikinSR({ saatStart: (r) => r.onresult(hasil('x')) })));
  await tunggu();
  p.batal();
  assert.deepEqual(await p, { teks: '', alternatif: [] });
  assert.equal(semua[0].diabort, true);
});

test('dengar berhenti sendiri hanya setelah batas waktu', async () => {
  let n = 0;
  const SR = bikinSR({ saatStart: (r) => { if (++n === 1) r.onresult(hasil('lama')); r.onend(); } });
  const p = dengar(dep(SR, { batasMs: 30 }));
  assert.deepEqual(await p, { teks: 'lama', alternatif: [] });
});

test('dengar tidakDukung tanpa SR, kirim() dan batal() aman', async () => {
  const p = dengar({});
  p.kirim(); p.batal();
  assert.deepEqual(await p, { tidakDukung: true });
});

test('dengar membaca webkitSpeechRecognition dari globalThis di dalam fungsi', async () => {
  globalThis.webkitSpeechRecognition = bikinSR({ saatStart: (r) => r.onresult(hasil('x')) });
  try {
    const p = dengar({ jedaUlang: 1, tungguStop: 30 });
    await tunggu();
    p.kirim();
    assert.deepEqual(await p, { teks: 'x', alternatif: [] });
  } finally { delete globalThis.webkitSpeechRecognition; }
});

test('dengar ditolak untuk not-allowed dan service-not-allowed', async () => {
  for (const error of ['not-allowed', 'service-not-allowed']) {
    assert.deepEqual(await dengar(dep(bikinSR({ saatStart: (r) => r.onerror({ error }) }))), { ditolak: true });
  }
});

test('dengar gagal untuk network dan audio-capture', async () => {
  for (const error of ['network', 'audio-capture']) {
    assert.deepEqual(await dengar(dep(bikinSR({ saatStart: (r) => r.onerror({ error }) }))), { gagal: true });
  }
});

test('dengar melewati alternatif kosong: teks = alternatif tak kosong pertama', async () => {
  const p = dengar(dep(bikinSR({ saatStart: (r) => r.onresult(hasil('', 'cadangan', '', 'lain')) })));
  await tunggu(); p.kirim();
  assert.deepEqual(await p, { teks: 'cadangan', alternatif: ['lain'] });
});

test('dengar teks kosong bila semua alternatif kosong', async () => {
  const p = dengar(dep(bikinSR({ saatStart: (r) => r.onresult(hasil('', ' ')) })));
  await tunggu(); p.kirim();
  assert.deepEqual(await p, { teks: '', alternatif: [] });
});

test('dengar gagal bila start() melempar sinkron atau konstruktor melempar', async () => {
  assert.deepEqual(await dengar({ SR: class { start() { throw new Error('x'); } } }), { gagal: true });
  assert.deepEqual(await dengar({ SR: class { constructor() { throw new Error('x'); } } }), { gagal: true });
});
