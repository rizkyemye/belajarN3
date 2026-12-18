// Variables used by Scriptable. These must be at the very top of the file. Do not edit.
// icon-color: deep-purple; icon-glyph: language;

/* ============================================================================
   BelajarN3 — widget KOSAKATA (Scriptable, iPhone)

   Hanya menampilkan kosakata N3: kanji besar, bacaan, arti, dan contoh kalimat.
   Kata berganti tiap jam (sama di semua ukuran widget). Tanpa login.

   PASANG
   1. Install "Scriptable" dari App Store.
   2. Scriptable → tombol + → tempel seluruh isi file ini → beri nama "KosakataN3".
   3. Layar utama → tahan → + → Scriptable → pilih ukuran → Edit Widget →
      Script: KosakataN3.
   OPSIONAL  kolom "Parameter" di Edit Widget:
      (kosong) = semua kata · angka, mis. 5 = hanya kata Hari 5 ·
      "1-10" = kata Hari 1 sampai 10

   Data diambil dari situs dan disimpan di iPhone (diperbarui seminggu sekali),
   jadi widget tetap jalan saat offline. Ketuk widget = buka situs di Safari.
   ============================================================================ */

const SITUS = "https://rizkyemye.github.io/belajarN3/";
const DATA = SITUS + "aset/data.json";
const UMUR_CACHE_HARI = 7;

const WARNA = {
  latar1: new Color("#1e1b4b"), latar2: new Color("#4f46e5"),
  teks: Color.white(), redup: new Color("#c7d2fe"), aksen: new Color("#f9a8d4")
};

/* ---------- data ---------- */
const fm = FileManager.local();
const berkas = fm.joinPath(fm.documentsDirectory(), "belajarn3-kosakata.json");

function bacaCache() {
  try { return fm.fileExists(berkas) ? JSON.parse(fm.readString(berkas)) : null; } catch (e) { return null; }
}

function artiDari(x) {
  if (x.arti) return String(x.arti).trim();
  const baris = String(x.back || "").split("\n")[0];
  const m = baris.match(/^\S+\s+-\s+(.+)$/);                 // "けいざい - Ekonomi"
  return (m ? m[1] : baris).trim();
}

function contohDari(x) {
  const bagian = String(x.back || "").split("【Contoh Kalimat】");
  if (bagian.length < 2) return { jp: "", id: "" };
  const baris = bagian[1].split("\n").map((s) => s.trim()).filter(Boolean);
  return { jp: baris[0] || "", id: (baris[1] || x.contoh_id || "").replace(/^\(|\)$/g, "") };
}

function ringkas(semua) {
  return semua.filter((x) => x.jenis === "kotoba" && (x.kata_kanji || x.front) && (x.kata_kana || ""))
    .map((x) => {
      const c = contohDari(x);
      return { k: x.kata_kanji || x.front, y: x.kata_kana, a: artiDari(x), c: c.jp, ci: c.id, d: Number(x.day) || 0 };
    }).filter((x) => x.a);
}

async function muatKata() {
  const lama = bacaCache();
  const segar = lama && (Date.now() - lama.waktu) < UMUR_CACHE_HARI * 86400000 && lama.kata && lama.kata.length;
  if (segar) return lama.kata;
  try {
    const r = new Request(DATA);
    const kata = ringkas(await r.loadJSON());
    if (kata.length) {
      try { fm.writeString(berkas, JSON.stringify({ waktu: Date.now(), kata: kata })); } catch (e) {}
      return kata;
    }
  } catch (e) { /* offline: pakai simpanan lama */ }
  return lama && lama.kata ? lama.kata : [];
}

/* "5" → Hari 5 · "1-10" → Hari 1..10 · kosong → semua */
function saringHari(kata, param) {
  const p = String(param || "").trim();
  if (!p) return kata;
  const m = p.match(/^(\d+)\s*-\s*(\d+)$/) || p.match(/^(\d+)$/);
  if (!m) return kata;
  const a = Number(m[1]), b = Number(m[2] || m[1]);
  const hasil = kata.filter((x) => x.d >= Math.min(a, b) && x.d <= Math.max(a, b));
  return hasil.length ? hasil : kata;
}

/* kata yang sama untuk satu jam penuh; n kata berurutan yang tersebar */
function pilih(kata, jumlah, kini) {
  const jam = Math.floor(kini.getTime() / 3600000);
  const dasar = (jam * 2654435761) % kata.length;
  const hasil = [];
  for (let i = 0; i < Math.min(jumlah, kata.length); i++) hasil.push(kata[(dasar + i * 131) % kata.length]);
  return hasil;
}

/* ---------- tampilan ---------- */
function teks(induk, isi, ukuran, warna, tebal, baris) {
  const t = induk.addText(String(isi));
  t.font = tebal ? Font.boldSystemFont(ukuran) : Font.systemFont(ukuran);
  t.textColor = warna || WARNA.teks;
  t.lineLimit = baris || 1;
  t.minimumScaleFactor = 0.6;
  return t;
}

