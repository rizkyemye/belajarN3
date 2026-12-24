// Cadangan data pengguna dari Supabase ke komputer sendiri, dan cara mengembalikannya. Panduan: docs/cadangan.md
//
//   node tools/cadangan.mjs simpan
//   node tools/cadangan.mjs lihat [berkas]
//   node tools/cadangan.mjs pulihkan <berkas> [--user nama] [--timpa] [--tulis]
//   node tools/cadangan.mjs pulihkan <berkas> --dari namaLama --ke namaBaru [--timpa] [--tulis]
//
// Tanpa --tulis, pulihkan hanya simulasi. Tanpa --timpa, baris yang masih ada di server tidak disentuh.
// Secret key ditanyakan saat dijalankan dan tidak tampil di layar (atau dari env SUPABASE_SECRET_KEY); tidak pernah ditulis ke berkas. Berkas cadangan berisi data pengguna: simpan di luar repo, jangan dibagikan.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = fileURLToPath(new URL('..', import.meta.url));
/** `urut` = kolom untuk membaca per halaman (null = tidak diketahui). `kunci` = kunci utama; hanya tabel ini yang bisa dikembalikan. */
export const TABEL = [
  { nama: 'profiles', urut: 'id' },
  { nama: 'progres_v2', urut: 'user_id,level,kunci', kunci: 'user_id,level,kunci', wajib: true },
  { nama: 'tanda_selesai', urut: 'user_id,level,jenis,kunci', kunci: 'user_id,level,jenis,kunci' },
  { nama: 'word_stats', urut: 'user_id,kata', kunci: 'user_id,kata' },
  { nama: 'laporan_soal', urut: 'id' },
  { nama: 'study_sessions', urut: 'user_id,tanggal,day_no,session' },
  { nama: 'progress', urut: 'user_id,level,day_no,session' },
];
const HALAMAN = 1000;

/** Klien REST kecil. Kunci baru (sb_secret_) hanya lewat `apikey`; kunci lama (JWT service_role) juga lewat Authorization. */
export function buatKlien({ url, kunci, ambil = fetch }) {
  const kepala = { apikey: kunci, ...(kunci.startsWith('eyJ') ? { authorization: 'Bearer ' + kunci } : {}) };
  const minta = async (jalur, opsi = {}) => {
    const r = await ambil(`${url}/rest/v1/${jalur}`, { ...opsi, headers: { ...kepala, ...(opsi.headers || {}) } });
    if (!r.ok) throw Object.assign(new Error(`${r.status} ${(await r.text()).slice(0, 200)}`), { status: r.status });
    return r;
  };
  return {
    async bacaSemua(tabel, urut) {
      const hasil = [], order = `&order=${urut.split(',').map((k) => k + '.asc').join(',')}`;
      for (let mulai = 0; ; mulai += HALAMAN) {
        const b = await (await minta(`${tabel}?select=*${order}&limit=${HALAMAN}&offset=${mulai}`)).json();
        hasil.push(...b);
        if (b.length < HALAMAN) return hasil;
      }
    },
    async tulis(tabel, kunciUtama, baris, timpa) {
      for (let i = 0; i < baris.length; i += 500) {
        await minta(`${tabel}?on_conflict=${kunciUtama}`, { method: 'POST', body: JSON.stringify(baris.slice(i, i + 500)), headers: { 'content-type': 'application/json', prefer: `return=minimal,resolution=${timpa ? 'merge' : 'ignore'}-duplicates` } });
      }
    },
  };
}

/** Baca semua tabel. Tabel lama yang tidak ada dilewati; `profiles` dan `progres_v2` harus terbaca. */
export async function ambilCadangan(klien, sekarang = new Date()) {
  const tabel = {}, dilewati = [];
  for (const t of TABEL) {
    try { tabel[t.nama] = await klien.bacaSemua(t.nama, t.urut); } catch (e) {
      if (t.wajib || t.nama === 'profiles' || ![400, 404].includes(e.status)) throw new Error(`Gagal membaca ${t.nama}: ${e.message}`);
      dilewati.push(`${t.nama} (${e.message.slice(0, 60)})`);
    }
  }
  if (!tabel.profiles.length) throw new Error('Tidak ada satu pun akun yang terbaca. Pastikan yang dipakai secret key, bukan publishable key.');
  tabel.profiles = tabel.profiles.map(({ kode_hash, ...p }) => p);   // hash kode pemulihan tidak dibutuhkan, jadi tidak disimpan
  return { cadangan: { versi: 1, dibuat: sekarang.toISOString(), tabel }, dilewati };
}

