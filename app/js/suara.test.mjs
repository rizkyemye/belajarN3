import test from 'node:test';
import assert from 'node:assert/strict';
import { buatSuara } from './suara.mjs';

function konteksPalsu() {
  const frek = [];
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 0 });
  return {
    frek,
    currentTime: 0, state: 'running', destination: {}, resume() {},
    createOscillator() {
      return { type: '', frequency: { setValueAtTime: (f) => frek.push(f), exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} };
    },
    createGain() { return { gain: param(), connect() {} }; },
    createBiquadFilter() { return { type: '', frequency: { value: 0 }, connect() {} }; },
  };
}

test('benar: nada 659.25 lalu 987.77 Hz', () => {
  const k = konteksPalsu();
  buatSuara({ aktif: () => true, buatKonteks: () => k }).bunyi('benar');
  assert.ok(k.frek.includes(659.25));
  assert.ok(k.frek.includes(987.77));
});

test('salah: nada turun 196 lalu 147 Hz', () => {
  const k = konteksPalsu();
  buatSuara({ aktif: () => true, buatKonteks: () => k }).bunyi('salah');
  assert.ok(k.frek.includes(196));
  assert.ok(k.frek.includes(147));
});

test('langkah dan hari memakai nada naik sesuai rancangan', () => {
  const k = konteksPalsu();
  const s = buatSuara({ aktif: () => true, buatKonteks: () => k });
  s.bunyi('langkah');
  assert.deepEqual(k.frek.slice(0, 3), [523.25, 659.25, 783.99]);
  k.frek.length = 0;
  s.bunyi('hari');
  assert.ok(k.frek.includes(1046.5));
});

test('saat tidak aktif: diam dan konteks tidak dibuat', () => {
  let dibuat = 0;
  const s = buatSuara({ aktif: () => false, buatKonteks: () => { dibuat++; return konteksPalsu(); } });
  s.bunyi('benar');
  assert.equal(dibuat, 0);
});

test('konteks null tidak melempar', () => {
  const s = buatSuara({ aktif: () => true, buatKonteks: () => null });
  assert.doesNotThrow(() => s.bunyi('benar'));
  assert.doesNotThrow(() => s.bukaKunci());
});

test('konteks dibuat sekali untuk beberapa bunyi', () => {
  let dibuat = 0;
  const k = konteksPalsu();
  const s = buatSuara({ aktif: () => true, buatKonteks: () => { dibuat++; return k; } });
  s.bunyi('klik'); s.bunyi('pop'); s.bukaKunci();
  assert.equal(dibuat, 1);
});

test('nama bunyi tidak dikenal diabaikan tanpa error', () => {
  const s = buatSuara({ aktif: () => true, buatKonteks: () => konteksPalsu() });
  assert.doesNotThrow(() => s.bunyi('tidak-ada'));
});
