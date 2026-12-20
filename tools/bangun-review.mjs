// Bangun docs/review-konten.md dari data aktual: contoh dokkai, semua dialog mendengar, dan pola bunpou tambahan.
// Pakai: node tools/bangun-review.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const akar = new URL('../', import.meta.url);
const baca = (p) => JSON.parse(fs.readFileSync(new URL(p, akar), 'utf8'));
const CEK = '- [ ] Alami  - [ ] Level sesuai  - [ ] Soal tepat  Catatan: ';

export function bangunReview() {
  const o = ['# Lembar review konten (untuk penutur Jepang)', '',
    'Semua teks di bawah ditulis oleh AI dan belum dicek penutur asli. Mohon tandai kalimat yang janggal, salah tata bahasa, atau tidak alami. Cukup tulis hari/ID dan perbaikannya.', '',
    '**Pertanyaan utama per teks:** (1) apakah kalimatnya alami? (2) apakah tingkat kesulitannya sesuai level? (3) apakah soal dan jawaban benarnya tepat?', ''];
  for (const lv of ['n3', 'n4', 'n5']) {
    const d = baca(`aset/v2/dokkai-${lv}.json`);
    const pilih = [0, 1, 2, 3].map((i) => d[Math.min(d.length - 1, Math.floor((i * d.length) / 4))]);
    o.push(`## Dokkai ${lv.toUpperCase()} (contoh ${pilih.length} dari ${d.length} hari)`, '');
    for (const e of pilih) {
      o.push(`### Hari ${e.hari}: ${e.judul}`, '', e.teks, '');
      e.soal.forEach((s, i) => { o.push(`${i + 1}. ${s.tanya}`); s.pilihan.forEach((p, k) => o.push(`   - ${k === s.benar ? `**${p}** (benar)` : p}`)); });
      o.push('', CEK, '');
    }
  }
  const dl = baca('aset/v2/dengar-dialog.json');
  o.push('## Dialog mendengar (semua)', '');
  for (const lv of ['N5', 'N4', 'N3']) for (const x of dl[lv]) {
    o.push(`### ${lv} ${x.id}`, '');
    for (const b of x.baris) o.push(`${b.p}: ${b.t}`, '');
    const lain = x.pilihan.filter((_, k) => k !== x.benar).join(' / ');
    o.push(`Soal: ${x.tanya} → **${x.pilihan[x.benar]}** (lainnya: ${lain})`, '', CEK, '');
  }
  for (const lv of ['n5', 'n4']) {
    const s = baca(`tools/sumber/bunpou-${lv}.json`);
    o.push(`## Pola bunpou tambahan ${lv.toUpperCase()} (${s.length} pola)`, '');
    for (const e of s) { const [arti, , jp, id] = e.back.split('\n'); o.push(`- **${e.front}** (hari ${e.day}) — ${arti}: ${jp} ${id}`); }
    o.push('', '- [ ] Pola dan contoh alami  Catatan: ', '');
  }
  return o.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) fs.writeFileSync(new URL('docs/review-konten.md', akar), bangunReview());
