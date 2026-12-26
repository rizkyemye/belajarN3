// Bahan game kerja dari pelajaran pemain: kata yang perlu diulang, lalu kata hari terakhir, lalu soal bunpou. Murni.
import { uraiKata } from './soal.mjs';
import { bagiSesi } from './sesi.mjs';
import { kunciKata } from './paham-ulang.mjs';

const satu = (a, acak) => a[Math.floor(acak() * a.length)];
const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** Furigana satu kata: okurigana di depan dan belakang yang sama dilepas dulu. 食べる/たべる -> <ruby>食<rt>た</rt></ruby>べる */
export function rubyKata(kata, kana) {
  if (!kana || kata === kana || !/[\u3400-\u9fff々]/.test(kata)) return kata;
  let a = 0, b = 0; while (a < kata.length - 1 && kata[a] === kana[a]) a++; while (b < kata.length - a - 1 && kana.length - b > a + 1 && kata[kata.length - 1 - b] === kana[kana.length - 1 - b]) b++;
  return `${kata.slice(0, a)}<ruby>${kata.slice(a, kata.length - b)}<rt>${kana.slice(a, kana.length - b)}</rt></ruby>${b ? kata.slice(-b) : ''}`;
}
/** Arti pendek untuk ditulis di kotak: pilihan pertama, tanpa keterangan dalam kurung. */
export const artiPendek = (arti) => { const p = arti.replace(/\s*[(（][^)）]*[)）]/g, '').split(/[;；/]/).map((x) => x.trim()).filter(Boolean)[0] || arti; return p.length > 26 ? p.split(',')[0].trim() : p; };

const selang = (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean);
const jadi = (k) => { const u = uraiKata(k); return { kunci: k.front, jp: k.front, kana: u.kana || k.front, html: rubyKata(k.front, u.kana), arti: artiPendek(u.arti) }; };

/**
 * kartu = data satu tingkat, langkah = { hari: [langkah selesai] }, tempo = kunci yang jatuh tempo, lupa = kata yang salah di shift sebelumnya.
 * campur = selang-seling dengan kata dan bunpou hari-hari sebelumnya, untuk yang main berkali-kali di hari yang sama.
 * Hasil { kata, bunpou, hari } dari yang sudah dipelajari saja; belum belajar = kosong.
 */
export function bahanKerja({ kartu, bank, langkah = {}, tempo = [], lupa = [], campur = false, acak = Math.random, maks = 26 }) {
  const hariKe = Object.keys(langkah).map(Number).filter((h) => (langkah[h] || []).some((l) => /^sesi/.test(l))).sort((a, b) => b - a), dipelajari = new Map();
  for (const h of hariKe) bagiSesi(kartu.filter((k) => k.jenis === 'kotoba' && k.day === h)).forEach((s, i) => { if (langkah[h].includes('sesi' + (i + 1))) for (const k of s) if (!dipelajari.has(k.front)) dipelajari.set(k.front, k); });
  const ulang = kocok([...new Set([...lupa, ...tempo.filter(kunciKata)])].filter((k) => dipelajari.has(k)), acak).slice(0, 9), baru = kocok([...dipelajari.values()].filter((k) => k.day === hariKe[0] && !ulang.includes(k.front)), acak), lama = kocok([...dipelajari.values()].filter((k) => k.day !== hariKe[0] && !ulang.includes(k.front)), acak);
  const kata = [], arti = new Set(); for (const k of [...ulang.map((f) => dipelajari.get(f)), ...(campur ? selang(lama, baru) : [...baru, ...lama])]) { const x = jadi(k); if (kata.length < maks && !arti.has(x.arti)) { arti.add(x.arti); kata.push(x); } }
  const hariBp = hariKe.filter((h) => (langkah[h] || []).includes('bunpou')), semua = ((bank && bank.lengkapi) || []).filter((x) => hariBp.includes(x.d) && !x.u), bp = (x) => 'bp:' + x.k, wajib = semua.filter((x) => tempo.includes(bp(x))), hariIni = semua.filter((x) => x.d === hariBp[0]);
  const bunpou = [...new Set([...kocok(wajib, acak), ...(campur ? selang(kocok(semua.filter((x) => x.d !== hariBp[0]), acak), kocok(hariIni, acak)) : kocok(hariIni, acak))])].slice(0, 3).map((x) => ({ kunci: bp(x), k: x.k, p: x.p, t: x.t }));
  return { kata, bunpou, hari: hariKe[0] || 0 };
}

/** Kata dasar N5 untuk pemain yang belum belajar apa pun, jadi shift pertama sudah ada kosakatanya. */
export const KATA_AWAL = '行く 父 音楽 飛行機 部屋 黒 地図 星 書く 雪 学生 買う 映画 公園 会社 荷物 辞書 魚 教室 車 口 頭 冷たい 猫 道 青い 暗い 冬 山 食べ物 新しい 走る 手紙 多い 靴 窓 空港 毎日 足 花屋 甘い 牛乳 紙 店 絵 目 歌う 速い 聞く 金曜日 本屋 休み 朝ご飯 冷蔵庫 夜 天気 犬 安い 朝 広い 言う 座る 日本語'.split(' ');
/** `awal: true` = kata ini belum dipelajari di aplikasi, jadi jangan dicatat ke jadwal ulang. */
export function bahanAwal({ kartu, lupa = [], acak = Math.random, maks = 26 }) {
  const ada = new Map(kartu.filter((k) => k.jenis === 'kotoba' && KATA_AWAL.includes(k.front)).map((k) => [k.front, k])), dulu = lupa.filter((f) => ada.has(f)), kata = [...dulu, ...kocok([...ada.keys()].filter((f) => !dulu.includes(f)), acak)].slice(0, maks).map((f) => jadi(ada.get(f)));
  return { kata, bunpou: [], hari: 0, awal: true };
}

/**
 * Kata untuk ditulis: { ...kata, cara: 'kana' | 'katakana' | 'kanji', huruf: [{ k, s }] }. gores = { huruf: { s: [jalur] } }.
 * N5 menulis seluruh kata pendek dengan kana; tingkat lain menulis satu kanji dari katanya.
 */
export function bahanTulis({ kata, tingkat, gores, acak = Math.random }) {
  const h = []; for (const x of kocok(kata, acak)) {
    if (tingkat === 'N5') { const k = [...x.kana]; if (k.length >= 2 && k.length <= 3 && k.every((c) => gores[c])) h.push({ ...x, cara: /^[\u30a0-\u30ff]+$/.test(x.kana) ? 'katakana' : 'kana', huruf: k.map((c) => ({ k: c, s: gores[c].s })) }); }
    else { const k = [...x.jp].filter((c) => /[\u3400-\u9fff]/.test(c) && gores[c] && gores[c].s.length <= 13); if (k.length) { const c = satu(k, acak); h.push({ ...x, cara: 'kanji', huruf: [{ k: c, s: gores[c].s }] }); } }
  } return h.slice(0, 3);
}
