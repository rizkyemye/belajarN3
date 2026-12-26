import test from 'node:test';
import assert from 'node:assert/strict';
import { gabung, keBaris, dariBaris, bukaSinkron } from './sinkron.mjs';

test('gabung: langkah hari digabung, tanggal mulai diambil yang paling awal, salah digabung', () => {
  const l = { mulai: '2026-12-20', hari: { 1: ['sesi1'], 2: ['sesi1', 'sesi2'] }, salah: ['猫'] };
  const j = { mulai: '2026-12-18', hari: { 1: ['sesi1', 'sesi2'], 3: ['tes'] }, salah: ['犬'] };
  const { hasil, berubahLokal, perluDorong } = gabung(l, j);
  assert.equal(hasil.mulai, '2026-12-18');
  assert.deepEqual(hasil.hari[1].sort(), ['sesi1', 'sesi2']);
  assert.deepEqual(hasil.hari[2].sort(), ['sesi1', 'sesi2']);
  assert.deepEqual(hasil.hari[3], ['tes']);
  assert.deepEqual(hasil.salah.sort(), ['犬', '猫']);
  assert.equal(berubahLokal, true);
  assert.equal(perluDorong, true);
});
test('gabung: sama persis -> tidak ada yang berubah', () => {
  const s = { mulai: '2026-12-20', hari: { 1: ['sesi1'] }, salah: [] };
  const r = gabung(s, JSON.parse(JSON.stringify(s)));
  assert.equal(r.berubahLokal, false);
  assert.equal(r.perluDorong, false);
});
test('gabung: server kosong -> hasil = lokal, perlu dorong', () => {
  const l = { mulai: '2026-12-20', hari: { 1: ['sesi1'] }, salah: ['猫'] };
  const r = gabung(l, { mulai: null, hari: {}, salah: [] });
  assert.deepEqual(r.hasil, { ...l, cek: [] });
  assert.equal(r.berubahLokal, false);
  assert.equal(r.perluDorong, true);
});
test('gabung: lokal kosong -> hasil = server, simpan ke lokal', () => {
  const j = { mulai: '2026-12-18', hari: { 2: ['tes'] }, salah: [] };
  const r = gabung({ mulai: null, hari: {}, salah: [] }, j);
  assert.deepEqual(r.hasil, { ...j, cek: [] });
  assert.equal(r.berubahLokal, true);
  assert.equal(r.perluDorong, false);
});

test('keBaris / dariBaris saling berbalik', () => {
  const s = { mulai: '2026-12-20', hari: { 1: ['sesi1'], 12: ['tes', 'kuis'] }, salah: ['猫'], cek: ['kartu'] };
  const baris = keBaris(s);
  assert.deepEqual(baris.map((b) => b.kunci).sort(), ['cek', 'hari:1', 'hari:12', 'mulai', 'salah']);
  assert.deepEqual(dariBaris(baris), s);
});
test('keBaris: hari tanpa langkah dan salah kosong tidak dikirim', () => {
  const baris = keBaris({ mulai: null, hari: { 1: [] }, salah: [] });
  assert.deepEqual(baris, []);
});
test('dariBaris: baris asing atau rusak diabaikan', () => {
  const s = dariBaris([{ kunci: 'hari:x', nilai: ['a'] }, { kunci: 'hari:2', nilai: 'bukan-array' }, { kunci: 'lain', nilai: 1 }, { kunci: 'salah', nilai: ['猫'] }]);
  assert.deepEqual(s, { mulai: null, hari: {}, salah: ['猫'], cek: [] });
});

// klien palsu meniru rantai supabase-js: from().select().eq().eq() dan from().upsert()
function klienPalsu(awal = [], opsiAwal = {}) {
  const opsi0 = { gagalTulis: false, gagalBaca: false, ...opsiAwal };
  const tabel = new Map(awal.map((b) => [b.kunci, b.nilai]));
  const tulisan = [];
  return {
    tulisan, tabel, opsi: opsi0,
    from(nama) {
      assert.equal(nama, 'progres_v2');
      return {
        select() { const q = { eq() { return q; }, then: (ok) => ok(opsi0.gagalBaca ? { data: null, error: { message: 'x' } } : { data: [...tabel].map(([kunci, nilai]) => ({ kunci, nilai })), error: null }) }; return q; },
        upsert: async (baris, opsi) => {
          if (opsi0.gagalTulis) return { error: { message: 'jaringan' } };
          assert.equal(opsi.onConflict, 'user_id,level,kunci');
          for (const b of baris) { assert.equal(b.user_id, 'u1'); assert.equal(b.level, 'N3'); tabel.set(b.kunci, b.nilai); }
          tulisan.push(baris.map((b) => b.kunci).sort());
          return { error: null };
        },
      };
    },
  };
}
const adaptor = (awal) => { let s = awal; return { baca: () => s, tulis: (x) => { s = x; }, ambil: () => s }; };

