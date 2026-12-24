// Variables used by Scriptable. These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: map-marked-alt;

/* ============================================================================
   BelajarN3 — widget Scriptable untuk layar utama / layar kunci iPhone

   Bawaannya tiket kereta. Ada lima gaya (pilih lewat Parameter):
     peta   jalur hari dengan Ollie; pemandangannya naik dari bukit, gunung, sampai luar angkasa
     kartu  satu kosakata hari ini: kanji besar, bacaan, arti
     tiket  tiket kereta menuju hari ujian (bawaan)
     pohon  pohon sakura: tiap hari yang beres = satu bunga mekar
     cap    kartu cap: tiap hari yang beres dapat cap merah
   Langitnya mengikuti jam: pagi, siang, sore, malam. Ketuk widget = buka Peta.

   PASANG
   1. Install "Scriptable" dari App Store.
   2. Scriptable → tombol + → tempel seluruh isi file ini → beri nama "BelajarN3".
   3. Jalankan sekali di dalam Scriptable → menu → "Atur akun" (username & sandi BelajarN3;
      tersimpan di Keychain iPhone, hanya dikirim ke server Supabase BelajarN3 untuk mengambil
      progresmu). Boleh dilewati: widget tetap jalan, hanya tanpa progres.
   4. Layar utama → tahan → + → Scriptable → pilih ukuran → Edit Widget → Script: BelajarN3.

   PARAMETER (Edit Widget → Parameter; boleh kosong, urutan bebas)
      level : N3 (bawaan), N4, N5            gaya : tiket (bawaan), peta, kartu, pohon, cap, campur (berganti tiap jam)
      contoh: "N5"   "pohon"   "N4 campur"
   Bisa pasang beberapa widget dengan gaya berbeda, atau ditumpuk.

   MEMPERBARUI: jalankan di Scriptable → menu → "Perbarui skrip".
   ============================================================================ */

const SITUS = "https://rizkyemye.github.io/belajarN3/";
const SB_URL = "https://meexhxkzdwqyaybzbazs.supabase.co";
const SB_KEY = "sb_publishable_KpHQ7Eq8JJCJH30z7eMrGA_3Zi-wtdl";   // publishable key (publik), bukan secret
const DOMAIN = "@n3master.local";
const K_USER = "belajarn3_user", K_SANDI = "belajarn3_sandi";
const SEGAR_MENIT = 30, UMUR_KATA_HARI = 7;
const GAYA = ["peta", "kartu", "tiket", "pohon", "cap"];
const JUMLAH_HARI = { N3: 80, N4: 33, N5: 34 };   // cadangan bila ringkasan belum termuat

/** "N5 tiket" -> { level: "N5", gaya: "tiket" }; yang tidak dikenal diabaikan. */
function bacaParameter(isi, gayaAda) {
  const kata = String(isi || "").toLowerCase().split(/[^a-z0-9]+/);
  const lv = kata.filter((k) => /^n[345]$/.test(k))[0], gaya = kata.filter((k) => k === "campur" || gayaAda.indexOf(k) >= 0)[0];
  return { level: lv ? lv.toUpperCase() : "N3", gaya: gaya || "tiket" };
}
/** Gaya "campur" berganti tiap jam. */
function pilihGaya(gaya, kini, gayaAda) {
  return gaya === "campur" ? gayaAda[Math.floor((kini.getTime() - kini.getTimezoneOffset() * 60000) / 3600000) % gayaAda.length] : gaya;
}
const PARAM = bacaParameter(args.widgetParameter, GAYA), LEVEL = PARAM.level;

/* ---------- tanggal: JLPT = Minggu pertama Juli dan Desember ---------- */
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

const BULAN = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"];

/* ---------- posisi di Peta: sama dengan app (hari berganti pukul 05.00) ---------- */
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

/** Hari beres berurutan sampai hari ini (atau kemarin bila hari ini belum beres), seperti di app. */
function runtunDari(beresHari, hari) {
  let n = beresHari.indexOf(hari) >= 0 ? hari : hari - 1, jml = 0;
  while (n >= 1 && beresHari.indexOf(n) >= 0) { jml++; n--; }
  return jml;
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
  const ukuran = { small: [4, 15, 30, 0], medium: [6, 17, 34, 0], large: [6, 19, 30, 50] }[kelas] || [6, 15, 34, 0];
  const jml = Math.min(ukuran[0], jumlahHari), r = ukuran[1], atas = ukuran[2], bawah = ukuran[3];
  const awal = Math.max(1, Math.min(hariIni - 1, jumlahHari - jml + 1));
  const hasil = [];
  for (let i = 0; i < jml; i++) {
    let x, y;
    if (kelas === "large") {
      const y0 = H - bawah - r - 12, y1 = atas + r + 36;                  // atas disisakan untuk Ollie
      y = y0 - (jml === 1 ? 0 : i * (y0 - y1) / (jml - 1));
      x = W * 0.68 + 62 * Math.sin(i * 1.15 + 0.2);                   // jalur melenggok di kanan, Ollie di kiri
    } else {
      const pad = r + 10;
      x = jml === 1 ? W / 2 : pad + i * (W - 2 * pad) / (jml - 1);
      y = H - r - 12 - (i % 2 ? 0 : 18);
    }
    hasil.push({ hari: awal + i, x: x, y: y, r: r });
  }
  return hasil;
}
/* ---------- data: akun, ringkasan, dan kosakata; semuanya disimpan supaya tetap jalan saat offline ---------- */
const fm = FileManager.local();
const berkas = (nama) => fm.joinPath(fm.documentsDirectory(), "belajarn3-" + nama);
function bacaSimpanan(nama) { try { return fm.fileExists(berkas(nama)) ? JSON.parse(fm.readString(berkas(nama))) : null; } catch (e) { return null; } }
function tulisSimpanan(nama, d) { try { fm.writeString(berkas(nama), JSON.stringify(d)); } catch (e) { /* penuh: abaikan */ } }
const NAMA_PROGRES = "progres-" + LEVEL + ".json", NAMA_KATA = "kata-" + LEVEL + ".json";

