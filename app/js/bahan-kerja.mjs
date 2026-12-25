// Bahan game kerja dari pelajaran pemain: kata yang perlu diulang, lalu kata hari terakhir, lalu soal bunpou. Murni.
import { uraiKata } from './soal.mjs';
import { bagiSesi } from './sesi.mjs';
import { kunciKata } from './paham-ulang.mjs';

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** Furigana satu kata: okurigana di depan dan belakang yang sama dilepas dulu. 食べる/たべる -> <ruby>食<rt>た</rt></ruby>べる */
export function rubyKata(kata, kana) {
  if (!kana || kata === kana || !/[\u3400-\u9fff々]/.test(kata)) return kata;
  let a = 0, b = 0; while (a < kata.length - 1 && kata[a] === kana[a]) a++; while (b < kata.length - a - 1 && kana.length - b > a + 1 && kata[kata.length - 1 - b] === kana[kana.length - 1 - b]) b++;
  return `${kata.slice(0, a)}<ruby>${kata.slice(a, kata.length - b)}<rt>${kana.slice(a, kana.length - b)}</rt></ruby>${b ? kata.slice(-b) : ''}`;
}
/** Arti pendek untuk ditulis di kotak: pilihan pertama, tanpa keterangan dalam kurung. */
export const artiPendek = (arti) => { const p = arti.replace(/\s*[(（][^)）]*[)）]/g, '').split(/[;；/]/).map((x) => x.trim()).filter(Boolean)[0] || arti; return p.length > 26 ? p.split(',')[0].trim() : p; };

/**
 * kartu = data satu tingkat, langkah = { hari: [langkah selesai] }, tempo = kunci yang jatuh tempo, lupa = kata yang salah di shift sebelumnya.
 * Hasil { kata, bunpou, hari } dari yang sudah dipelajari saja; belum belajar = kosong.
 */
export function bahanKerja({ kartu, bank, langkah = {}, tempo = [], lupa = [], acak = Math.random, maks = 26 }) {
  const hariKe = Object.keys(langkah).map(Number).filter((h) => (langkah[h] || []).some((l) => /^sesi/.test(l))).sort((a, b) => b - a), dipelajari = new Map();
  for (const h of hariKe) bagiSesi(kartu.filter((k) => k.jenis === 'kotoba' && k.day === h)).forEach((s, i) => { if (langkah[h].includes('sesi' + (i + 1))) for (const k of s) if (!dipelajari.has(k.front)) dipelajari.set(k.front, k); });
  const jadi = (k) => { const u = uraiKata(k); return { kunci: k.front, jp: k.front, kana: u.kana || k.front, html: rubyKata(k.front, u.kana), arti: artiPendek(u.arti) }; };
  const ulang = kocok([...new Set([...lupa, ...tempo.filter(kunciKata)])].filter((k) => dipelajari.has(k)), acak).slice(0, 9), baru = kocok([...dipelajari.values()].filter((k) => k.day === hariKe[0] && !ulang.includes(k.front)), acak), lama = kocok([...dipelajari.values()].filter((k) => k.day !== hariKe[0] && !ulang.includes(k.front)), acak);
  const kata = [], arti = new Set(); for (const k of [...ulang.map((f) => dipelajari.get(f)), ...baru, ...lama]) { const x = jadi(k); if (kata.length < maks && !arti.has(x.arti)) { arti.add(x.arti); kata.push(x); } }
  const hariBp = hariKe.filter((h) => (langkah[h] || []).includes('bunpou')), semua = ((bank && bank.lengkapi) || []).filter((x) => hariBp.includes(x.d) && !x.u), bp = (x) => 'bp:' + x.k, wajib = semua.filter((x) => tempo.includes(bp(x))), hariIni = semua.filter((x) => x.d === hariBp[0]);
  const bunpou = [...new Set([...kocok(wajib, acak), ...kocok(hariIni, acak)])].slice(0, 3).map((x) => ({ kunci: bp(x), k: x.k, p: x.p, t: x.t }));
  return { kata, bunpou, hari: hariKe[0] || 0 };
}
