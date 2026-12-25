import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FUNGSI, SIAP_AWAL, rapikanSiap, pakaiPerabot, soalPerabot, ucapanRumah, CUACA } from './fungsi-rumah.mjs';
import { cariPerabot } from './perabot.mjs';
import { idGame } from './dengar.mjs';
import { polos, bacaan } from './konbini.mjs';

test('fungsi perabot: barangnya ada, soal punya satu jawaban benar dan rekamannya lengkap', () => {
  const daftar = ucapanRumah(), kunci = new Set(daftar.map((x) => x.v + x.jp)), indeks = new Set(JSON.parse(readFileSync(new URL('../../aset/suara/indeks.json', import.meta.url), 'utf8')));
  for (const id of Object.keys(FUNGSI)) { assert.ok(cariPerabot(id), id); for (let i = 0; i < 40; i++) { const s = soalPerabot(id, { hari: i % 7 }); if (!s) continue; assert.equal(s.opsi.length, 3); assert.equal(new Set(s.opsi.map((o) => o.jp)).size, 3); const b = s.opsi.filter((o) => o.benar); assert.equal(b.length, 1); assert.ok(kunci.has('pl' + (s.cuaca ? b[0].jp + 'を 持[も]って いきます。' : b[0].jp)), b[0].jp); if (s.ucap) assert.ok(kunci.has(s.ucap.v + s.ucap.jp)); for (const o of s.opsi) assert.ok(!/[\u3400-\u9fff]/.test(bacaan(o.jp)), o.jp); } }
  assert.deepEqual(daftar.filter((x) => !indeks.has(`${idGame(x.v, polos(x.jp).replace(/ /g, ''))}-1.mp3`)).map((x) => x.jp), []);
});
test('bekal: sekali per shift, salah jawab juga terpakai, efek menumpuk sampai batas', () => {
  let { siap, koin } = pakaiPerabot(SIAP_AWAL, 'rm-kulkas', true); assert.deepEqual([siap.sabar, koin], [8, 0]); assert.equal(pakaiPerabot(siap, 'rm-kulkas', true).siap, siap); ({ siap } = pakaiPerabot(siap, 'rm-kotatsu', true)); assert.equal(siap.sabar, 12);
  const s = pakaiPerabot(siap, 'rm-tv', false); assert.equal(s.koin, 0); assert.equal(pakaiPerabot(s.siap, 'rm-tv', true).koin, 0); assert.equal(pakaiPerabot(siap, 'rm-tv', true).koin, 20); assert.equal(pakaiPerabot(siap, 'rm-piano', true).siap, siap);
  assert.deepEqual(rapikanSiap({ sabar: 999, nyawa: 'x', dipakai: ['palsu', 'rm-tv'], cuaca: 'badai' }), { ...SIAP_AWAL, sabar: 12, dipakai: ['rm-tv'] }); assert.deepEqual(rapikanSiap(null), SIAP_AWAL); assert.equal(Object.keys(CUACA).length, 3);
});