function emailDari(u) { return String(u || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "") + DOMAIN; }
async function ambilProgres(user, sandi) {
  const masuk = new Request(SB_URL + "/auth/v1/token?grant_type=password");
  masuk.method = "POST";
  masuk.headers = { apikey: SB_KEY, "Content-Type": "application/json" };
  masuk.body = JSON.stringify({ email: emailDari(user), password: sandi });
  const t = await masuk.loadJSON();
  if (!t || !t.access_token) throw new Error("login gagal");
  const r = new Request(SB_URL + "/rest/v1/progres_v2?select=kunci,nilai&level=eq." + LEVEL);
  r.headers = { apikey: SB_KEY, Authorization: "Bearer " + t.access_token };
  const baris = await r.loadJSON(), ring = (await new Request(SITUS + "aset/v2/ringkas.json").loadJSON())[LEVEL];
  if (!Array.isArray(baris) || !ring) throw new Error("data tidak terbaca");
  return { baris: baris.filter((b) => b.kunci === "mulai" || b.kunci === "libur" || /^hari:/.test(b.kunci)), ring: ring };
}
/** { akun, peta }: peta null bila belum masuk, belum mulai, atau belum pernah tersambung. */
async function muatPeta(kini) {
  if (!Keychain.contains(K_USER) || !Keychain.contains(K_SANDI)) return { akun: false, peta: null };
  let d;
  try { d = await ambilProgres(Keychain.get(K_USER), Keychain.get(K_SANDI)); tulisSimpanan(NAMA_PROGRES, d); } catch (e) { d = bacaSimpanan(NAMA_PROGRES); }
  return { akun: true, peta: d ? ringkasPeta(d.baris, d.ring, kini) : null };
}
/** Kosakata per hari: { "1": [[tulisan, kana, arti], ...] }, diperbarui seminggu sekali. */
async function muatKata(kini) {
  const s = bacaSimpanan(NAMA_KATA);
  if (s && kini.getTime() - s.waktu < UMUR_KATA_HARI * 86400000) return s.hari;
  try {
    const hari = await new Request(SITUS + "aset/v2/widget-kata-" + LEVEL.toLowerCase() + ".json").loadJSON();
    if (!hari || !hari["1"]) throw new Error("kosong");
    tulisSimpanan(NAMA_KATA, { waktu: kini.getTime(), hari: hari });
    return hari;
  } catch (e) { return s ? s.hari : null; }
}
/** Kata yang tampil sekarang: berganti tiap setengah jam, dari hari yang sedang dipelajari. */
function kataSekarang(hari, no, jumlahHari, kini) {
  if (!hari) return null;
  const slot = Math.floor(kini.getTime() / 1800000), h = no > jumlahHari ? (slot % jumlahHari) + 1 : no, daftar = hari[String(h)] || hari["1"];
  if (!daftar || !daftar.length) return null;
  const i = (slot * 7) % daftar.length;
  return { tulis: daftar[i][0], kana: daftar[i][1], arti: daftar[i][2], no: i + 1, dari: daftar.length, hari: h };
}
async function muatOllie(ekspresi) {
  const f = berkas("ollie-" + ekspresi + ".png");
  try { if (fm.fileExists(f)) return fm.readImage(f); } catch (e) { /* unduh lagi */ }
  try { const g = await new Request(SITUS + "aset/ollie-" + ekspresi + ".png").loadImage(); fm.writeImage(f, g); return g; } catch (e) { return null; }
}

