import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { EventEmitter } from 'node:events';
import { buatKlien, ambilCadangan, rencanaPulih, periksaKunci, tanyaRahasia, TABEL } from './cadangan.mjs';

// Server REST tiruan: membaca per halaman, menulis dengan ignore/merge, menolak kunci salah.
async function server(isi) {
  const s = createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), t = u.pathname.split('/').pop(), tutup = (k, b) => { r.writeHead(k, { 'content-type': 'application/json' }); r.end(JSON.stringify(b)); };
    if (q.headers.apikey !== 'sb_secret_x') return tutup(401, { m: 'kunci' });
    if (!isi[t]) return tutup(404, { m: 'tidak ada' });
    if (q.method === 'GET') { const o = Number(u.searchParams.get('offset')), n = Number(u.searchParams.get('limit')); assert.ok(u.searchParams.get('order')); return tutup(200, isi[t].slice(o, o + n)); }
    let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => {
      const kunci = u.searchParams.get('on_conflict').split(','), id = (x) => kunci.map((k) => x[k]).join('|');
      for (const x of JSON.parse(b)) { const i = isi[t].findIndex((y) => id(y) === id(x)); if (i < 0) isi[t].push(x); else if (/merge/.test(q.headers.prefer)) isi[t][i] = x; }
      r.writeHead(201); r.end();
    });
  });
  await new Promise((r) => s.listen(0, r));
  return { url: `http://localhost:${s.address().port}`, tutup: () => s.close() };
}
const baris = (user_id, kunci, nilai) => ({ user_id, level: 'N3', kunci, nilai });
const awal = () => ({ profiles: [{ id: 'a', username: 'Ani', kode_hash: 'RAHASIA' }, { id: 'b', username: 'budi' }], progres_v2: [...Array.from({ length: 1500 }, (_, i) => baris('a', 'hari:' + i, ['kuis'])), baris('b', 'mulai', '2026-12-01')], laporan_soal: [{ id: 1, user_id: 'a' }] });

test('simpan: semua halaman terbaca, tabel lama yang tidak ada dilewati, kunci salah dan akun kosong ditolak', async () => {
  const s = await server(awal());
  const { cadangan, dilewati } = await ambilCadangan(buatKlien({ url: s.url, kunci: 'sb_secret_x' }));
  assert.equal(cadangan.tabel.progres_v2.length, 1501); assert.equal(cadangan.versi, 1); assert.ok(!JSON.stringify(cadangan).includes('RAHASIA')); assert.equal(dilewati.length, TABEL.length - 3);
  await assert.rejects(ambilCadangan(buatKlien({ url: s.url, kunci: 'lain' })), /profiles: 401/); s.tutup();
  const k = await server({ profiles: [], progres_v2: [] }); await assert.rejects(ambilCadangan(buatKlien({ url: k.url, kunci: 'sb_secret_x' })), /secret key/); k.tutup();
});
test('pulihkan: hanya mengisi yang hilang; progres yang lebih baru tidak disentuh kecuali --timpa', async () => {
  const isi = awal(), s = await server(isi), k = buatKlien({ url: s.url, kunci: 'sb_secret_x' }), { cadangan } = await ambilCadangan(k);
  isi.progres_v2 = isi.progres_v2.filter((b) => b.kunci !== 'hari:3' && b.user_id === 'a'); isi.progres_v2[0] = baris('a', 'hari:0', ['kuis', 'baru']);
  const r = rencanaPulih(cadangan, isi); assert.deepEqual(r.tabel.progres_v2.map((b) => b.kunci).sort(), ['hari:3', 'mulai']);
  assert.deepEqual(rencanaPulih(cadangan, isi, { user: 'BUDI' }).tabel.progres_v2.map((b) => b.user_id), ['b']);
  await k.tulis('progres_v2', 'user_id,level,kunci', r.tabel.progres_v2, false);
  assert.equal(isi.progres_v2.length, 1501); assert.deepEqual(isi.progres_v2[0].nilai, ['kuis', 'baru']); assert.deepEqual(rencanaPulih(cadangan, isi).tabel, {});
  assert.equal(rencanaPulih(cadangan, isi, { user: 'ani', timpa: true }).tabel.progres_v2.length, 1500); s.tutup();
});
test('pulihkan: akun yang sudah dihapus dilewati, dan bisa dipindah ke akun baru', async () => {
  const c = { versi: 1, dibuat: 'x', tabel: awal() }, kini = { profiles: [{ id: 'a', username: 'Ani' }, { id: 'z', username: 'budi2' }], progres_v2: awal().progres_v2.filter((b) => b.user_id === 'a') };
  assert.deepEqual(rencanaPulih(c, kini), { tabel: {}, tanpaAkun: ['budi'] });
  assert.deepEqual(rencanaPulih(c, kini, { dari: 'budi', ke: 'budi2' }).tabel, { progres_v2: [baris('z', 'mulai', '2026-12-01')] });
  assert.throws(() => rencanaPulih(c, kini, { dari: 'budi' }), /bersama/); assert.throws(() => rencanaPulih(c, kini, { user: 'x' }), /tidak ada/); assert.throws(() => rencanaPulih({ a: 1 }, kini), /bukan cadangan/);
});

test('secret key: jenis yang salah ditolak tanpa menampilkan isinya', () => {
  assert.equal(periksaKunci('sb_secret_' + 'x'.repeat(30)), null); assert.equal(periksaKunci('eyJ' + 'x'.repeat(40)), null);
  for (const k of ['', 'simpan', 'sb_publishable_abc', 'sb_secret_ x']) { const p = periksaKunci(k); assert.ok(p); if (k) assert.ok(!p.includes(k)); }
});
test('tanyaRahasia: yang ditempel tidak pernah tampil; Ctrl+C membatalkan; bukan terminal ditolak', async () => {
  const masuk = () => Object.assign(new EventEmitter(), { isTTY: true, mentah: [], setRawMode(x) { this.mentah.push(x); }, setEncoding() {}, resume() {}, pause() {} });
  let layar = ''; const keluar = { write: (t) => { layar += t; } }, a = masuk(), p = tanyaRahasia('Key: ', a, keluar);
  a.emit('data', '\x1b[200~sb_secret_RAHASIAx\x1b[201~'); a.emit('data', '\x7f'); a.emit('data', '\r\n');
  assert.equal(await p, 'sb_secret_RAHASIA'); assert.equal(layar, 'Key: \n'); assert.deepEqual(a.mentah, [true, false]);
  const b = masuk(), q = tanyaRahasia('', b, keluar); b.emit('data', '\x03'); await assert.rejects(q, /Dibatalkan/);
  await assert.rejects(tanyaRahasia('', { isTTY: false }, keluar), /PowerShell/);
});
