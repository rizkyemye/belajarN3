import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from './terbang.mjs';
import { idGame } from './dengar.mjs';
import { polos, bacaan } from './konbini.mjs';
import { PERABOT, punyaPerabot, GRATIS } from './perabot.mjs';
import { rapikan, hadiahKota, saldo } from './karier.mjs';

const w = { tgl: '2026-12-26', kini: 1000 };
test('bandara terdekat: Bekasi ke Jakarta, Sidoarjo ke Surabaya, Ubud ke Denpasar, Kyoto ke Osaka', () => { assert.deepEqual([[-6.24, 107], [-7.45, 112.7], [-8.5, 115.26], [35, 135.76]].map((p) => T.bandaraTerdekat(...p).kode), ['CGK', 'SUB', 'DPS', 'KIX']); assert.equal(new Set(T.BANDARA.map((b) => b.kode)).size, T.BANDARA.length); });
test('lama tempuh masuk akal: Jakarta-Tokyo 7-8 jam, Tokyo-Kyoto kereta sekitar 2 jam, Tokyo-Naha pesawat', () => {
  const a = T.hitungRute('CGK', 'tokyo'), b = T.hitungRute('tokyo', 'kyoto'), c = T.hitungRute('tokyo', 'naha'); assert.ok(a.moda === 'pesawat' && a.menit >= 420 && a.menit <= 480, String(a.menit)); assert.ok(b.moda === 'kereta' && b.menit >= 105 && b.menit <= 150, String(b.menit)); assert.ok(c.moda === 'pesawat' && c.menit > 120 && c.menit < 200); assert.equal(T.hitungRute('sapporo', 'hakodate').moda, 'kereta');
  for (const x of T.KOTA) for (const y of T.KOTA) if (x !== y) { const r = T.hitungRute(x.id, y.id); assert.ok(r.menit >= 25 && r.menit <= 320, `${x.id} ${y.id} ${r.menit}`); }
});
test('perjalanan: berangkat, waktu belajar menambah jarak, tiba, dapat cap, lanjut ke kota lain', () => {
  let s = { ...T.TERBANG_AWAL, asal: 'CGK' }; assert.ok(T.pilihanTujuan(s).every((k) => k.kode)); s = T.berangkat(s, 'osaka', 5); assert.equal(s.rute.dari, 'CGK'); s = T.tambahWaktu(s, 1500, w); assert.equal(s.rute.detik, 1500); assert.equal(s.hari.detik, 1500); assert.equal(T.mendarat(s, w), s);
  s = T.tambahWaktu(s, 1e9, w); assert.ok(T.sudahTiba(s)); assert.equal(s.total, s.rute.menit * 60); assert.equal(T.tambahWaktu(s, 60, w), s); s = T.mendarat(s, w); assert.deepEqual([s.di, s.rute, s.cap], ['osaka', null, [{ id: 'osaka', tgl: w.tgl }]]); assert.ok(!T.pilihanTujuan(s).some((k) => k.id === 'osaka')); assert.equal(T.pilihanTujuan(s).length, 15); assert.equal(T.tambahWaktu(s, 60, w), s);
  s = { ...s, cap: T.KOTA.map((k) => ({ id: k.id, tgl: '' })) }; assert.equal(T.pilihanTujuan(s).length, 15); assert.equal(T.berangkat({ ...T.TERBANG_AWAL, asal: 'HND' }, 'kyoto', 1).rute.moda, 'kereta'); assert.ok(!T.pilihanTujuan({ ...T.TERBANG_AWAL, asal: 'HND' }).some((k) => k.id === 'tokyo'));
});
test('timer manual dihitung dari jam: layar mati tetap jalan, tidak lebih dari yang dipilih, boleh berhenti lebih awal', () => {
  let s = T.berangkat({ ...T.TERBANG_AWAL, asal: 'CGK' }, 'tokyo', 1); s = T.mulaiManual(s, 25, 1e6); assert.equal(T.sisaManual(s, 1e6 + 600e3), 900); assert.equal(T.selesaiManual(s, { ...w, kini: 1e6 + 600e3 }).rute.detik, 600); assert.equal(T.selesaiManual(s, { ...w, kini: 1e6 + 9e9 }).rute.detik, 1500); assert.equal(T.selesaiManual(s, { ...w, kini: 1e6 + 9e9 }).manual, null); assert.equal(T.selesaiManual(s, { ...w, kini: 5 }).rute.detik, 0);
});
test('pelacak: hanya menghitung saat aktif dan disentuh dalam 2 menit terakhir', () => {
  const p = T.buatPelacak(); let n = 0; p.sentuh(0); for (let t = 0; t <= 300e3; t += 1000) n += p.detak(t, true); assert.equal(n, 120); p.sentuh(301e3); assert.equal(p.detak(301e3, false), 0); assert.equal(p.detak(302e3, true), 1); assert.equal(p.detak(400e3, true), 0);
});
test('gabung dua perangkat: terbang terjauh menang, cap digabung, data rusak aman', () => {
  const a = { asal: 'CGK', di: 'osaka', cap: [{ id: 'osaka', tgl: '2026-12-20' }], total: 30000, waktu: 1 }, b = { asal: 'SUB', cap: [{ id: 'tokyo', tgl: '2026-12-10' }], total: 20000, waktu: 9 }, g = T.gabungTerbang(a, b); assert.deepEqual([g.asal, g.cap.map((c) => c.id)], ['CGK', ['tokyo', 'osaka']]); assert.deepEqual(g, T.gabungTerbang(b, a)); assert.deepEqual(T.gabungTerbang(g, g), g); assert.deepEqual(T.gabungTerbang(null, {}), {}); assert.deepEqual(T.rapikanTerbang({ asal: 'XXX', rute: { dari: 'CGK', ke: 'x' }, cap: [null, { id: 'zz' }], total: 'a' }), T.TERBANG_AWAL);
});
test('keterangan tempat dan lama', () => { const s = T.berangkat({ ...T.TERBANG_AWAL, asal: 'CGK' }, 'tokyo', 1), di = (t) => T.dekatMana({ ...s, rute: { ...s.rute, detik: s.rute.menit * 60 * t } }); assert.match(di(0), /lepas landas dari Jakarta/); assert.match(di(0.2), /Kalimantan/); assert.match(di(0.5), /Filipina/); assert.match(di(0.99), /mendarat di Tokyo/); assert.deepEqual([60, 3600, 7980].map(T.teksLama), ['1 menit', '1 jam', '2 jam 13 menit']); });
test('oleh-oleh: tiap kota punya satu, tidak dijual, dan masuk ke rumah lewat hadiah', () => {
  for (const k of T.KOTA) { const p = PERABOT.find((x) => x.hadiah === k.id); assert.ok(p, k.id); assert.ok(!GRATIS.includes(p.id) && !punyaPerabot([], p.id)); } const g = hadiahKota(rapikan(null), 'kyoto', 60, 5); assert.equal(saldo(g), 60); assert.ok(g.beli.includes('rm-oleh-kyoto')); assert.deepEqual(rapikan(JSON.parse(JSON.stringify(g))), g); assert.equal(hadiahKota(g, 'kyoto', 60, 6).beli.length, 1);
});
test('ucapan: bacaan lengkap dan semuanya sudah direkam', () => { const i = new Set(JSON.parse(readFileSync(new URL('../../aset/suara/indeks.json', import.meta.url), 'utf8'))), d = T.ucapanTerbang(); for (const x of d) assert.ok(!/[\u3400-\u9fff]/.test(bacaan(x.jp)), x.jp); assert.deepEqual(d.filter((x) => !i.has(`${idGame(x.v, polos(x.jp).replace(/ /g, ''))}-1.mp3`)).map((x) => x.jp), []); });