test('tarik: menggabung server ke lokal, mendorong yang hanya ada di lokal', async () => {
  const k = klienPalsu([{ kunci: 'hari:1', nilai: ['sesi1', 'sesi2'] }, { kunci: 'mulai', nilai: '2026-12-18' }]);
  const lok = adaptor({ mulai: '2026-12-20', hari: { 1: ['sesi1'], 2: ['tes'] }, salah: [] });
  const s = bukaSinkron({ klien: k, userId: 'u1', level: 'N3', baca: lok.baca, tulis: lok.tulis });
  const r = await s.tarik();
  assert.equal(r.berubah, true);
  assert.equal(lok.ambil().mulai, '2026-12-18');
  assert.deepEqual(lok.ambil().hari[1].sort(), ['sesi1', 'sesi2']);
  assert.deepEqual(k.tabel.get('hari:2'), ['tes']);
});
test('dorong: hanya baris yang berubah sejak sinkron terakhir', async () => {
  const k = klienPalsu();
  const lok = adaptor({ mulai: '2026-12-20', hari: { 1: ['sesi1'] }, salah: [] });
  const s = bukaSinkron({ klien: k, userId: 'u1', level: 'N3', baca: lok.baca, tulis: lok.tulis });
  await s.tarik();
  k.tulisan.length = 0;
  await s.dorong();
  assert.deepEqual(k.tulisan, [], 'tidak ada perubahan -> tidak ada tulis');
  lok.tulis({ mulai: '2026-12-20', hari: { 1: ['sesi1', 'sesi2'] }, salah: [] });
  await s.dorong();
  assert.deepEqual(k.tulisan, [['hari:1']]);
});
test('dorong gagal: melempar, lalu percobaan berikutnya mengirim ulang yang tertunda', async () => {
  const k = klienPalsu();
  const lok = adaptor({ mulai: null, hari: { 1: ['sesi1'] }, salah: [] });
  const s = bukaSinkron({ klien: k, userId: 'u1', level: 'N3', baca: lok.baca, tulis: lok.tulis });
  await s.tarik();
  lok.tulis({ mulai: null, hari: { 1: ['sesi1', 'kuis'] }, salah: [] });
  k.opsi.gagalTulis = true;
  await assert.rejects(s.dorong(), /jaringan/);
  k.opsi.gagalTulis = false; k.tulisan.length = 0;
  await s.dorong();
  assert.deepEqual(k.tulisan, [['hari:1']]);
  assert.deepEqual(k.tabel.get('hari:1'), ['sesi1', 'kuis']);
});
test('tarik gagal: melempar, data lokal tidak disentuh', async () => {
  const k = klienPalsu([], { gagalBaca: true });
  const lok = adaptor({ mulai: '2026-12-20', hari: { 1: ['sesi1'] }, salah: [] });
  const s = bukaSinkron({ klien: k, userId: 'u1', level: 'N3', baca: lok.baca, tulis: lok.tulis });
  await assert.rejects(s.tarik());
  assert.deepEqual(lok.ambil().hari, { 1: ['sesi1'] });
});

test('cek (checklist H-7): digabung seperti kata salah dan ikut dikirim/dibaca', () => {
  const r = gabung({ mulai: null, hari: {}, salah: [], cek: ['kartu'] }, { mulai: null, hari: {}, salah: [], cek: ['lokasi'] });
  assert.deepEqual(r.hasil.cek.sort(), ['kartu', 'lokasi']);
  assert.equal(r.berubahLokal && r.perluDorong, true);
  const baris = keBaris({ mulai: null, hari: {}, salah: [], cek: ['kartu'] });
  assert.deepEqual(baris, [{ kunci: 'cek', nilai: ['kartu'] }]);
  assert.deepEqual(dariBaris(baris).cek, ['kartu']);
});

