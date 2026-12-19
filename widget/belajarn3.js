// Variables used by Scriptable. These must be at the very top of the file. Do not edit.
// icon-color: deep-purple; icon-glyph: book-open;

/* ============================================================================
   BelajarN3 — widget Scriptable untuk layar utama / layar kunci iPhone

   Menampilkan: hitung mundur ke JLPT berikutnya, posisi di Peta ("Hari 12 · 3/7 langkah",
   jumlah hari beres), hari beruntun (streak), menit belajar hari ini, dan 4 tombol cepat
   (Peta · Pustaka · Latihan · Bicara). Statistik opsional: butuh login akun BelajarN3.
   Level: isi kolom "Parameter" widget dengan N5, N4, atau N3 (kosong = N3).

   PASANG
   1. Install "Scriptable" dari App Store.
   2. Scriptable → tombol + → tempel seluruh isi file ini → beri nama "BelajarN3".
   3. Jalankan sekali di dalam Scriptable → menu → "Atur akun" (isi username & sandi
      BelajarN3; tersimpan di Keychain iPhone, tidak dikirim ke mana pun kecuali ke
      server Supabase BelajarN3 untuk mengambil statistikmu). Boleh dilewati:
      widget tetap jalan, hanya tanpa statistik.
   4. Layar utama → tahan → + → Scriptable → pilih ukuran → Edit Widget →
      Script: BelajarN3.

   Catatan: tombol membuka situs di Safari (iOS tidak bisa membuka PWA dari widget).
   ============================================================================ */

const SITUS = "https://rizkyemye.github.io/belajarN3/";
const LEVEL = (["N3", "N4", "N5"].indexOf(String(args.widgetParameter || "").trim().toUpperCase()) >= 0)
  ? String(args.widgetParameter).trim().toUpperCase() : "N3";
const SB_URL = "https://meexhxkzdwqyaybzbazs.supabase.co";
const SB_KEY = "sb_publishable_KpHQ7Eq8JJCJH30z7eMrGA_3Zi-wtdl";   // publishable key (publik), bukan secret
const DOMAIN = "@n3master.local";
const K_USER = "belajarn3_user", K_SANDI = "belajarn3_sandi";
const SEGAR_MENIT = 30;

