// Simulasi hari ujian: tiga bagian berwaktu (kosakata, tata bahasa, bacaan) dari materi yang sudah terbuka, dengan penilaian ala JLPT.
import { soalDokkai, kunciChoukai } from './paham-ulang.mjs';
import { kosakataUjian } from './kosakata-soal.mjs';
import { jenisUjian } from './choukai-jenis.mjs';
import { buatPaket } from './soal.mjs';
import { paketDengar, paketDialog } from './dengar.mjs';
import { paketBunpou } from './bunpou-soal.mjs';

export const BATAS_TOTAL = 0.6;         // lulus total >= 60%
export const BATAS_BAGIAN = 19 / 60;    // tiap bagian >= 19/60 (batas minimum JLPT)
const TABEL = {
  N5: { goi: 25, bunpou: 12, bacaan: 3, dengar: 8, menit: [15, 10, 15], menitDengar: 8 },
  N4: { goi: 30, bunpou: 15, bacaan: 3, dengar: 10, menit: [20, 15, 20], menitDengar: 10 },
  N3: { goi: 35, bunpou: 18, bacaan: 4, dengar: 12, menit: [20, 15, 25], menitDengar: 12 },
};
/** Jumlah percakapan di bagian mendengar simulasi ujian: separuh soal; sisanya kalimat pendek. */
export const DIALOG_UJIAN = Object.fromEntries(Object.entries(TABEL).map(([lv, t]) => [lv, Math.ceil(t.dengar / 2)]));
export const NAMA_BAGIAN = { goi: 'Kosakata (語彙)', bunpou: 'Tata bahasa (文法)', dokkai: 'Bacaan (読解)', dengar: 'Mendengar (聴解)' };

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const bagiBack = (b) => {
  const [arti, ...sisa] = String(b.back).split('\n\n');
  const baris = sisa.join('\n').replace('【Contoh Kalimat】', '').trim().split('\n').map((l) => l.trim()).filter(Boolean);
  return { arti: arti.trim(), contoh: baris[0] || '', contohArti: (baris[1] || '').replace(/^[(（]\s*|\s*[)）]$/g, '') };
};

// Pola yang artinya berdekatan: tidak boleh jadi pengecoh satu sama lain, karena bisa sama-sama benar.
const MIRIP = ['からには 以上は ことから ものだから', 'しかない ほかない ざるを得ない ないわけにはいかない ずにはすまない', '最中に 間に うちに', 'わりに にしては', 'くせに ものの ながらも にしても とはいえ といっても からといって', 'とたんに と同時に ところへ 次第', 'としたら ようなら', 'につれて にしたがって に伴って とともに',
  'において における', 'をもとに に基づいて', '上に だけでなく ばかりか のみならず ばかりでなく に加えて はもとより', 'たきり て以来', 'てしょうがない てたまらない てならない', '向け 向き', 'によって による によっては 次第で に応じて', 'を通じて を通して', 'のではないか に違いない かもしれない はずだ に決まっている',
  'んだって ということだ とか', 'べきではない ものではない', 'といったら どんなに〜ことか', 'ことになっている べきだ', 'ても構わない ことはない', 'たびに たびごとに ごとに', 'にかけて にわたって', 'わけではない とは言えない とは限らない', 'おかげで せいで ために ため', 'つもりだ つもりだった つもりで'].map((g) => new Set(g.split(' ')));
const mirip = (a, b) => MIRIP.some((g) => g.has(a) && g.has(b));

/** Satu soal "arti pola tata bahasa" 4 pilihan; null bila pengecoh kurang. */
export function soalBunpou(b, kolam, acak = Math.random) {
  const u = bagiBack(b), pakai = new Set([u.arti]), pengecoh = [];
  for (const c of kocok(kolam, acak)) {
    if (pengecoh.length === 3) break;
    if (c === b || mirip(inti(c.front), inti(b.front))) continue;
    const a = bagiBack(c).arti;
    if (!a || pakai.has(a)) continue;
    pakai.add(a); pengecoh.push(a);
  }
  if (pengecoh.length < 3) return null;
  const pilihan = kocok([u.arti, ...pengecoh], acak);
  return { tipe: 'bunpou', label: 'Apa arti pola ini?', tanya: b.front, pilihan, benar: pilihan.indexOf(u.arti), kunci: '', contoh: u.contoh, contohArti: u.contohArti };
}

const polaBersih = (t) => /^[\u3041-\u3096\u30a1-\u30fc\u4e00-\u9fff]+$/.test(t) && /[\u3041-\u3096\u30a1-\u30fc]/.test(t);   // hanya kana/kanji, minimal satu kana (buang label seperti "使役" atau "い形容詞 + です")
const inti = (front) => String(front).replace(/[（(][^）)]*[）)]/g, '').split(/[\/／]/)[0].replace(/^[〜～\s]+|[〜～\s]+$/g, '');

/** Soal isian: kalimat contoh dengan pola dikosongkan; pengecoh = pola lain yang tidak ada di kalimat. Null bila pola tak ditemukan. */
export function soalIsian(b, kolam, acak = Math.random) {
  const u = bagiBack(b), inti1 = inti(b.front);
  if (inti1.length < 2 || !polaBersih(inti1) || !u.contoh.includes(inti1)) return null;
  const pakai = new Set([inti1]), pengecoh = [];
  for (const c of kocok(kolam, acak)) {
    if (pengecoh.length === 3) break;
    const t = inti(c.front);
    if (c === b || t.length < 2 || !polaBersih(t) || pakai.has(t) || u.contoh.includes(t) || mirip(t, inti1)) continue;
    pakai.add(t); pengecoh.push(t);
  }
  if (pengecoh.length < 3) return null;
  const pilihan = kocok([inti1, ...pengecoh], acak);
  return { tipe: 'bunpou-isian', label: 'Lengkapi kalimat', tanya: u.contoh.replace(inti1, '＿＿＿'), pilihan, benar: pilihan.indexOf(inti1), kunci: '', contoh: u.contoh, contohArti: u.contohArti };
}