test('kana (kursus Kana N5): digabung per pelajaran, dikirim sebagai kana:N, dan dibaca kembali', () => {
  const kosong = { mulai: null, hari: {}, salah: [], cek: [] };
  const r = gabung({ ...kosong, kana: { 1: ['kartu'], 2: ['kartu'] } }, { ...kosong, kana: { 1: ['kartu', 'kuis'] } });
  assert.deepEqual(r.hasil.kana, { 1: ['kartu', 'kuis'], 2: ['kartu'] });
  assert.equal(r.berubahLokal, true);
  const baris = keBaris({ ...kosong, kana: { 3: ['kartu', 'kuis'] } });
  assert.deepEqual(baris, [{ kunci: 'kana:3', nilai: ['kartu', 'kuis'] }]);
  assert.deepEqual(dariBaris(baris).kana, { 3: ['kartu', 'kuis'] });
});
test('kana: tanpa data kana, hasil gabung tidak memuat kunci kana (kompatibel dengan level lain)', () => {
  const kosong = { mulai: null, hari: {}, salah: [], cek: [] };
  assert.equal('kana' in gabung(kosong, kosong).hasil, false);
  assert.equal('kana' in dariBaris([]), false);
});

test('ujian: riwayat digabung berdasarkan tgl, 50 terbaru, dikirim sebagai baris ujian dan dibaca kembali', () => {
  const kosong = { mulai: null, hari: {}, salah: [], cek: [] };
  const r = gabung({ ...kosong, ujian: [{ tgl: 3, lulus: true }, { tgl: 1, lulus: false }] }, { ...kosong, ujian: [{ tgl: 2, lulus: false }, { tgl: 3, lulus: true }] });
  assert.deepEqual(r.hasil.ujian, [{ tgl: 1, lulus: false }, { tgl: 2, lulus: false }, { tgl: 3, lulus: true }]);
  assert.equal(r.berubahLokal, true);
  assert.equal(r.perluDorong, true);
  const banyak = Array.from({ length: 60 }, (_, i) => ({ tgl: i + 1, lulus: true }));
  assert.equal(gabung({ ...kosong, ujian: banyak }, kosong).hasil.ujian.length, 50);
  const baris = keBaris({ ...kosong, ujian: [{ tgl: 5, lulus: true }] });
  assert.deepEqual(baris, [{ kunci: 'ujian', nilai: [{ tgl: 5, lulus: true }] }]);
  assert.deepEqual(dariBaris(baris).ujian, [{ tgl: 5, lulus: true }]);
});
test('ujian: tanpa riwayat, hasil gabung tidak memuat kunci ujian', () => {
  const kosong = { mulai: null, hari: {}, salah: [], cek: [] };
  assert.equal('ujian' in gabung(kosong, kosong).hasil, false);
  assert.deepEqual(keBaris(kosong), []);
});

test('srs: jadwal ulang digabung per kata (jatuh terjauh menang), dikirim sebagai baris srs, dibaca kembali', () => {
  const kosong = { mulai: null, hari: {}, salah: [], cek: [] };
  const r = gabung({ ...kosong, srs: { 猫: { kotak: 1, jatuh: 10 }, 犬: { kotak: 0, jatuh: 5 } } }, { ...kosong, srs: { 猫: { kotak: 2, jatuh: 14 }, 鳥: { kotak: 0, jatuh: 7 } } });
  assert.deepEqual(r.hasil.srs, { 猫: { kotak: 2, jatuh: 14 }, 犬: { kotak: 0, jatuh: 5 }, 鳥: { kotak: 0, jatuh: 7 } });
  assert.equal(r.berubahLokal, true); assert.equal(r.perluDorong, true);
  const baris = keBaris({ ...kosong, srs: { 猫: { kotak: 1, jatuh: 10 } } });
  assert.deepEqual(baris, [{ kunci: 'srs', nilai: { 猫: { kotak: 1, jatuh: 10 } } }]);
  assert.deepEqual(dariBaris(baris).srs, { 猫: { kotak: 1, jatuh: 10 } });
});
test('srs: kosong tidak memuat kunci srs dan abaikan entri rusak', () => {
  const kosong = { mulai: null, hari: {}, salah: [], cek: [] };
  assert.equal('srs' in gabung(kosong, kosong).hasil, false);
  assert.deepEqual(gabung({ ...kosong, srs: { x: 'rusak', 猫: { kotak: 1, jatuh: 3 } } }, kosong).hasil.srs, { 猫: { kotak: 1, jatuh: 3 } });
});

