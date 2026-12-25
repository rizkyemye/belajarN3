import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paketBunpou, jumlahTersedia, jelaskanBunpou, jelaskanSalah, paketHarian } from './bunpou-soal.mjs';
import { bacaN3 } from '../../tools/pasang-bunpou-n3.mjs';
import { bacaTambahan } from '../../tools/pasang-bunpou.mjs';

const benih = (s = 11) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const bank = {
  lengkapi: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, k: `文${d}＿です。`, p: [`あ${d}`, 'い', 'う', 'え'], t: `arti ${d}` })),
  bintang: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, pre: '前', c: [`a${d}`, `b${d}`, `c${d}`, `d${d}`], post: '後。', t: `arti ${d}` })),
};

test('paketBunpou: 5 lengkapi lalu 5 bintang, tiap soal 4 pilihan dan jawaban benar sesuai kunci', () => {
  const p = paketBunpou(bank, 7, {}, benih());
  assert.equal(p.length, 10);
  assert.deepEqual(p.map((s) => s.tipe), [...Array(5).fill('lengkapi'), ...Array(5).fill('bintang')]);
  for (const s of p) { assert.equal(s.pilihan.length, 4); assert.equal(new Set(s.pilihan).size, 4); }
  const l = p[0], d = Number(/文(\d)/.exec(l.tanya)[1]);
  assert.equal(l.pilihan[l.benar], `あ${d}`);
  assert.match(l.contoh, new RegExp(`文${d}あ${d}です。`));
  const b = p[5], e = Number(/前.*後/.test(b.tanya) && /([a-d])(\d)/.exec(b.contoh)[2]);
  assert.equal(b.pilihan[b.benar], `c${e}`);
  assert.match(b.tanya, /★/);
  assert.equal(b.contoh, `前a${e}b${e}c${e}d${e}後。`);
});

test('paketBunpou: hanya soal yang sudah terbuka (d <= hari), tanpa pengulangan', () => {
  const p = paketBunpou(bank, 3, {}, benih());
  assert.equal(p.filter((s) => s.tipe === 'lengkapi').length, 3);
  assert.equal(p.filter((s) => s.tipe === 'bintang').length, 3);
  assert.equal(new Set(p.map((s) => s.kunci)).size, p.length);
});

test('paketBunpou: bank kosong atau hari 0 -> []; jumlahTersedia menghitung per jenis', () => {
  assert.deepEqual(paketBunpou(null, 5), []);
  assert.deepEqual(paketBunpou(bank, 0, {}, benih()), []);
  assert.deepEqual(jumlahTersedia(bank, 4), { lengkapi: 4, bintang: 4 });
});

test('bank nyata: tiap tingkat valid (4 pilihan unik, ★ di slot ketiga dari 4 potongan, tanda ＿ tepat satu)', () => {
  const j = JSON.parse(readFileSync(new URL('../../aset/v2/bunpou-soal.json', import.meta.url), 'utf8'));
  for (const lv of ['N5', 'N4', 'N3']) {
    assert.ok(j[lv].lengkapi.length >= 15 && j[lv].bintang.length >= 10, lv);
    for (const x of j[lv].lengkapi) { assert.equal(x.k.split('＿').length, 2, x.k); assert.equal(new Set(x.p).size, 4, x.k); assert.ok(x.t); }
    for (const x of j[lv].bintang) { assert.equal(x.c.length, 4); assert.equal(new Set(x.c).size, 4, x.c.join()); assert.ok(x.t); }
  }
});

test('paketBunpou: tiap soal punya kunci bp:..., dan soal yang jatuh tempo (sering) didahulukan', () => {
  const semua = paketBunpou(bank, 7, { lengkapi: 7, bintang: 7 }, benih());
  assert.ok(semua.every((s) => /^bp:/.test(s.kunci)));
  assert.equal(new Set(semua.map((s) => s.kunci)).size, 14);
  const target = semua.filter((s) => s.tipe === 'lengkapi')[3].kunci, tb = semua.filter((s) => s.tipe === 'bintang')[5].kunci;
  const paket = paketBunpou(bank, 7, { lengkapi: 1, bintang: 1 }, benih(3), { srs: {}, salah: [target, tb] });
  assert.deepEqual(paket.map((s) => s.kunci), [target, tb]);
});

