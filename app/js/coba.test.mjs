import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { SOAL_COBA, ucapanHasil } from './coba.mjs';
import { idKalimat, idKata } from './dengar.mjs';

test('soal coba: 5 soal, 4 pilihan berbeda, ada penjelasan, rekamannya ada dan sesuai teksnya', () => {
  assert.equal(SOAL_COBA.length, 5);
  for (const s of SOAL_COBA) {
    assert.equal(new Set(s.p).size, 4); assert.ok(s.kenapa && s.perintah && (s.tanya || s.dengar));
    if (s.suara) { assert.ok(existsSync(new URL(`../../aset/suara/${s.suara}.mp3`, import.meta.url)), s.suara); assert.equal(s.suara, `${s.dengar ? idKalimat(s.dengar) : idKata(s.tanya)}-1`); }
  }
});
test('ucapanHasil: selalu menyemangati', () => { for (let i = 0; i <= 5; i++) assert.equal(ucapanHasil(i).length, 2); assert.notEqual(ucapanHasil(5)[0], ucapanHasil(0)[0]); });
