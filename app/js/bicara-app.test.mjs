import test from 'node:test';
import assert from 'node:assert/strict';
import { nilaiBicara, siapkanKartu, kartuHari, kartuSalah } from './bicara-app.mjs';

test('nilaiBicara: lolos percobaan 1 = benar; lolos percobaan 2 = benar; gagal pertama = belum dinilai; gagal dua kali = salah', () => {
  assert.deepEqual(nilaiBicara(1, true), { benar: true, cepat: true });
  assert.deepEqual(nilaiBicara(2, true), { benar: true, cepat: false });
  assert.equal(nilaiBicara(1, false), null);
  assert.deepEqual(nilaiBicara(2, false), { benar: false, cepat: false });
});

const entri = (front, day, jp, id) => ({ front, day, jenis: 'kotoba', kata_kanji: front, kata_kana: front, back: `arti\n\n【Contoh Kalimat】\n${jp}\n(${id})`, furi: jp });
test('siapkanKartu membuang entri tanpa contoh yang bisa dinilai dan memakai kartuBicara', () => {
  const kartu = siapkanKartu([entri('学校', 1, '学校に行く。', 'Pergi ke sekolah.'), { front: 'x', jenis: 'kotoba', back: 'tanpa contoh', day: 1 }]);
  assert.equal(kartu.length, 1); assert.equal(kartu[0].kata, '学校');
});
test('kartuHari menyaring per hari dan kartuSalah menurut daftar kata salah', () => {
  const k = [{ kata: 'a', day: 1 }, { kata: 'b', day: 2 }, { kata: 'c', day: 2 }];
  assert.deepEqual(kartuHari(k, 2).map((x) => x.kata), ['b', 'c']);
  assert.deepEqual(kartuSalah(k, ['c', 'z']).map((x) => x.kata), ['c']);
});
