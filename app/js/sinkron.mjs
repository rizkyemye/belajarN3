// Sinkron progres Peta ke akun (tabel progres_v2). Lokal didahulukan: gagal jaringan = tetap jalan,
// perubahan dikirim pada kesempatan berikutnya. Keadaan = { mulai, hari:{n:[langkah]}, salah:[], cek:[] }.

import { gabungStat } from './statistik.mjs';
import { rapikanUjian } from './riwayat.mjs';
import { gabungRekap } from './rekap.mjs';
import { gabungKamus } from './kamus.mjs';
import { gabungGame } from './karier.mjs';
import { gabungTerbang } from './terbang.mjs';
const gabungDaftar = (a, b) => [...new Set([...(a || []), ...(b || [])])];

const gabungUjian = (a, b) => {
  const peta = new Map();
  for (const u of [...(a || []), ...(b || [])]) {
    const r = rapikanUjian(u);
    if (r && (r.b || !peta.has(r.tgl))) peta.set(r.tgl, r);   // catatan yang punya nilai per bagian menang
  }
  return [...peta.values()].sort((x, y) => x.tgl - y.tgl).slice(-50);
};

const gabungSrs = (a, b) => {
  const hasil = {};
  for (const sumber of [a || {}, b || {}]) for (const [k, e] of Object.entries(sumber)) {
    if (!e || !Number.isInteger(e.kotak) || !Number.isInteger(e.jatuh)) continue;
    if (!hasil[k] || e.jatuh > hasil[k].jatuh) hasil[k] = { kotak: e.kotak, jatuh: e.jatuh };
  }
  return Object.fromEntries(Object.keys(hasil).sort().map((k) => [k, hasil[k]]));
};

/** Gabungkan keadaan lokal dan server. Langkah selesai tidak pernah hilang; tanggal mulai = yang paling awal. */
export function gabung(lokal, jauh) {
  const hari = {};
  for (const n of new Set([...Object.keys(lokal.hari || {}), ...Object.keys(jauh.hari || {})])) {
    const g = gabungDaftar(lokal.hari[n], jauh.hari[n]);
    if (g.length) hari[n] = g;
  }
  const mulai = [lokal.mulai, jauh.mulai].filter(Boolean).sort()[0] || null;
  const hasil = { mulai, hari, salah: gabungDaftar(lokal.salah, jauh.salah), cek: gabungDaftar(lokal.cek, jauh.cek) };
  const kana = {};                                   // kursus Kana (N5): pelajaran -> langkah; hanya ada bila terisi
  for (const n of new Set([...Object.keys(lokal.kana || {}), ...Object.keys(jauh.kana || {})])) {
    const g = gabungDaftar((lokal.kana || {})[n], (jauh.kana || {})[n]);
    if (g.length) kana[n] = g;
  }
  if (Object.keys(kana).length) hasil.kana = kana;
  const ujian = gabungUjian(lokal.ujian, jauh.ujian);  // riwayat simulasi ujian; hanya ada bila terisi
  if (ujian.length) hasil.ujian = ujian;
  const srs = gabungSrs(lokal.srs, jauh.srs);        // jadwal ulang berjarak kata salah; hanya ada bila terisi
  if (Object.keys(srs).length) hasil.srs = srs;
  const kanjiTulis = [...new Set([...(lokal.kanjiTulis || []), ...(jauh.kanjiTulis || [])])].sort((x, y) => x - y);   // hari kanji yang sudah ditulis semua
  if (kanjiTulis.length) hasil.kanjiTulis = kanjiTulis;
  const stat = gabungStat(lokal.stat, jauh.stat);      // akurasi per kemampuan; hanya ada bila terisi
  if (Object.keys(stat).length) hasil.stat = stat;
  const rekap = gabungRekap(lokal.rekap, jauh.rekap);  // rekap mingguan; hanya ada bila terisi
  if (Object.keys(rekap).length) hasil.rekap = rekap;
  const kamus = gabungKamus(lokal.kamus, jauh.kamus);  // kata yang disimpan sendiri; hanya ada bila terisi
  if (Object.keys(kamus).length) hasil.kamus = kamus;
  const game = gabungGame(lokal.game, jauh.game);      // karier di game kerja; hanya ada bila pernah main
  if (Object.keys(game).length) hasil.game = game;
  const terbang = gabungTerbang(lokal.terbang, jauh.terbang);   // penerbangan dan paspor; hanya ada bila sudah memilih bandara
  if (Object.keys(terbang).length) hasil.terbang = terbang;
  const libur = Math.max(Number.isInteger(lokal.libur) ? lokal.libur : 0, Number.isInteger(jauh.libur) ? jauh.libur : 0);   // hari yang digeser (istirahat); angka terbesar menang
  if (libur > 0) hasil.libur = libur;
  const beda = (a, b) => JSON.stringify(norm(a)) !== JSON.stringify(norm(b));
  return { hasil, berubahLokal: beda(hasil, lokal), perluDorong: beda(hasil, jauh) };
}

const norm = (s) => ({
  mulai: s.mulai || null,
  hari: Object.fromEntries(Object.keys(s.hari || {}).sort().map((n) => [n, [...s.hari[n]].sort()])),
  salah: [...(s.salah || [])].sort(),
  cek: [...(s.cek || [])].sort(),
  kana: Object.fromEntries(Object.keys(s.kana || {}).sort().map((n) => [n, [...s.kana[n]].sort()])),
  ujian: gabungUjian(s.ujian, []),
  game: s.game ? gabungGame(s.game, null) : {},
  terbang: s.terbang ? gabungTerbang(s.terbang, null) : {},
  srs: gabungSrs(s.srs, {}),
  kanjiTulis: [...new Set(s.kanjiTulis || [])].sort((x, y) => x - y),
  stat: gabungStat(s.stat, {}),
  rekap: gabungRekap(s.rekap, {}),
  kamus: gabungKamus(s.kamus, {}),
  libur: Number.isInteger(s.libur) && s.libur > 0 ? s.libur : 0,
});

