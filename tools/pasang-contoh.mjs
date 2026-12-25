// tools/sumber/contoh-ulang.tsv -> tools/sumber/koreksi-kotoba.json: arti dan contoh kalimat baru untuk kata yang contohnya dulu salah kata.
// Jalankan: node tools/pasang-contoh.mjs && node tools/cetak-ulang.mjs && node tools/bangun-ringkas.mjs && python3 tools/bangun-kamus.py && python3 tools/selaras-kanji.py
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { uraiKata } from '../app/js/soal.mjs';

const akar = new URL('../', import.meta.url), baca = (f) => fs.readFileSync(new URL(f, akar), 'utf8');
const TANDA = /([\u3400-\u9fff々ヶ]+)\[([^\]]*)\]/g;

/** Penulisan kata yang salah atau bukan bentuk baku: nama lama di sumber -> nama di kartu. */
export const GANTI_NAMA = { N5: { 明い: '明るい', 終る: '終わる', 曲る: '曲がる' }, N4: { 楽む: '楽しむ', 落る: '落ちる', 堅: '堅い', 起す: '起こす', 決る: '決まる', 落す: '落とす' }, N3: {} };
const namaLama = (level, kata) => (Object.entries(GANTI_NAMA[level]).find(([, b]) => b === kata) || [kata])[0];
const cariKartu = (level, kata) => JSON.parse(baca(`aset/v2/data-${level.toLowerCase()}.json`)).find((x) => x.jenis === 'kotoba' && (x.front === kata || x.front === namaLama(level, kata)));

export function bacaContoh() {
  return baca('tools/sumber/contoh-ulang.tsv').split('\n').filter((b) => b && !b.startsWith('#')).map((b) => {
    const [level, kata, arti, contoh, terjemah, kana] = b.split('\t');
    return { level, kata, arti, contoh: contoh.replace(TANDA, '$1'), furi: contoh.replace(TANDA, '<ruby>$1<rt>$2</rt></ruby>'), bacaan: contoh.replace(TANDA, '$2'), tanda: contoh, terjemah, ucap: kana ? contoh.replace(TANDA, (_, k, y) => (kata.startsWith(k) ? y : k)) : null };
  });
}
/** Arti (dan bacaan) baru untuk kata yang contoh kalimatnya sudah benar. */
export function bacaArti() {
  return baca('tools/sumber/arti-ulang.tsv').split('\n').filter((b) => b && !b.startsWith('#')).map((b) => { const [level, kata, arti, kana, terjemah] = b.split('\t'); return { level, kata, arti, kana: kana || null, terjemah: terjemah || null }; });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = 'tools/sumber/koreksi-kotoba.json', koreksi = JSON.parse(baca(f));
  for (const c of bacaContoh()) {
    const k = cariKartu(c.level, c.kata);
    if (!k) throw new Error(`${c.level} ${c.kata} tidak ada`);
    const kana = uraiKata(k).kana;                     // bacaan yang diajarkan di kartu (二十 = はたち), bukan selalu kata_kana
    koreksi[c.level][namaLama(c.level, c.kata)] = { ...koreksi[c.level][namaLama(c.level, c.kata)], back: `${kana} - ${c.arti}\n\n【Contoh Kalimat】\n${c.contoh}\n(${c.terjemah})`, furi: c.furi };
  }
  for (const c of bacaArti()) {
    const k = cariKartu(c.level, c.kata);
    if (!k) throw new Error(`${c.level} ${c.kata} tidak ada`);
    const kana = c.kana || uraiKata(k).kana, lama = k.back.slice(k.back.indexOf('\n')), isi = c.terjemah ? lama.slice(0, lama.lastIndexOf('\n')) + `\n(${c.terjemah})` : lama;
    koreksi[c.level][namaLama(c.level, c.kata)] = { ...koreksi[c.level][namaLama(c.level, c.kata)], back: `${kana && kana !== c.kata ? kana + ' - ' : ''}${c.arti}${isi}`, ...(c.kana ? { kata_kana: c.kana } : {}) };
  }
  for (const [lv, peta] of Object.entries(GANTI_NAMA)) for (const [lama, baru] of Object.entries(peta)) koreksi[lv][lama] = { ...koreksi[lv][lama], front: baru, kata_kanji: lama === '明い' ? lama : baru };   // あかるい (kartu kana) sudah memakai 明るい
  koreksi.N5['かた'] = { ...koreksi.N5['かた'], kata_kanji: '〜方' };   // かた = cara; 方 (かた) = orang, kartu lain
  fs.writeFileSync(new URL(f, akar), JSON.stringify(koreksi, null, 1) + '\n');
}