/** Rencana pengembalian: { tabel: baris[] } + catatan. `kini` = isi server sekarang. Murni. */
export function rencanaPulih(cadangan, kini, { user = null, dari = null, ke = null, timpa = false } = {}) {
  if (!cadangan || cadangan.versi !== 1 || !cadangan.tabel || !Array.isArray(cadangan.tabel.profiles)) throw new Error('Berkas ini bukan cadangan yang dikenal.');
  const cari = (daftar, nama, di) => { const p = daftar.find((x) => String(x.username || '').toLowerCase() === String(nama).toLowerCase()); if (!p) throw new Error(`Username "${nama}" tidak ada di ${di}.`); return p.id; };
  if (!!dari !== !!ke) throw new Error('--dari dan --ke harus dipakai bersama.');
  const asal = dari ? cari(cadangan.tabel.profiles, dari, 'cadangan') : user ? cari(cadangan.tabel.profiles, user, 'cadangan') : null;
  const tujuan = ke ? cari(kini.profiles, ke, 'server') : null, hidup = new Set(kini.profiles.map((p) => p.id)), tabel = {}, tanpaAkun = new Set();
  for (const t of TABEL.filter((x) => x.kunci)) {
    if (!cadangan.tabel[t.nama] || !kini[t.nama]) continue;
    const id = (b) => t.kunci.split(',').map((k) => b[k]).join('\u0000'), ada = new Set(kini[t.nama].map(id)), hasil = [];
    for (const b of cadangan.tabel[t.nama]) {
      if (asal && b.user_id !== asal) continue;
      const baru = tujuan ? { ...b, user_id: tujuan } : b;
      if (!hidup.has(baru.user_id)) { tanpaAkun.add(b.user_id); continue; }
      if (timpa || !ada.has(id(baru))) hasil.push(baru);
    }
    if (hasil.length) tabel[t.nama] = hasil;
  }
  return { tabel, tanpaAkun: [...tanpaAkun].map((x) => (cadangan.tabel.profiles.find((p) => p.id === x) || {}).username || x) };
}

/** Pesan kesalahan bila `kunci` jelas bukan secret key, atau null. Isinya tidak pernah ikut di pesan. */
export function periksaKunci(kunci) {
  if (!kunci) return 'Secret key kosong.';
  if (kunci.startsWith('sb_publishable_')) return 'Itu publishable key. Yang dibutuhkan secret key (sb_secret_...).';
  if (!/^(sb_secret_|eyJ)\S{20,}$/.test(kunci)) return 'Itu bukan secret key. Secret key diawali sb_secret_.';
  return null;
}

