// Latihan mendengar (聴解): kalimat contoh diucapkan, pilih terjemahannya. Murni; suara diputar oleh layar lewat ucap.mjs.
import { uraiKata } from './soal.mjs';

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Id rekaman dari isi kalimatnya (FNV-1a), jadi rekaman tidak pernah tertukar walau urutan data berubah. */
const sidik = (teks) => { let h = 0x811c9dc5; for (const c of teks) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); };
export const idKalimat = (teks) => 'kl-' + sidik(teks);
/** Id rekaman satu kata, dari bacaannya (lihat bacaanKata). */
export const idKata = (bacaan) => 'kt-' + sidik(bacaan);
/** Id rekaman ucapan game kerja: kalimat yang sama diucapkan orang berbeda = rekaman berbeda. */
export const idGame = (suara, teks) => 'gm-' + sidik(suara + '|' + teks);
/** Bacaan yang direkam: pilihan pertama, tanpa tanda 〜, kurung, dan spasi. */
export const bacaanKata = (kana) => String(kana || '').replace(/[（(].*?[)）]/g, '').split(/[・、,;；／/]/)[0].replace(/[〜～\s　]/g, '');
/** Potong bacaan jadi kalimat; titik di dalam 「」 tidak memotong. */
export function pecahKalimat(teks) {
  const hasil = []; let kini = '', dalam = 0;
  const simpan = () => { if (kini.trim()) hasil.push(kini.trim()); kini = ''; };
  for (const c of String(teks || '')) {
    if (c === '\n') { simpan(); dalam = 0; continue; }
    kini += c;
    if (c === '「' || c === '『') dalam++; else if (c === '」' || c === '』') dalam = Math.max(0, dalam - 1);
    if (!dalam && /[。！？]/.test(c)) simpan();
  }
  simpan();
  return hasil;
}

export const REKAM_PER_HARI = 4;
/** Kata yang kalimat contohnya direkam: REKAM_PER_HARI kata pertama tiap hari yang punya contoh dan artinya. */
export function kataRekam(daftar) {
  const n = new Map();
  return daftar.filter((k) => {
    const u = uraiKata(k), ada = n.get(k.day) || 0;
    if (!u.contoh || !u.contohArti || ada >= REKAM_PER_HARI) return false;
    n.set(k.day, ada + 1);
    return true;
  });
}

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
  return { tipe: 'dengar', label: 'Dengarkan, lalu pilih artinya', tanya: 'Putar dan dengarkan kalimatnya', suara: [{ p: 'A', t: u.contoh }], suaraId: idKalimat(u.contoh), pilihan, benar: pilihan.indexOf(u.contohArti), kunci: u.front, contoh: u.contoh, contohArti: u.contohArti };
}

/** `jumlah` soal dengar dari `daftar` (kata tanpa contoh dilewati). Yang direkam didahulukan. */
export function paketDengar(daftar, jumlah, kolam, acak = Math.random) {
  const hasil = [], rekam = new Set(kataRekam(daftar));
  for (const k of [...kocok([...rekam], acak), ...kocok(daftar.filter((x) => !rekam.has(x)), acak)]) {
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
    return { tipe: 'dengar', label: 'Dengarkan percakapan', tanya: d.tanya, suara: d.baris, suaraId: d.id, pilihan, benar: pilihan.indexOf(d.pilihan[d.benar]), kunci: '', naskah: d.baris, contoh: d.baris.map((b) => `${b.p}: ${b.t}`).join(' / '), contohArti: '' };
  });
}
