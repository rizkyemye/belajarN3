// Variables used by Scriptable. These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: map-marked-alt;

/* ============================================================================
   BelajarN3 — widget Scriptable untuk layar utama / layar kunci iPhone

   Menampilkan Peta belajarmu seperti di app: jalur hari-hari yang berkelok, node berwarna
   (hijau = beres, emas = hari ini, oranye = tertinggal, abu = terkunci) dan Ollie berdiri
   di hari ini. Atasnya ada hari beruntun dan hitung mundur ke JLPT. Ketuk widget = buka Peta.
   Peta butuh login akun BelajarN3 (lihat PASANG no. 3); tanpa akun, jalur tetap tampil
   tanpa progres. Level: isi kolom "Parameter" widget dengan N5, N4, atau N3 (kosong = N3).

   PASANG
   1. Install "Scriptable" dari App Store.
   2. Scriptable → tombol + → tempel seluruh isi file ini → beri nama "BelajarN3".
   3. Jalankan sekali di dalam Scriptable → menu → "Atur akun" (isi username & sandi
      BelajarN3; tersimpan di Keychain iPhone, tidak dikirim ke mana pun kecuali ke
      server Supabase BelajarN3 untuk mengambil statistikmu). Boleh dilewati:
      widget tetap jalan, hanya tanpa statistik.
   4. Layar utama → tahan → + → Scriptable → pilih ukuran → Edit Widget →
      Script: BelajarN3.

   Catatan: widget membuka situs di Safari (iOS tidak bisa membuka PWA dari widget).
   Gambar Ollie diambil dari situs sekali lalu disimpan di iPhone.
   ============================================================================ */

const SITUS = "https://rizkyemye.github.io/belajarN3/";
const LEVEL = (["N3", "N4", "N5"].indexOf(String(args.widgetParameter || "").trim().toUpperCase()) >= 0)
  ? String(args.widgetParameter).trim().toUpperCase() : "N3";
const SB_URL = "https://meexhxkzdwqyaybzbazs.supabase.co";
const SB_KEY = "sb_publishable_KpHQ7Eq8JJCJH30z7eMrGA_3Zi-wtdl";   // publishable key (publik), bukan secret
const DOMAIN = "@n3master.local";
const K_USER = "belajarn3_user", K_SANDI = "belajarn3_sandi";
const SEGAR_MENIT = 30;

const JUMLAH_HARI = { N3: 80, N4: 33, N5: 34 };   // cadangan bila ringkasan belum termuat

// Warna sama dengan situs/app
const WARNA = {
  hijau: new Color("#58cc02"), hijauB: new Color("#58a700"),
  emas: new Color("#ffc800"), emasB: new Color("#e5b400"), emasTeks: new Color("#5a4300"),
  oranye: new Color("#ff9600"), oranyeB: new Color("#e58700"),
  biru: new Color("#1cb0f6"), biruB: new Color("#1899d6"),
  abu: new Color("#e5e5e5"), abuB: new Color("#cfcfcf"), abuTeks: new Color("#afafaf"),
  teks: new Color("#3c3c3c"), redup: new Color("#6b6b6b"), putih: Color.white(),
  latar: new Color("#ffffff"), langit: new Color("#f1fbe4")
};

/* ---------- tanggal ---------- */
function kunciTanggal(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
// JLPT: hari Minggu pertama bulan Juli dan Desember (sama seperti di situs)
function ujianBerikut(kini) {
  const awal = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate());
  for (let i = 0; ; i++) {
    const d = new Date(kini.getFullYear() + (i >> 1), i % 2 ? 11 : 6, 1);
    d.setDate(1 + (7 - d.getDay()) % 7);
    if (d >= awal) return d;
  }
}
function hitungMundur(kini) {
  const u = ujianBerikut(kini);
  const awal = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate());
  return { hari: Math.round((u - awal) / 86400000), tanggal: u };
}

/* ---------- statistik dari akun (opsional) ---------- */
function emailDari(u) { return String(u || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "") + DOMAIN; }

async function ambilJson(path, token) {
  const r = new Request(SB_URL + path);
  r.headers = { apikey: SB_KEY, Authorization: "Bearer " + token };
  return await r.loadJSON();
}

