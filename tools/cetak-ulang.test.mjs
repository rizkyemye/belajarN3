import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buatLevel } from './cetak-ulang.mjs';
import { periksa, buangKembar } from './cetak-ulang-lib.mjs';

const baca = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const LV = {
  N5: { lama: '../aset/data-n5.json', v2: '../aset/v2/data-n5.json', hari: 34, ono: 100, sumber: ['onomatope-n5', 'tambahan-n5'], bunpou: 'bunpou-n5' },
  N4: { lama: '../aset/data-n4.json', v2: '../aset/v2/data-n4.json', hari: 33, ono: 100, sumber: ['onomatope-n4', 'tambahan-n4'], bunpou: 'bunpou-n4' },
  N3: { lama: '../aset/data.json', v2: '../aset/v2/data-n3.json', hari: 80, ono: 30, sumber: ['tambahan-n3'], bunpou: 'bunpou-n3' },
};
const id = (k) => `${k.front}|${k.kata_kana || ''}`;

for (const [nama, c] of Object.entries(LV)) {
  test(`${nama}: ${c.hari} hari x 30, valid, semua kata lama dan sumber muncul sekali, bunpou utuh`, () => {
    const hasil = buatLevel(nama);
    assert.deepEqual(periksa(hasil, { perHari: 30 }), []);
    const kotoba = hasil.filter((k) => k.jenis === 'kotoba');
    assert.equal(kotoba.length, c.hari * 30);
    assert.equal(Math.max(...kotoba.map((k) => k.day)), c.hari);
    const lama = buangKembar(baca(c.lama));
    const harapan = [
      ...lama.filter((k) => k.jenis === 'kotoba'),
      ...c.sumber.flatMap((s) => baca(`./sumber/${s}.json`)),
    ].map((k) => ({ ...k, ...(baca('./sumber/koreksi-kotoba.json')[nama] || {})[k.front] })).map(id).sort();
    assert.deepEqual(kotoba.map(id).sort(), harapan);
    const bunpou = (a) => a.filter((k) => k.jenis === 'bunpou').map((k) => JSON.stringify(k)).sort();
    const tambahanBunpou = c.bunpou ? baca(`./sumber/${c.bunpou}.json`) : [];
    assert.deepEqual(bunpou(hasil), bunpou([...lama, ...tambahanBunpou]));
  });

  test(`${nama}: onomatope merata (floor atau ceil dari ${c.ono}/${c.hari} per hari)`, () => {
    const per = new Map();
    for (const k of buatLevel(nama).filter((x) => x.kategori === 'onomatope')) per.set(k.day, (per.get(k.day) || 0) + 1);
    let total = 0;
    for (let d = 1; d <= c.hari; d++) {
      const n = per.get(d) || 0;
      total += n;
      assert.ok(n >= Math.floor(c.ono / c.hari) && n <= Math.ceil(c.ono / c.hari), `hari ${d}: ${n}`);
    }
    assert.equal(total, c.ono);
  });

  test(`${nama}: deterministik dan berkas aset/v2 sama dengan keluaran buatLevel`, () => {
    assert.equal(JSON.stringify(buatLevel(nama)), JSON.stringify(buatLevel(nama)));
    assert.deepEqual(baca(c.v2), buatLevel(nama));
  });
}