/** Susun ujian dari materi hari 1..hariBuka. Bagian yang materinya tak cukup tetap ada tetapi lebih pendek. */
/** Soal tanggapan cepat (即時応答): satu kalimat didengar, pilih balasan yang tepat. `b` = balasan benar, `s` = dua pengecoh. */
export function paketCepat(daftar, jumlah, acak = Math.random) {
  return kocok(daftar || [], acak).slice(0, jumlah).map((x) => {
    const pilihan = kocok([x.b, ...x.s], acak);
    return { tipe: 'dengar', label: 'Tanggapan cepat', tanya: 'Dengarkan, lalu pilih balasan yang tepat', suara: [{ p: 'A', t: x.u }], suaraId: x.id, pilihan, benar: pilihan.indexOf(x.b), kunci: '', naskah: [{ p: 'Dia', t: x.u, a: x.ua }, { p: 'Kamu', t: x.b, a: x.ba }], contoh: x.u, contohArti: x.b };
  });
}

/**
 * Percakapan bagian mendengar: separuhnya percakapan panjang (`panjang` = satu per hari, seperti choukai harian) dari hari yang sudah lewat,
 * sisanya percakapan pendek umum. Hari ini tidak diambil supaya choukai harian tidak bocor. Yang panjang di akhir, seperti JLPT.
 */
export function dialogUjian({ umum, panjang, hariBuka, jumlah }, acak = Math.random) {
  const lewat = (panjang || []).slice(0, Math.max(0, hariBuka - 1)).map((d, i) => ({ d, hari: i + 1 }));
  const p = kocok(lewat, acak).slice(0, Math.ceil(jumlah / 2)).map(({ d, hari }) => ({ ...paketDialog([d], 1, acak)[0], kunci: kunciChoukai(hari, 'd') }));
  return [...paketDialog(umum, jumlah - p.length, acak), ...p];
}

export function susunUjian(data, level, hariBuka, acak = Math.random, { dengar = false, dialog = [], cepat = [], bunpouSoal = null, panjang = [], ke = null, jenis = null } = {}) {
  const t = TABEL[level] || TABEL.N3;
  const hari = Array.from({ length: Math.max(0, hariBuka) }, (_, i) => i + 1);
  const kotoba = hari.flatMap((n) => data.hari(n).kotoba);
  const bunpou = hari.flatMap((n) => data.hari(n).bunpou);
  const jlpt = kosakataUjian(data.kosakataSoal, hariBuka, 5, acak);   // N3: 5 kata mirip + 5 pemakaian kata, seperti JLPT
  const goi = [...buatPaket(kotoba, t.goi - jlpt.length, data.semua, acak), ...jlpt];
  const bank = paketBunpou(bunpouSoal, hariBuka, { lengkapi: Math.ceil(t.bunpou / 4), bintang: Math.ceil(t.bunpou / 4) }, acak).slice(0, Math.floor(t.bunpou / 2));   // gaya JLPT asli: lengkapi + bintang
  const bp = [...bank, ...kocok(bunpou, acak).map((b, i) => (i % 2 ? soalBunpou(b, bunpou, acak) : soalIsian(b, bunpou, acak) || soalBunpou(b, bunpou, acak))).filter(Boolean)].slice(0, t.bunpou);
  const stok = panjang || [];   // satu bacaan panjang menggantikan satu bacaan biasa; `ke` = nomor ujian (0..), supaya bergiliran dan tidak berulang
  const panjangPilih = Number.isInteger(ke) && stok.length ? [stok[ke % stok.length]] : kocok(stok, acak).slice(0, 1);
  const bacaan = [...kocok(hari.map((n) => data.dokkai(n)).filter(Boolean), acak).slice(0, t.bacaan - panjangPilih.length), ...panjangPilih];
  const dok = bacaan.flatMap((e) => e.soal.map((_, i) => soalDokkai(e, i, acak, true)));
  const [m1, m2, m3] = t.menit.map((m) => m * 60);
  const bagian = [{ id: 'goi', nama: NAMA_BAGIAN.goi, detik: m1, paket: goi }, { id: 'bunpou', nama: NAMA_BAGIAN.bunpou, detik: m2, paket: bp }, { id: 'dokkai', nama: NAMA_BAGIAN.dokkai, detik: m3, paket: dok }];
  if (dengar) {
    const cp = paketCepat(cepat, Math.floor((t.dengar - dialog.length) / 2), acak);
    const lain = jenisUjian(jenis, hariBuka, t.dengar - dialog.length - cp.length, (h) => kunciChoukai(h, 'k'), acak);   // situasi dan inti pembicaraan; hari awal dilengkapi kalimat pendek
    bagian.push({ id: 'dengar', nama: NAMA_BAGIAN.dengar, detik: t.menitDengar * 60, paket: [...dialog, ...lain, ...cp, ...paketDengar(kotoba, Math.max(0, t.dengar - dialog.length - cp.length - lain.length), data.semua, acak)] });
  }
  return { bagian };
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