test('bola dunia: benua yang melingkari sisi belakang tidak menutupi seluruh bola', async () => {
  const { proyeksi, potongTepi } = await import('./bola-dunia.mjs'), d = JSON.parse(readFileSync(new URL('../../aset/dunia.json', import.meta.url), 'utf8')), v = (p, k) => { const h = []; for (let i = 0; i < p.length; i += 2) { const a = p[i] / k * Math.PI / 180, b = p[i + 1] / k * Math.PI / 180; h.push(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)); } return h; }, luas = (t) => Math.abs(t.reduce((n, [x, y], i) => { const [u, w] = t[(i + 1) % t.length]; return n + x * w - u * y; }, 0) / 2);
  const semua = [...d.dunia.map((p) => v(p, 10)), ...d.rinci.map((p) => v(p, 50))]; for (const [lat, lon, maks] of [[6, 120, 0.45], [36, 137, 0.6], [2, 118, 0.45]]) { const P = proyeksi({ lat, lon }, 100, 0, 0), n = semua.reduce((s, p) => { const t = potongTepi(P, p, 0, 0, 100); return s + (t.length > 2 ? luas(t) : 0); }, 0) / (Math.PI * 1e4); assert.ok(n > 0.12 && n < maks, `${lat},${lon}: ${n}`); }
});

test('waktu tempuh bisa dipendekkan: batas 15 menit dan yang sudah ditempuh, tidak lebih dari aslinya, koinnya sebanding', () => {
  let s = T.berangkat({ ...T.TERBANG_AWAL, asal: 'CGK' }, 'osaka', 1); const asli = s.rute.asli; assert.equal(T.koinTiba(s.rute), 100); s = T.aturMenit(s, asli - 190, 2); assert.equal(s.rute.menit, asli - 190); assert.ok(T.koinTiba(s.rute) < 60 && T.koinTiba(s.rute) >= 50); assert.equal(T.aturMenit(s, 9999, 3).rute.menit, asli); assert.equal(T.aturMenit(s, -5, 3).rute.menit, 15); assert.equal(T.koinTiba(T.aturMenit(s, 0, 3).rute), 10);
  s = T.tambahWaktu(s, 40 * 60, w); s = T.aturMenit(s, 20, 4); assert.equal(s.rute.menit, 40); assert.ok(T.sudahTiba(s)); assert.deepEqual(T.rapikanTerbang(JSON.parse(JSON.stringify(s))), s); const lama = T.rapikanTerbang({ asal: 'CGK', rute: { dari: 'CGK', ke: 'osaka', moda: 'pesawat', menit: 415, detik: 60 } }); assert.equal(lama.rute.asli, 415); const m = T.mulaiManual(T.berangkat(s.asal ? { ...s, rute: null } : s, 'tokyo', 1), 25, 1); assert.equal(T.aturMenit(m, 20, 2), m);
});

test('jam perjalanan: berkurang tiap detik selama sesi jalan, dan berhenti saat dijeda', () => {
  let s = T.aturMenit(T.berangkat({ ...T.TERBANG_AWAL, asal: 'CGK' }, 'osaka', 1), 60, 1); assert.equal(T.sisaJalan(s, 9e9), 3600); s = T.mulaiManual(s, 60, 1000); assert.equal(T.sisaJalan(s, 1000), 3600); assert.equal(T.sisaJalan(s, 6000), 3595); assert.equal(T.teksJam(T.sisaJalan(s, 6000)), '59:55'); assert.equal(T.teksJam(3661), '1:01:01');
  s = T.selesaiManual(s, { tgl: '2026-12-26', kini: 11000 }); assert.equal(T.sisaJalan(s, 99e6), 3590);
});
