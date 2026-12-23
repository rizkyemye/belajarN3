import test from 'node:test';
import assert from 'node:assert/strict';
import { buatLaporan, bukaLapor, ALASAN } from './lapor.mjs';

const soal = { tipe: 'lengkapi', tanya: '雨が降っ＿。', pilihan: ['て', 'で'], benar: 0, d: 4 };
const simpan = () => { let v = null; return { baca: () => v, tulis: (s) => { v = s; }, isi: () => JSON.parse(v || '[]') }; };
const klien = (error = null) => { const masuk = []; return { masuk, from: (t) => ({ insert: async (b) => { if (!error) masuk.push([t, b]); return { error }; } }) }; };
const lap = (alasan = 'jawaban') => buatLaporan({ level: 'N5', hari: 3, soal, pilih: 1, alasan });

test('buatLaporan: soal, jawaban kunci, dan pilihan pengguna; teks panjang dipotong; dilewati = null', () => {
  assert.deepEqual(lap(), { level: 'N5', hari: 3, tipe: 'lengkapi', tanya: '雨が降っ＿。', pilihan: ['て', 'で'], jawaban: 'て', dipilih: 'で', alasan: 'jawaban' });
  assert.equal(buatLaporan({ level: 'N5', soal, pilih: null, alasan: 'arti' }).dipilih, null);
  assert.equal(buatLaporan({ level: 'N5', soal: { ...soal, tanya: 'あ'.repeat(900) }, pilih: 0, alasan: 'arti' }).tanya.length, 500);
  assert.equal(buatLaporan({ level: 'N5', soal, pilih: 0, alasan: 'ngawur' }), null);
  assert.ok(ALASAN.length >= 4);
});
test('buatLaporan: soal dengar membawa transkrip supaya bisa dilacak', () => {
  const s = buatLaporan({ level: 'N5', soal: { ...soal, tipe: 'dengar', tanya: 'Dengarkan', suara: [{ p: 'A', t: 'こんにちは' }] }, pilih: 0, alasan: 'suara' });
  assert.match(s.tanya, /Dengarkan.*こんにちは/s);
});
test('lapor: masuk akun -> terkirim dan antrian kosong; laporan sama tidak dobel', async () => {
  const s = simpan(), k = klien(), l = bukaLapor(s, () => k);
  await l.tambah(lap()); await l.tambah(lap());
  assert.equal(k.masuk.length, 1); assert.equal(k.masuk[0][0], 'laporan_soal'); assert.equal(s.isi().length, 0);
});
test('lapor: belum masuk atau tabel belum ada -> tersimpan, dikirim pada kesempatan berikutnya', async () => {
  const s = simpan(); let k = null; const l = bukaLapor(s, () => k);
  await l.tambah(lap()); assert.equal(s.isi().length, 1);
  k = klien({ code: '42P01', message: 'tidak ada' }); await l.kirim(); assert.equal(s.isi().length, 1);
  k = klien(); await l.kirim(); assert.equal(s.isi().length, 0); assert.equal(k.masuk.length, 1);
});
test('lapor: server bilang sudah pernah dilaporkan (23505) -> dianggap terkirim', async () => {
  const s = simpan(), l = bukaLapor(s, () => klien({ code: '23505' }));
  await l.tambah(lap()); assert.equal(s.isi().length, 0);
});
test('lapor: dua kiriman bersamaan tidak mengirim dobel', async () => {
  const s = simpan(), k = klien(), l = bukaLapor(s, () => null); await l.tambah(lap());
  const m = bukaLapor(s, () => k); await Promise.all([m.kirim(), m.kirim()]);
  assert.equal(k.masuk.length, 1);
});