test('jelaskanBunpou: pola hari itu yang muncul di kalimat dipilih, lengkap dengan arti dan rumus; tanpa kecocokan pakai semua pola hari itu', () => {
  const polaHari = [{ front: '〜あまり', back: 'terlalu banyak\n\n【Contoh Kalimat】x' }, { front: '〜ために', back: 'untuk\n\nx' }];
  const rumus = (f) => ({ '〜あまり': 'N + の + あまり', '〜ために': 'V + ために' })[f] || '';
  const s = { d: 3, contoh: '心配のあまり泣いた。' };
  assert.equal(jelaskanBunpou(s, polaHari, rumus), 'Pola: 〜あまり — terlalu banyak\nRumus: N + の + あまり');
  const lain = jelaskanBunpou({ d: 3, contoh: '全然ちがう文。' }, polaHari, rumus);
  assert.match(lain, /〜あまり/); assert.match(lain, /〜ために/);
  assert.equal(jelaskanBunpou(s, [], rumus), '');
});
test('paketBunpou: tiap soal membawa hari terbukanya (d) untuk penjelasan', () => {
  assert.ok(paketBunpou(bank, 7, { lengkapi: 3, bintang: 3 }, benih()).every((s) => Number.isInteger(s.d)));
});

const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));
test('soal bunpou tidak memuat arti Indonesia; artinya hanya di contohArti (sesudah menjawab)', () => {
  for (const s of paketBunpou(bank, 7, { lengkapi: 7, bintang: 7 }, benih())) {
    assert.ok(s.contohArti); assert.ok(!s.tanya.includes(s.contohArti)); assert.ok(!s.tanya.includes('（'));
  }
});
test('jelaskanSalah: pilihan salah dijelaskan fungsi, rumus, dan contohnya; entri khusus "salah>benar" menang', () => {
  const kamus = { に: { f: 'menandai tujuan', r: '名詞 + に', c: '学校に行く。', a: 'Pergi ke sekolah.' }, 'に>く': { f: 'untuk kata benda', r: '名詞 + に + なる', c: '医者になる。', a: 'Menjadi dokter.' } };
  const s = { tipe: 'lengkapi', pilihan: ['に', 'を'], benar: 1 };
  assert.equal(jelaskanSalah(s, 0, kamus), 'Kenapa bukan 「に」? 「に」 menandai tujuan.\nRumus 「に」: 名詞 + に\nContoh: 学校に行く。 (Pergi ke sekolah.)');
  assert.match(jelaskanSalah({ ...s, pilihan: ['に', 'く'] }, 0, kamus), /医者になる/);
  assert.equal(jelaskanSalah(s, 1, kamus), '');             // benar
  assert.equal(jelaskanSalah(s, null, kamus), '');          // tak dijawab
  assert.equal(jelaskanSalah(s, 0, null), '');              // kamus gagal dimuat
  assert.equal(jelaskanSalah({ tipe: 'arti', pilihan: ['に', 'x'], benar: 1 }, 0, kamus), '');
});
test('jelaskanSalah bintang: urutan benar dan tempat potongan yang dipilih', () => {
  const s = { tipe: 'bintang', pilihan: ['C', 'A', 'D', 'B'], benar: 0, urutan: ['A', 'B', 'C', 'D'] };
  assert.equal(jelaskanSalah(s, 2, null), 'Urutan benar: A → B → ★C → D\n「D」 masuk ke slot 4, sesudah 「C」, jadi bukan di ★.');
  assert.match(jelaskanSalah(s, 1, null), /「A」 masuk ke slot 1, sebelum 「B」/);
});
test('bank nyata: tiap pengecoh punya fungsi, rumus, contoh, dan arti', () => {
  const j = baca('bunpou-soal.json'), kamus = baca('bunpou-pengecoh.json'), kurang = [];
  for (const lv of ['N5', 'N4', 'N3']) for (const x of j[lv].lengkapi) for (const p of x.p.slice(1)) {
    const e = kamus[`${p}>${x.p[0]}`] || kamus[p];
    if (!e || !e.f || !e.r || !e.c || !e.a) kurang.push(`${p}>${x.p[0]} ${x.k}`);
  }
  assert.deepEqual(kurang, []);
});

test('bank nyata: soal lengkapi dan bintang >= 100 per tingkat, kalimat tidak ganda, sejak Hari 5 cukup untuk 2 hari tanpa ulang', () => {
  const j = baca('bunpou-soal.json');
  for (const lv of ['N5', 'N4', 'N3']) {
    const k = j[lv].bintang.map((x) => x.pre + x.c.join('') + x.post);
    assert.ok(k.length >= 100, `${lv} ${k.length}`); assert.ok(j[lv].lengkapi.length >= 100, lv); assert.equal(new Set(j[lv].lengkapi.map((x) => x.k)).size, j[lv].lengkapi.length, lv); assert.equal(new Set(k).size, k.length, lv);
    assert.ok(jumlahTersedia(j[lv], 5).bintang >= 10, lv + ' hari 5');
    for (const x of j[lv].bintang) assert.ok(x.c.every(Boolean) && Number.isInteger(x.d) && x.t, x.pre);
  }
});

