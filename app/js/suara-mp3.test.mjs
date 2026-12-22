import test from 'node:test';
import assert from 'node:assert/strict';
import { urlBerkas } from './suara-mp3.mjs';
import { paketDialog } from './dengar.mjs';

const dialog = [{ id: 'n5-1', baris: [{ p: 'A', t: 'a' }, { p: 'B', t: 'b' }], tanya: 'q', pilihan: ['1', '2', '3', '4'], benar: 0 }];

test('paketDialog: soal membawa id dialog untuk mencari mp3', () => {
  assert.equal(paketDialog(dialog, 1)[0].suaraId, 'n5-1');
});

test('urlBerkas: semua baris ada di indeks -> daftar url berurutan; kurang satu atau tanpa indeks -> null', () => {
  const s = paketDialog(dialog, 1)[0];
  assert.deepEqual(urlBerkas(s, ['n5-1-1.mp3', 'n5-1-2.mp3', 'n5-1-tanya.mp3'], '/s/'), ['/s/n5-1-1.mp3', '/s/n5-1-2.mp3', '/s/n5-1-tanya.mp3']);
  assert.deepEqual(urlBerkas(s, ['n5-1-1.mp3', 'n5-1-2.mp3'], '/s/'), ['/s/n5-1-1.mp3', '/s/n5-1-2.mp3']);
  assert.equal(urlBerkas(s, ['n5-1-1.mp3'], '/s/'), null);
  assert.equal(urlBerkas(s, null, '/s/'), null);
  assert.equal(urlBerkas({ suara: 'kalimat biasa' }, ['x'], '/s/'), null);
});