const WARNA = {
  latar1: new Color("#1e1b4b"), latar2: new Color("#4f46e5"),
  teks: Color.white(), redup: new Color("#c7d2fe"), aksen: new Color("#f9a8d4"),
  ubin: new Color("#ffffff", 0.14)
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
  if (hari > ring.jumlahHari) return 1;                                   // fase ulang: Ulang cerdas
  return (hari >= 3 ? 1 : 0) + 3 + (ring.bunpou.indexOf(hari) >= 0 ? 1 : 0) + (ring.dokkai.indexOf(hari) >= 0 ? 1 : 0) + 1;
}
function ringkasPeta(baris, ring, kini) {
  const kv = {};
  baris.forEach((b) => { kv[b.kunci] = b.nilai; });
  if (typeof kv.mulai !== "string") return null;                          // belum pernah memulai Peta
  const hari = hariKe(kv.mulai, kini);
  const selesaiHari = (n) => (Array.isArray(kv["hari:" + n]) ? kv["hari:" + n].length : 0);
  let beres = 0;
  for (let n = 1; n <= Math.max(ring.jumlahHari, hari - 1); n++) if (selesaiHari(n) >= langkahWajibTotal(n, ring)) beres++;
  return {
    hari: hari, jumlahHari: ring.jumlahHari,
    selesai: Math.min(selesaiHari(hari), langkahWajibTotal(hari, ring)), total: langkahWajibTotal(hari, ring),
    beres: beres, salah: Array.isArray(kv.salah) ? kv.salah.length : 0
  };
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
function teks(induk, isi, ukuran, warna, tebal) {
  const t = induk.addText(String(isi));
  t.font = tebal ? Font.boldSystemFont(ukuran) : Font.systemFont(ukuran);
  t.textColor = warna || WARNA.teks;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.7;
  return t;
}

function tombol(induk, kanji, label, path) {
  const s = induk.addStack();
  s.layoutVertically();
  s.centerAlignContent();
  s.backgroundColor = WARNA.ubin;
  s.cornerRadius = 12;
  s.setPadding(8, 4, 8, 4);
  s.size = new Size(0, 0);
  s.url = SITUS + path;
  const k = s.addStack(); k.addSpacer(); teks(k, kanji, 20, WARNA.teks, true); k.addSpacer();
  const l = s.addStack(); l.addSpacer(); teks(l, label, 10, WARNA.redup); l.addSpacer();
  return s;
}

function barisStat(induk, st) {
  if (!st) { teks(induk, "Atur akun di Scriptable untuk lihat streak", 10, WARNA.redup); return; }
  if (st.galat) { teks(induk, "Statistik belum bisa dimuat", 10, WARNA.redup); return; }
  teks(induk, "🔥 " + st.streak + " hari beruntun", 12, WARNA.teks, true);
  teks(induk, "⏱ " + st.menitHariIni + " menit hari ini", 11, WARNA.redup);
  if (st.peta) {
    const p = st.peta;
    teks(induk, "🗺 Hari " + p.hari + (p.hari > p.jumlahHari ? " (ulang)" : "") + " · " + p.selesai + "/" + p.total + " langkah", 11, WARNA.redup);
    teks(induk, "✓ " + p.beres + " hari beres", 11, WARNA.redup);
  } else {
    teks(induk, "文 " + st.bunpou + " pola · 読 " + st.dokkai + " bacaan", 11, WARNA.redup);
  }
}

function bangun(kelas, mm, st, kini) {
  const w = new ListWidget();
  w.url = SITUS + "app/?lv=" + LEVEL;
  w.refreshAfterDate = new Date(kini.getTime() + SEGAR_MENIT * 60000);

  if (kelas === "accessoryCircular") {
    teks(w, mm.hari, 22, WARNA.teks, true);
    teks(w, "hari", 10, WARNA.redup);
    return w;
  }
  if (kelas === "accessoryRectangular" || kelas === "accessoryInline") {
    teks(w, "JLPT " + LEVEL + " " + mm.hari + " hari lagi", 13, WARNA.teks, true);
    if (st && !st.galat && st.peta) teks(w, "Hari " + st.peta.hari + " · " + st.peta.selesai + "/" + st.peta.total + " langkah", 12, WARNA.redup);
    else if (st && !st.galat) teks(w, "🔥 " + st.streak + " hari · ⏱ " + st.menitHariIni + " mnt", 12, WARNA.redup);
    return w;
  }

  const g = new LinearGradient();
  g.colors = [WARNA.latar1, WARNA.latar2];
  g.locations = [0, 1];
  w.backgroundGradient = g;
  w.setPadding(14, 14, 12, 14);

  const kecil = kelas === "small";
  const atas = w.addStack();
  atas.centerAlignContent();
  teks(atas, "BelajarN3", 11, WARNA.aksen, true);
  atas.addSpacer();
  if (st && st.lama) teks(atas, "offline", 9, WARNA.redup);
  w.addSpacer(kecil ? 4 : 6);

  const isi = w.addStack();
  isi.layoutHorizontally();

  const kiri = isi.addStack();
  kiri.layoutVertically();
  const hitung = kiri.addStack(); hitung.bottomAlignContent();
  teks(hitung, mm.hari, kecil ? 34 : 38, WARNA.teks, true);
  teks(hitung, " hari", 13, WARNA.redup);
  const tgl = new DateFormatter(); tgl.locale = "id-ID"; tgl.dateFormat = "d MMM yyyy";
  teks(kiri, "menuju JLPT · " + tgl.string(mm.tanggal), 10, WARNA.redup);
  kiri.addSpacer(kecil ? 6 : 8);
  barisStat(kiri, st);

  if (kelas !== "small") {
    isi.addSpacer(12);
    const kanan = isi.addStack();
    kanan.layoutVertically();
    const b1 = kanan.addStack(); b1.spacing = 6;
    tombol(b1, "🗺", "Peta", "app/?lv=" + LEVEL);
    tombol(b1, "本", "Pustaka", "app/?lv=" + LEVEL + "#pustaka");
    kanan.addSpacer(6);
    const b2 = kanan.addStack(); b2.spacing = 6;
    tombol(b2, "練", "Latihan", "app/?lv=" + LEVEL + "#latihan");
    tombol(b2, "話", "Bicara", "app/?lv=" + LEVEL + "#bicara");
  }
  w.addSpacer();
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
    Script.setWidget(bangun(kelas, mm, await muatStatistik(kini), kini));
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
  const w = bangun(kelas, mm, await muatStatistik(kini), kini);
  if (kelas === "small") await w.presentSmall();
  else if (kelas === "large") await w.presentLarge();
  else await w.presentMedium();
}

await main();
Script.complete();