test('kanjiTulis: hari kanji yang sudah ditulis digabung (union), dikirim sebagai satu baris, dan dibaca kembali', () => {
  const kosong = { mulai: null, hari: {}, salah: [], cek: [] };
  const r = gabung({ ...kosong, kanjiTulis: [3, 1] }, { ...kosong, kanjiTulis: [2, 3] });
  assert.deepEqual(r.hasil.kanjiTulis, [1, 2, 3]);
  assert.equal(r.berubahLokal, true);
  const baris = keBaris({ ...kosong, kanjiTulis: [2, 5] });
  assert.deepEqual(baris, [{ kunci: 'kanji', nilai: [2, 5] }]);
  assert.deepEqual(dariBaris(baris).kanjiTulis, [2, 5]);
  assert.equal('kanjiTulis' in gabung(kosong, kosong).hasil, false);
});

test('stat: akurasi per kemampuan digabung (angka terbesar), dikirim sebagai satu baris, dan dibaca kembali', () => {
  const kosong = { mulai: null, hari: {}, salah: [], cek: [] };
  const r = gabung({ ...kosong, stat: { bunpou: { b: 4, t: 6 } } }, { ...kosong, stat: { bunpou: { b: 3, t: 9 }, kanji: { b: 1, t: 1 } } });
  assert.deepEqual(r.hasil.stat, { bunpou: { b: 4, t: 9 }, kanji: { b: 1, t: 1 } });
  const baris = keBaris({ ...kosong, stat: { kanji: { b: 2, t: 3 } } });
  assert.deepEqual(baris.find((x) => x.kunci === 'stat').nilai, { kanji: { b: 2, t: 3 } });
  assert.deepEqual(dariBaris(baris).stat, { kanji: { b: 2, t: 3 } });
  assert.equal('stat' in gabung(kosong, kosong).hasil, false);
});

test('libur: jumlah hari yang digeser digabung (angka terbesar), dikirim sebagai satu baris, dan dibaca kembali', () => {
  const kosong = { mulai: null, hari: {}, salah: [], cek: [] };
  assert.equal(gabung({ ...kosong, libur: 2 }, { ...kosong, libur: 5 }).hasil.libur, 5);
  assert.equal('libur' in gabung(kosong, kosong).hasil, false);
  const baris = keBaris({ ...kosong, libur: 3 });
  assert.equal(baris.find((x) => x.kunci === 'libur').nilai, 3);
  assert.equal(dariBaris(baris).libur, 3);
  assert.equal(keBaris({ ...kosong, libur: 0 }).some((x) => x.kunci === 'libur'), false);
});

test('gabung: karier game kerja ikut tersimpan, angka terbesar menang, dan tidak ada bila belum pernah main', () => {
  const a = { bintang: 5, dapat: 400, shift: 2, beli: ['baju-merah'], waktu: 1 }, b = { bintang: 3, dapat: 500, shift: 3, beli: [], waktu: 2 }, g = gabung({ hari: {}, game: a }, { hari: {}, game: b });
  assert.deepEqual([g.hasil.game.bintang, g.hasil.game.dapat, g.hasil.game.shift, g.hasil.game.beli], [5, 500, 3, ['baju-merah']]); assert.ok(g.perluDorong); assert.ok(!('game' in gabung({ hari: {}, game: null }, { hari: {} }).hasil)); assert.ok(!gabung({ hari: {}, game: g.hasil.game }, { hari: {}, game: g.hasil.game }).perluDorong);
});

test('karier game dan penerbangan benar-benar dikirim ke server dan terbaca lagi', () => {
  const s = { hari: {}, game: { bintang: 5, dapat: 400, shift: 2, beli: ['baju-merah'], waktu: 1 }, terbang: { asal: 'CGK', total: 60, rute: { dari: 'CGK', ke: 'osaka', moda: 'pesawat', menit: 400, detik: 60 }, waktu: 2 } }, baris = keBaris(s), b = dariBaris(baris);
  assert.deepEqual(baris.map((x) => x.kunci), ['game', 'terbang']); assert.deepEqual([b.game.bintang, b.game.beli, b.terbang.rute.detik], [5, ['baju-merah'], 60]); assert.ok(!gabung(b, dariBaris(baris)).perluDorong); assert.deepEqual(keBaris({ hari: {}, game: null }), []);
});
