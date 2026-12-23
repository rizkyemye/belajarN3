// Choukai harian: 3 soal dengar per hari. Murni; suara diputar oleh layar.
//   1) percakapan (bank percakapan berurutan; setelah habis, bacaan Dokkai lama diperdengarkan)  2) tanggapan cepat  3) kalimat dari kata hari itu
import { paketDialog, paketDengar } from './dengar.mjs';
import { paketCepat } from './ujian.mjs';

const giliran = (daftar, hari) => (Array.isArray(daftar) && daftar.length ? [daftar[(hari - 1) % daftar.length]] : []);

function soalCerita(e, acak) {
  if (!e || !e.soal || !e.soal.length) return [];
  const baris = (e.teks.replace(/\n/g, '').match(/[^。！？]+[。！？]+[」』]?|[^。！？]+$/g) || []).map((t) => ({ p: 'A', t: t.trim() }));
  const q = e.soal[0];
  return paketDialog([{ baris, tanya: q.tanya, pilihan: q.pilihan, benar: q.benar }], 1, acak).map((s) => ({ ...s, label: 'Dengarkan cerita', contoh: e.teks, contohArti: e.arti || '' }));
}

export function paketChoukai({ hari, dialog, cepat, dokkai = () => null, kotoba = [], kolam = [] }, acak = Math.random) {
  const n = Array.isArray(dialog) ? dialog.length : 0;
  const cerita = hari > n ? soalCerita(dokkai(hari - n), acak) : [];
  return [
    ...(cerita.length ? cerita : paketDialog(giliran(dialog, hari), 1, acak)),
    ...paketCepat(giliran(cepat, hari), 1, acak),
    ...paketDengar(kotoba, 1, kolam, acak),
  ];
}
