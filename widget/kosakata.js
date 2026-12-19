// Variables used by Scriptable. These must be at the very top of the file. Do not edit.
// icon-color: deep-purple; icon-glyph: language;

/* ============================================================================
   BelajarN3 — widget KOSAKATA (Scriptable, iPhone)

   Hanya menampilkan kosakata N3: kanji besar, bacaan, arti, dan contoh kalimat,
   dengan latar gradien yang warnanya berganti tiap kata.
   Kata berganti tiap jam (sama di semua ukuran widget). Tanpa login.

   PASANG
   1. Install "Scriptable" dari App Store.
   2. Scriptable → tombol + → tempel seluruh isi file ini → beri nama "KosakataN3".
   3. Layar utama → tahan → + → Scriptable → pilih ukuran → Edit Widget →
      Script: KosakataN3.
   OPSIONAL  kolom "Parameter" di Edit Widget (boleh digabung, urutan bebas):
      (kosong)   = kata N3, semua hari
      N4 / N5    = pindah level (tiap level punya warna sendiri:
                   N5 hijau-teal · N4 biru · N3 ungu-pink)
      5          = hanya kata Hari 5        1-10 = kata Hari 1 sampai 10
      contoh: "N4"   "N5 1-10"   "N4 7"

   Data diambil dari situs dan disimpan di iPhone (diperbarui seminggu sekali),
   jadi widget tetap jalan saat offline. Ketuk widget = buka situs di Safari.
   ============================================================================ */

const SITUS = "https://rizkyemye.github.io/belajarN3/";
const BERKAS = { N3: "v2/data-n3.json", N4: "v2/data-n4.json", N5: "v2/data-n5.json" };   // daftar kata 30/hari yang sama dengan Peta
const UMUR_CACHE_HARI = 7;

/* Tema warna per level (tiap level 3 nuansa yang berganti tiap kata).
   a = warna atas, b = warna bawah, aksen = warna bacaan & hiasan */
const TEMA_LEVEL = {
  N5: [   // hijau-teal: segar, untuk pemula
    { a: "#064e3b", b: "#0d9488", aksen: "#a7f3d0" },
    { a: "#14532d", b: "#16a34a", aksen: "#bbf7d0" },
    { a: "#134e4a", b: "#0891b2", aksen: "#a5f3fc" }
  ],
  N4: [   // biru: tenang
    { a: "#172554", b: "#2563eb", aksen: "#bae6fd" },
    { a: "#1e3a8a", b: "#0284c7", aksen: "#e0f2fe" },
    { a: "#312e81", b: "#3b82f6", aksen: "#c7d2fe" }
  ],
  N3: [   // ungu-pink: sakura
    { a: "#2e1065", b: "#6d28d9", aksen: "#f9a8d4" },
    { a: "#831843", b: "#db2777", aksen: "#fbcfe8" },
    { a: "#3b0764", b: "#9333ea", aksen: "#f0abfc" }
  ]
};
const PUTIH = Color.white();
const REDUP = new Color("#ffffff", 0.72);
const KACA = new Color("#ffffff", 0.14);              // panel kaca di atas gradien

/* ---------- data ---------- */
const fm = FileManager.local();
const berkasCache = (level) => fm.joinPath(fm.documentsDirectory(), "belajarn3-kosakata-v2-" + level.toLowerCase() + ".json");

function bacaCache(level) {
  try { return fm.fileExists(berkasCache(level)) ? JSON.parse(fm.readString(berkasCache(level))) : null; } catch (e) { return null; }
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
  return semua.filter((x) => x.jenis === "kotoba" && (x.kata_kanji || x.front))
    .map((x) => {
      const c = contohDari(x);
      const k = x.kata_kanji || x.front;
      const y = x.kata_kana && x.kata_kana !== k ? x.kata_kana : "";   // kata tanpa kanji: tidak perlu bacaan ganda
      return { k: k, y: y, a: artiDari(x), c: c.jp, ci: c.id, d: Number(x.day) || 0 };
    }).filter((x) => x.a);
}

