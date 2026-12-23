// Buat suara percakapan choukai lewat ElevenLabs. Jalankan di PC sendiri; kunci API tidak pernah masuk repo.
//
//   Windows (PowerShell):  $env:ELEVENLABS_API_KEY="..."; node tools/buat-suara.mjs --suara-a ID1 --suara-b ID2
//   Mac/Linux:             ELEVENLABS_API_KEY=... node tools/buat-suara.mjs --suara-a ID1 --suara-b ID2
//
// Opsi: --level N5|N4|N3 (default semua), --coba (hanya daftar & hitung karakter, tanpa memanggil API),
//       --batas N (maksimal N file per jalan, untuk uji coba kecil).
// Hasil: aset/suara/<id>-<nomor baris>.mp3 + aset/suara/indeks.json. File yang sudah ada dilewati,
// jadi aman diulang kalau terputus.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const AKAR = fileURLToPath(new URL('..', import.meta.url));
const MODEL = 'eleven_multilingual_v2';

/** Daftar pekerjaan: satu per baris percakapan, + satu untuk kalimat soalnya. Murni, untuk diuji. */
export function susunPekerjaan(dialog, level = null, cepat = {}) {
  const kerja = [];
  for (const lv of Object.keys(dialog)) {
    if (level && lv !== level) continue;
    for (const d of dialog[lv]) {
      d.baris.forEach((b, i) => kerja.push({ berkas: `${d.id}-${i + 1}.mp3`, teks: b.t, pembicara: b.p }));
      kerja.push({ berkas: `${d.id}-tanya.mp3`, teks: d.tanya, pembicara: 'Q' });
    }
    for (const c of cepat[lv] || []) kerja.push({ berkas: `${c.id}-1.mp3`, teks: c.u, pembicara: 'A' });   // tanggapan cepat
  }
  return kerja;
}

const ada = (p) => access(p).then(() => true, () => false);

async function utama() {
  const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : null; };
  const coba = process.argv.includes('--coba');
  const kunci = process.env.ELEVENLABS_API_KEY;
  const suara = { A: arg('suara-a'), B: arg('suara-b') };
  suara.Q = arg('suara-tanya') || suara.A;
  if (!coba && (!kunci || !suara.A || !suara.B)) {
    console.error('Perlu ELEVENLABS_API_KEY (env) dan --suara-a, --suara-b (Voice ID). Atau pakai --coba.');
    process.exit(1);
  }
  const dialog = JSON.parse(await readFile(AKAR + 'aset/v2/dengar-dialog.json', 'utf8'));
  let kerja = susunPekerjaan(dialog, arg('level'), JSON.parse(await readFile(AKAR + 'aset/v2/tanggap-cepat.json', 'utf8')));
  const batas = Number(arg('batas')) || Infinity;
  const karakter = kerja.reduce((n, k) => n + k.teks.length, 0);
  console.log(`${kerja.length} file, ${karakter} karakter (kira-kira ${karakter} kredit ElevenLabs).`);
  if (coba) return;

  const dir = AKAR + 'aset/suara/';
  await mkdir(dir, { recursive: true });
  let baru = 0;
  for (const k of kerja) {
    if (baru >= batas) break;
    if (await ada(dir + k.berkas)) continue;
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${suara[k.pembicara]}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': kunci, 'content-type': 'application/json' },
      body: JSON.stringify({ text: k.teks, model_id: MODEL, language_code: 'ja' }),
    });
    if (!r.ok) { console.error(`GAGAL ${k.berkas}: ${r.status} ${(await r.text()).slice(0, 200)}`); process.exit(1); }
    await writeFile(dir + k.berkas, Buffer.from(await r.arrayBuffer()));
    baru++;
    console.log(`ok ${k.berkas}`);
  }
  const semua = (await Promise.all(kerja.map(async (k) => [k.berkas, await ada(dir + k.berkas)]))).filter(([, a]) => a).map(([b]) => b);
  await writeFile(dir + 'indeks.json', JSON.stringify(semua));
  console.log(`Selesai: ${baru} baru, ${semua.length} total di aset/suara/.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) utama();
