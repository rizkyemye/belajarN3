// Buat suara percakapan choukai lewat ElevenLabs. Jalankan di PC sendiri; kunci API tidak pernah masuk repo.
//
//   Windows (PowerShell):
//     $env:ELEVENLABS_API_KEY="..."
//     node tools/buat-suara.mjs --perempuan ID1,ID2,ID3 --laki ID4,ID5,ID6 --suara-tanya ID7
//   (satu ID per opsi juga boleh; --suara-a / --suara-b hanya untuk rekaman lama, bawaannya suara perempuan / laki-laki pertama)
//
// Opsi: --level N5|N4|N3 (default semua), --coba (hanya daftar & hitung karakter, tanpa memanggil API),
//       --hanya AWALAN (misalnya kt- = kosakata, kl- = kalimat),
//       --serempak N (jumlah permintaan bersamaan, default 3),
//       --batas N (maksimal N file per jalan, untuk uji coba kecil).
// Hasil: aset/suara/<id>-<nomor baris>.mp3 + aset/suara/indeks.json. File yang sudah ada dilewati,
// jadi aman diulang kalau terputus.
import { readFile, writeFile, mkdir, access, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { kataRekam, idKalimat, idKata, idGame, bacaanKata, pecahKalimat } from '../app/js/dengar.mjs';
import { uraiKata } from '../app/js/soal.mjs';
import { NAMA } from './bangun-choukai.mjs';
import { ucapanJalan } from '../app/js/perjalanan.mjs';
import { ucapanRumah } from '../app/js/fungsi-rumah.mjs';
import { ucapanTerbang } from '../app/js/terbang.mjs';
import { ucapanPerabot } from '../app/js/perabot.mjs';
import { semuaUcapan, polos, bacaan } from '../app/js/konbini.mjs';
import { bacaContoh } from './pasang-contoh.mjs';

/** Kalimat yang dikirim dengan satu kata ditulis kana, supaya mesin suara tidak salah baca (金メダル = きん, bukan かね). */
export const UCAP = new Map(bacaContoh().filter((c) => c.ucap).map((c) => [c.contoh, c.ucap]));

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
  if (jenis === 'G') { const [j, n] = SUARA_GAME[nama], d = suara[j] || []; return d.length ? d[n % d.length] : null; }
  if (jenis === 'S') { const semua = [...(suara.W || []), ...(suara.L || [])]; return semua.length ? semua[Number(nama) % semua.length] : null; }
  const daftar = suara[jenis] || [];
  const n = NAMA[jenis].indexOf(nama);
  return daftar.length ? daftar[(n < 0 ? [...nama].reduce((a, c) => a + c.codePointAt(0), 0) : n) % daftar.length] : null;
}

/** Bank umum + choukai harian jadi satu daftar per tingkat. `panjang` = percakapan panjang (choukai-panjang.json). */
export function gabungBahan(dialog, cepat, harian, panjang = {}) {
  const satu = (a, b) => Object.fromEntries(Object.keys(a).map((lv) => [lv, [...a[lv], ...(b[lv] || [])]]));
  return { dialog: satu(satu(dialog, harian.dialog), panjang), cepat: satu(cepat, harian.cepat) };
}

/** Kalimat bacaan dokkai, urut; dipakai juga oleh tombol Dengarkan. */
export { pecahKalimat };

/**
 * Semua teks tunggal: kosakata (dibaca dari kananya supaya bacaannya pasti benar), contoh kalimat kata dan bunpou, kalimat soal bunpou,
 * bacaan dokkai, dan kata contoh Kana. Id dari isi teks, jadi yang sama cukup sekali. Pembicara 'S:n' = suara ke-n dari semua suara.
 */
