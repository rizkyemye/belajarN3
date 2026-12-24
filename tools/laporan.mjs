// Laporan "orang berhenti di mana" dari Supabase. Hanya membaca, dan hanya mencetak jumlah: tanpa username, tanpa id.
//   node tools/laporan.mjs            (menanyakan secret key, tidak tampil di layar; lihat docs/cadangan.md)
//   node tools/laporan.mjs --dari 2026-12-24     hanya akun yang dibuat sejak tanggal itu
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buatKlien, periksaKunci, tanyaRahasia } from './cadangan.mjs';
import { langkahWajib, urutHari1, WAJIB_HARI_1 } from '../app/js/progres.mjs';

const NAMA = { tes: 'Tes kemarin', sesi1: 'Sesi pagi', sesi2: 'Sesi siang', sesi3: 'Sesi malam', bunpou: 'Bunpou', 'bunpou-soal': 'Soal bunpou', dokkai: 'Dokkai', choukai: 'Choukai', kuis: 'Kuis harian', ulang: 'Ulang cerdas' };
const HARI = 86400000;

function langkahHari(h, ring) {
  if (h > ring.jumlahHari) return ['ulang'];
  const l = langkahWajib(h, { adaBunpou: ring.bunpou.includes(h), adaDokkai: ring.dokkai.includes(h), adaBunpouSoal: true, adaChoukai: true });
  return h === 1 ? urutHari1(l) : l;
}

/** Semua hitungan, tanpa data yang mengenali orang. `ringkas` = isi ringkas.json. Murni. */
export function hitungLaporan({ profiles, progres }, ringkas, kini, dari = null) {
  const akun = profiles.filter((p) => !dari || String(p.created_at) >= dari), id = new Set(akun.map((p) => p.id)), per = new Map();
  for (const b of progres) {
    if (!id.has(b.user_id) || !ringkas[b.level]) continue;
    const k = b.user_id + b.level;
    if (!per.has(k)) per.set(k, { user: b.user_id, level: b.level, kv: {}, akhir: 0 });
    const e = per.get(k); e.kv[b.kunci] = b.nilai; e.akhir = Math.max(e.akhir, Date.parse(b.diubah) || 0);
  }
  const orang = new Map(), berhenti = {}, tingkat = {};
  for (const e of per.values()) {
    const ring = ringkas[e.level], hari = Object.keys(e.kv).filter((k) => /^hari:\d+$/.test(k) && Array.isArray(e.kv[k]) && e.kv[k].length).map((k) => Number(k.slice(5))), sudah = (h) => (Array.isArray(e.kv['hari:' + h]) ? e.kv['hari:' + h] : []);
    let beres = 0;
    for (const h of hari) if ((h === 1 ? WAJIB_HARI_1 : langkahHari(h, ring)).every((l) => sudah(h).includes(l))) beres++;
    const kana = Object.keys(e.kv).some((k) => /^kana:/.test(k)), jauh = hari.length ? Math.max(...hari) : 0;
    const t = (tingkat[e.level] ||= { mulai: 0, belajar: 0 }); t.mulai++; if (jauh || kana) t.belajar++;
    if (jauh) {                                                   // langkah pertama yang belum selesai di hari terjauhnya
      const kurang = (jauh === 1 ? WAJIB_HARI_1 : langkahHari(jauh, ring)).find((l) => !sudah(jauh).includes(l)), kunci = kurang ? `Hari ${jauh}, sebelum ${NAMA[kurang]}` : `Setelah Hari ${jauh} beres`;
      if (kini - e.akhir > 2 * HARI) berhenti[kunci] = (berhenti[kunci] || 0) + 1;
    }
    const o = orang.get(e.user) || { beres: 0, belajar: false, akhir: 0, sibuk: false, kamus: false };
    orang.set(e.user, { beres: Math.max(o.beres, beres), belajar: o.belajar || !!jauh || kana, akhir: Math.max(o.akhir, jauh || kana ? e.akhir : 0), sibuk: o.sibuk || Object.values(e.kv.rekap || {}).some((m) => m && Array.isArray(m.p) && m.p.length), kamus: o.kamus || !!e.kv.kamus });
  }
  const semua = [...orang.values()], n = (f) => semua.filter(f).length;
  return {
    corong: [['Punya akun', akun.length], ['Membuka aplikasi baru', semua.length], ['Mulai belajar (minimal 1 langkah)', n((o) => o.belajar)], ['Beres 1 hari', n((o) => o.beres >= 1)], ['Beres 3 hari', n((o) => o.beres >= 3)], ['Beres 7 hari', n((o) => o.beres >= 7)]],
    aktif: { 'hari ini atau kemarin': n((o) => o.akhir && kini - o.akhir <= 2 * HARI), '7 hari terakhir': n((o) => o.akhir && kini - o.akhir <= 7 * HARI) },
    tingkat, berhenti: Object.entries(berhenti).sort((a, b) => b[1] - a[1]), fitur: { 'mode sibuk': n((o) => o.sibuk), Kamusku: n((o) => o.kamus) },
  };
}

export function cetak(l) {
  const atas = l.corong[0][1] || 1, baris = [];
  for (const [i, [nama, n]] of l.corong.entries()) baris.push(`${nama.padEnd(36)} ${String(n).padStart(4)}  ${String(Math.round((n / atas) * 100)).padStart(3)}%${i ? `   (${l.corong[i - 1][1] ? Math.round((n / l.corong[i - 1][1]) * 100) : 0}% dari sebelumnya)` : ''}`);
  baris.push('', 'Aktif: ' + Object.entries(l.aktif).map(([k, v]) => `${k} ${v}`).join(', '), 'Tingkat: ' + (Object.entries(l.tingkat).map(([k, v]) => `${k} dibuka ${v.mulai}, belajar ${v.belajar}`).join('; ') || '-'), 'Fitur: ' + Object.entries(l.fitur).map(([k, v]) => `${k} ${v}`).join(', '), '', 'Berhenti (tidak aktif lebih dari 2 hari):', ...(l.berhenti.length ? l.berhenti.map(([k, v]) => `  ${v}x  ${k}`) : ['  belum ada']));
  return baris.join('\n');
}

async function utama() {
  const baca = async (f) => readFile(new URL('../' + f, import.meta.url), 'utf8'), i = process.argv.indexOf('--dari'), dari = i > 0 ? process.argv[i + 1] : null;
  if (i > 0 && !/^\d{4}-\d{2}-\d{2}$/.test(dari || '')) throw new Error('--dari harus tanggal, misalnya 2026-12-24.');
  const env = (process.env.SUPABASE_SECRET_KEY || '').trim(), kunci = env && !periksaKunci(env) ? env : await tanyaRahasia('Tempel secret key, lalu Enter (tidak akan terlihat): ');
  if (periksaKunci(kunci)) throw new Error(periksaKunci(kunci));
  const k = buatKlien({ url: /url:\s*"([^"]+)"/.exec(await baca('aset/supabase-config.js'))[1], kunci });
  const [profiles, progres] = await Promise.all([k.bacaSemua('profiles', 'id'), k.bacaSemua('progres_v2', 'user_id,level,kunci')]);
  console.log(cetak(hitungLaporan({ profiles, progres }, JSON.parse(await baca('aset/v2/ringkas.json')), Date.now(), dari)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) utama().catch((e) => { console.error('GAGAL: ' + e.message); process.exitCode = 1; });