/** Keadaan -> baris tabel (tanpa user_id/level). Hari tanpa langkah dan daftar kosong tidak dikirim. */
export function keBaris(s) {
  const baris = [];
  if (s.mulai) baris.push({ kunci: 'mulai', nilai: s.mulai });
  for (const n of Object.keys(s.hari || {})) if (Array.isArray(s.hari[n]) && s.hari[n].length) baris.push({ kunci: 'hari:' + n, nilai: s.hari[n] });
  if ((s.salah || []).length) baris.push({ kunci: 'salah', nilai: s.salah });
  if ((s.cek || []).length) baris.push({ kunci: 'cek', nilai: s.cek });
  for (const n of Object.keys(s.kana || {})) if (Array.isArray(s.kana[n]) && s.kana[n].length) baris.push({ kunci: 'kana:' + n, nilai: s.kana[n] });
  if ((s.ujian || []).length) baris.push({ kunci: 'ujian', nilai: s.ujian });
  if (Object.keys(gabungSrs(s.srs, {})).length) baris.push({ kunci: 'srs', nilai: gabungSrs(s.srs, {}) });
  if ((s.kanjiTulis || []).length) baris.push({ kunci: 'kanji', nilai: s.kanjiTulis });
  if (Number.isInteger(s.libur) && s.libur > 0) baris.push({ kunci: 'libur', nilai: s.libur });
  if (Object.keys(gabungStat(s.stat, {})).length) baris.push({ kunci: 'stat', nilai: gabungStat(s.stat, {}) });
  if (Object.keys(gabungRekap(s.rekap, {})).length) baris.push({ kunci: 'rekap', nilai: gabungRekap(s.rekap, {}) });
  if (Object.keys(gabungKamus(s.kamus, {})).length) baris.push({ kunci: 'kamus', nilai: gabungKamus(s.kamus, {}) });
  if (s.game && Object.keys(gabungGame(s.game, null)).length) baris.push({ kunci: 'game', nilai: gabungGame(s.game, null) });
  if (s.terbang && Object.keys(gabungTerbang(s.terbang, null)).length) baris.push({ kunci: 'terbang', nilai: gabungTerbang(s.terbang, null) });
  return baris;
}

export function dariBaris(baris) {
  const s = { mulai: null, hari: {}, salah: [], cek: [] };
  for (const { kunci, nilai } of baris || []) {
    if (kunci === 'mulai' && typeof nilai === 'string') s.mulai = nilai;
    else if (kunci === 'salah' && Array.isArray(nilai)) s.salah = nilai;
    else if (kunci === 'cek' && Array.isArray(nilai)) s.cek = nilai;
    else if (kunci === 'ujian' && Array.isArray(nilai)) s.ujian = nilai;
    else if (kunci === 'kanji' && Array.isArray(nilai)) s.kanjiTulis = nilai;
    else if (kunci === 'libur' && Number.isInteger(nilai)) s.libur = nilai;
    else if (kunci === 'stat' && nilai && typeof nilai === 'object' && !Array.isArray(nilai)) s.stat = nilai;
    else if (kunci === 'kamus' && nilai && typeof nilai === 'object' && !Array.isArray(nilai)) s.kamus = nilai;
    else if (kunci === 'game' && nilai && typeof nilai === 'object' && !Array.isArray(nilai)) s.game = nilai;
    else if (kunci === 'terbang' && nilai && typeof nilai === 'object' && !Array.isArray(nilai)) s.terbang = nilai;
    else if (kunci === 'rekap' && nilai && typeof nilai === 'object' && !Array.isArray(nilai)) s.rekap = nilai;
    else if (kunci === 'srs' && nilai && typeof nilai === 'object' && !Array.isArray(nilai)) s.srs = nilai;
    else if (/^hari:\d+$/.test(kunci) && Array.isArray(nilai)) s.hari[kunci.slice(5)] = nilai;
    else if (/^kana:\d+$/.test(kunci) && Array.isArray(nilai)) (s.kana ||= {})[kunci.slice(5)] = nilai;
  }
  return s;
}

export function bukaSinkron({ klien, userId, level, baca, tulis }) {
  let terkirim = new Map();     // kunci -> JSON nilai yang sudah ada di server
  const kirim = async () => {
    const ubah = keBaris(baca()).filter((b) => terkirim.get(b.kunci) !== JSON.stringify(b.nilai));
    if (!ubah.length) return;
    const { error } = await klien.from('progres_v2').upsert(ubah.map((b) => ({ user_id: userId, level, ...b })), { onConflict: 'user_id,level,kunci' });
    if (error) throw new Error(error.message || 'gagal menyimpan');
    for (const b of ubah) terkirim.set(b.kunci, JSON.stringify(b.nilai));
  };
  return {
    /** Ambil dari server, gabungkan ke lokal, dorong sisanya. Mengembalikan { berubah } = lokal diubah. */
    async tarik() {
      const { data, error } = await klien.from('progres_v2').select('kunci,nilai').eq('user_id', userId).eq('level', level);
      if (error) throw new Error(error.message || 'gagal membaca');
      terkirim = new Map((data || []).map((b) => [b.kunci, JSON.stringify(b.nilai)]));
      const { hasil, berubahLokal } = gabung(baca(), dariBaris(data));
      if (berubahLokal) tulis(hasil);
      await kirim();
      return { berubah: berubahLokal };
    },
    dorong: kirim,
  };
}
