import test from 'node:test';
import assert from 'node:assert/strict';
import { bagiSesi, antrianKartu, lulus, kataTes, bukaSalah, BATAS_LULUS, butuhBenar } from './sesi.mjs';

const kata = (n, day = 1) => Array.from({ length: n }, (_, i) => ({ front: `k${day}-${i}`, day, jenis: 'kotoba' }));

test('bagiSesi: 30 kata jadi 3 sesi isi 10, urutan terjaga', () => {
  const s = bagiSesi(kata(30));
  assert.deepEqual(s.map((x) => x.length), [10, 10, 10]);
  assert.equal(s[1][0].front, 'k1-10');
});
test('bagiSesi: kata kurang dari 30 tetap terbagi tanpa sesi kosong yang hilang', () => {
  const s = bagiSesi(kata(25));
  assert.deepEqual(s.map((x) => x.length), [10, 10, 5]);
  assert.equal(bagiSesi([]).length, 3);
});

test('antrianKartu: semua Ingat -> selesai setelah sebanyak kata', () => {
  const a = antrianKartu(kata(3));
  const lihat = [];
  while (!a.selesai()) { lihat.push(a.sekarang().front); a.jawab(true); }
  assert.deepEqual(lihat, ['k1-0', 'k1-1', 'k1-2']);
});
test('antrianKartu: Lupa diulang sekali di akhir, lupa lagi tidak diulang lagi', () => {
  const a = antrianKartu(kata(3));
  a.jawab(false);            // k1-0 lupa -> masuk akhir
  a.jawab(true); a.jawab(true);
  assert.equal(a.sekarang().front, 'k1-0');
  a.jawab(false);            // lupa lagi: tidak diulang lagi
  assert.ok(a.selesai());
  assert.deepEqual(a.lupa().sort(), ['k1-0']);
});
test('antrianKartu: sisa menghitung kartu yang belum dijawab', () => {
  const a = antrianKartu(kata(4));
  assert.equal(a.sisa(), 4);
  a.jawab(true);
  assert.equal(a.sisa(), 3);
});

test('lulus: batas 90% (18 dari 20 lulus, 17 tidak), total 0 tidak', () => {
  assert.equal(BATAS_LULUS, 0.9);
  assert.equal(lulus(18, 20), true);
  assert.equal(lulus(17, 20), false);
  assert.equal(butuhBenar(20), 18); assert.equal(butuhBenar(10), 9); assert.equal(butuhBenar(15), 14);
  assert.equal(lulus(0, 0), false);
});

test('kataTes: Hari 1-2 kosong; Hari 3 = kata Hari 1 dan 2; Hari 5 = Hari 3 dan 4', () => {
  const per = { 1: kata(2, 1), 2: kata(2, 2), 3: kata(2, 3), 4: kata(2, 4) };
  const data = { hari: (n) => ({ kotoba: per[n] || [] }) };
  assert.deepEqual(kataTes(data, 1), []);
  assert.deepEqual(kataTes(data, 2), []);
  assert.deepEqual(kataTes(data, 3).map((k) => k.day), [1, 1, 2, 2]);
  assert.deepEqual([...new Set(kataTes(data, 5).map((k) => k.day))], [3, 4]);
});

test('bukaSalah: tambah, hapus, simpan di penyimpanan, tahan data rusak', () => {
  let isi = null;
  const simpan = { baca: () => isi, tulis: (s) => { isi = s; } };
  const s = bukaSalah(simpan);
  s.tambah('猫'); s.tambah('猫'); s.tambah('犬');
  assert.deepEqual(bukaSalah(simpan).daftar().sort(), ['犬', '猫']);
  s.hapus('猫');
  assert.deepEqual(bukaSalah(simpan).daftar(), ['犬']);
  isi = '{rusak';
  assert.deepEqual(bukaSalah(simpan).daftar(), []);
});

test('bukaSalah + srs: kata yang pertama kali dijawab benar ikut dijadwalkan ulang (tidak hanya kata yang salah)', () => {
  let isi = null, jadwal = null, hari = 10;
  const s = bukaSalah({ baca: () => isi, tulis: (v) => { isi = v; } }, { baca: () => jadwal, tulis: (v) => { jadwal = v; }, hariIni: () => hari });
  s.benar('猫');
  assert.deepEqual(JSON.parse(jadwal)['猫'], { kotak: 0, jatuh: 11 });
  assert.deepEqual(s.daftarTempo(), []);                 // belum jatuh tempo hari ini
  assert.deepEqual(s.daftar(), ['猫']);                  // tetapi tercatat sebagai terjadwal
  hari = 11;
  assert.deepEqual(s.daftarTempo(), ['猫']);             // besok waktunya mengulang
  s.benar('猫'); assert.equal(JSON.parse(jadwal)['猫'].kotak, 1);
  for (let i = 0; i < 4; i++) s.benar('猫');             // naik sampai lulus
  assert.deepEqual(s.daftar(), []);
  s.tambah('猫'); assert.deepEqual(s.daftarTempo(), []); // salah lagi -> kotak 0, jatuh besok
  assert.deepEqual(JSON.parse(isi), ['猫']);
});

test('bukaSalah + srs: sering() hanya kata yang pernah salah; daftarTempo() mencakup semua yang jatuh tempo', () => {
  let isi = null, jadwal = null, hari = 5;
  const s = bukaSalah({ baca: () => isi, tulis: (v) => { isi = v; } }, { baca: () => jadwal, tulis: (v) => { jadwal = v; }, hariIni: () => hari });
  s.benar('猫'); s.tambah('犬');
  assert.deepEqual(s.sering(), ['犬']);
  assert.deepEqual(s.daftar().sort(), ['犬', '猫']);
  hari = 6;
  assert.deepEqual(s.daftarTempo().sort(), ['犬', '猫']);
});
