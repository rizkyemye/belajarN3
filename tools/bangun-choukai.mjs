// Bangun aset/v2/choukai-panjang.json (percakapan choukai panjang, satu per hari) dari tools/sumber/choukai/*.txt.
//   node tools/bangun-choukai.mjs && python3 tools/bangun-furigana.py
// Format sumber:
//   #N3-7|pertanyaan|jawaban benar/salah/salah/salah[|peran perempuan/peran laki-laki]
//   女 kalimat = terjemahan        (男 untuk laki-laki; {女} dan {男} = nama lawan bicara)
// Tanpa peran, tiap percakapan mendapat nama acak yang tetap; lawan bicara dipanggil di baris pertama supaya
// pendengar tahu suara siapa yang mana.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const AKAR = fileURLToPath(new URL('..', import.meta.url));
const MARGA = { 女: ['佐藤', '鈴木', '高橋', '中村', '木村', '松本'], 男: ['田中', '山本', '小林', '加藤', '清水', '伊藤'] };
const DEPAN = { 女: ['さくら', 'ゆみ', 'あかり', 'みさき', 'はるか', 'ゆい'], 男: ['けんた', 'しょうた', 'だいき', 'たくや', 'ゆうた', 'りょう'] };
/** Semua nama per jenis suara (W = perempuan, L = laki-laki), urut supaya suaranya terbagi rata. */
export const NAMA = { W: [...MARGA.女, ...DEPAN.女], L: [...MARGA.男, ...DEPAN.男] };
const lawan = { 女: '男', 男: '女' };
const SOPAN = /(です|ます|ません|ました|でした|ください|ましょう)(か|ね|よ|が|から|。|、|$)/;

/** Teks sumber -> daftar percakapan mentah. */
export function uraiSumber(teks) {
  const hasil = [];
  for (const b of teks.split('\n').map((x) => x.trim()).filter(Boolean)) {
    if (b[0] === '#') {
      const [id, tanya, pilihan, peran] = b.slice(1).split('|'), [lv, hari] = id.split('-');
      hasil.push({ lv, hari: Number(hari), tanya, pilihan: pilihan.split('/'), peran: peran ? peran.split('/') : null, baris: [] });
    } else {
      const m = b.match(/^([女男]) (.+?) = (.+)$/);
      if (!m) throw new Error('Baris tidak terbaca: ' + b);
      hasil[hasil.length - 1].baris.push({ s: m[1], t: m[2], a: m[3] });
    }
  }
  return hasil;
}

/** Beri nama, sapaan, dan kosakata hari itu. `kataHari` = daftar `front`. */
export function susunPercakapan(d, kataHari) {
  const sopan = SOPAN.test(d.baris.slice(0, 2).map((b) => b.t).join('')), n = d.hari * 7 + { N5: 1, N4: 3, N3: 5 }[d.lv];
  const kumpulan = sopan && d.lv !== 'N5' ? MARGA : DEPAN, nama = { 女: kumpulan.女[n % 6], 男: kumpulan.男[Math.floor(n / 6 + d.hari) % 6] };
  if (d.peran) [nama.女, nama.男] = d.peran;
  const panggil = (s) => nama[s] + (sopan ? 'さん' : ''), isi = (t) => t.replace(/\{([女男])\}/g, (_, s) => panggil(s));
  const pertama = d.baris[0].s, dituju = lawan[pertama], sudah = d.baris.some((b) => b.t.includes(`{${dituju}}`));
  const baris = d.baris.map((b, i) => {
    const sapa = i === 0 && !d.peran && !sudah;
    const nm = panggil(dituju);
    return { p: nama[b.s], s: b.s === '女' ? 'W' : 'L', t: (sapa ? nm + '、' : '') + isi(b.t), a: (sapa ? `${romaji(nama[dituju])}, ` + b.a[0].toLowerCase() + b.a.slice(1) : b.a.replace(/\{([女男])\}/g, (_, s) => romaji(nama[s]))) };
  });
  const tanya = d.peran ? d.tanya : d.tanya.replace(/([女男])の人/g, (_, s) => nama[s] + 'さん');
  const teks = baris.map((b) => b.t).join('\n').replace(/お願い/g, '');
  const kata = kataHari.filter((f) => (f.length > 1 || /[一-鿿]/.test(f)) && !/^[ぁ-ん]{1,2}$/.test(f)).filter((f) => (f.length === 1 ? new RegExp(`(?<![一-鿿])${f}(?![一-鿿])`).test(teks) : teks.includes(f)) || (/[一-鿿].*[うくすつぬむるぐぶい]$/.test(f) && teks.includes(f.slice(0, -1))));
  return { id: `hp-${d.lv.toLowerCase()}-${d.hari}`, baris, tanya, pilihan: d.peran ? d.pilihan : d.pilihan.map((x) => x.replace(/([女男])の人/g, (_, s) => nama[s] + 'さん')), benar: 0, kata: kata.slice(0, 6), disebut: d.peran ? null : dituju, soalTentang: (d.tanya.match(/^([女男])の人/) || [])[1] || null };
}

const ROMAJI = { 佐藤: 'Sato', 鈴木: 'Suzuki', 高橋: 'Takahashi', 中村: 'Nakamura', 木村: 'Kimura', 松本: 'Matsumoto', 田中: 'Tanaka', 山本: 'Yamamoto', 小林: 'Kobayashi', 加藤: 'Kato', 清水: 'Shimizu', 伊藤: 'Ito', さくら: 'Sakura', ゆみ: 'Yumi', あかり: 'Akari', みさき: 'Misaki', はるか: 'Haruka', ゆい: 'Yui', けんた: 'Kenta', しょうた: 'Shota', だいき: 'Daiki', たくや: 'Takuya', ゆうた: 'Yuta', りょう: 'Ryo' };
const romaji = (n) => ROMAJI[n] || n;