test('paketBunpou: soal yang belum pernah muncul didahulukan, lalu yang paling lama tidak muncul', () => {
  const semua = paketBunpou(bank, 7, { lengkapi: 7, bintang: 0 }, benih());
  const k = (d) => semua.find((s) => s.d === d).kunci;
  // hari ini = 8: d1 dijawab kemarin, d2 lusa kemarin, d3 lima hari lalu; sisanya belum pernah
  const srs = { [k(1)]: { kotak: 0, jatuh: 8 }, [k(2)]: { kotak: 0, jatuh: 7 }, [k(3)]: { kotak: 0, jatuh: 4 } };
  const p = paketBunpou(bank, 7, { lengkapi: 6, bintang: 0 }, benih(5), { srs, salah: [] }).map((s) => s.d);
  assert.deepEqual(p, [7, 6, 5, 4, 3, 2], 'baru dulu, lalu terlama; soal kemarin (d1) tidak terpilih');
});

test('paketBunpou: soal yang pernah salah dibatasi maksUlang', () => {
  const kunci = paketBunpou(bank, 7, { lengkapi: 7, bintang: 0 }, benih()).filter((s) => s.d <= 4).map((s) => s.kunci);
  const p = paketBunpou(bank, 7, { lengkapi: 3, bintang: 0, maksUlang: [1, 0] }, benih(2), { srs: {}, salah: kunci });
  assert.equal(p.filter((s) => kunci.includes(s.kunci)).length, 1);
});

test('paketBunpou: soal bintang yang muncul lagi boleh memakai tempat ★ lain, kunci jawabannya tetap cocok', () => {
  const kunci = paketBunpou(bank, 1, { lengkapi: 0, bintang: 1 }, benih())[0].kunci, slot = new Set(), acak = benih(4);
  for (let i = 0; i < 60; i++) {
    const s = paketBunpou(bank, 1, { lengkapi: 0, bintang: 1 }, acak, { srs: { [kunci]: { kotak: 0, jatuh: 2 } }, salah: [] })[0];
    slot.add(s.slot);
    assert.equal(s.pilihan[s.benar], s.urutan[s.slot]);
    assert.equal(s.tanya.replace(/^前|後。$/g, '').split(' ').indexOf('★'), s.slot);
    assert.ok(jelaskanSalah(s, (s.benar + 1) % 4, null).includes('★' + s.urutan[s.slot]));
  }
  assert.equal(slot.size, 4);
});

test('bank nyata: soal bunpou harian hanya dari pola hari itu, 5 lengkapi + 5 bintang, apa pun riwayatnya', () => {
  const j = baca('bunpou-soal.json');
  for (const [lv, akhir] of [['N5', 34], ['N4', 33], ['N3', 80]]) {
    const pola = baca(`data-${lv.toLowerCase()}.json`).filter((k) => k.jenis === 'bunpou'), acak = benih(9), srs = {};
    for (let h = 1; h <= akhir; h++) for (let kali = 0; kali < 3; kali++) {                 // termasuk mengulang setelah belum lulus, dengan soal lama yang pernah salah
      const p = paketHarian(j[lv], h, pola.some((k) => k.day === h), acak, { srs, salah: Object.keys(srs) }), asing = p.filter((s) => s.d !== h);
      assert.equal(asing.length, 0, `${lv} hari ${h}: ${asing[0] && asing[0].contoh} milik hari ${asing[0] && asing[0].d}`);
      assert.deepEqual(['lengkapi', 'bintang'].map((t) => p.filter((s) => s.tipe === t).length), [5, 5], `${lv} hari ${h}`); assert.equal(new Set(p.map((s) => s.contoh)).size, 10, `${lv} hari ${h}: kalimat kembar`);
      for (const s of p) srs[s.kunci] = { kotak: 0, jatuh: h + 1 };
    }
  }
});
test('hari tanpa pola baru: soal hari itu selalu ikut, sisanya pola lama; soal ulangan (u) tidak masuk soal harian hari berpola', () => {
  const L = (d, n, u) => ({ d, k: `か${n}＿`, p: ['a', 'b', 'c', 'd'], t: 'x', ...(u ? { u } : {}) }), B = (d, n) => ({ d, pre: 'き' + n, c: ['1', '2', '3', '4'], post: '', t: 'x' });
  const j = { lengkapi: [1, 2, 3, 4, 5, 6].map((n) => L(1, n)).concat([L(2, 7), L(2, 8, 1)]), bintang: [1, 2, 3, 4, 5, 6].map((n) => B(1, n)).concat([B(2, 7)]) };
  const p = paketHarian(j, 2, false, benih(4)); assert.equal(p.length, 10); assert.equal(p.filter((s) => s.d === 2).length, 3);
  assert.deepEqual(paketHarian(j, 2, true, benih(4)).map((s) => s.contoh), ['か7a', 'き71234']);
});
test('soal tambahan: polanya memang diajarkan hari itu, terpasang di bank, dan penjelasannya menyebut pola itu saja', () => {
  const j = baca('bunpou-soal.json'), rumus = baca('rumus.json'), t = bacaTambahan(); assert.ok(t.length > 300);
  for (const { level, jenis, soal } of t) {
    const pola = baca(`data-${level.toLowerCase()}.json`).filter((k) => k.jenis === 'bunpou'); assert.ok(pola.some((k) => k.day === soal.d && k.front === soal.pola), `${level} ${soal.d} ${soal.pola}`);
    assert.ok(j[level][jenis].some((x) => JSON.stringify(x) === JSON.stringify(soal)), 'jalankan node tools/pasang-bunpou.mjs');
    assert.equal(jelaskanBunpou({ d: soal.d, pola: soal.pola, contoh: '' }, pola.filter((k) => k.day === soal.d), (f) => rumus[f]).split('Pola:').length, 2);
  }
});

