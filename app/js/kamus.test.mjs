import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simpanKata, hapusKata, tersimpan, catatLatihan, daftarKamus, tempoKamus, kartuKamus, gabungKamus, htmlKetuk, MAKS_KAMUS } from './kamus.mjs';
import { gabung, keBaris, dariBaris } from './sinkron.mjs';
import { uraiKata, buatSoal } from './soal.mjs';
import { petaFurigana, htmlFurigana } from './furigana.mjs';

const kata = { tulis: '猫', kana: 'ねこ', arti: 'kucing' }, baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));
const polos = (h) => h.replace(/<rt>[^<]*<\/rt>/g, '').replace(/<[^>]+>/g, '');

test('simpan, jadwal ulang, hafal, dan hapus', () => {
  let s = simpanKata({}, kata, 100, 1); assert.ok(tersimpan(s, '猫')); assert.equal(tempoKamus(s, 100).length, 0); assert.equal(tempoKamus(s, 101).length, 1);
  s = catatLatihan(s, '猫', true, 101, 2); assert.equal(s['猫'].jatuh, 103); s = catatLatihan(s, '猫', false, 103, 3); assert.deepEqual([s['猫'].kotak, s['猫'].jatuh], [0, 104]);
  for (let i = 0; i < 6; i++) s = catatLatihan(s, '猫', true, 200, 4 + i); assert.ok(daftarKamus(s)[0].hafal);
  s = hapusKata(s, '猫', 20); assert.deepEqual(daftarKamus(s), []); assert.equal(catatLatihan(s, '猫', true, 1, 30), s); assert.equal(hapusKata(s, 'x', 1), s);
});
test('gabungKamus: perubahan terakhir menang, yang dihapus tidak hidup lagi, isi rusak dibuang, jumlah dibatasi', () => {
  const a = simpanKata({}, kata, 1, 10), b = hapusKata(a, '猫', 20); assert.deepEqual(gabungKamus(a, b), gabungKamus(b, a)); assert.equal(tersimpan(gabungKamus(a, b), '猫'), false);
  assert.ok(tersimpan(gabungKamus(b, simpanKata(b, kata, 1, 30)), '猫')); assert.deepEqual(gabungKamus({ x: 1, y: { a: 1 } }, [1]), {});
  let s = {}; for (let i = 0; i < MAKS_KAMUS + 5; i++) s = simpanKata(s, { tulis: 'k' + i, arti: 'a' }, 1, i); s = gabungKamus(s, {}); assert.equal(Object.keys(s).length, MAKS_KAMUS); assert.ok(!s.k0 && s.k504);
});
test('sinkron: Kamusku ikut ke akun dan kembali', () => {
  const k = { mulai: null, hari: {}, salah: [], cek: [] }, s = simpanKata({}, kata, 1, 10), { hasil, perluDorong } = gabung({ ...k, kamus: s }, k);
  assert.ok(perluDorong); assert.deepEqual(dariBaris(keBaris(hasil)).kamus, s); assert.equal(gabung(hasil, dariBaris(keBaris(hasil))).perluDorong, false); assert.equal('kamus' in gabung(k, k).hasil, false);
});
test('kartuKamus: jadi soal biasa', () => {
  const u = uraiKata(kartuKamus(kata)); assert.deepEqual([u.front, u.kana, u.arti], ['猫', 'ねこ', 'kucing']);
  const kolam = ['犬|いぬ|anjing', '鳥|とり|burung', '魚|さかな|ikan'].map((x) => { const [tulis, kana, arti] = x.split('|'); return kartuKamus({ tulis, kana, arti }); });
  assert.equal(buatSoal(kartuKamus(kata), 'jp-id', kolam).kunci, '猫');
});
test('htmlKetuk: membungkus kata tanpa mengubah teks, ruby tidak terpotong', () => {
  assert.equal(htmlKetuk('a&amp;bc', [[1, 1, 7]]), 'a<span class="ketuk" role="button" tabindex="0" data-kata="7">&amp;</span>bc');
  assert.match(htmlKetuk('<ruby>食<rt>た</rt></ruby>べた。', [[0, 3, 1]]), /^<span[^>]*><ruby>食<rt>た<\/rt><\/ruby>べた<\/span>。$/);
  assert.equal(htmlKetuk('abc', undefined), 'abc');
});
test('kamus dokkai: setiap baris bacaan ada, letaknya sah dan tidak tumpang tindih, dan teksnya utuh setelah dibungkus', () => {
  for (const lv of ['n5', 'n4', 'n3']) {
    const k = baca(`kamus-${lv}.json`), furi = petaFurigana(baca(`furigana-${lv}.json`)); let kena = 0;
    for (const e of baca(`dokkai-${lv}.json`)) for (const t of e.teks.split('\n').filter(Boolean)) {
      const d = k.baris[t]; assert.ok(d, `${lv} hari ${e.hari}: jalankan python3 tools/bangun-kamus.py`); let akhir = 0;
      for (const [a, n, i] of d) { assert.ok(a >= akhir && n > 0 && a + n <= t.length && k.kata[i] && k.kata[i][2]); akhir = a + n; kena++; }
      const h = htmlKetuk(htmlFurigana(t, furi), d); assert.equal(polos(h), t); assert.equal((h.match(/<span/g) || []).length, (h.match(/<\/span>/g) || []).length);
    }
    assert.ok(kena > 700, `${lv} ${kena}`);
  }
});
