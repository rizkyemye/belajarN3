import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { urlBerkas, buatPemutar, pilihPercakapan } from './suara-mp3.mjs';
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

// Pemutar tiruan ala iPhone: elemen yang belum pernah diputar lewat ketukan menolak play().
function elPalsu({ kunci = false, rusak = null } = {}) {
  const dengar = {}, el = { riwayat: [], jeda: 0, src: '',
    addEventListener: (n, f) => { dengar[n] = f; },
    pause() { el.jeda++; },
    play() {
      if (kunci) return Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' }));
      el.riwayat.push(el.src);
      if (el.tahan) return Promise.resolve();
      const s = el.src; setTimeout(() => { if (el.src === s) (s === rusak ? dengar.error : dengar.ended)(); }, 1);
      return Promise.resolve();
    } };
  return el;
}
test('pemutar: semua baris diputar berurutan lewat SATU elemen (syarat iPhone)', async () => {
  const el = elPalsu(), p = buatPemutar(() => el);
  assert.equal(await p.putar(['1', '2', '3']), 'selesai');
  assert.deepEqual(el.riwayat, ['1', '2', '3']);
});
test('pemutar: diblokir -> "diblokir"; berkas rusak -> "gagal"', async () => {
  assert.equal(await buatPemutar(() => elPalsu({ kunci: true })).putar(['1']), 'diblokir');
  assert.equal(await buatPemutar(() => elPalsu({ rusak: '2' })).putar(['1', '2', '3']), 'gagal');
});
test('pemutar: henti menghentikan urutan; putar baru membatalkan yang lama', async () => {
  const el = elPalsu(); el.tahan = true; const p = buatPemutar(() => el);
  const a = p.putar(['1', '2']); await new Promise((r) => setTimeout(r, 2));
  p.henti(); assert.equal(await a, 'dihentikan'); assert.deepEqual(el.riwayat, ['1']); assert.ok(el.jeda >= 1);
  const b = p.putar(['3', '4']); await new Promise((r) => setTimeout(r, 2)); el.tahan = false;
  assert.equal(await p.putar(['5']), 'selesai'); assert.equal(await b, 'dihentikan');
  assert.deepEqual(el.riwayat, ['1', '3', '5']);
});
test('berkas suara nyata: tiap percakapan punya semua mp3-nya', () => {
  const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/' + f, import.meta.url), 'utf8'));
  const indeks = baca('suara/indeks.json'), d = baca('v2/dengar-dialog.json');
  for (const n of indeks) assert.ok(existsSync(new URL('../../aset/suara/' + n, import.meta.url)), n);
  for (const lv of ['N5', 'N4', 'N3']) for (const s of paketDialog(d[lv], 99)) assert.equal((urlBerkas(s, indeks, '') || []).length, s.suara.length + 1, s.suaraId);
});

test('percakapan panjang: pertanyaan dibacakan sebelum dan sesudah percakapan', () => {
  const s = paketDialog([{ ...dialog[0], id: 'hp-n5-1' }], 1)[0];
  assert.deepEqual(urlBerkas(s, ['hp-n5-1-1.mp3', 'hp-n5-1-2.mp3', 'hp-n5-1-tanya.mp3'], '/'), ['/hp-n5-1-tanya.mp3', '/hp-n5-1-1.mp3', '/hp-n5-1-2.mp3', '/hp-n5-1-tanya.mp3']);
});
test('pilihPercakapan: yang panjang dipakai; yang lama hanya bila berkasnya gagal dimuat', () => {
  const lama = [{ id: 'hd-1' }, { id: 'hd-2' }];
  assert.deepEqual(pilihPercakapan(lama, [{ id: 'hp-1' }, { id: 'hp-2' }]).map((d) => d.id), ['hp-1', 'hp-2']);
  assert.deepEqual(pilihPercakapan(lama, null).map((d) => d.id), ['hd-1', 'hd-2']);
});
test('bank nyata: percakapan yang dipakai aplikasi memakai nama atau peran, bukan A dan B', () => {
  for (const f of ['dengar-dialog.json', 'choukai-panjang.json']) {
    const j = JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));
    for (const d of Object.values(j).flat()) {
      assert.ok(d.baris.every((b) => !/^[AB]$/.test(b.p) && 'WL'.includes(b.s)), d.id);
      assert.ok(!/[AB]さん/.test(d.tanya + d.pilihan.join() + d.baris.map((b) => b.t).join()), d.id);
    }
  }
});