test('bank nyata N3 hari 36-80: soal ulangan 2 lengkapi + 2 bintang per hari, polanya sudah diajarkan, memuat kosakata hari itu, dan penjelasannya tepat', () => {
  const j = baca('bunpou-soal.json').N3, semua = baca('data-n3.json'), rumus = baca('rumus.json');
  const pola = semua.filter((k) => k.jenis === 'bunpou');
  for (let d = 36; d <= 80; d++) {
    const l = j.lengkapi.filter((x) => x.d === d && x.u), b = j.bintang.filter((x) => x.d === d && x.u);
    assert.equal(l.length, 2, `hari ${d}`); assert.equal(b.length, 2, `hari ${d}`);
    const kata = semua.filter((k) => k.jenis === 'kotoba' && k.day === d).map((k) => k.front).map((f) => (f.length > 1 && /[ぁ-ん]$/.test(f) ? f.slice(0, -1) : f));
    for (const x of [...l, ...b]) {
      const kalimat = x.k ? x.k.replace('＿', x.p[0]) : x.pre + x.c.join('') + x.post;
      assert.ok(kata.some((f) => kalimat.includes(f)), `${d}: ${kalimat}`);
      assert.ok(pola.some((p) => p.front === x.pola && p.day <= d), `${d}: ${x.pola}`);
      const t = jelaskanBunpou({ d, contoh: kalimat, pola: x.pola }, pola, (f) => rumus[f]);
      assert.ok(t.startsWith(`Pola: ${x.pola} — `) && t.split('Pola:').length === 2, t);
    }
  }
});

test('bunpou N3 Hari 36-80: 2 pola per hari, terpasang di kartu, rumus, dan kelompok; tiap pengecoh punya penjelasan; kanji di contoh diberi bacaan', () => {
  const { kartu, soal } = bacaN3(), data = baca('data-n3.json').filter((k) => k.jenis === 'bunpou'), rumus = baca('rumus.json'), fungsi = baca('bunpou-fungsi.json').N3, peng = baca('bunpou-pengecoh.json'), bank = baca('bunpou-soal.json').N3;
  assert.equal(new Set(data.map((k) => k.front)).size, data.length, 'nama pola kembar');
  for (let d = 36; d <= 80; d++) assert.equal(data.filter((k) => k.day === d).length, 2, `hari ${d}`);
  for (const k of kartu) {
    const c = data.find((x) => x.front === k.pola); assert.ok(c && c.day === k.d && c.furi === k.furi && c.back.startsWith(k.arti), `${k.pola}: jalankan node tools/pasang-bunpou-n3.mjs`);
    assert.equal(rumus[k.pola], k.rumus); assert.equal(fungsi[k.pola], k.kelompok); assert.ok(!/[\u3400-\u9fff]/.test(k.bacaan), k.contoh);
    for (const j of ['lengkapi', 'bintang']) assert.ok(soal.filter((x) => x.jenis === j && x.soal.pola === k.pola).length >= 2, k.pola);
  }
  for (const { jenis, soal: x } of soal) {
    assert.ok(bank[jenis].some((y) => JSON.stringify(y) === JSON.stringify(x)), x.k || x.pre);
    if (x.p) { assert.equal(new Set(x.p).size, 4); for (const q of x.p.slice(1)) assert.ok(peng[q], `pengecoh ${q}`); } else assert.equal(new Set(x.c).size, 4, x.pre);
  }
});
