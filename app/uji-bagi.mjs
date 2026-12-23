// Jalankan app/uji-peta.mjs dalam beberapa bagian supaya cepat. Tiap blok `{ ... }` paling luar di berkas itu berdiri sendiri;
// kode di luar blok (persiapan dan putaran ukuran layar) ikut di semua bagian.
//   node app/uji-bagi.mjs 6      -> 6 bagian sekaligus di komputer ini
//   node app/uji-bagi.mjs 2/4    -> hanya bagian ke-2 dari 4 (dipakai GitHub Actions)
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** Teks uji untuk bagian `ke` (1..dari), dan jumlah blok seluruhnya. Murni. */
export function potong(teks, ke, dari) {
  const keluar = [];
  let di = false, no = -1;
  for (const baris of teks.split('\n')) {
    if (!di && baris === '{') { di = true; no++; }
    if (!di || no % dari === ke - 1) keluar.push(baris);
    if (di && baris === '}') di = false;
  }
  if (di) throw new Error('Blok uji tidak tertutup.');
  return { teks: keluar.join('\n'), blok: no + 1 };
}

async function jalankan(ke, dari) {
  const sumber = fs.readFileSync(new URL('./uji-peta.mjs', import.meta.url), 'utf8');
  const { teks, blok } = potong(sumber, ke, dari);
  if (blok < dari) throw new Error(`Hanya ada ${blok} blok uji, tidak bisa dibagi ${dari}.`);
  const berkas = new URL(`./.uji-bagian-${ke}.mjs`, import.meta.url);      // harus di app/ supaya impor relatifnya cocok
  fs.writeFileSync(berkas, teks);
  let hasil = '';
  try {
    const kode = await new Promise((r) => {
      const p = spawn(process.execPath, [fileURLToPath(berkas)], { stdio: ['ignore', 'pipe', 'pipe'] });
      for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { hasil += d; });
      p.on('close', (k) => r(k ?? 1)); p.on('error', () => r(1));
    });
    const ok = (hasil.match(/^ok /gm) || []).length;
    console.log(`Bagian ${ke}/${dari}: ${kode === 0 ? 'lulus' : 'GAGAL'}, ${ok} pemeriksaan lulus`);
    if (kode !== 0) console.log(hasil.split('\n').filter((b) => !b.startsWith('ok ')).join('\n'));
    return kode === 0 && ok > 0;
  } finally { fs.rmSync(berkas, { force: true }); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const m = /^(?:(\d+)\/)?(\d+)$/.exec(process.argv[2] || '6');
  if (!m || Number(m[2]) < 1 || (m[1] && (Number(m[1]) < 1 || Number(m[1]) > Number(m[2])))) { console.error('pakai: node app/uji-bagi.mjs 6   atau   node app/uji-bagi.mjs 2/4'); process.exit(2); }
  const dari = Number(m[2]), daftar = m[1] ? [Number(m[1])] : Array.from({ length: dari }, (_, i) => i + 1);
  const hasil = await Promise.all(daftar.map((ke) => jalankan(ke, dari)));
  if (!hasil.every(Boolean)) process.exit(1);
}
