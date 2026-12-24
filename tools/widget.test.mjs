import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { jalankanWidget } from './scriptable-tiruan.mjs';
import { jaringanTiruan } from './widget-contoh.mjs';
import { kataWidget } from './bangun-ringkas.mjs';

// Ambil fungsi murni dari skrip Scriptable (tanpa API Scriptable) dan uji hitungannya.
const src = fs.readFileSync(new URL('../widget/belajarn3.js', import.meta.url), 'utf8');
const ambil = (nama) => new RegExp(`function ${nama}\\([\\s\\S]*?\\n}\\n`).exec(src)[0];
const { hariKe, langkahWajibTotal, ringkasPeta, susunPeta, statusNode } = new Function(
  `${ambil('hariKe')}${ambil('langkahWajibTotal')}${ambil('ringkasPeta')}${ambil('susunPeta')}${ambil('statusNode')}return { hariKe, langkahWajibTotal, ringkasPeta, susunPeta, statusNode };`)();
const ring = { jumlahHari: 80, bunpou: [1, 2, 3, 4, 5], dokkai: [1, 2, 3, 4, 5, 6] };

test('hariKe: tanggal mulai = hari 1, hari baru mulai pukul 05.00', () => {
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 20, 12, 0)), 1);
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 21, 4, 59)), 1);
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 21, 5, 0)), 2);
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 1, 12, 0)), 1);      // sebelum mulai: minimal 1
});
test('langkahWajibTotal: tes mulai hari 3, bunpou dan dokkai bila ada, fase ulang = 1', () => {
  assert.equal(langkahWajibTotal(1, ring), 2);        // hari pertama ringan: sesi pagi + kuis
  assert.equal(langkahWajibTotal(2, ring), 8);        // 3 sesi + bunpou + soal bunpou + dokkai + choukai + kuis
  assert.equal(langkahWajibTotal(3, ring), 9);        // + tes
  assert.equal(langkahWajibTotal(10, ring), 7);       // tanpa dokkai dan bunpou: tes + 3 sesi + soal bunpou + choukai + kuis
  assert.equal(langkahWajibTotal(81, ring), 1);
});
test('ringkasPeta: hari ini, langkah selesai, hari beres, kata salah', () => {
  const baris = [
    { kunci: 'mulai', nilai: '2026-12-20' },
    { kunci: 'hari:1', nilai: ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'] },
    { kunci: 'hari:2', nilai: ['sesi1', 'sesi2'] },
    { kunci: 'salah', nilai: ['猫', '犬'] },
  ];
  const p = ringkasPeta(baris, ring, new Date(2026, 11, 21, 12, 0));
  assert.deepEqual(p, { hari: 2, jumlahHari: 80, selesai: 2, total: 8, beres: 1, beresHari: [1], salah: 2 });
});
test('ringkasPeta: jadwal yang digeser ikut dihitung, minimal Hari 1', () => {
  const p = (libur) => ringkasPeta([{ kunci: 'mulai', nilai: '2026-12-01' }, { kunci: 'libur', nilai: libur }], ring, new Date(2026, 11, 20, 12, 0)).hari;
  assert.deepEqual([p(0), p(3), p(99), p('x')], [20, 17, 1, 20]);
});
test('ringkasPeta: Hari 1 beres dengan sesi pagi + kuis; tambahan saja tidak dihitung', () => {
  const p = (l) => ringkasPeta([{ kunci: 'mulai', nilai: '2026-12-20' }, { kunci: 'hari:1', nilai: l }], ring, new Date(2026, 11, 20, 12, 0));
  assert.equal(p(['sesi1', 'kuis']).beres, 1); assert.equal(p(['sesi1', 'sesi2', 'sesi3']).beres, 0); assert.equal(p(['sesi1', 'sesi2']).selesai, 1);
});
test('ringkasPeta: belum mulai Peta = null', () => {
  assert.equal(ringkasPeta([], ring, new Date()), null);
});

test('statusNode: selesai, hari-ini, tertinggal, terkunci, ulang', () => {
  const p = { hari: 5, jumlahHari: 80, beresHari: [1, 2, 3, 5] };
  assert.equal(statusNode(2, p), 'selesai');
  assert.equal(statusNode(4, p), 'tertinggal');
  assert.equal(statusNode(5, p), 'selesai');          // beres menang atas hari-ini, sama seperti di app
  assert.equal(statusNode(6, p), 'terkunci');
  assert.equal(statusNode(5, { hari: 5, jumlahHari: 80, beresHari: [] }), 'hari-ini');
  assert.equal(statusNode(81, { hari: 5, jumlahHari: 80, beresHari: [] }), 'ulang');
});
test('susunPeta: jendela node mengikuti hari ini dan tetap di dalam 1..jumlahHari', () => {
  const hari = (k, h, n = 80) => susunPeta(k, h, n, 338, 158).map((x) => x.hari);
  assert.deepEqual(hari('medium', 12), [11, 12, 13, 14, 15, 16]);
  assert.deepEqual(hari('medium', 1), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(hari('medium', 80), [75, 76, 77, 78, 79, 80]);
  assert.deepEqual(hari('medium', 95), [75, 76, 77, 78, 79, 80]);      // fase ulang: hari ini di luar jendela
  assert.equal(hari('small', 12).length, 4);
  assert.equal(hari('large', 12).length, 6);
  assert.deepEqual(hari('medium', 3, 4), [1, 2, 3, 4]);              // level sangat pendek
});
test('susunPeta: semua titik di dalam kanvas', () => {
  for (const [k, W, H] of [['small', 158, 158], ['medium', 338, 158], ['large', 338, 354]]) {
    for (const t of susunPeta(k, 12, 80, W, H)) {
      assert.ok(t.x - t.r >= 0 && t.x + t.r <= W, `${k} x ${t.hari}`);
      assert.ok(t.y - t.r >= 0 && t.y + t.r <= H, `${k} y ${t.hari}`);
    }
  }
});

test('susunPeta: node tidak saling menutupi', () => {
  for (const [k, W, H] of [['small', 158, 158], ['medium', 338, 158], ['large', 338, 354]]) { const t = susunPeta(k, 12, 80, W, H); for (let i = 1; i < t.length; i++) assert.ok(Math.hypot(t[i].x - t[i - 1].x, t[i].y - t[i - 1].y) >= t[i].r * 1.9, `${k} ${t[i].hari}`); }
});

// --- widget utuh di Scriptable tiruan (nama API yang tidak ada di Scriptable langsung galat)
const berkas = new URL('../widget/belajarn3.js', import.meta.url), jam = (h, d = 24) => new Date(2026, 11, d, h, 10), GAYA = ['peta', 'kartu', 'tiket', 'pohon', 'cap'];
const teksGambar = (w) => w.backgroundImage.op.filter((o) => o[0] === 'drawTextInRect').map((o) => o[1]);
const { bacaParameter, pilihGaya, runtunDari, waktuHari, kawasan, kataSekarang } = new Function(`${['bacaParameter', 'pilihGaya', 'runtunDari', 'waktuHari', 'kataSekarang'].map(ambil).join('')}${/function kawasan.*\n/.exec(src)[0]}return { bacaParameter, pilihGaya, runtunDari, waktuHari, kawasan, kataSekarang };`.replace(ambil('waktuHari'), /function waktuHari.*\n/.exec(src)[0]))();

test('parameter: level dan gaya bebas urutan, yang tidak dikenal diabaikan', () => {
  const b = (s) => Object.values(bacaParameter(s, GAYA)).join(); assert.deepEqual(['', 'N5', 'pohon n4', 'xx', null, 'Cap,N3', 'campur N4'].map(b), ['N3,tiket', 'N5,tiket', 'N4,pohon', 'N3,tiket', 'N3,tiket', 'N3,cap', 'N4,campur']);
});
test('campur: lima jam berturut-turut = lima gaya; gaya terkunci tidak berubah', () => {
  assert.equal(new Set([8, 9, 10, 11, 12].map((h) => pilihGaya('campur', jam(h), GAYA))).size, 5); assert.equal(pilihGaya('cap', jam(3), GAYA), 'cap');
});
test('runtun, waktu, kawasan, dan kata', () => {
  assert.deepEqual([runtunDari([1, 2, 3], 4), runtunDari([1, 2, 3, 4], 4), runtunDari([1, 2], 4), runtunDari([], 1)], [3, 4, 0, 0]);
  assert.deepEqual([4, 5, 10, 15, 18].map(waktuHari), ['malam', 'pagi', 'siang', 'sore', 'malam']); assert.deepEqual([1, 30, 80].map((h) => kawasan(h, 80)), ['bukit', 'gunung', 'angkasa']);
  const k = { 1: [['a', '', 'x']], 2: [['b', '', 'y'], ['c', '', 'z']] }; assert.equal(kataSekarang(k, 1, 2, jam(8)).tulis, 'a'); assert.ok(kataSekarang(k, 9, 2, jam(8))); assert.equal(kataSekarang(null, 1, 2, jam(8)), null);
  assert.notEqual(kataSekarang(k, 2, 2, jam(8)).tulis, kataSekarang(k, 2, 2, new Date(jam(8).getTime() + 1800000)).tulis);
});
test('semua gaya, ukuran, tingkat, dan keadaan tergambar tanpa galat', async () => {
  for (const lv of ['N3', 'N4', 'N5']) for (const o of [{ hari: 1, beres: 0, langkah: 0 }, { hari: 6, beres: 5 }, { hari: 25, beres: 20, libur: 3 }, { hari: 33, beres: 33 }, { hari: 95, beres: 80, langkah: 0 }]) for (const g of GAYA) for (const k of ['small', 'medium', 'large']) {
    const kini = jam([3, 7, 12, 16, 20][o.hari % 5]), { widget } = await jalankanWidget(berkas, { keluarga: k, parameter: `${lv} ${g}`, kini, akun: ['tes', 'x'], jaringan: jaringanTiruan(o, kini) });
    const t = teksGambar(widget); assert.ok(t.length && t.every((x) => x && !/undefined|NaN|null/.test(x)), `${lv} ${g} ${k} ${o.hari}: ${t}`); assert.match(widget.url, new RegExp('lv=' + lv));
  }
});
test('angka di widget mengikuti progres: hari, langkah, runtun, bunga', async () => {
  const kini = jam(12), buat = async (g) => teksGambar((await jalankanWidget(berkas, { parameter: g, kini, akun: ['tes', 'x'], jaringan: jaringanTiruan({ hari: 6, beres: 5, langkah: 3 }, kini) })).widget).join('|');
  const t = await buat('tiket'); assert.match(t, /Hari 6/); assert.match(t, /3\/9/); assert.match(t, /5 hari/); assert.match(t, /\|192\|/); assert.match(await buat('pohon'), /^5\|bunga mekar/m); assert.match(await buat('peta'), /🔥 5/);
});
test('offline memakai simpanan; tanpa akun atau tanpa simpanan tetap tampil', async () => {
  const kini = jam(12), a = await jalankanWidget(berkas, { parameter: 'tiket', kini, akun: ['tes', 'x'], jaringan: jaringanTiruan({ hari: 6, beres: 5 }, kini) });
  const b = await jalankanWidget(berkas, { parameter: 'tiket', kini: jam(12, 25), akun: ['tes', 'x'], simpanan: a.simpanan }); assert.match(teksGambar(b.widget).join('|'), /Hari 7/, 'hari tetap maju saat offline');
  for (const g of GAYA) for (const akun of [null, ['tes', 'x']]) assert.ok(teksGambar((await jalankanWidget(berkas, { parameter: g, kini, akun })).widget).length);
  assert.ok(!JSON.stringify(a.simpanan).includes('srs'), 'hanya progres hari yang disimpan');
});
test('layar kunci: bulat, persegi, dan satu baris', async () => {
  const kini = jam(12), o = { kini, akun: ['tes', 'x'], jaringan: jaringanTiruan({ hari: 6, beres: 5 }, kini) };
  assert.ok((await jalankanWidget(berkas, { ...o, keluarga: 'accessoryCircular' })).widget.backgroundImage.opaque === false);
  assert.equal((await jalankanWidget(berkas, { ...o, keluarga: 'accessoryRectangular' })).widget.teks.length, 3); assert.match((await jalankanWidget(berkas, { ...o, keluarga: 'accessoryInline' })).widget.teks[0].text, /Hari 6 · JLPT 192/);
});
test('menu: lihat gaya, masuk, hapus akun, dan perbarui skrip', async () => {
  const kini = jam(12), jaringan = jaringanTiruan({}, kini), f = '/local/BelajarN3.js';
  await jalankanWidget(berkas, { menu: [0, 2, 1], kini, jaringan });
  const m = await jalankanWidget(berkas, { menu: [1, ['tes', 'rahasia']], kini, jaringan }); assert.equal(m.kunci.belajarn3_user, 'tes'); assert.ok(!JSON.stringify(m.simpanan).includes('rahasia'), 'sandi hanya di Keychain');
  const h = await jalankanWidget(berkas, { menu: [2], kini, akun: ['tes', 'x'], jaringan, simpanan: m.simpanan }); assert.deepEqual([Object.keys(h.kunci), Object.keys(h.simpanan).filter((x) => /progres/.test(x))], [[], []]);
  const p = await jalankanWidget(berkas, { menu: [3], kini, jaringan, simpanan: { [f]: 'lama' } }); assert.equal(p.simpanan[f], src);
  const g = await jalankanWidget(berkas, { menu: [3], kini, jaringan: () => '<html>', simpanan: { [f]: 'lama' } }); assert.equal(g.simpanan[f], 'lama', 'isi yang tidak dikenal tidak dipasang');
});
test('widget-kata sinkron dengan data (jalankan: node tools/bangun-ringkas.mjs)', () => {
  for (const lv of ['n3', 'n4', 'n5']) assert.deepEqual(JSON.parse(fs.readFileSync(new URL(`../aset/v2/widget-kata-${lv}.json`, import.meta.url), 'utf8')), kataWidget(lv));
});
