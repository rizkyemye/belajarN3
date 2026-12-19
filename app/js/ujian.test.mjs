import test from 'node:test';
import assert from 'node:assert/strict';
import { soalBunpou, susunUjian, nilaiUjian, sisaDetik, BATAS_TOTAL, BATAS_BAGIAN } from './ujian.mjs';

const bun = (front, arti, day = 1) => ({ front, jenis: 'bunpou', day, back: `${arti}\n\n【Contoh Kalimat】\nJP ${front}\n(ID ${arti})` });
const kolamB = [bun('〜について', 'Tentang'), bun('〜べきだ', 'Seharusnya'), bun('〜ように', 'Supaya'), bun('〜ながら', 'Sambil'), bun('〜ので', 'Karena')];

test('soalBunpou: 4 pilihan, jawaban benar = arti pola, pengecoh dari pola lain', () => {
  const s = soalBunpou(kolamB[0], kolamB, () => 0.3);
  assert.equal(s.tipe, 'bunpou'); assert.equal(s.tanya, '〜について'); assert.equal(s.pilihan.length, 4);
  assert.equal(s.pilihan[s.benar], 'Tentang'); assert.equal(new Set(s.pilihan).size, 4);
  assert.match(s.contoh, /JP/);
});
test('soalBunpou: kolam terlalu kecil -> null', () => { assert.equal(soalBunpou(kolamB[0], kolamB.slice(0, 2)), null); });

const kata = (front, day, i) => ({ front, jenis: 'kotoba', day, kata_kanji: front, kata_kana: 'かな' + i, back: `かな${i} - arti${i}\n\n【Contoh Kalimat】\n文${i}\n(kal${i})` });
function dataPalsu(hari = 5) {
  const kotoba = Array.from({ length: hari * 10 }, (_, i) => kata('語' + i, Math.floor(i / 10) + 1, i));
  const bunpou = Array.from({ length: hari * 3 }, (_, i) => bun('文型' + i, 'arti-bunpou' + i, Math.floor(i / 3) + 1));
  const dok = (n) => ({ hari: n, judul: 'j' + n, teks: 'teks' + n, soal: [0, 1, 2].map((q) => ({ tanya: `t${n}-${q}`, pilihan: ['a', 'b', 'c', 'd'], benar: 1, jelas: 'x' })) });
  return {
    jumlahHari: hari, semua: kotoba,
    hari: (n) => ({ kotoba: kotoba.filter((k) => k.day === n), bunpou: bunpou.filter((b) => b.day === n) }),
    dokkai: (n) => (n >= 1 && n <= hari ? dok(n) : null),
  };
}
test('susunUjian: tiga bagian dengan jumlah soal dan waktu sesuai tingkat', () => {
  const u = susunUjian(dataPalsu(20), 'N3', 20);
  assert.deepEqual(u.bagian.map((b) => b.id), ['goi', 'bunpou', 'dokkai']);
  assert.equal(u.bagian[0].paket.length, 35); assert.equal(u.bagian[1].paket.length, 18); assert.equal(u.bagian[2].paket.length, 12);
  assert.deepEqual(u.bagian.map((b) => b.detik), [1200, 900, 1500]);
});
test('susunUjian: soal bacaan membawa teks bacaan dan satu bacaan = tiga soal berurutan', () => {
  const u = susunUjian(dataPalsu(20), 'N5', 20), d = u.bagian[2].paket;
  assert.equal(d.length, 9);
  assert.ok(d.every((s) => s.bacaan && s.bacaan.teks));
  assert.equal(d[0].bacaan.judul, d[2].bacaan.judul); assert.notEqual(d[0].bacaan.judul, d[3].bacaan.judul);
});
test('susunUjian hanya memakai materi sampai hari yang terbuka', () => {
  const u = susunUjian(dataPalsu(20), 'N3', 3);
  assert.ok(u.bagian[2].paket.every((s) => ['j1', 'j2', 'j3'].includes(s.bacaan.judul)));
  assert.ok(u.bagian[1].paket.length <= 9);
});
test('nilaiUjian: lulus bila total >= 60% dan tiap bagian >= 19/60', () => {
  const ok = nilaiUjian([{ id: 'goi', benar: 24, total: 35 }, { id: 'bunpou', benar: 12, total: 18 }, { id: 'dokkai', benar: 8, total: 12 }]);
  assert.equal(ok.lulus, true); assert.equal(ok.total.benar, 44); assert.equal(ok.total.total, 65);
});
test('nilaiUjian: gagal bila satu bagian di bawah batas walau total tinggi', () => {
  const r = nilaiUjian([{ id: 'goi', benar: 35, total: 35 }, { id: 'bunpou', benar: 18, total: 18 }, { id: 'dokkai', benar: 1, total: 12 }]);
  assert.ok(r.total.persen > BATAS_TOTAL); assert.equal(r.bagian[2].lulus, false); assert.equal(r.lulus, false);
});
test('nilaiUjian: bagian kosong tidak membuat pembagian nol', () => {
  const r = nilaiUjian([{ id: 'goi', benar: 0, total: 0 }]);
  assert.equal(r.lulus, false); assert.equal(r.total.persen, 0);
});
test('sisaDetik tidak pernah negatif', () => {
  assert.equal(sisaDetik(1000, 60, 1000 + 20000), 40); assert.equal(sisaDetik(1000, 60, 1000 + 99000), 0);
  assert.ok(BATAS_BAGIAN > 0.31 && BATAS_BAGIAN < 0.32);
});
