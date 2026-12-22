// Latihan mendengar (聴解): kalimat contoh diucapkan, pilih terjemahannya. Murni; suara diputar oleh layar lewat ucap.mjs.
import { uraiKata } from './soal.mjs';

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function soalDengar(kata, kolam, acak = Math.random) {
  const u = uraiKata(kata);
  if (!u.contoh || !u.contohArti) return null;
  const pakai = new Set([u.contohArti]), pengecoh = [];
  for (const c of kocok(kolam, acak)) {
    if (pengecoh.length === 3) break;
    if (c === kata) continue;
    const a = uraiKata(c).contohArti;
    if (!a || pakai.has(a)) continue;
    pakai.add(a); pengecoh.push(a);
  }
  if (pengecoh.length < 3) return null;
  const pilihan = kocok([u.contohArti, ...pengecoh], acak);
  return { tipe: 'dengar', label: 'Dengarkan, lalu pilih artinya', tanya: 'Putar dan dengarkan kalimatnya', suara: u.contoh, pilihan, benar: pilihan.indexOf(u.contohArti), kunci: u.front, contoh: u.contoh, contohArti: u.contohArti };
}

/** `jumlah` soal dengar dari `daftar` (kata tanpa contoh dilewati). */
export function paketDengar(daftar, jumlah, kolam, acak = Math.random) {
  const hasil = [];
  for (const k of kocok(daftar, acak)) {
    if (hasil.length >= jumlah) break;
    const s = soalDengar(k, kolam, acak);
    if (s) hasil.push(s);
  }
  return hasil;
}

/** Soal dari dialog pendek (`aset/v2/dengar-dialog.json`): `suara` = daftar baris {p, t} yang diputar bergantian. */
export function paketDialog(dialog, jumlah, acak = Math.random) {
  if (!Array.isArray(dialog) || jumlah <= 0) return [];
  return kocok(dialog, acak).slice(0, jumlah).map((d) => {
    const pilihan = kocok(d.pilihan, acak);
    return { tipe: 'dengar', label: 'Dengarkan percakapan', tanya: d.tanya, suara: d.baris, suaraId: d.id, pilihan, benar: pilihan.indexOf(d.pilihan[d.benar]), kunci: '', contoh: d.baris.map((b) => `${b.p}: ${b.t}`).join(' / '), contohArti: '' };
  });
}