/* ---------- alat gambar (satuan pt; kanvas 3x supaya tajam) ---------- */
const UKURAN = { small: [158, 158], medium: [338, 158], large: [338, 354] }, S = 3;
const W_ = (hex, a) => (a === undefined ? new Color(hex) : new Color(hex, a));
const HIJAU = "#58cc02", HIJAU_B = "#58a700", EMAS = "#ffc800", EMAS_B = "#e5b400", ORANYE = "#ff9600", ORANYE_B = "#e58700", BIRU = "#1cb0f6", BIRU_B = "#1899d6", ABU = "#e5e5e5", ABU_B = "#cfcfcf", TEKS = "#3c3c3c", MERAH = "#d7263d";
const R_ = (x, y, w, h) => new Rect(x * S, y * S, w * S, h * S), P_ = (x, y) => new Point(x * S, y * S);
function kotak(dc, x, y, w, h, warna) { dc.setFillColor(warna); dc.fillRect(R_(x, y, w, h)); }
function oval(dc, x, y, w, h, warna) { dc.setFillColor(warna); dc.fillEllipse(R_(x, y, w, h)); }
function bulat(dc, x, y, r, warna) { oval(dc, x - r, y - r, 2 * r, 2 * r, warna); }
function cincin(dc, x, y, r, warna, tebal) { dc.setStrokeColor(warna); dc.setLineWidth(tebal * S); dc.strokeEllipse(R_(x - r, y - r, 2 * r, 2 * r)); }
function kartu(dc, x, y, w, h, r, warna) { const p = new Path(); p.addRoundedRect(R_(x, y, w, h), r * S, r * S); dc.addPath(p); dc.setFillColor(warna); dc.fillPath(); }
function bentuk(dc, titik, warna) { const p = new Path(); titik.forEach((t, i) => (i ? p.addLine(P_(t[0], t[1])) : p.move(P_(t[0], t[1])))); p.closeSubpath(); dc.addPath(p); dc.setFillColor(warna); dc.fillPath(); }
function garis(dc, titik, warna, tebal) { const p = new Path(); titik.forEach((t, i) => (i ? p.addLine(P_(t[0], t[1])) : p.move(P_(t[0], t[1])))); dc.addPath(p); dc.setStrokeColor(warna); dc.setLineWidth(tebal * S); dc.strokePath(); }
function lengkung(dc, a, c, b, warna, tebal) { const p = new Path(); p.move(P_(a[0], a[1])); p.addQuadCurve(P_(b[0], b[1]), P_(c[0], c[1])); dc.addPath(p); dc.setStrokeColor(warna); dc.setLineWidth(tebal * S); dc.strokePath(); }
/** Garis mulus melewati deretan titik {x, y}. */
function jalur(dc, pts, warna, tebal) {
  if (pts.length < 2) return;
  const p = new Path(); p.move(P_(pts[0].x, pts[0].y));
  for (let i = 1; i < pts.length - 1; i++) p.addQuadCurve(P_((pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2), P_(pts[i].x, pts[i].y));
  const z = pts[pts.length - 1]; p.addLine(P_(z.x, z.y));
  dc.addPath(p); dc.setStrokeColor(warna); dc.setLineWidth(tebal * S); dc.strokePath();
}
function campurWarna(a, b, t) {
  const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = n(a), y = n(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
function gradien(dc, x, y, w, h, a, b) { const n = 48; for (let i = 0; i < n; i++) kotak(dc, x, y + h * i / n, w, h / n + 0.5, W_(campurWarna(a, b, i / (n - 1)))); }
/** Perkiraan lebar teks: Scriptable tidak bisa mengukur. Huruf Jepang dan emoji 1 em, huruf Latin sekitar 0,58 em. */
function lebarTeks(isi, uk) { let n = 0; for (const c of String(isi)) n += c.codePointAt(0) > 0x2000 ? 1 : /[ilI1.,:' ]/.test(c) ? 0.34 : /[mwMW]/.test(c) ? 0.86 : 0.6; return n * uk; }
function pas(isi, lebar, maks, min) { return Math.max(min || 8, Math.min(maks, maks * lebar / Math.max(1, lebarTeks(isi, maks)))); }
function huruf(uk, tebal) { const f = tebal === "hitam" ? "blackRoundedSystemFont" : tebal ? "boldRoundedSystemFont" : "mediumRoundedSystemFont"; return Font[f] ? Font[f](uk * S) : Font.boldSystemFont(uk * S); }
/** Satu baris teks. y = atas baris; rata: "kiri" | "tengah" | "kanan". */
function tulis(dc, isi, x, y, w, uk, warna, rata, tebal) {
  dc.setFont(huruf(uk, tebal === undefined ? true : tebal)); dc.setTextColor(warna);
  if (rata === "tengah") dc.setTextAlignedCenter(); else if (rata === "kanan") dc.setTextAlignedRight(); else dc.setTextAlignedLeft();
  dc.drawTextInRect(String(isi), R_(x, y, w, uk * 1.6));
}
function pil(dc, isi, x, y, uk, latar, warna, rata) {
  const w = lebarTeks(isi, uk) + uk * 1.3, h = uk * 1.75, kiri = rata === "kanan" ? x - w : x;
  kartu(dc, kiri, y, w, h, h / 2, latar); tulis(dc, isi, kiri, y + uk * 0.2, w, uk, warna, "tengah");
  return w;
}
/** Angka acak tetap untuk hiasan: benih sama = letak sama. */
function acakTetap(benih) { let s = benih * 7919 + 17; return () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; }

/* ---------- langit menurut jam ---------- */
function waktuHari(jam) { return jam >= 5 && jam < 10 ? "pagi" : jam >= 10 && jam < 15 ? "siang" : jam >= 15 && jam < 18 ? "sore" : "malam"; }
const LANGIT = { pagi: ["#ffc9a3", "#fff1cf"], siang: ["#7fd0ff", "#e4f6ff"], sore: ["#ff8f6b", "#ffdf9e"], malam: ["#141b45", "#4a4390"] };
function bintang(dc, W, H, jml, benih) { const a = acakTetap(benih); for (let i = 0; i < jml; i++) bulat(dc, a() * W, a() * H, 0.5 + a() * 1.1, W_("#ffffff", 0.35 + a() * 0.6)); }
function awan(dc, x, y, s, alfa) { [[0, 0, 11], [11, -4, 13], [24, 0, 10], [12, 4, 12]].forEach((c) => oval(dc, x + (c[0] - c[2]) * s, y + (c[1] - c[2] * 0.62) * s, 2 * c[2] * s, 1.24 * c[2] * s, W_("#ffffff", alfa))); }
function langit(dc, W, H, waktu, mx, my, awanKiri) {
  gradien(dc, 0, 0, W, H, LANGIT[waktu][0], LANGIT[waktu][1]);
  if (waktu === "malam") { bintang(dc, W, H * 0.7, Math.round(W / 9), 5); bulat(dc, mx, my, 13, W_("#fff3c4")); bulat(dc, mx + 5, my - 4, 11, W_(campurWarna(LANGIT.malam[0], LANGIT.malam[1], my / H))); return; }
  bulat(dc, mx, my, 24, W_("#ffffff", 0.22)); bulat(dc, mx, my, 15, W_(waktu === "sore" ? "#ff6b4a" : "#ffd84a"));
  if (awanKiri !== false) awan(dc, W * 0.18, H * 0.3, 0.75, 0.75);
  awan(dc, W * 0.56, H * 0.22, 0.55, 0.6);
}
function gambarOllie(dc, g, x, y, tinggi) { const l = tinggi * 120 / 146; if (g) dc.drawImageInRect(g, R_(x, y, l, tinggi)); else bulat(dc, x + l / 2, y + tinggi * 0.58, tinggi * 0.4, W_("#ffffff")); return l; }
function balon(dc, isi, x, y, uk, ekor) {
  const w = lebarTeks(isi, uk) + 20, h = uk * 2.05;
  kartu(dc, x, y + 1.5, w, h, h / 2, W_("#000000", 0.12)); kartu(dc, x, y, w, h, h / 2, W_("#ffffff"));
  if (ekor === "kiri") bentuk(dc, [[x + 4, y + h * 0.35], [x + 4, y + h * 0.75], [x - 6, y + h * 0.62]], W_("#ffffff"));
  if (ekor === "bawah") bentuk(dc, [[x + 16, y + h - 2], [x + 28, y + h - 2], [x + 20, y + h + 7]], W_("#ffffff"));
  tulis(dc, isi, x, y + uk * 0.36, w, uk, W_(TEKS), "tengah"); return w;
}

/** Kalimat Ollie sesuai keadaan dan jam. */
function kataOllie(i) {
  if (!i.akun) return "Atur akun dulu ya!";
  if (!i.peta) return "Yuk mulai Hari 1!";
  const p = i.peta, sisa = p.total - p.selesai;
  if (sisa <= 0) return ["Hari ini beres!", "Mantap, besok lagi!", "Waktunya istirahat"][i.kini.getHours() % 3];
  if (p.hari > p.jumlahHari) return "Ulang dikit yuk!";
  if (p.selesai === 0) return { pagi: "Pagi! Mulai yuk", siang: "Sempatin 5 menit?", sore: "Belum telat kok", malam: "Satu sesi aja dulu" }[i.waktu];
  return "Tinggal " + sisa + " langkah!";
}
function ekspresiOllie(peta, runtun) { return peta && peta.selesai >= peta.total ? "party" : runtun >= 3 ? "cheer" : "happy"; }

/* ---------- gaya 1: peta ---------- */
/** Pemandangan naik seiring perjalanan: bukit -> gunung -> angkasa. */
function kawasan(hari, jumlahHari) { const f = (hari - 1) / jumlahHari; return f < 0.34 ? "bukit" : f < 0.7 ? "gunung" : "angkasa"; }
const PUNCAK = { "selesai": [HIJAU, HIJAU_B], "hari-ini": [EMAS, EMAS_B], "tertinggal": [ORANYE, ORANYE_B], "terkunci": ["#ffffff", ABU_B], "ulang": [BIRU, BIRU_B] };
function pohonCemara(dc, x, y, s, warna) { kotak(dc, x - 1.5 * s, y - 4 * s, 3 * s, 5 * s, W_("#7a5230")); [[0, 9], [6, 7.5], [11, 6]].forEach((t) => bentuk(dc, [[x - t[1] * s, y - (3 + t[0]) * s], [x + t[1] * s, y - (3 + t[0]) * s], [x, y - (15 + t[0]) * s]], W_(warna))); }
function gambarPeta(dc, W, H, k, i) {
  const p = i.p, kw = kawasan(p.hari, p.jumlahHari), besar = k === "large", kecil = k === "small", gelap = i.waktu === "malam";
  if (kw === "angkasa") {
    gradien(dc, 0, 0, W, H, "#0d0830", "#46308c"); bintang(dc, W, H, besar ? 90 : 46, 9);
    bulat(dc, W * 0.8, H * 0.34, besar ? 26 : 17, W_("#ff9d76")); oval(dc, W * 0.8 - (besar ? 42 : 28), H * 0.34 - 4, besar ? 84 : 56, 8, W_("#ffd9a8", 0.75)); bulat(dc, W * 0.14, H * 0.4, besar ? 13 : 8, W_("#7fd6ff"));
    oval(dc, -W * 0.2, H - 26, W * 1.4, 90, W_("#6a55b8")); [[0.2, 9], [0.52, 6], [0.84, 10]].forEach((c) => oval(dc, W * c[0], H - 15, c[1] * 2, c[1] * 0.8, W_("#5a46a4")));
  } else {
    langit(dc, W, H, i.waktu, W * (kecil ? 0.78 : besar ? 0.3 : kw === "gunung" ? 0.45 : 0.6), besar ? 74 : 48);
    if (kw === "gunung") {
      const g = gelap ? ["#3b3f7a", "#e8e6ff", "#2e3266"] : ["#7f9bd6", "#ffffff", "#6483c4"], dasar = H - 22, t = besar ? 150 : 82, cx = W * (kecil ? 0.62 : besar ? 0.34 : 0.72);
      bentuk(dc, besar ? [[W * 0.5, dasar], [W * 1.05, dasar], [W * 0.8, dasar - t * 0.62]] : [[-W * 0.1, dasar], [W * 0.52, dasar], [W * 0.2, dasar - t * 0.55]], W_(g[2]));
      bentuk(dc, [[cx - t * 1.25, dasar], [cx + t * 1.25, dasar], [cx + t * 0.16, dasar - t], [cx - t * 0.16, dasar - t]], W_(g[0]));
      bentuk(dc, [[cx - t * 0.16, dasar - t], [cx + t * 0.16, dasar - t], [cx + t * 0.42, dasar - t * 0.76], [cx + t * 0.2, dasar - t * 0.68], [cx + t * 0.06, dasar - t * 0.78], [cx - t * 0.1, dasar - t * 0.66], [cx - t * 0.24, dasar - t * 0.78], [cx - t * 0.42, dasar - t * 0.76]], W_(g[1]));
    }
    const h = gelap ? ["#2f6b45", "#24583a", "#1d4a30"] : i.waktu === "sore" ? ["#c5c765", "#93b04a", "#5f8a3a"] : ["#b5e985", "#93d95c", "#4ea52c"];
    oval(dc, -W * 0.3, H - 48, W * 1.05, 120, W_(h[0])); oval(dc, W * 0.3, H - 40, W * 1.0, 110, W_(h[1]));
    if (!kecil) [[0.07, 34, 0.9], [0.95, 28, 1.05]].forEach((c) => pohonCemara(dc, W * c[0], H - c[1], c[2], h[2]));
  }
  const titik = susunPeta(k, p.hari, p.jumlahHari, W, H);
  jalur(dc, titik, W_("#000000", 0.12), 16); jalur(dc, titik, W_(kw === "angkasa" ? "#8f7fe0" : "#fff3cf"), 11);
  const hijau = []; for (const t of titik) { if (p.beresHari.indexOf(t.hari) < 0) break; hijau.push(t); }
  jalur(dc, hijau, W_(HIJAU), 7);
  let kiniT = null;
  titik.forEach((t) => {
    const st = statusNode(t.hari, p), w = PUNCAK[st];
    if (st === "hari-ini") bulat(dc, t.x, t.y, t.r + 7, W_(EMAS, 0.35));
    bulat(dc, t.x, t.y + 3.5, t.r, W_(w[1])); bulat(dc, t.x, t.y, t.r, W_(w[0]));
    if (st !== "terkunci") oval(dc, t.x - t.r * 0.6, t.y - t.r * 0.74, t.r * 0.85, t.r * 0.45, W_("#ffffff", 0.35));
    tulis(dc, st === "selesai" ? "✓" : t.hari, t.x - t.r, t.y - 9, 2 * t.r, 13.5, W_(st === "hari-ini" ? "#5a4300" : st === "terkunci" ? "#9a9a9a" : "#ffffff"), "tengah", "hitam");
    if (t.hari === p.hari) kiniT = t;
  });
  const t0 = kiniT || titik[titik.length - 1], to = besar ? 104 : kecil ? 60 : 68, lo = to * 120 / 146;
  const ox = besar ? 22 : t0.x - lo / 2, oy = besar ? H - to - 52 : t0.y - t0.r - to + 7;
  gambarOllie(dc, i.ollie, ox, oy, to);
  if (besar) balon(dc, kataOllie(i), 14, oy - 32, 12, "bawah");
  else if (!kecil) balon(dc, kataOllie(i), Math.min(ox + lo + 8, W - lebarTeks(kataOllie(i), 11) - 26), Math.max(38, oy + 8), 11, ox + lo + 8 + lebarTeks(kataOllie(i), 11) + 26 <= W ? "kiri" : "");
  const gl = W_("#000000", 0.32), pt = W_("#ffffff");
  pil(dc, LEVEL + " · Hari " + p.hari, 11, 11, kecil ? 10 : 11.5, gl, pt);
  if (kecil) return;
  const kn = pil(dc, i.mm.hari + " hari ke JLPT", W - 11, 11, 11.5, gl, pt, "kanan");
  if (i.runtun) pil(dc, "🔥 " + i.runtun, W - 17 - kn, 11, 11.5, gl, pt, "kanan");
  if (besar && p.total) { kartu(dc, 14, H - 32, W - 28, 20, 10, W_("#000000", 0.28)); kartu(dc, 17, H - 29, Math.max(14, (W - 34) * p.selesai / p.total), 14, 7, W_(HIJAU)); tulis(dc, p.selesai + " dari " + p.total + " langkah", 14, H - 30, W - 28, 11, pt, "tengah"); }
}

/* ---------- gaya 2: kartu kosakata ---------- */
const TEMA_KATA = { N5: [["#0b7a5c", "#18b98a"], ["#2a7d1f", "#63bf35"], ["#0f7285", "#22b3c4"]], N4: [["#1d4fc4", "#3f8cff"], ["#0a6a9e", "#23a9e6"], ["#3f3bb8", "#7b78f2"]], N3: [["#6a24c9", "#a55bf5"], ["#b51f63", "#f0568f"], ["#c2410c", "#fb8a3c"]] };
function gambarKartu(dc, W, H, k, i) {
  const kt = i.kata || { tulis: "学ぶ", kana: "まなぶ", arti: "belajar", no: 1, dari: 30, hari: 1 }, besar = k === "large", kecil = k === "small", t = TEMA_KATA[LEVEL][kt.no % 3], pt = W_("#ffffff");
  gradien(dc, 0, 0, W, H, t[0], t[1]);
  const raksasa = String(kt.tulis)[0], ur = besar ? 250 : 150;
  tulis(dc, raksasa, W - ur * 0.86, besar ? 26 : -22, ur * 1.1, ur, W_("#ffffff", 0.1), "kiri", "hitam");
  const tepi = kecil ? 13 : 18, lebar = W - tepi * 2 - (kecil ? 0 : besar ? 0 : 78);
  tulis(dc, kecil ? "Hari " + kt.hari : "KATA HARI " + kt.hari + "  ·  " + kt.no + "/" + kt.dari, tepi, kecil ? 12 : 15, lebar, kecil ? 10 : 11, W_("#ffffff", 0.8), "kiri");
  const uk = pas(kt.tulis, lebar, besar ? 84 : kecil ? 44 : 50, 20), y = besar ? 92 : kecil ? 38 : 34, ada = kt.kana && kt.kana !== kt.tulis;
  if (ada) tulis(dc, kt.kana, tepi, y - (besar ? 14 : 4), lebar, pas(kt.kana, lebar, besar ? 20 : 13, 9), W_("#ffffff", 0.92), "kiri");
  tulis(dc, kt.tulis, tepi, y + (besar ? 14 : 11), lebar + 10, uk, pt, "kiri", "hitam");
  const ya = y + (besar ? 18 : 14) + uk * 1.32, arti = String(kt.arti).split(/[;；]/)[0].trim(), ua = pas(arti, lebar, besar ? 24 : kecil ? 14 : 17, kecil ? 9 : 11);
  tulis(dc, arti, tepi, Math.min(ya, H - ua * 1.35 - (besar ? 90 : 16)), lebar + 6, ua, pt, "kiri");
  if (kecil) return;
  gambarOllie(dc, i.ollie, W - (besar ? 116 : 84), H - (besar ? 116 : 84), besar ? 128 : 94);
  if (besar) { balon(dc, i.peta ? kataOllie(i) : "Coba bikin kalimatnya!", tepi, H - 62, 12.5, ""); tulis(dc, "JLPT " + LEVEL + " · " + i.mm.hari + " hari lagi", tepi, H - 28, 190, 11, W_("#ffffff", 0.85), "kiri"); }
}

/* ---------- gaya 3: tiket kereta ---------- */
function gambarTiket(dc, W, H, k, i) {
  const p = i.p, besar = k === "large", kecil = k === "small", latar = "#0f8a5f", krem = W_("#fff8e6"), tinta = W_("#23413a"), redup = W_("#6f7f78"), m = i.mm.tanggal, tgl = m.getDate() + " " + BULAN[m.getMonth()];
  kotak(dc, 0, 0, W, H, W_(latar)); for (let n = -2; n < 14; n++) garis(dc, [[n * 34, H], [n * 34 + H, 0]], W_("#ffffff", 0.05), 12);
  const x = 10, y = besar ? 92 : 10, w = W - 20, h = besar ? 170 : H - 20, sobek = kecil ? 0 : W - 98;
  kartu(dc, x, y + 3, w, h, 14, W_("#000000", 0.18)); kartu(dc, x, y, w, h, 14, krem);
  kartu(dc, x, y, w, 30, 14, W_(MERAH)); kotak(dc, x, y + 16, w, 14, W_(MERAH));
  tulis(dc, kecil ? LEVEL + " EKSPRES" : "OLLIE EKSPRES · " + LEVEL, x + 13, y + 6.5, kecil ? w - 26 : sobek - x - 20, kecil ? 12 : 13, W_("#ffffff"), "kiri", "hitam");
  if (kecil) {
    tulis(dc, i.mm.hari, x, y + 33, w, 44, tinta, "tengah", "hitam"); tulis(dc, "hari lagi ke 合格", x, y + 85, w, 11.5, redup, "tengah");
    garis(dc, [[x + 14, y + 106], [x + w - 14, y + 106]], W_("#d9cfae"), 1); tulis(dc, "Hari " + p.hari + "  ▸  " + tgl, x, y + 113, w, 12, tinta, "tengah");
    [[x, y + 106], [x + w, y + 106]].forEach((c) => bulat(dc, c[0], c[1], 6, W_(latar))); return;
  }
  for (let n = 0; n < h / 8; n++) kotak(dc, sobek - 0.6, y + 4 + n * 8, 1.4, 4, n * 8 + 4 < 30 ? W_("#ffffff", 0.6) : W_("#d9cfae"));
  [y, y + h].forEach((yy) => bulat(dc, sobek, yy, 7, W_(latar)));
  const isi = sobek - x - 24, kol = isi / 2;
  tulis(dc, "出発  DARI", x + 13, y + 38, kol, 9, redup, "kiri"); tulis(dc, "到着  TUJUAN", x + 21 + kol, y + 38, kol, 9, redup, "kiri");
  tulis(dc, "Hari " + p.hari, x + 13, y + 49, kol, 23, tinta, "kiri", "hitam"); tulis(dc, "合格", x + 21 + kol, y + 49, kol, 23, W_(MERAH), "kiri", "hitam"); tulis(dc, "▸", x + kol - 6, y + 52, 20, 17, redup, "tengah");
  const yr = y + 88, f = Math.min(1, Math.max(0.02, p.beresHari.length / p.jumlahHari));                          // rel: titik kereta = hari yang sudah beres
  garis(dc, [[x + 14, yr], [sobek - 14, yr]], W_("#d9cfae"), 4); garis(dc, [[x + 14, yr], [x + 14 + (sobek - x - 28) * f, yr]], W_(HIJAU), 4); bulat(dc, x + 14 + (sobek - x - 28) * f, yr, 5.5, W_(HIJAU_B)); bulat(dc, sobek - 14, yr, 4, W_(MERAH));
  const rinci = [["LANGKAH", p.total ? p.selesai + "/" + p.total : "–"], ["RUNTUN", i.runtun + " hari"], ["BERES", p.beresHari.length + "/" + p.jumlahHari]];
  rinci.forEach((r, n) => { const xx = x + 13 + n * (isi / 3 + 2); tulis(dc, r[0], xx, y + 100, isi / 3, 8.5, redup, "kiri"); tulis(dc, r[1], xx, y + 111, isi / 3 + 4, 13, tinta, "kiri"); });
  const sx = sobek + 6, sw = x + w - sobek - 12;
  tulis(dc, tgl, sx, y + 7, sw, 12, W_("#ffffff"), "tengah", "hitam"); tulis(dc, i.mm.hari, sx, y + 36, sw, pas(String(i.mm.hari), sw, 34), tinta, "tengah", "hitam"); tulis(dc, "hari lagi", sx, y + 78, sw, 10.5, redup, "tengah");
  const a = acakTetap(p.hari * 31 + 3); let bx = sx + 4; while (bx < sx + sw - 5) { const l = 1 + Math.floor(a() * 3); kotak(dc, bx, y + 99, l, besar ? 48 : 28, tinta); bx += l + 1 + Math.floor(a() * 2.6); }
  if (!besar) return;
  tulis(dc, "Berlaku untuk satu hari belajar.", x + 13, y + 142, sobek - x - 22, 8.6, redup, "kiri", false);
  gambarOllie(dc, i.ollie, 20, 8, 88); balon(dc, kataOllie(i), 106, 32, 13, "kiri");
  tulis(dc, "PERJALANANMU", 18, 278, 200, 10, W_("#ffffff", 0.75), "kiri");
  const jml = Math.min(p.jumlahHari, 80), per = 27; for (let n = 0; n < jml; n++) bulat(dc, 23 + (n % per) * 11.3, 301 + Math.floor(n / per) * 14, 4, W_(p.beresHari.indexOf(n + 1) >= 0 ? EMAS : "#ffffff", p.beresHari.indexOf(n + 1) >= 0 ? 1 : n + 1 === p.hari ? 0.85 : 0.22));
}

/* ---------- gaya 4: pohon sakura ---------- */
function gambarPohon(dc, W, H, k, i) {
  const p = i.p, besar = k === "large", kecil = k === "small", gelap = i.waktu === "malam", n = p.beresHari.length, f = Math.min(1, n / p.jumlahHari);
  langit(dc, W, H, i.waktu, kecil ? 26 : 36, besar ? 58 : 44, kecil);
  const tanah = gelap ? ["#2c5f45", "#234f39"] : i.waktu === "sore" ? ["#b9c25c", "#92a848"] : ["#aee37c", "#8dd158"];
  oval(dc, -W * 0.2, H - (besar ? 74 : 34), W * 1.4, besar ? 150 : 90, W_(tanah[0])); oval(dc, W * 0.4, H - (besar ? 52 : 22), W * 0.9, 110, W_(tanah[1]));
  const cx = kecil ? W * 0.56 : besar ? W * 0.69 : W * 0.68, by = H - (besar ? 58 : 20), tumbuh = 0.42 + 0.58 * Math.pow(f, 0.45), T = (besar ? 176 : 104) * tumbuh, kulit = W_(gelap ? "#5a3d3a" : "#8a5a44");
  if (n === 0) {                                    // benih: belum ada hari yang beres
    oval(dc, cx - 20, by - 5, 40, 12, W_("#9b6b43")); lengkung(dc, [cx, by], [cx - 2, by - 14], [cx + 1, by - 24], W_("#4ea52c"), 3); oval(dc, cx - 15, by - 33, 16, 9, W_("#6cc63d")); oval(dc, cx + 1, by - 37, 16, 9, W_("#7ed957"));
  } else {
    const tb = (besar ? 15 : 8) * tumbuh + 2, puncak = [cx + T * 0.02, by - T * 0.6];
    lengkung(dc, [cx, by + 3], [cx - T * 0.1, by - T * 0.3], puncak, kulit, tb);
    [[-0.42, 0.72, 0.3], [0.44, 0.76, 0.34], [-0.2, 0.92, 0.42], [0.22, 0.95, 0.46]].forEach((c) => lengkung(dc, [cx - T * 0.03, by - T * c[2]], [cx + T * c[0] * 0.35, by - T * (c[2] + 0.18)], [cx + T * c[0], by - T * c[1]], kulit, tb * 0.5));
    const rimbun = [[0, 0.86, 0.26], [-0.36, 0.72, 0.21], [0.38, 0.74, 0.22], [-0.17, 0.96, 0.2], [0.2, 0.98, 0.2]], daun = gelap ? ["#8c5a86", "#a56b9b"] : ["#f7b6cf", "#ffcadd"];
    rimbun.forEach((c) => bulat(dc, cx + T * c[0], by - T * c[1] + 2, T * c[2], W_(daun[0], 0.75))); rimbun.forEach((c) => bulat(dc, cx + T * c[0] - 1, by - T * c[1] - 2, T * c[2] * 0.86, W_(daun[1], 0.8)));
    const a = acakTetap(11), rb = Math.max(1.5, (besar ? 5.4 : 3.6) - n * (besar ? 0.024 : 0.017));                   // satu bunga per hari beres
    for (let b = 0; b < n; b++) { const c = rimbun[b % rimbun.length], s = a() * 6.283, d = Math.sqrt(a()) * T * c[2] * 0.82, x = cx + T * c[0] + Math.cos(s) * d, y = by - T * c[1] + Math.sin(s) * d; for (let q = 0; q < 5; q++) bulat(dc, x + Math.cos(q * 1.2566 + s) * rb, y + Math.sin(q * 1.2566 + s) * rb, rb * 0.72, W_(b === n - 1 ? "#ffffff" : "#ff6fa5")); bulat(dc, x, y, rb * 0.5, W_(EMAS)); }
    const j = acakTetap(23); for (let q = 0; q < (besar ? 16 : 8); q++) oval(dc, cx - T * 0.7 + j() * T * 1.4, by - T * 0.45 + j() * T * 0.55, 5, 3.4, W_("#ff9fc2", 0.9));
  }
  const pt = W_("#ffffff"), gl = W_("#000000", 0.32);
  if (kecil) { pil(dc, n + " bunga", 11, H - 29, 10.5, gl, pt); return; }
  gambarOllie(dc, i.ollie, besar ? 20 : 14, H - (besar ? 134 : 78), besar ? 96 : 66);
  const tx = besar ? 18 : 66, ty = besar ? 92 : 16;
  tulis(dc, n, tx, ty, 90, besar ? 54 : 36, W_(gelap ? "#ffffff" : "#8a1f4d"), "kiri", "hitam");
  tulis(dc, n ? "bunga mekar" : "benih ditanam", tx + 2, ty + (besar ? 68 : 45), 120, besar ? 15 : 12, W_(gelap ? "#ffffff" : "#6b2143"), "kiri");
  tulis(dc, n ? "dari " + p.jumlahHari + " hari" : "beres 1 hari = 1 bunga", tx + 2, ty + (besar ? 88 : 61), 130, besar ? 12 : 10, W_(gelap ? "#e4dcff" : "#7d4a5f"), "kiri");
  pil(dc, "Hari " + p.hari + (p.total ? " · " + p.selesai + "/" + p.total : ""), W - 11, H - 30, 11, gl, pt, "kanan");
  if (besar) pil(dc, "JLPT " + LEVEL + " · " + i.mm.hari + " hari", W - 11, 11, 11.5, gl, pt, "kanan");
}

/* ---------- gaya 5: kartu cap ---------- */
function gambarCap(dc, W, H, k, i) {
  const p = i.p, besar = k === "large", kecil = k === "small", tinta = W_("#4a3426");
  kotak(dc, 0, 0, W, H, W_("#f7ecd4")); const a = acakTetap(41); for (let n = 0; n < W * H / 900; n++) oval(dc, a() * W, a() * H, 1 + a() * 5, 0.8, W_("#b98f55", 0.16));
  kotak(dc, 0, 0, W, kecil ? 30 : 34, W_(MERAH)); for (let n = 0; n < W / 12; n++) bulat(dc, 6 + n * 12, kecil ? 30 : 34, 4.5, W_(MERAH));
  tulis(dc, kecil ? "Kartu Cap" : "スタンプカード  Kartu Cap " + LEVEL, 13, kecil ? 8 : 9, W * 0.72, kecil ? 12 : 13, W_("#ffffff"), "kiri", "hitam");
  if (!kecil) tulis(dc, "🔥 " + i.runtun + " hari", W - 103, 9, 90, 13, W_("#ffffff"), "kanan", "hitam");
  const kol = kecil ? 3 : besar ? 5 : 7, brs = kecil ? 2 : besar ? 4 : 2, jml = Math.min(kol * brs, p.jumlahHari), hari = Math.min(p.hari, p.jumlahHari);
  const baris0 = Math.floor((hari - 1) / kol) - (brs > 2 ? brs - 2 : brs - 1);                                         // cap yang sudah didapat selalu ikut tampil
  const awal = Math.max(1, Math.min(baris0 * kol + 1, p.jumlahHari - jml + 1)), y0 = kecil ? 41 : 45, kaki = besar ? 88 : kecil ? 20 : 8, lx = (W - 20) / kol, ly = (H - y0 - kaki) / brs, r = Math.min(lx, ly) / 2 - 3;
  for (let n = 0; n < jml; n++) {
    const h = awal + n, x = 10 + lx * (n % kol + 0.5), y = y0 + ly * (Math.floor(n / kol) + 0.5), st = statusNode(h, p);
    bulat(dc, x, y, r, W_("#fffaf0")); cincin(dc, x, y, r, st === "hari-ini" ? W_(EMAS_B) : W_("#d8c49c"), st === "hari-ini" ? 2.6 : 1);
    if (st !== "selesai") { tulis(dc, h, x - r, y - r * 0.5, 2 * r, r * 0.72, W_(st === "hari-ini" ? "#a06b00" : st === "tertinggal" ? "#c98b5a" : "#c9b78f"), "tengah", "hitam"); continue; }
    const g = acakTetap(h * 13), dx = (g() - 0.5) * 4, dy = (g() - 0.5) * 4, c = W_(MERAH, 0.92);                    // cap sedikit miring letaknya, seperti dicap tangan
    cincin(dc, x + dx, y + dy, r - 2.5, c, 2.2); cincin(dc, x + dx, y + dy, r - 5.5, c, 0.8); tulis(dc, ["済", "良", "優"][h % 3], x + dx - r, y + dy - r * 0.68, 2 * r, r * 0.98, c, "tengah", "hitam");
  }
  if (kecil) { tulis(dc, "Hari " + p.hari + " · 🔥 " + i.runtun, 0, H - 21, W, 11, tinta, "tengah"); return; }
  if (!besar) return;
  gambarOllie(dc, i.ollie, 14, H - 84, 80); balon(dc, kataOllie(i), 90, H - 66, 13, "kiri"); tulis(dc, "JLPT " + i.mm.hari + " hari lagi", 92, H - 30, 220, 11.5, tinta, "kiri");
}

const PELUKIS = { peta: gambarPeta, kartu: gambarKartu, tiket: gambarTiket, pohon: gambarPohon, cap: gambarCap };
/** Satu gambar penuh widget. */
function lukis(gaya, k, i) {
  const [W, H] = UKURAN[k], dc = new DrawContext();
  dc.size = new Size(W * S, H * S); dc.opaque = true; dc.respectScreenScale = false;
  PELUKIS[gaya](dc, W, H, k, i);
  return dc.getImage();
}

/* ---------- widget ---------- */
function baris(induk, isi, uk, tebal) { const t = induk.addText(String(isi)); t.font = tebal ? Font.boldSystemFont(uk) : Font.systemFont(uk); t.textColor = Color.white(); t.lineLimit = 1; t.minimumScaleFactor = 0.6; return t; }
function cincinKunci(i) {                            // layar kunci bulat: cincin langkah hari ini
  const n = 76, dc = new DrawContext(), p = i.p, f = p.total ? p.selesai / p.total : 0; dc.size = new Size(n * S, n * S); dc.opaque = false; dc.respectScreenScale = false;
  for (let q = 0; q < 40; q++) { const a = -Math.PI / 2 + q * Math.PI / 20; bulat(dc, 38 + 32 * Math.cos(a), 38 + 32 * Math.sin(a), 2.6, W_("#ffffff", q / 40 < f ? 1 : 0.28)); }
  tulis(dc, "HARI", 0, 17, n, 9.5, W_("#ffffff", 0.8), "tengah"); tulis(dc, p.hari, 0, 27, n, 26, W_("#ffffff"), "tengah", "hitam");
  return dc.getImage();
}
function bangun(kelas, gaya, i) {
  const w = new ListWidget();
  w.url = SITUS + "app/?lv=" + LEVEL;
  w.refreshAfterDate = new Date(i.kini.getTime() + SEGAR_MENIT * 60000);
  if (kelas === "accessoryCircular") { w.backgroundImage = cincinKunci(i); return w; }
  if (kelas === "accessoryInline") { baris(w, "🐦 Hari " + i.p.hari + " · JLPT " + i.mm.hari + " hari", 12); return w; }
  if (kelas === "accessoryRectangular") {
    if (i.kata) { baris(w, i.kata.tulis + (i.kata.kana && i.kata.kana !== i.kata.tulis ? "  " + i.kata.kana : ""), 16, true); baris(w, String(i.kata.arti).split(/[;；]/)[0], 12); }
    baris(w, "Hari " + i.p.hari + (i.p.total ? " · " + i.p.selesai + "/" + i.p.total : "") + " · JLPT " + i.mm.hari + " hari", 11);
    return w;
  }
  w.setPadding(0, 0, 0, 0);
  w.backgroundImage = lukis(gaya, UKURAN[kelas] ? kelas : "medium", i);
  return w;
}
async function siapkan(kini) {
  const d = await muatPeta(kini), p = d.peta || { hari: 1, jumlahHari: JUMLAH_HARI[LEVEL], beresHari: [], beres: 0, selesai: 0, total: 0 }, runtun = runtunDari(p.beresHari, p.hari);
  return { kini: kini, waktu: waktuHari(kini.getHours()), mm: hitungMundur(kini), akun: d.akun, peta: d.peta, p: p, runtun: runtun, kata: kataSekarang(await muatKata(kini), p.hari, p.jumlahHari, kini), ollie: await muatOllie(ekspresiOllie(d.peta, runtun)) };
}

/* ---------- menu di dalam aplikasi Scriptable ---------- */
async function kabar(judul, isi) { const a = new Alert(); a.title = judul; if (isi) a.message = isi; a.addAction("OK"); await a.present(); }
async function pilihan(judul, daftar) { const a = new Alert(); a.title = judul; daftar.forEach((x) => a.addAction(x)); a.addCancelAction("Tutup"); return await a.present(); }
async function aturAkun() {
  const a = new Alert();
  a.title = "Akun BelajarN3"; a.message = "Dipakai hanya untuk mengambil progresmu. Disimpan di Keychain iPhone.";
  a.addTextField("username", Keychain.contains(K_USER) ? Keychain.get(K_USER) : ""); a.addSecureTextField("sandi", "");
  a.addAction("Simpan"); a.addCancelAction("Batal");
  if ((await a.present()) !== 0) return;
  const u = a.textFieldValue(0).trim(), s = a.textFieldValue(1);
  if (!u || !s) return;
  try { tulisSimpanan(NAMA_PROGRES, await ambilProgres(u, s)); Keychain.set(K_USER, u); Keychain.set(K_SANDI, s); await kabar("Berhasil masuk ✓"); } catch (e) { await kabar("Login gagal", "Cek username, sandi, dan koneksi, lalu coba lagi."); }
}
async function hapusAkun() {
  [K_USER, K_SANDI].forEach((x) => { if (Keychain.contains(x)) Keychain.remove(x); });
  ["N3", "N4", "N5"].forEach((lv) => { const f = berkas("progres-" + lv + ".json"); if (fm.fileExists(f)) fm.remove(f); });
  await kabar("Akun dihapus dari widget");
}
/** Ganti isi skrip ini dengan versi terbaru dari situs. Hanya jalan bila dipilih dari menu. */
async function perbarui() {
  try {
    const isi = await new Request(SITUS + "widget/belajarn3.js").loadString();
    if (isi.indexOf("// Variables used by Scriptable") !== 0 || isi.indexOf("await main();") < 0) throw new Error("isi tidak dikenal");
    const f = module.filename, penyimpan = /Mobile Documents/.test(f) ? FileManager.iCloud() : FileManager.local();
    if (penyimpan.readString(f) === isi) return await kabar("Sudah versi terbaru ✓");
    penyimpan.writeString(f, isi);
    GAMBAR_OLLIE.forEach((x) => { const g = berkas("ollie-" + x + ".png"); if (fm.fileExists(g)) fm.remove(g); });
    await kabar("Skrip diperbarui ✓", "Tutup skrip ini lalu buka lagi.");
  } catch (e) { await kabar("Belum bisa memperbarui", "Salin ulang isinya dari GitHub. (" + (e && e.message || e) + ")"); }
}
const GAMBAR_OLLIE = ["happy", "cheer", "party"];

async function main() {
  const kini = new Date();
  if (config.runsInWidget || config.runsInAccessoryWidget) { Script.setWidget(bangun(config.widgetFamily || "medium", pilihGaya(PARAM.gaya, kini, GAYA), await siapkan(kini))); return; }
  const m = await pilihan("BelajarN3", ["Lihat gaya", "Atur akun", "Hapus akun", "Perbarui skrip"]);
  if (m === 1) return await aturAkun();
  if (m === 2) return await hapusAkun();
  if (m === 3) return await perbarui();
  if (m !== 0) return;
  const g = await pilihan("Gaya", ["Peta", "Kartu kosakata", "Tiket kereta", "Pohon sakura", "Kartu cap"]);
  if (g < 0) return;
  const u = await pilihan("Ukuran", ["Kecil", "Sedang", "Besar"]);
  if (u < 0) return;
  const w = bangun(["small", "medium", "large"][u], GAYA[g], await siapkan(kini));
  if (u === 0) await w.presentSmall(); else if (u === 1) await w.presentMedium(); else await w.presentLarge();
}

await main();
Script.complete();