export function bangun() {
  const dir = AKAR + 'tools/sumber/choukai/', mentah = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort().flatMap((f) => uraiSumber(readFileSync(dir + f, 'utf8')));
  const hasil = {}, catatan = [];
  for (const lv of ['N5', 'N4', 'N3']) {
    const kotoba = JSON.parse(readFileSync(`${AKAR}aset/v2/data-${lv.toLowerCase()}.json`, 'utf8')).filter((k) => k.jenis === 'kotoba');
    hasil[lv] = mentah.filter((d) => d.lv === lv).sort((a, b) => a.hari - b.hari).map((d) => {
      const { disebut, soalTentang, ...p } = susunPercakapan(d, kotoba.filter((k) => k.day === d.hari).map((k) => k.front));
      if (soalTentang && disebut && soalTentang !== disebut && !p.baris.some((b) => b.t.includes(p.tanya.split('さん')[0]))) catatan.push(`${p.id}: nama yang ditanyakan tidak pernah disebut`);
      if (p.kata.length < 2) catatan.push(`${p.id}: kosakata hari itu cuma ${p.kata.join()}`);
      return p;
    });
  }
  return { hasil, catatan };
}

/** Dua jenis soal lain (hatsuwa.tsv = 発話表現, gaiyou.tsv = 概要理解) -> { N5: { hari: soal }, ... }. Jawaban benar selalu pertama. */
export function bangunJenis() {
  const baca = (f) => readFileSync(AKAR + 'tools/sumber/choukai/' + f, 'utf8').split('\n').filter((x) => x.trim()), belah = (t) => t.split(' = ').map((x) => x.trim());
  const hasil = { N5: {}, N4: {}, N3: {} }, catatan = [], kata = {};
  for (const lv in hasil) for (const k of JSON.parse(readFileSync(`${AKAR}aset/v2/data-${lv.toLowerCase()}.json`, 'utf8'))) if (k.jenis === 'kotoba') (kata[lv + '-' + k.day] ||= []).push(k.front);
  for (const b of baca('hatsuwa.tsv')) {
    const [id, k, situasi, ...p] = b.split('|'), [lv, hari] = id.split('-'), [t, a] = belah(situasi);
    if (!kata[id].includes(k)) catatan.push(`${id}: ${k} bukan kosakata hari itu`);
    if (hasil[lv][hari] || p.length !== 3) catatan.push(`${id}: ganda atau bukan 3 pilihan`);
    hasil[lv][hari] = { id: 'hh-' + id.toLowerCase(), j: 'h', s: hari % 4 ? 'W' : 'L', t, a, p: p.map((x) => { const [pt, pa] = belah(x); return { t: pt, a: pa }; }), kata: [k] };
  }
  let kini = null;
  for (const b of baca('gaiyou.tsv')) {
    if (b[0] === '#') {
      const [id, s, awal, tanya, p] = b.slice(1).split('|'), [lv, hari] = id.split('-');
      if (hasil[lv][hari]) catatan.push(`${id}: ganda`);
      kini = hasil[lv][hari] = { id: 'hg-' + id.toLowerCase(), j: 'g', s: s === '女' ? 'W' : 'L', awal, baris: [], tanya, p: p.split('/').map((t) => ({ t })), kata: [], hari: id };
    } else { const [t, a] = belah(b); kini.baris.push({ t, a }); }
  }
  for (const lv in hasil) for (const x of Object.values(hasil[lv])) if (x.j === 'g') {
    const teks = x.baris.map((b) => b.t).join('\n');
    x.kata = kata[x.hari].filter((f) => f.length > 1 && !/^[ぁ-ん]{1,2}$/.test(f)).filter((f) => teks.includes(f) || (/[一-鿿].*[うくすつぬむるぐぶい]$/.test(f) && teks.includes(f.slice(0, -1)))).slice(0, 6);
    if (!x.kata.length) catatan.push(`${x.hari}: kosakata hari itu cuma ${x.kata.join()}`);
    delete x.hari;
  }
  return { hasil, catatan };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { hasil, catatan } = bangun();
  writeFileSync(AKAR + 'aset/v2/choukai-panjang.json', '{\n' + Object.entries(hasil).map(([lv, d]) => `"${lv}":[\n${d.map((x) => JSON.stringify(x)).join(',\n')}\n]`).join(',\n') + '\n}\n');
  for (const [lv, d] of Object.entries(hasil)) { const h = d.map((x) => x.baris.reduce((n, b) => n + b.t.length, 0)); console.log(lv, d.length, 'percakapan, rata-rata', Math.round(h.reduce((a, b) => a + b, 0) / h.length), 'huruf,', h.reduce((a, b) => a + b, 0), 'huruf +', d.reduce((n, x) => n + x.tanya.length, 0), 'pertanyaan'); }
  console.log(catatan.join('\n') || 'Tanpa catatan');
  const jenis = bangunJenis();
  writeFileSync(AKAR + 'aset/v2/choukai-jenis.json', '{\n' + Object.entries(jenis.hasil).map(([lv, d]) => `"${lv}":{\n${Object.entries(d).map(([h, x]) => `"${h}":${JSON.stringify(x)}`).join(',\n')}\n}`).join(',\n') + '\n}\n');
  console.log(Object.entries(jenis.hasil).map(([lv, d]) => `${lv} ${Object.keys(d).length} soal situasi/inti`).join(', '), jenis.catatan.join('\n') || 'Tanpa catatan');
}