async function muatKata(level) {
  const lama = bacaCache(level);
  const segar = lama && (Date.now() - lama.waktu) < UMUR_CACHE_HARI * 86400000 && lama.kata && lama.kata.length;
  if (segar) return lama.kata;
  try {
    const r = new Request(SITUS + "aset/" + BERKAS[level]);
    const kata = ringkas(await r.loadJSON());
    if (kata.length) {
      try { fm.writeString(berkasCache(level), JSON.stringify({ waktu: Date.now(), kata: kata })); } catch (e) {}
      return kata;
    }
  } catch (e) { /* offline: pakai simpanan lama */ }
  return lama && lama.kata ? lama.kata : [];
}

/* Parameter widget → {level, hari}: "N4" · "N5 1-10" · "7" · kosong (= N3, semua hari) */
function bacaParam(param) {
  const p = String(param || "");
  const m = p.match(/\bN([345])\b/i);
  const sisa = p.replace(/\bN[345]\b/i, "").trim();
  return { level: m ? "N" + m[1] : "N3", hari: sisa };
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
function mix(c1, c2, t) {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const x = h(c1), y = h(c2);
  return new Color("#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""));
}

/* Latar digambar sendiri: gradien + cahaya lembut + kelopak sakura + kanji raksasa yang pudar.
   Ukurannya dibuat mirip bentuk widget; iOS menyesuaikan ke ukuran sebenarnya. */
function latar(kelas, tema, kata, benih) {
  const lebar = kelas === "medium" ? 1080 : 720;
  const tinggi = kelas === "medium" ? 506 : (kelas === "large" ? 780 : 720);
  const dc = new DrawContext();
  dc.size = new Size(lebar, tinggi);
  dc.opaque = true;
  dc.respectScreenScale = false;

  const jalur = 90;
  for (let i = 0; i < jalur; i++) {                       // gradien atas → bawah
    dc.setFillColor(mix(tema.a, tema.b, i / (jalur - 1)));
    dc.fillRect(new Rect(0, Math.floor(i * tinggi / jalur), lebar, Math.ceil(tinggi / jalur) + 1));
  }
  const glow = (x, y, r, alfa) => {                       // cahaya lembut berlapis
    for (let k = 5; k >= 1; k--) {
      dc.setFillColor(new Color("#ffffff", alfa * (6 - k) / 5 * 0.5));
      const rr = r * k / 5;
      dc.fillEllipse(new Rect(x - rr, y - rr, rr * 2, rr * 2));
    }
  };
  glow(lebar * 0.12, tinggi * 0.05, tinggi * 0.7, 0.16);
  glow(lebar * 0.95, tinggi * 1.0, tinggi * 0.8, 0.12);

  // kanji raksasa di sudut kanan bawah, nyaris transparan
  const huruf = Array.from(kata.k)[0];
  dc.setFont(Font.boldSystemFont(tinggi * 1.05));
  dc.setTextColor(new Color("#ffffff", 0.08));
  dc.setTextAlignedRight();
  dc.drawTextInRect(huruf, new Rect(lebar * 0.38, tinggi * 0.12, lebar * 0.66, tinggi * 1.1));

  // kelopak sakura melayang (posisi tetap per kata)
  for (let i = 0; i < 7; i++) {
    const r1 = ((benih * 9301 + i * 49297) % 233280) / 233280;
    const r2 = ((benih * 7919 + i * 104729) % 233280) / 233280;
    const u = tinggi * (0.035 + 0.05 * ((i * 37) % 5) / 5);
    dc.setFillColor(new Color(tema.aksen, 0.10 + 0.14 * r2));
    dc.fillEllipse(new Rect(lebar * (0.04 + 0.9 * r1), tinggi * (0.05 + 0.85 * r2), u * 1.5, u));
  }
  return dc.getImage();
}

/* kata panjang (うきうき, 何とか) dikecilkan supaya tidak terpotong */
function ukuranKanji(k, besar) {
  const n = Array.from(k).length;
  const skala = besar; // [2 huruf, 3, 4, 5+]
  return n <= 2 ? skala[0] : n === 3 ? skala[1] : n === 4 ? skala[2] : skala[3];
}

function teks(induk, isi, ukuran, warna, tebal, baris) {
  const t = induk.addText(String(isi));
  t.font = tebal ? Font.heavySystemFont(ukuran) : Font.mediumSystemFont(ukuran);
  t.textColor = warna || PUTIH;
  t.lineLimit = baris || 1;
  t.minimumScaleFactor = 0.6;
  return t;
}

function pil(induk, isi, tema, ukuran) {
  const s = induk.addStack();
  s.backgroundColor = KACA;
  s.cornerRadius = 9;
  s.setPadding(2, 7, 2, 7);
  s.centerAlignContent();
  teks(s, isi, ukuran || 10, PUTIH, true);
  return s;
}

function panel(induk, radius) {
  const s = induk.addStack();
  s.layoutVertically();
  s.backgroundColor = KACA;
  s.cornerRadius = radius || 12;
  return s;
}

function kepala(w, tema, k, nomor, level) {
  const atas = w.addStack();
  atas.centerAlignContent();
  pil(atas, "🌸 単語 " + level, tema);
  atas.addSpacer();
  if (k.d) pil(atas, "Hari " + k.d, tema);
  if (nomor) { atas.addSpacer(5); teks(atas, "#" + nomor, 10, REDUP, true); }
}

function bangun(kelas, daftar, kini, level, pesan) {
  const w = new ListWidget();
  w.url = SITUS + "app/?lv=" + level + "#pustaka";
  w.refreshAfterDate = new Date(Math.floor(kini.getTime() / 3600000) * 3600000 + 3600000);

  if (!daftar.length) {
    teks(w, "Kosakata belum termuat", 13, PUTIH, true);
    teks(w, pesan || "Buka sekali dengan internet aktif.", 11, REDUP, false, 2);
    return w;
  }
  const k = daftar[0];

  if (kelas === "accessoryCircular") { teks(w, k.k, 20, PUTIH, true); return w; }
  if (kelas === "accessoryRectangular" || kelas === "accessoryInline") {
    teks(w, k.y ? k.k + "  " + k.y : k.k, 14, PUTIH, true);
    teks(w, k.a, 12, REDUP);
    return w;
  }

  const benih = (k.k.charCodeAt(0) || 1) + k.d;
  const tema = TEMA_LEVEL[level][benih % TEMA_LEVEL[level].length];
  const aksen = new Color(tema.aksen);
  w.backgroundImage = latar(kelas, tema, k, benih);

  if (kelas === "small") {
    w.setPadding(12, 12, 12, 12);
    kepala(w, tema, { d: k.d }, 0, level);
    w.addSpacer();
    const tengah = w.addStack(); tengah.layoutVertically();
    if (k.y) teks(tengah, k.y, 13, aksen, true);
    teks(tengah, k.k, ukuranKanji(k.k, [38, 32, 26, 20]), PUTIH, true);
    tengah.addSpacer(3);
    const arti = panel(tengah, 9); arti.setPadding(4, 8, 4, 8);
    teks(arti, k.a, 12, PUTIH, true, 2);
    w.addSpacer();
    return w;
  }

  if (kelas === "large") {
    w.setPadding(16, 16, 14, 16);
    kepala(w, tema, { d: k.d }, 0, level);
    w.addSpacer(10);
    daftar.slice(0, 4).forEach((x, i) => {
      const kartu = panel(w, 16);
      kartu.setPadding(10, 12, 10, 12);
      const baris = kartu.addStack(); baris.centerAlignContent();
      const kiri = baris.addStack(); kiri.layoutVertically();
      kiri.size = new Size(100, 0);                      // kolom kiri selebar tetap: kanan jadi rata
      if (x.y) teks(kiri, x.y, 11, aksen, true);
      teks(kiri, x.k, ukuranKanji(x.k, [30, 26, 21, 17]), PUTIH, true);
      baris.addSpacer(10);
      const kanan = baris.addStack(); kanan.layoutVertically();
      teks(kanan, x.a, 14, PUTIH, true, 2);
      if (x.c) teks(kanan, x.c, 10, REDUP, false, 2);
      if (i < 3) w.addSpacer();                          // jarak melar rata, tidak ada ruang kosong di bawah
    });
    return w;
  }

  // medium
  w.setPadding(13, 16, 13, 16);
  kepala(w, tema, k, 0, level);
  w.addSpacer(6);
  const isi = w.addStack(); isi.centerAlignContent();
  const kiri = isi.addStack(); kiri.layoutVertically();
  const fs = ukuranKanji(k.k, [42, 36, 29, 23]);
  kiri.size = new Size(Math.max(90, Math.ceil(Array.from(k.k).length * fs * 1.04)), 0);   // kanji dapat ruang penuh
  if (k.y) teks(kiri, k.y, 14, aksen, true);
  teks(kiri, k.k, fs, PUTIH, true);
  isi.addSpacer(14);
  const kanan = isi.addStack(); kanan.layoutVertically();
  teks(kanan, k.a, 17, PUTIH, true, 2);
  w.addSpacer(8);
  if (k.c) {
    const contoh = panel(w, 12); contoh.setPadding(7, 10, 7, 10);
    teks(contoh, k.c, 12, PUTIH, true, 1);
    if (k.ci) { contoh.addSpacer(2); teks(contoh, k.ci, 10, REDUP, false, 1); }
  }
  w.addSpacer();
  return w;
}

/* ---------- jalan ---------- */
async function main() {
  const kini = new Date();

  if (config.runsInWidget) {
    const { level, hari } = bacaParam(args && args.widgetParameter);
    const kata = saringHari(await muatKata(level), hari);
    const kelas = config.widgetFamily || "medium";
    Script.setWidget(bangun(kelas, pilih(kata, kelas === "large" ? 4 : 1, kini), kini, level));
    return;
  }

  // dibuka dari aplikasi Scriptable: pilih level, lalu ukuran pratinjau
  const lv = new Alert();
  lv.title = "BelajarN3 · Kosakata";
  lv.message = "Pilih level (tiap level punya warna sendiri)";
  ["N3 · ungu-pink", "N4 · biru", "N5 · hijau-teal"].forEach((x) => lv.addAction(x));
  lv.addCancelAction("Tutup");
  const iLevel = await lv.present();
  if (iLevel < 0 || iLevel > 2) return;
  const level = ["N3", "N4", "N5"][iLevel];

  const m = new Alert();
  m.title = "Kosakata " + level;
  ["Pratinjau sedang", "Pratinjau kecil", "Pratinjau besar", "Muat ulang data kata"].forEach((x) => m.addAction(x));
  m.addCancelAction("Tutup");
  const pilihan = await m.present();
  if (pilihan === 3) {
    if (fm.fileExists(berkasCache(level))) fm.remove(berkasCache(level));
    const baru = await muatKata(level);
    const a = new Alert(); a.title = baru.length ? baru.length + " kata " + level + " dimuat ✓" : "Gagal memuat (cek internet)"; a.addAction("OK"); await a.present();
    return;
  }
  if (pilihan < 0 || pilihan > 2) return;
  const kelas = ["medium", "small", "large"][pilihan];
  const kata = await muatKata(level);
  const w = bangun(kelas, pilih(kata, kelas === "large" ? 4 : 1, kini), kini, level);
  if (kelas === "small") await w.presentSmall();
  else if (kelas === "large") await w.presentLarge();
  else await w.presentMedium();
}

await main();
Script.complete();
