import test from 'node:test';
import assert from 'node:assert/strict';
import { tinjau, hitungXp, LENCANA } from './pencapaian.mjs';

const kosong = { hariBeres: 0, kata: 0, runtunTerbaik: 0, kanaSelesai: 0, ujianSelesai: 0, ujianLulus: 0 };

test('hitungXp: kata 5, hari beres 50, runtun terbaik 10, simulasi lulus 100', () => {
  assert.equal(hitungXp({ ...kosong, kata: 10, hariBeres: 2, runtunTerbaik: 3, ujianLulus: 1 }), 50 + 100 + 30 + 100);
  assert.equal(hitungXp(kosong), 0);
});
test('tinjau: level naik tiap 250 XP dan menyebut sisa ke level berikutnya', () => {
  assert.deepEqual(tinjau(kosong).level, { no: 1, xpDiLevel: 0, perlu: 250 });
  const t = tinjau({ ...kosong, hariBeres: 6 });         // 300 XP
  assert.equal(t.xp, 300); assert.deepEqual(t.level, { no: 2, xpDiLevel: 50, perlu: 250 });
});
test('tinjau: lencana terbuka sesuai syarat dan id unik', () => {
  assert.equal(new Set(LENCANA.map((l) => l.id)).size, LENCANA.length);
  const awal = tinjau(kosong).lencana.filter((l) => l.didapat);
  assert.equal(awal.length, 0);
  const t = tinjau({ ...kosong, hariBeres: 7, runtunTerbaik: 7, kata: 120, ujianSelesai: 1 });
  const id = t.lencana.filter((l) => l.didapat).map((l) => l.id);
  for (const x of ['hari-1', 'hari-7', 'runtun-3', 'runtun-7', 'kata-100', 'ujian-coba']) assert.ok(id.includes(x), x);
  assert.ok(!id.includes('hari-30') && !id.includes('ujian-lulus') && !id.includes('kana'));
});
test('tinjau: lencana kana dan simulasi lulus', () => {
  const id = tinjau({ ...kosong, kanaSelesai: 10, ujianSelesai: 2, ujianLulus: 1 }).lencana.filter((l) => l.didapat).map((l) => l.id);
  assert.ok(id.includes('kana') && id.includes('ujian-lulus'));
});
