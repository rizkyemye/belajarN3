// Simulasi hari ujian: tiga bagian berwaktu (kosakata, tata bahasa, bacaan) dari materi yang sudah terbuka, dengan penilaian ala JLPT.
import { buatPaket } from './soal.mjs';

export const BATAS_TOTAL = 0.6;         // lulus total >= 60%
export const BATAS_BAGIAN = 19 / 60;    // tiap bagian >= 19/60 (batas minimum JLPT)
const TABEL = {
  N5: { goi: 25, bunpou: 12, bacaan: 3, menit: [15, 10, 15] },
  N4: { goi: 30, bunpou: 15, bacaan: 3, menit: [20, 15, 20] },
  N3: { goi: 35, bunpou: 18, bacaan: 4, menit: [20, 15, 25] },
};
export const NAMA_BAGIAN = { goi: 'Kosakata (語彙)', bunpou: 'Tata bahasa (文法)', dokkai: 'Bacaan (読解)' };

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const bagiBack = (b) => {
  const [arti, ...sisa] = String(b.back).split('\n\n');
  const baris = sisa.join('\n').replace('【Contoh Kalimat】', '').trim().split('\n').map((l) => l.trim()).filter(Boolean);
  return { arti: arti.trim(), contoh: baris[0] || '', contohArti: (baris[1] || '').replace(/^[(（]\s*|\s*[)）]$/g, '') };
};

/** Satu soal "arti pola tata bahasa" 4 pilihan; null bila pengecoh kurang. */
export function soalBunpou(b, kolam, acak = Math.random) {
  const u = bagiBack(b), pakai = new Set([u.arti]), pengecoh = [];
  for (const c of kocok(kolam, acak)) {
    if (pengecoh.length === 3) break;
    if (c === b) continue;
    const a = bagiBack(c).arti;
    if (!a || pakai.has(a)) continue;
    pakai.add(a); pengecoh.push(a);
  }
  if (pengecoh.length < 3) return null;
  const pilihan = kocok([u.arti, ...pengecoh], acak);
  return { tipe: 'bunpou', label: 'Apa arti pola ini?', tanya: b.front, pilihan, benar: pilihan.indexOf(u.arti), kunci: '', contoh: u.contoh, contohArti: u.contohArti };
}

/** Susun ujian dari materi hari 1..hariBuka. Bagian yang materinya tak cukup tetap ada tetapi lebih pendek. */
export function susunUjian(data, level, hariBuka, acak = Math.random) {
  const t = TABEL[level] || TABEL.N3;
  const hari = Array.from({ length: Math.max(0, hariBuka) }, (_, i) => i + 1);
  const kotoba = hari.flatMap((n) => data.hari(n).kotoba);
  const bunpou = hari.flatMap((n) => data.hari(n).bunpou);
  const goi = buatPaket(kotoba, t.goi, data.semua, acak);
  const bp = kocok(bunpou, acak).map((b) => soalBunpou(b, bunpou, acak)).filter(Boolean).slice(0, t.bunpou);
  const bacaan = kocok(hari.map((n) => data.dokkai(n)).filter(Boolean), acak).slice(0, t.bacaan);
  const dok = bacaan.flatMap((e) => e.soal.map((q) => {
    const urut = kocok([0, 1, 2, 3], acak);
    return { tipe: 'dokkai', label: 'Soal bacaan', bacaan: { judul: e.judul, teks: e.teks }, tanya: q.tanya, pilihan: urut.map((i) => q.pilihan[i]), benar: urut.indexOf(q.benar), kunci: '', contoh: q.jelas || '', contohArti: '' };
  }));
  const [m1, m2, m3] = t.menit.map((m) => m * 60);
  return { bagian: [{ id: 'goi', nama: NAMA_BAGIAN.goi, detik: m1, paket: goi }, { id: 'bunpou', nama: NAMA_BAGIAN.bunpou, detik: m2, paket: bp }, { id: 'dokkai', nama: NAMA_BAGIAN.dokkai, detik: m3, paket: dok }] };
}

/** hasil = [{id, benar, total}]. Lulus bila total >= 60% dan tiap bagian >= 19/60. */
export function nilaiUjian(hasil) {
  const bagian = hasil.map((h) => { const persen = h.total ? h.benar / h.total : 0; return { ...h, persen, lulus: h.total > 0 && persen >= BATAS_BAGIAN }; });
  const benar = bagian.reduce((a, b) => a + b.benar, 0), total = bagian.reduce((a, b) => a + b.total, 0);
  const persen = total ? benar / total : 0;
  return { bagian, total: { benar, total, persen }, lulus: total > 0 && persen >= BATAS_TOTAL && bagian.every((b) => b.total === 0 || b.lulus) };
}

/** Sisa detik dari batas waktu; tidak pernah negatif. */
export const sisaDetik = (mulaiMs, batasDetik, kiniMs) => Math.max(0, Math.ceil(batasDetik - (kiniMs - mulaiMs) / 1000));
