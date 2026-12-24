// Buat suara percakapan choukai lewat ElevenLabs. Jalankan di PC sendiri; kunci API tidak pernah masuk repo.
//
//   Windows (PowerShell):
//     $env:ELEVENLABS_API_KEY="..."
//     node tools/buat-suara.mjs --perempuan ID1,ID2,ID3 --laki ID4,ID5,ID6 --suara-tanya ID7
//   (satu ID per opsi juga boleh; --suara-a / --suara-b hanya untuk rekaman lama, bawaannya suara perempuan / laki-laki pertama)
//
// Opsi: --level N5|N4|N3 (default semua), --coba (hanya daftar & hitung karakter, tanpa memanggil API),
//       --batas N (maksimal N file per jalan, untuk uji coba kecil).
// Hasil: aset/suara/<id>-<nomor baris>.mp3 + aset/suara/indeks.json. File yang sudah ada dilewati,
// jadi aman diulang kalau terputus.
import { readFile, writeFile, mkdir, access, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { kataRekam, idKalimat } from '../app/js/dengar.mjs';
import { uraiKata } from '../app/js/soal.mjs';
import { NAMA } from './bangun-choukai.mjs';

const AKAR = fileURLToPath(new URL('..', import.meta.url));
const MODEL = 'eleven_multilingual_v2';

/** Daftar pekerjaan: satu per baris percakapan, + satu untuk kalimat soalnya. Murni, untuk diuji. */
export function susunPekerjaan(dialog, level = null, cepat = {}) {
  const kerja = [];
  for (const lv of Object.keys(dialog)) {
    if (level && lv !== level) continue;
    for (const d of dialog[lv]) {
      d.baris.forEach((b, i) => kerja.push({ berkas: `${d.id}-${i + 1}.mp3`, teks: b.t, pembicara: b.s ? `${b.s}:${b.p}` : b.p }));   // W:nama / L:nama = percakapan panjang
      kerja.push({ berkas: `${d.id}-tanya.mp3`, teks: d.tanya, pembicara: 'Q' });
    }
    for (const c of cepat[lv] || []) kerja.push({ berkas: `${c.id}-1.mp3`, teks: c.u, pembicara: 'A' });   // tanggapan cepat
  }
  return kerja;
}

/** Kalimat contoh yang direkam (lihat kataRekam), suara A dan B bergantian; kalimat kembar cukup sekali. */
export function kerjaKalimat(kotoba) {
  const m = new Map();
  for (const k of kataRekam(kotoba)) { const t = uraiKata(k).contoh; m.set(idKalimat(t), t); }
  return [...m].map(([id, teks], i) => ({ berkas: `${id}-1.mp3`, teks, pembicara: i % 2 ? 'B' : 'A' }));
}

/** ID suara untuk satu pekerjaan. `suara` = { W: [ID], L: [ID], A, B, Q }. Nama yang sama selalu mendapat suara yang sama. */
export function pilihSuara(pembicara, suara) {
  const [jenis, nama] = pembicara.split(':');
  if (!nama) return suara[pembicara] || null;
  const daftar = suara[jenis] || [];
  const n = NAMA[jenis].indexOf(nama);
  return daftar.length ? daftar[(n < 0 ? [...nama].reduce((a, c) => a + c.codePointAt(0), 0) : n) % daftar.length] : null;
}

/** Bank umum + choukai harian jadi satu daftar per tingkat. `panjang` = percakapan panjang (choukai-panjang.json). */
export function gabungBahan(dialog, cepat, harian, panjang = {}) {
  const satu = (a, b) => Object.fromEntries(Object.keys(a).map((lv) => [lv, [...a[lv], ...(b[lv] || [])]]));
  return { dialog: satu(satu(dialog, harian.dialog), panjang), cepat: satu(cepat, harian.cepat) };
}

const ada = (p) => access(p).then(() => true, () => false);

async function utama() {
  const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : null; };
  const coba = process.argv.includes('--coba');
  const kunci = process.env.ELEVENLABS_API_KEY;
  const daftar = (n) => (arg(n) || '').split(',').map((x) => x.trim()).filter(Boolean);
  const suara = { W: daftar('perempuan'), L: daftar('laki') };
  suara.A = arg('suara-a') || suara.W[0]; suara.B = arg('suara-b') || suara.L[0]; suara.Q = arg('suara-tanya') || suara.A;
  if (!coba && !kunci) {
    console.error('Perlu ELEVENLABS_API_KEY (env). Atau pakai --coba.');
    process.exit(1);
  }
  const baca = async (f) => JSON.parse(await readFile(AKAR + 'aset/v2/' + f, 'utf8'));
  const { dialog, cepat } = gabungBahan(await baca('dengar-dialog.json'), await baca('tanggap-cepat.json'), await baca('choukai-harian.json'), await baca('choukai-panjang.json'));
  const semuaKerja = susunPekerjaan(dialog, arg('level'), cepat);
  for (const lv of arg('level') ? [arg('level')] : Object.keys(dialog)) semuaKerja.push(...kerjaKalimat((await baca(`data-${lv.toLowerCase()}.json`)).filter((k) => k.jenis === 'kotoba')));
  const dir = AKAR + 'aset/suara/', kerja = [];
  for (const k of semuaKerja) if (!(await ada(dir + k.berkas))) kerja.push(k);
  const batas = Number(arg('batas')) || Infinity;
  const karakter = kerja.reduce((n, k) => n + k.teks.length, 0);
  console.log(`${kerja.length} file baru (${semuaKerja.length - kerja.length} sudah ada), ${karakter} karakter (kira-kira ${karakter} kredit ElevenLabs).`);
  if (coba) return;
  const tanpa = [...new Set(kerja.filter((k) => !pilihSuara(k.pembicara, suara)).map((k) => k.pembicara[0]))];
  if (tanpa.length) {
    console.error(`Belum ada Voice ID untuk: ${tanpa.map((x) => ({ W: '--perempuan', L: '--laki', A: '--suara-a', B: '--suara-b', Q: '--suara-tanya' }[x])).join(', ')}`);
    process.exit(1);
  }

  await mkdir(dir, { recursive: true });
  let baru = 0;
  for (const k of kerja) {
    if (baru >= batas) break;
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${pilihSuara(k.pembicara, suara)}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': kunci, 'content-type': 'application/json' },
      body: JSON.stringify({ text: k.teks, model_id: MODEL, language_code: 'ja' }),
    });
    if (!r.ok) { console.error(`GAGAL ${k.berkas}: ${r.status} ${(await r.text()).slice(0, 200)}`); process.exitCode = 1; break; }   // indeks tetap ditulis untuk yang sudah jadi
    await writeFile(dir + k.berkas, Buffer.from(await r.arrayBuffer()));
    baru++;
    console.log(`ok ${k.berkas}`);
  }
  const semua = (await readdir(dir)).filter((f) => f.endsWith('.mp3')).sort();   // semua yang ada di folder, juga saat --level dipakai
  await writeFile(dir + 'indeks.json', JSON.stringify(semua));
  console.log(`Selesai: ${baru} baru, ${semua.length} total di aset/suara/.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) utama();
