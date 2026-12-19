import test from 'node:test';
import assert from 'node:assert/strict';
import { maskot } from './maskot.mjs';
import { bolehGerak } from './gerak.mjs';

const EKSPRESI = ['happy', 'cheer', 'oops', 'sleepy', 'party'];

test('maskot: tiap ekspresi menghasilkan svg dengan ukuran yang diminta', () => {
  for (const e of EKSPRESI) {
    const s = maskot(e, 64);
    assert.ok(s.startsWith('<svg'), e);
    assert.match(s, /width="64"/);
  }
});

test('maskot: kelima ekspresi berbeda satu sama lain', () => {
  assert.equal(new Set(EKSPRESI.map((e) => maskot(e, 64))).size, 5);
});

test('maskot: ekspresi tidak dikenal melempar error', () => {
  assert.throws(() => maskot('marah', 64), /ekspresi/);
});

test('bolehGerak: hanya bila pengguna dan sistem tidak meminta kurangi gerakan', () => {
  assert.equal(bolehGerak({ kurangi: false, sistemKurangi: false }), true);
  assert.equal(bolehGerak({ kurangi: true, sistemKurangi: false }), false);
  assert.equal(bolehGerak({ kurangi: false, sistemKurangi: true }), false);
  assert.equal(bolehGerak({ kurangi: true, sistemKurangi: true }), false);
});