export function kerjaTeks({ data, bunpouSoal, dokkai, kana = null }) {
  const m = new Map(), isi = (id, teks, n) => { if (teks && !m.has(id)) m.set(id, { berkas: `${id}-1.mp3`, teks, pembicara: `S:${n ?? parseInt(id.slice(3), 16) % 60}` }); };
  const kalimat = (t, n) => isi(idKalimat(t || ''), t, n), kata = (t) => { const b = bacaanKata(t); if (b) isi(idKata(b), b); };
  for (const e of dokkai) for (const t of pecahKalimat(e.teks)) kalimat(t, e.hari);   // satu bacaan satu suara
  for (const k of data) { const u = uraiKata(k); if (k.jenis === 'kotoba') kata(u.kana || u.front); kalimat(u.contoh); }
  for (const x of bunpouSoal.lengkapi) kalimat(x.k.replace('＿', x.p[0]));
  for (const x of bunpouSoal.bintang) kalimat(x.pre + x.c.join('') + x.post);
  if (kana) for (const p of kana.pelajaran) for (const x of p.item) kata(x.w);
  return [...m.values()];
}

/** Soal situasi (hh-) dan inti pembicaraan (hg-): situasi, isi, pertanyaan, dan tiap pilihan direkam sendiri supaya urutannya bisa diacak. Plus angka 1-4. */
export function kerjaJenis(jenis) {
  const kerja = ['いちばん。', 'にばん。', 'さんばん。', 'よんばん。'].map((teks, i) => ({ berkas: `no-${i + 1}.mp3`, teks, pembicara: 'Q' }));
  for (const x of Object.values(jenis)) {
    const isi = `${x.s}:${x.id}`;
    if (x.j === 'g') { kerja.push({ berkas: `${x.id}-awal.mp3`, teks: x.awal, pembicara: 'Q' }); x.baris.forEach((b, i) => kerja.push({ berkas: `${x.id}-${i + 1}.mp3`, teks: b.t, pembicara: isi })); }
    kerja.push({ berkas: `${x.id}-tanya.mp3`, teks: x.j === 'g' ? x.tanya : `${x.t}何と言いますか。`, pembicara: 'Q' });
    x.p.forEach((p, i) => kerja.push({ berkas: `${x.id}-p${i + 1}.mp3`, teks: p.t, pembicara: x.j === 'g' ? 'Q' : isi }));
  }
  return kerja;
}