function hitungStreak(perTanggal, kini) {
  const d = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate());
  if (!(perTanggal[kunciTanggal(d)] > 0)) d.setDate(d.getDate() - 1);   // hari ini belum belajar: hitung sampai kemarin
  let n = 0;
  while (perTanggal[kunciTanggal(d)] > 0) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* posisi di Peta v2: sama dengan app/ (hari mulai pukul 05.00, tanggal mulai = hari 1) */
function hariKe(mulai, kini) {
  const efektif = new Date(kini.getTime() - 5 * 3600 * 1000);
  const t = (txt) => { const [y, m, d] = txt.split("-").map(Number); return new Date(y, m - 1, d); };
  const a = t(mulai), b = new Date(efektif.getFullYear(), efektif.getMonth(), efektif.getDate());
  return Math.max(1, Math.round((b - a) / 86400000) + 1);
}
function langkahWajibTotal(hari, ring) {
  if (hari === 1) return 2;                                               // hari pertama ringan: sesi pagi + kuis
  if (hari > ring.jumlahHari) return 1;                                   // fase ulang: Ulang cerdas
  return (hari >= 3 ? 1 : 0) + 3 + (ring.bunpou.indexOf(hari) >= 0 ? 1 : 0) + (ring.dokkai.indexOf(hari) >= 0 ? 1 : 0) + 3;   // + soal bunpou, choukai, kuis
}
function ringkasPeta(baris, ring, kini) {
  const kv = {};
  baris.forEach((b) => { kv[b.kunci] = b.nilai; });
  if (typeof kv.mulai !== "string") return null;                          // belum pernah memulai Peta
  const libur = Number.isInteger(kv.libur) && kv.libur > 0 ? kv.libur : 0;   // jadwal yang digeser (tertinggal atau mode sibuk)
  const hari = Math.max(1, hariKe(kv.mulai, kini) - libur);
  const selesaiHari = (n) => {
    const a = Array.isArray(kv["hari:" + n]) ? kv["hari:" + n] : [];
    return n === 1 ? a.filter((l) => l === "sesi1" || l === "kuis").length : a.length;
  };
  const beresHari = [];
  for (let n = 1; n <= Math.max(ring.jumlahHari, hari - 1); n++) if (selesaiHari(n) >= langkahWajibTotal(n, ring)) beresHari.push(n);
  return {
    hari: hari, jumlahHari: ring.jumlahHari,
    selesai: Math.min(selesaiHari(hari), langkahWajibTotal(hari, ring)), total: langkahWajibTotal(hari, ring),
    beres: beresHari.length, beresHari: beresHari, salah: Array.isArray(kv.salah) ? kv.salah.length : 0
  };
}

/** Status node seperti di app. p = { hari, jumlahHari, beresHari }. */
function statusNode(n, p) {
  if (p.beresHari.indexOf(n) >= 0) return "selesai";
  if (n > p.jumlahHari) return "ulang";
  if (n === p.hari) return "hari-ini";
  return n < p.hari ? "tertinggal" : "terkunci";
}

/** Titik-titik node untuk satu ukuran widget: [{ hari, x, y, r }] berurutan dari hari terkecil. */
function susunPeta(kelas, hariIni, jumlahHari, W, H) {
  const ukuran = { small: [4, 15, 30, 0], medium: [6, 17, 34, 0], large: [7, 17, 44, 50] }[kelas] || [6, 15, 34, 0];
  const jml = Math.min(ukuran[0], jumlahHari), r = ukuran[1], atas = ukuran[2], bawah = ukuran[3];
  const awal = Math.max(1, Math.min(hariIni - 1, jumlahHari - jml + 1));
  const hasil = [];
  for (let i = 0; i < jml; i++) {
    let x, y;
    if (kelas === "large") {
      const y0 = H - bawah - r - 12, y1 = atas + r + 36;                  // atas disisakan untuk Ollie
      y = y0 - (jml === 1 ? 0 : i * (y0 - y1) / (jml - 1));
      x = W * 0.64 + 36 * Math.sin(i * 1.25 + 0.4);                   // jalur melenggok di kanan, Ollie di kiri
    } else {
      const pad = r + 10;
      x = jml === 1 ? W / 2 : pad + i * (W - 2 * pad) / (jml - 1);
      y = H - r - 12 - (i % 2 ? 0 : 18);
    }
    hasil.push({ hari: awal + i, x: x, y: y, r: r });
  }
  return hasil;
}