function kepala(w, kini, ket) {
  const atas = w.addStack();
  atas.centerAlignContent();
  teks(atas, "BelajarN3 · 単語", 11, WARNA.aksen, true);
  atas.addSpacer();
  if (ket) teks(atas, ket, 10, WARNA.redup);
}

function bangun(kelas, daftar, kini, pesan) {
  const w = new ListWidget();
  w.url = SITUS + "n3/#study";
  const jamBerikut = new Date(Math.floor(kini.getTime() / 3600000) * 3600000 + 3600000);
  w.refreshAfterDate = jamBerikut;

  if (!daftar.length) {
    teks(w, "Kosakata belum termuat", 13, WARNA.teks, true);
    teks(w, pesan || "Buka sekali dengan internet aktif.", 11, WARNA.redup, false, 2);
    return w;
  }
  const k = daftar[0];

  if (kelas === "accessoryCircular") {
    teks(w, k.k, 20, WARNA.teks, true);
    return w;
  }
  if (kelas === "accessoryRectangular" || kelas === "accessoryInline") {
    teks(w, k.k + "  " + k.y, 14, WARNA.teks, true);
    teks(w, k.a, 12, WARNA.redup);
    return w;
  }

  const g = new LinearGradient();
  g.colors = [WARNA.latar1, WARNA.latar2];
  g.locations = [0, 1];
  w.backgroundGradient = g;
  w.setPadding(14, 16, 12, 16);

  if (kelas === "large") {
    kepala(w, kini, "Hari " + (k.d || "-") + "+");
    w.addSpacer(8);
    daftar.slice(0, 5).forEach((x, i) => {
      const baris = w.addStack();
      baris.centerAlignContent();
      const kiri = baris.addStack(); kiri.layoutVertically();
      teks(kiri, x.k, 24, WARNA.teks, true);
      teks(kiri, x.y, 12, WARNA.aksen);
      baris.addSpacer(10);
      const kanan = baris.addStack(); kanan.layoutVertically();
      teks(kanan, x.a, 14, WARNA.teks, true, 2);
      if (x.c) teks(kanan, x.c, 10, WARNA.redup, false, 2);
      if (i < 4) w.addSpacer(9);
    });
    w.addSpacer();
    return w;
  }

  kepala(w, kini, k.d ? "Hari " + k.d : "");
  w.addSpacer(kelas === "small" ? 6 : 4);
  if (kelas === "small") {
    teks(w, k.k, 34, WARNA.teks, true);
    teks(w, k.y, 14, WARNA.aksen);
    w.addSpacer(4);
    teks(w, k.a, 13, WARNA.teks, true, 2);
    w.addSpacer();
    return w;
  }
  // medium
  const isi = w.addStack();
  const kiri = isi.addStack(); kiri.layoutVertically();
  teks(kiri, k.k, 38, WARNA.teks, true);
  teks(kiri, k.y, 15, WARNA.aksen);
  isi.addSpacer(14);
  const kanan = isi.addStack(); kanan.layoutVertically();
  teks(kanan, k.a, 16, WARNA.teks, true, 2);
  if (k.c) {
    kanan.addSpacer(4);
    teks(kanan, k.c, 12, WARNA.redup, false, 2);
    if (k.ci) teks(kanan, k.ci, 10, WARNA.redup, false, 2);
  }
  w.addSpacer();
  return w;
}

/* ---------- jalan ---------- */
async function main() {
  const kini = new Date();
  const param = (args && args.widgetParameter) || "";
  const kata = saringHari(await muatKata(), param);

  if (config.runsInWidget) {
    const kelas = config.widgetFamily || "medium";
    Script.setWidget(bangun(kelas, pilih(kata, kelas === "large" ? 5 : 1, kini), kini));
    return;
  }

  const m = new Alert();
  m.title = "BelajarN3 · Kosakata";
  ["Pratinjau sedang", "Pratinjau kecil", "Pratinjau besar", "Muat ulang data kata"].forEach((x) => m.addAction(x));
  m.addCancelAction("Tutup");
  const pilihan = await m.present();
  if (pilihan === 3) {
    if (fm.fileExists(berkas)) fm.remove(berkas);
    const baru = await muatKata();
    const a = new Alert(); a.title = baru.length ? baru.length + " kata dimuat ✓" : "Gagal memuat (cek internet)"; a.addAction("OK"); await a.present();
    return;
  }
  if (pilihan < 0 || pilihan > 2) return;
  const kelas = ["medium", "small", "large"][pilihan];
  const w = bangun(kelas, pilih(kata, kelas === "large" ? 5 : 1, kini), kini);
  if (kelas === "small") await w.presentSmall();
  else if (kelas === "large") await w.presentLarge();
  else await w.presentMedium();
}

await main();
Script.complete();