/** Tanya satu baris tanpa menampilkannya. Menempel (klik kanan atau Ctrl+V) lalu Enter. */
export function tanyaRahasia(teks, masuk = process.stdin, keluar = process.stdout) {
  return new Promise((ok, gagal) => {
    if (!masuk.isTTY) return gagal(new Error('Jalankan langsung di PowerShell atau Terminal supaya bisa menempel secret key.'));
    let isi = '';
    keluar.write(teks);
    masuk.setRawMode(true); masuk.setEncoding('utf8'); masuk.resume();
    const selesai = (f) => { masuk.setRawMode(false); masuk.pause(); masuk.off('data', baca); keluar.write('\n'); f(); };
    const baca = (potongan) => {
      for (const c of potongan.replace(/\x1b\[20[01]~/g, '')) {
        if (c === '\r' || c === '\n') return selesai(() => ok(isi.trim()));
        if (c === '\x03') return selesai(() => gagal(new Error('Dibatalkan.')));
        if (c === '\b' || c === '\x7f') isi = isi.slice(0, -1); else if (c >= ' ') isi += c;
      }
    };
    masuk.on('data', baca);
  });
}

const ringkas = (c) => Object.entries(c.tabel).map(([n, b]) => `  ${n.padEnd(16)} ${b.length} baris`).join('\n');
const folder = () => process.env.CADANGAN_DIR || join(homedir(), 'CadanganBelajarN3');

async function utama() {
  const [perintah, ...sisa] = process.argv.slice(2), nilai = (n) => { const i = sisa.indexOf('--' + n); return i >= 0 ? sisa[i + 1] : null; }, ada = (n) => sisa.includes('--' + n);
  const klien = async () => {
    const env = (process.env.SUPABASE_SECRET_KEY || '').trim(), kunci = env && !periksaKunci(env) ? env : await tanyaRahasia('Tempel secret key, lalu Enter (tidak akan terlihat): '), salah = periksaKunci(kunci);
    if (salah) throw new Error(salah);
    const url = (/url:\s*"([^"]+)"/.exec(await readFile(AKAR + 'aset/supabase-config.js', 'utf8')) || [])[1];
    return buatKlien({ url, kunci });
  };
  const muat = async (f) => JSON.parse(await readFile(resolve(f), 'utf8'));
  if (perintah === 'simpan') {
    const { cadangan, dilewati } = await ambilCadangan(await klien());
    const dir = folder(), nama = join(dir, `belajarn3-${cadangan.dibuat.slice(0, 19).replace(/[:T]/g, '-')}.json`);
    await mkdir(dir, { recursive: true });
    await writeFile(nama, JSON.stringify(cadangan), { flag: 'wx' });
    const ulang = await muat(nama);
    if (Object.keys(cadangan.tabel).some((t) => ulang.tabel[t].length !== cadangan.tabel[t].length)) throw new Error('Berkas tidak cocok setelah ditulis. Coba lagi.');
    console.log(`Tersimpan: ${nama}\n${ringkas(ulang)}${dilewati.length ? '\nDilewati (tabel tidak ada): ' + dilewati.join(', ') : ''}`);
  } else if (perintah === 'lihat') {
    const semua = sisa[0] ? [resolve(sisa[0])] : (await readdir(folder()).catch(() => [])).filter((f) => /^belajarn3-.*\.json$/.test(f)).sort().map((f) => join(folder(), f));
    if (!semua.length) return console.log('Belum ada cadangan di ' + folder());
    for (const f of semua.slice(0, -1)) console.log(f);
    const c = await muat(semua[semua.length - 1]);
    console.log(`${semua[semua.length - 1]}\ndibuat ${c.dibuat}\n${ringkas(c)}\nakun: ${c.tabel.profiles.map((p) => p.username).join(', ')}`);
  } else if (perintah === 'pulihkan' && sisa[0] && !sisa[0].startsWith('--')) {
    const c = await muat(sisa[0]), k = await klien(), kini = {}, timpa = ada('timpa');
    for (const t of TABEL.filter((x) => x.kunci || x.nama === 'profiles')) if (c.tabel[t.nama]) kini[t.nama] = await k.bacaSemua(t.nama, t.urut);
    const r = rencanaPulih(c, kini, { user: nilai('user'), dari: nilai('dari'), ke: nilai('ke'), timpa });
    console.log(`Cadangan ${c.dibuat}. ${timpa ? 'Baris yang ada DITIMPA isi cadangan.' : 'Hanya mengisi yang hilang.'}`);
    for (const [n, b] of Object.entries(r.tabel)) console.log(`  ${n}: ${b.length} baris`);
    if (!Object.keys(r.tabel).length) console.log('  Tidak ada yang perlu dikembalikan.');
    if (r.tanpaAkun.length) console.log(`Akunnya sudah tidak ada, dilewati: ${r.tanpaAkun.join(', ')}. Minta mereka daftar lagi, lalu pakai --dari namaLama --ke namaBaru.`);
    if (!ada('tulis')) return console.log('Ini baru simulasi. Tambahkan --tulis untuk menjalankannya.');
    for (const t of TABEL) if (r.tabel[t.nama]) { await k.tulis(t.nama, t.kunci, r.tabel[t.nama], timpa); console.log(`ok ${t.nama}`); }
    console.log('Selesai.');
  } else console.log('Pakai: simpan | lihat [berkas] | pulihkan <berkas> [--user nama | --dari lama --ke baru] [--timpa] [--tulis]');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) utama().catch((e) => { console.error('GAGAL: ' + e.message); process.exitCode = 1; });