/** Ucapan game kerja. Kalimat pendek gampang salah baca, jadi kanji yang punya banyak bacaan dikirim sebagai kana. */
const RAWAN = /(?<![\u3400-\u9fff々])(跳|止|右側|左側|葉|服|傘|木|四時|七時|九時|十分|二十分|角|降|通|青|赤|絵|兜|掛|畳|机|渡|待|床|棚|台|汚|拭|積|越|空|昼|一|来|明日|洗|見|今日|水|字|落|早|次|入|焼|物|悪|出)\[([^\]]+)\]/g;
const SUARA_GAME = { a: ['L', 0], b: ['L', 1], c: ['W', 0], w: ['W', 1], l: ['L', 2], pw: ['W', 2], pl: ['L', 2] };
const jumlah = (t, r) => (t.match(r) || []).length, rapat = (t) => polos(t).replace(/([。、！？…]) /g, '$1').replace(/ /g, '');
/** Kata lepas dan kalimat yang kebanyakan kanji dibaca seperti bahasa Mandarin oleh mesinnya, jadi seluruhnya dikirim sebagai kana. */
export function teksGame(jp) { const t = rapat(jp.replace(RAWAN, '$2')), kanji = jumlah(t, /[\u3400-\u9fff々]/g), kana = jumlah(t, /[\u3041-\u3096\u30a1-\u30fa]/g); return kanji && (kanji >= kana - 2 || t.length <= 9) ? rapat(jp.replace(/([\u3400-\u9fff々]+)\[([^\]]+)\]/g, '$2')).replace(/[123](?=ばんせん)/, (n) => ['いち', 'に', 'さん'][n - 1]) : t; }
export const kerjaGame = () => [...new Map([...semuaUcapan(), ...ucapanJalan(), ...ucapanPerabot(), ...ucapanRumah(), ...ucapanTerbang()].map((x) => [x.v + x.jp, x])).values()].map(({ v, jp }) => ({ berkas: `${idGame(v, polos(jp).replace(/ /g, ''))}-1.mp3`, teks: teksGame(jp), pembicara: `G:${v}` }));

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
  const bunpouSoal = await baca('bunpou-soal.json'), jenis = await baca('choukai-jenis.json');
  for (const lv of arg('level') ? [arg('level')] : Object.keys(dialog)) {
    const l = lv.toLowerCase(), data = await baca(`data-${l}.json`);
    semuaKerja.push(...kerjaJenis(jenis[lv]), ...kerjaKalimat(data.filter((k) => k.jenis === 'kotoba')), ...kerjaTeks({ data, bunpouSoal: bunpouSoal[lv], dokkai: await baca(`dokkai-${l}.json`), kana: lv === 'N5' ? await baca('kana-n5.json') : null }));
  }
  if (!arg('level')) semuaKerja.push(...kerjaGame());
  const dir = AKAR + 'aset/suara/', kerja = [];
  const nama = new Set();
  for (const k of semuaKerja) if (!nama.has(k.berkas) && !(await ada(dir + k.berkas))) { nama.add(k.berkas); kerja.push(k); }
  if (arg('hanya')) for (let i = kerja.length - 1; i >= 0; i--) if (!kerja[i].berkas.startsWith(arg('hanya'))) kerja.splice(i, 1);
  const batas = Number(arg('batas')) || Infinity;
  const karakter = kerja.reduce((n, k) => n + k.teks.length, 0);
  console.log(`${kerja.length} file baru (${new Set(semuaKerja.map((k) => k.berkas)).size - kerja.length} sudah ada), ${karakter} karakter (kira-kira ${karakter} kredit ElevenLabs).`);
  if (coba) return;
  const tanpa = [...new Set(kerja.filter((k) => !pilihSuara(k.pembicara, suara)).map((k) => k.pembicara[0]))];
  if (tanpa.length) {
    console.error(`Belum ada Voice ID untuk: ${tanpa.map((x) => ({ W: '--perempuan', L: '--laki', A: '--suara-a', B: '--suara-b', Q: '--suara-tanya', S: '--perempuan', G: '--perempuan dan --laki' }[x])).join(', ')}`);
    process.exit(1);
  }

  await mkdir(dir, { recursive: true });
  let baru = 0, henti = false;
  const antre = kerja.slice(0, batas), jeda = (ms) => new Promise((r) => setTimeout(r, ms));
  const satu = async (k) => {
    for (let coba = 1; ; coba++) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${pilihSuara(k.pembicara, suara)}?output_format=mp3_44100_64`, {
        method: 'POST',
        headers: { 'xi-api-key': kunci, 'content-type': 'application/json' },
        body: JSON.stringify({ text: UCAP.get(k.teks) || k.teks, model_id: MODEL, language_code: 'ja', ...(k.berkas.startsWith('kl-') ? { apply_language_text_normalization: true } : {}) }),
      }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
      if (r.ok) { await writeFile(dir + k.berkas, Buffer.from(await r.arrayBuffer())); baru++; console.log(`ok ${k.berkas}`); return; }
      if (coba < 12 && (r.status === 0 || r.status === 429 || r.status >= 500)) { if (coba > 3) console.error(`ulang ${coba} ${k.berkas}: ${r.status}`); await jeda(Math.min(15000, 1500 * coba) * (0.5 + Math.random())); continue; }   // penuh atau jaringan putus: tunggu, ulangi
      console.error(`GAGAL ${k.berkas}: ${r.status} ${(await r.text()).slice(0, 200)}`); process.exitCode = 1; henti = true; return;   // indeks tetap ditulis untuk yang sudah jadi
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Number(arg('serempak')) || 3) }, async () => { while (antre.length && !henti) await satu(antre.shift()); }));
  const semua = (await readdir(dir)).filter((f) => f.endsWith('.mp3')).sort();   // semua yang ada di folder, juga saat --level dipakai
  await writeFile(dir + 'indeks.json', JSON.stringify(semua));
  console.log(`Selesai: ${baru} baru, ${semua.length} total di aset/suara/.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) utama();