async function ambilStatistik(user, sandi, kini) {
  const masuk = new Request(SB_URL + "/auth/v1/token?grant_type=password");
  masuk.method = "POST";
  masuk.headers = { apikey: SB_KEY, "Content-Type": "application/json" };
  masuk.body = JSON.stringify({ email: emailDari(user), password: sandi });
  const t = await masuk.loadJSON();
  if (!t || !t.access_token || !t.user) throw new Error("login gagal");

  const sesi = await ambilJson("/rest/v1/study_sessions?select=tanggal,detik&user_id=eq." + t.user.id +
    "&order=tanggal.desc&limit=1000", t.access_token);
  const tanda = await ambilJson("/rest/v1/tanda_selesai?select=jenis&level=eq." + LEVEL + "&limit=5000", t.access_token);
  if (!Array.isArray(sesi)) throw new Error("data sesi tidak terbaca");
  let peta = null;                                   // Peta v2 opsional: gagal = widget jalan tanpa baris Peta
  try {
    const baris = await ambilJson("/rest/v1/progres_v2?select=kunci,nilai&level=eq." + LEVEL, t.access_token);
    const rr = new Request(SITUS + "aset/v2/ringkas.json");
    const ring = (await rr.loadJSON())[LEVEL];
    if (Array.isArray(baris) && ring) peta = ringkasPeta(baris, ring, kini);
  } catch (e) { peta = null; }

  const perTanggal = {};
  sesi.forEach((s) => { perTanggal[s.tanggal] = (perTanggal[s.tanggal] || 0) + (Number(s.detik) || 0); });
  const jml = (j) => (Array.isArray(tanda) ? tanda.filter((x) => x.jenis === j).length : 0);
  return {
    waktu: kini.getTime(),
    streak: hitungStreak(perTanggal, kini),
    menitHariIni: Math.round((perTanggal[kunciTanggal(kini)] || 0) / 60),
    bunpou: jml("bunpou"),
    dokkai: jml("dokkai") + jml("dokkai-info"),
    peta: peta
  };
}

/* simpanan terakhir: widget tetap menampilkan angka saat offline / server lambat */
const fm = FileManager.local();
const berkasCache = fm.joinPath(fm.documentsDirectory(), "belajarn3-cache.json");
function bacaCache() { try { return fm.fileExists(berkasCache) ? JSON.parse(fm.readString(berkasCache)) : null; } catch (e) { return null; } }
function tulisCache(d) { try { fm.writeString(berkasCache, JSON.stringify(d)); } catch (e) {} }

async function muatStatistik(kini) {
  if (!Keychain.contains(K_USER) || !Keychain.contains(K_SANDI)) return null;
  const lama = bacaCache();
  try {
    const baru = await ambilStatistik(Keychain.get(K_USER), Keychain.get(K_SANDI), kini);
    tulisCache(baru);
    return baru;
  } catch (e) {
    return lama ? Object.assign({ lama: true }, lama) : { galat: String(e && e.message || e) };
  }
}

/* ---------- tampilan ---------- */
const UKURAN_WIDGET = { small: [158, 158], medium: [338, 158], large: [338, 354] };   // pt iPhone layar 6,1"
const SKALA = 2;                                                                      // kanvas digambar 2x agar tajam
const PUNCAK = { "selesai": ["hijau", "hijauB"], "hari-ini": ["emas", "emasB"], "tertinggal": ["oranye", "oranyeB"], "terkunci": ["abu", "abuB"], "ulang": ["biru", "biruB"] };

function teks(induk, isi, ukuran, warna, tebal) {
  const t = induk.addText(String(isi));
  t.font = tebal ? Font.boldSystemFont(ukuran) : Font.systemFont(ukuran);
  t.textColor = warna || WARNA.teks;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.7;
  return t;
}

/* gambar Ollie diambil dari situs sekali, lalu disimpan; offline memakai simpanan */
async function muatOllie(ekspresi) {
  const berkas = fm.joinPath(fm.documentsDirectory(), "belajarn3-ollie-" + ekspresi + ".png");
  try {
    const gambar = await new Request(SITUS + "aset/ollie-" + ekspresi + ".png").loadImage();
    fm.writeImage(berkas, gambar);
    return gambar;
  } catch (e) {
    try { return fm.fileExists(berkas) ? fm.readImage(berkas) : null; } catch (e2) { return null; }
  }
}

