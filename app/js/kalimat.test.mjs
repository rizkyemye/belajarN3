import test from 'node:test';
import assert from 'node:assert/strict';
import { paketKalimat, normalisasi, nilaiKalimat, bedaKalimat } from './kalimat.mjs';

const benih = (s = 7) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const bank = {
  lengkapi: [{ d: 1, k: '私＿学生です。', p: ['は', 'を', 'に', 'で'], t: 'Saya pelajar.' }, { d: 5, k: '駅＿行きます。', p: ['へ', 'を', 'が', 'の'], t: 'Pergi ke stasiun.' }],
  bintang: [{ d: 2, pre: 'これは', c: ['私の', '友だちが', '持っている', '本'], post: 'です。', t: 'Ini buku yang dimiliki temanku.' }],
};

test('paketKalimat: kalimat utuh dari bank (lengkapi diisi, bintang disusun), hanya yang terbuka, tanpa kembar', () => {
  const p = paketKalimat(bank, 2, 10, benih());
  assert.deepEqual(p.map((x) => x.kalimat).sort(), ['これは私の友だちが持っている本です。', '私は学生です。'].sort());
  assert.ok(p.every((x) => x.arti && /^kl:/.test(x.kunci)));
  assert.deepEqual(paketKalimat(bank, 0, 5), []); assert.deepEqual(paketKalimat(null, 3, 5), []);
});

test('paketKalimat: kalimat yang jatuh tempo didahulukan', () => {
  const p = paketKalimat(bank, 5, 1, benih(3), ['kl:駅へ行きます。']);
  assert.equal(p[0].kalimat, '駅へ行きます。');
});

test('normalisasi: spasi, tanda baca, dan lebar huruf diabaikan', () => {
  assert.equal(normalisasi(' 私は 学生です ！'), normalisasi('私は学生です。'));
  assert.equal(normalisasi('ＡＢＣ'), 'abc');
});

test('nilaiKalimat: benar bila sama, hampir bila mirip >= 80%, selain itu salah, kosong salah', () => {
  assert.equal(nilaiKalimat('私は 学生です', '私は学生です。'), 'benar');
  assert.equal(nilaiKalimat('これは私の友だちが持っている本てす。', 'これは私の友だちが持っている本です。'), 'hampir');
  assert.equal(nilaiKalimat('学生', '私は学生です。'), 'salah');
  assert.equal(nilaiKalimat('  ', '私は学生です。'), 'salah');
});

test('bedaKalimat: tandai huruf yang berbeda di jawaban dan di contoh (LCS), kalimat sama -> tanpa tanda', () => {
  const b = bedaKalimat('私は学生てす', '私は学生です。');
  assert.deepEqual(b.jawab.filter((s) => s.x).map((s) => s.t), ['て']);
  assert.deepEqual(b.contoh.filter((s) => s.x).map((s) => s.t), ['で']);
  assert.equal(b.jawab.map((s) => s.t).join(''), '私は学生てす');
  assert.equal(b.contoh.map((s) => s.t).join(''), '私は学生です。');
  assert.ok(bedaKalimat('私は学生です。', '私は学生です。').jawab.every((s) => !s.x));
  assert.deepEqual(bedaKalimat('', 'あい').contoh.filter((s) => s.x).map((s) => s.t), ['あい']);
});

test('paketKalimat: kalimat yang ada di soal lengkapi dan bintang hanya muncul sekali', () => {
  const bank = { lengkapi: [{ d: 1, k: '駅＿行く。', p: ['まで', 'を', 'が', 'は'], t: 'x' }], bintang: [{ d: 1, pre: '駅', c: ['ま', 'で', '行', 'く'], post: '。', t: 'x' }] };
  assert.equal(paketKalimat(bank, 1, 8).length, 1);
});

test('kalimat lain yang artinya sama persis juga dinilai benar', () => {
  const b = { lengkapi: [{ d: 1, k: 'はし＿ご飯を食べます。', p: ['で', 'を', 'に', 'が'], t: 'Saya makan nasi dengan sumpit.' }], bintang: [{ d: 7, pre: 'わたしは', c: ['はし', 'で', 'ごはん', 'を食べます'], post: '。', t: 'Saya makan nasi dengan sumpit.' }] };
  const [s] = paketKalimat(b, 1, 5); assert.deepEqual(s.lain, ['わたしははしでごはんを食べます。']);
  assert.equal(nilaiKalimat('わたしははしでごはんを食べます', s.kalimat, s.lain), 'benar'); assert.equal(nilaiKalimat('わたしは水を飲みます', s.kalimat, s.lain), 'salah');
});