function garis(dc, x1, y1, x2, y2, warna, lebar) {
  const p = new Path();
  p.move(new Point(x1 * SKALA, y1 * SKALA));
  p.addLine(new Point(x2 * SKALA, y2 * SKALA));
  dc.addPath(p);
  dc.setStrokeColor(warna);
  dc.setLineWidth(lebar * SKALA);
  dc.strokePath();
}
function lingkaran(dc, x, y, r, warna) {
  dc.setFillColor(warna);
  dc.fillEllipse(new Rect((x - r) * SKALA, (y - r) * SKALA, 2 * r * SKALA, 2 * r * SKALA));
}
function tulis(dc, isi, x, y, w, h, ukuran, warna, tebal, rata) {
  dc.setFont(tebal ? Font.boldSystemFont(ukuran * SKALA) : Font.systemFont(ukuran * SKALA));
  dc.setTextColor(warna);
  dc.setTextAlignedCenter && rata === "tengah" && dc.setTextAlignedCenter();
  rata === "kanan" && dc.setTextAlignedRight && dc.setTextAlignedRight();
  rata === "kiri" && dc.setTextAlignedLeft && dc.setTextAlignedLeft();
  dc.drawTextInRect(String(isi), new Rect(x * SKALA, y * SKALA, w * SKALA, h * SKALA));
}

/** Warna di antara dua hex (t 0..1). */
function campur(a, b, t) {
  const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = n(a), y = n(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
function gradien(dc, x, y, w, h, a, b) {
  const n = 28;
  for (let i = 0; i < n; i++) {
    dc.setFillColor(new Color(campur(a, b, i / (n - 1))));
    dc.fillRect(new Rect(x * SKALA, (y + h * i / n) * SKALA, w * SKALA, (h / n + 0.6) * SKALA));
  }
}
function awan(dc, x, y, s) {
  dc.setFillColor(new Color("#ffffff", 0.9));
  [[0, 0, 11], [11, -4, 13], [24, 0, 10], [12, 4, 12]].forEach((c) => dc.fillEllipse(new Rect((x + (c[0] - c[2]) * s) * SKALA, (y + (c[1] - c[2] * 0.62) * s) * SKALA, 2 * c[2] * s * SKALA, 1.24 * c[2] * s * SKALA)));
}
function kotakBulat(dc, x, y, w, h, r, warna) {
  const p = new Path();
  p.addRoundedRect(new Rect(x * SKALA, y * SKALA, w * SKALA, h * SKALA), r * SKALA, r * SKALA);
  dc.addPath(p);
  dc.setFillColor(warna);
  dc.fillPath();
}
function segitiga(dc, a, b, c, warna) {
  const p = new Path();
  p.move(new Point(a[0] * SKALA, a[1] * SKALA)); p.addLine(new Point(b[0] * SKALA, b[1] * SKALA)); p.addLine(new Point(c[0] * SKALA, c[1] * SKALA)); p.closeSubpath();
  dc.addPath(p); dc.setFillColor(warna); dc.fillPath();
}
/** Garis mulus melewati deretan titik (kurva kuadrat lewat titik tengah). */
function jalurMulus(dc, pts, warna, lebar) {
  if (pts.length < 2) return;
  const p = new Path();
  p.move(new Point(pts[0].x * SKALA, pts[0].y * SKALA));
  for (let i = 1; i < pts.length - 1; i++) {
    const m = new Point((pts[i].x + pts[i + 1].x) / 2 * SKALA, (pts[i].y + pts[i + 1].y) / 2 * SKALA);
    p.addQuadCurve(m, new Point(pts[i].x * SKALA, pts[i].y * SKALA));
  }
  p.addLine(new Point(pts[pts.length - 1].x * SKALA, pts[pts.length - 1].y * SKALA));
  dc.addPath(p); dc.setStrokeColor(warna); dc.setLineWidth(lebar * SKALA); dc.strokePath();
}
function pil(dc, isi, xKanan, atas, ukuran) {
  const w = String(isi).length * ukuran * 0.62 + 14, y = (atas - 19) / 2;
  kotakBulat(dc, xKanan - w, y, w, 19, 9.5, new Color("#ffffff", 0.25));
  tulis(dc, isi, xKanan - w, y + 3, w, 15, ukuran, WARNA.putih, true, "tengah");
  return w;
}

/** Ekspresi Ollie: pesta bila hari ini beres, semangat bila runtun panjang. */
function ekspresiOllie(st) {
  if (st && !st.galat && st.peta && st.peta.total > 0 && st.peta.selesai >= st.peta.total) return "party";
  if (st && !st.galat && st.streak >= 7) return "cheer";
  return "happy";
}

/** Kalimat Ollie sesuai keadaan. */
function kataOllie(st, p) {
  if (!st) return "Masuk dulu ya!";
  if (st.galat || !st.peta) return st.galat ? "Koneksi lagi macet" : "Ayo mulai Hari 1!";
  if (p.hari > p.jumlahHari) return "Fase ulang, semangat!";
  if (p.total > 0 && p.selesai >= p.total) return "Hari ini beres! 🎉";
  return (p.total - p.selesai) + " langkah lagi!";
}

/** Gambar Peta ke satu gambar penuh widget. */
function gambarPeta(kelas, mm, st, ollie) {
  const [W, H] = UKURAN_WIDGET[kelas];
  const peta = st && !st.galat && st.peta ? st.peta : null;
  const jumlahHari = peta ? peta.jumlahHari : JUMLAH_HARI[LEVEL];
  const p = peta || { hari: 1, jumlahHari: jumlahHari, beresHari: [], selesai: 0, total: 0 };
  const dc = new DrawContext();
  dc.size = new Size(W * SKALA, H * SKALA);
  dc.opaque = true;
  dc.respectScreenScale = false;
  const atas = kelas === "large" ? 44 : kelas === "small" ? 30 : 34;
  const bawah = kelas === "large" ? 50 : 0;

  // langit + awan + bukit + kelopak sakura
  gradien(dc, 0, 0, W, H - bawah, "#cdeffd", "#f1fbe4");
  awan(dc, W * 0.62, atas + 12, kelas === "small" ? 0.7 : 0.9);
  if (kelas !== "small") awan(dc, W * 0.12, atas + (kelas === "large" ? 40 : 30), 0.6);
  dc.setFillColor(new Color("#b9ea8a")); dc.fillEllipse(new Rect(-W * 0.3 * SKALA, (H - bawah - 34) * SKALA, W * 1.0 * SKALA, 120 * SKALA));
  dc.setFillColor(new Color("#9fdd6a")); dc.fillEllipse(new Rect(W * 0.35 * SKALA, (H - bawah - 26) * SKALA, W * 0.95 * SKALA, 110 * SKALA));
  dc.setFillColor(new Color("#ffb3cf", 0.9));
  [[0.08, 0.42], [0.3, 0.3], [0.52, 0.5], [0.78, 0.36], [0.92, 0.58], [0.2, 0.7]].forEach((f) => {
    if (kelas === "small" && f[0] > 0.7) return;
    dc.fillEllipse(new Rect(f[0] * W * SKALA, (atas + f[1] * (H - atas - bawah)) * SKALA, 6 * SKALA, 4 * SKALA));
  });

  // kepala hijau
  dc.setFillColor(WARNA.hijau); dc.fillRect(new Rect(0, 0, W * SKALA, atas * SKALA));
  dc.setFillColor(WARNA.hijauB); dc.fillRect(new Rect(0, atas * SKALA, W * SKALA, 3 * SKALA));
  const ukJudul = kelas === "small" ? 12 : 14;
  tulis(dc, "🗺 Peta " + LEVEL + (peta && kelas !== "small" ? " · Hari " + p.hari : ""), 12, (atas - ukJudul - 4) / 2 + 1, W * 0.6, ukJudul + 6, ukJudul, WARNA.putih, true, "kiri");
  if (!st) pil(dc, "Atur akun", W - 10, atas, 11);
  else if (!st.galat) {
    let kanan = W - 10;
    if (kelas !== "small") kanan -= pil(dc, "JLPT " + mm.hari + "h", kanan, atas, 11) + 6;
    pil(dc, "🔥 " + st.streak, kanan, atas, 11);
  }

  // jalan + node
  const titik = susunPeta(kelas, p.hari, jumlahHari, W, H);
  jalurMulus(dc, titik, new Color("#c9b98a"), 15);
  jalurMulus(dc, titik, new Color("#fff3cf"), 10);
  const hijauan = [];
  for (const t of titik) { if (p.beresHari.indexOf(t.hari) >= 0) hijauan.push(t); else break; }
  jalurMulus(dc, hijauan, WARNA.hijau, 7);
  let posisiHariIni = null;
  titik.forEach((t) => {
    const stt = statusNode(t.hari, p);
    const [atasW, bayangW] = PUNCAK[stt];
    if (stt === "hari-ini") lingkaran(dc, t.x, t.y, t.r + 6, new Color("#ffc800", 0.3));
    lingkaran(dc, t.x, t.y + 3.5, t.r, WARNA[bayangW]);
    lingkaran(dc, t.x, t.y, t.r, WARNA[atasW]);
    dc.setFillColor(new Color("#ffffff", stt === "terkunci" ? 0.55 : 0.3));
    dc.fillEllipse(new Rect((t.x - t.r * 0.62) * SKALA, (t.y - t.r * 0.72) * SKALA, t.r * 0.9 * SKALA, t.r * 0.5 * SKALA));
    const label = stt === "selesai" ? "✓" : String(t.hari);
    const warnaLabel = stt === "hari-ini" ? WARNA.emasTeks : stt === "terkunci" ? WARNA.abuTeks : WARNA.putih;
    tulis(dc, label, t.x - t.r, t.y - 8, 2 * t.r, 18, 14, warnaLabel, true, "tengah");
    if (t.hari === p.hari) posisiHariIni = t;
  });
  // cincin titik langkah di sekitar hari ini
  const t0 = posisiHariIni || titik[titik.length - 1];
  if (posisiHariIni && peta && p.total > 0) {
    const rr = t0.r + 11;
    for (let i = 0; i < p.total; i++) {
      const a = -Math.PI / 2 + i * 2 * Math.PI / p.total;
      lingkaran(dc, t0.x + rr * Math.cos(a), t0.y + rr * Math.sin(a), 3.6, WARNA.putih);
      lingkaran(dc, t0.x + rr * Math.cos(a), t0.y + rr * Math.sin(a), 2.6, i < p.selesai ? WARNA.hijau : WARNA.abuB);
    }
  }

  // Ollie + gelembung
  const tinggiO = kelas === "large" ? 100 : kelas === "small" ? 58 : 66;
  const lebarO = tinggiO * 120 / 146;
  const geser = kelas === "large" ? 30 + lebarO / 2 - t0.x : 0;
  const ox = t0.x + geser - lebarO / 2;
  const oy = kelas === "large" ? Math.min(H - bawah - tinggiO - 4, Math.max(atas + 40, t0.y - tinggiO * 0.55)) : Math.max(atas + 2, t0.y - t0.r - tinggiO + 6);
  if (ollie) dc.drawImageInRect(ollie, new Rect(ox * SKALA, oy * SKALA, lebarO * SKALA, tinggiO * SKALA));
  else lingkaran(dc, t0.x + geser, oy + tinggiO * 0.55, tinggiO * 0.38, WARNA.putih);
  if (kelas !== "small") {
    const kata = kataOllie(st, p), bw = Math.min(150, kata.length * 7.4 + 22), bh = 26;
    let bx, by, kiri = false;
    if (kelas === "large") { bx = 10; by = oy - bh - 8; }
    else { bx = ox + lebarO + 6; by = oy + 6; if (bx + bw > W - 6) { bx = ox - bw - 6; kiri = true; } }
    kotakBulat(dc, bx - 1.5, by - 1.5, bw + 3, bh + 3, 13, WARNA.abu);
    kotakBulat(dc, bx, by, bw, bh, 12, WARNA.putih);
    if (kelas === "large") segitiga(dc, [bx + 26, by + bh - 1], [bx + 42, by + bh - 1], [bx + 34, by + bh + 7], WARNA.putih);
    else if (kiri) segitiga(dc, [bx + bw - 1, by + 7], [bx + bw - 1, by + 19], [bx + bw + 7, by + 13], WARNA.putih);
    else segitiga(dc, [bx + 1, by + 7], [bx + 1, by + 19], [bx - 7, by + 13], WARNA.putih);
    tulis(dc, kata, bx, by + 5, bw, 16, 11.5, WARNA.teks, true, "tengah");
  }

  // kaki besar: ringkasan + progres
  if (kelas === "large") {
    dc.setFillColor(WARNA.latar); dc.fillRect(new Rect(0, (H - bawah) * SKALA, W * SKALA, bawah * SKALA));
    const ket = peta ? "Hari " + p.hari + (p.hari > p.jumlahHari ? " (ulang)" : "") + " · " + p.selesai + "/" + p.total + " langkah · ✓ " + peta.beres + " hari beres" : "Masuk dengan akun untuk melihat progres";
    tulis(dc, ket, 14, H - bawah + 8, W - 28, 18, 12, WARNA.teks, true, "kiri");
    const lebarBar = W - 28, isi = peta && p.total ? Math.min(1, p.selesai / p.total) : 0;
    kotakBulat(dc, 14, H - 20, lebarBar, 12, 6, WARNA.abu);
    if (isi > 0) kotakBulat(dc, 14, H - 20, Math.max(12, lebarBar * isi), 12, 6, WARNA.hijau);
  }
  return dc.getImage();
}

function bangun(kelas, mm, st, kini, ollie) {
  const w = new ListWidget();
  w.url = SITUS + "app/?lv=" + LEVEL;
  w.refreshAfterDate = new Date(kini.getTime() + SEGAR_MENIT * 60000);

  if (kelas === "accessoryCircular") {
    teks(w, mm.hari, 22, Color.white(), true);
    teks(w, "hari", 10, Color.white());
    return w;
  }
  if (kelas === "accessoryRectangular" || kelas === "accessoryInline") {
    teks(w, "JLPT " + LEVEL + " " + mm.hari + " hari lagi", 13, Color.white(), true);
    if (st && !st.galat && st.peta) teks(w, "Hari " + st.peta.hari + " · " + st.peta.selesai + "/" + st.peta.total + " langkah", 12, Color.white());
    else if (st && !st.galat) teks(w, "🔥 " + st.streak + " hari · ⏱ " + st.menitHariIni + " mnt", 12, Color.white());
    return w;
  }

  const k = UKURAN_WIDGET[kelas] ? kelas : "medium";
  w.setPadding(0, 0, 0, 0);
  w.backgroundImage = gambarPeta(k, mm, st, ollie);
  return w;
}

/* ---------- pengaturan akun (dijalankan dari dalam aplikasi Scriptable) ---------- */
async function aturAkun() {
  const a = new Alert();
  a.title = "Akun BelajarN3";
  a.message = "Dipakai hanya untuk mengambil statistikmu. Disimpan di Keychain iPhone.";
  a.addTextField("username", Keychain.contains(K_USER) ? Keychain.get(K_USER) : "");
  a.addSecureTextField("sandi", "");
  a.addAction("Simpan");
  a.addCancelAction("Batal");
  if ((await a.present()) !== 0) return;
  const u = a.textFieldValue(0).trim(), p = a.textFieldValue(1);
  if (!u || !p) return;
  try {
    await ambilStatistik(u, p, new Date());
    Keychain.set(K_USER, u); Keychain.set(K_SANDI, p);
    const ok = new Alert(); ok.title = "Berhasil masuk ✓"; ok.addAction("OK"); await ok.present();
  } catch (e) {
    const gagal = new Alert(); gagal.title = "Login gagal"; gagal.message = "Cek username & sandi, lalu coba lagi."; gagal.addAction("OK"); await gagal.present();
  }
}
function hapusAkun() {
  if (Keychain.contains(K_USER)) Keychain.remove(K_USER);
  if (Keychain.contains(K_SANDI)) Keychain.remove(K_SANDI);
  if (fm.fileExists(berkasCache)) fm.remove(berkasCache);
}

/* ---------- jalan ---------- */
async function main() {
  const kini = new Date();
  const mm = hitungMundur(kini);

  if (config.runsInWidget) {
    const kelas = config.widgetFamily || "medium";
    const st = await muatStatistik(kini);
    Script.setWidget(bangun(kelas, mm, st, kini, await muatOllie(ekspresiOllie(st))));
    return;
  }

  // dibuka dari aplikasi Scriptable: menu
  const m = new Alert();
  m.title = "BelajarN3";
  ["Pratinjau sedang", "Pratinjau kecil", "Pratinjau besar", "Atur akun", "Hapus akun"].forEach((x) => m.addAction(x));
  m.addCancelAction("Tutup");
  const pilih = await m.present();
  if (pilih === 3) return aturAkun();
  if (pilih === 4) { hapusAkun(); return; }
  if (pilih < 0 || pilih > 2) return;
  const kelas = ["medium", "small", "large"][pilih];
  const st = await muatStatistik(kini);
  const w = bangun(kelas, mm, st, kini, await muatOllie(ekspresiOllie(st)));
  if (kelas === "small") await w.presentSmall();
  else if (kelas === "large") await w.presentLarge();
  else await w.presentMedium();
}

await main();
Script.complete();
