/* ==========================================================================
   KUNCI MATERI PER HARI  (dipakai tab 📖 Belajar · Bunpou · 漢字 Kanji · 読解 Dokkai)
   --------------------------------------------------------------------------
   ATURAN BARU (agar situs aman untuk banyak orang):
       · Setiap akun punya "tanggal mulai" sendiri.
       · Hari ke-1 = hari kamu mulai belajar → 1 hari = 1 materi baru kebuka.
       · Tanggal mulai akun diambil dari catatan belajar pertamanya di server (n3-auth.js),
         dan hari yang sudah pernah dikerjakan TIDAK ikut terkunci.
       · Tombol "Tampilkan semua" tetap ada kalau mau mengulang / mengintip.
   ========================================================================== */
(function () {
    "use strict";

    const KUNCI_SEMUA = "n3_buka_semua";        // "1" = jangan dikunci (lihat semua)
    const KUNCI_MULAI = "n3_tanggal_mulai";     // "YYYY-MM-DD" milik akun/browser ini
    const SEHARI = 24 * 60 * 60 * 1000;

    /* ---------- tanggal mulai ---------- */

    function penggunaAktif() {
        try { return localStorage.getItem("jlpt_current_user") || ""; } catch (e) { return ""; }
    }

    function kunciMulai() {
        const u = penggunaAktif();
        return u ? KUNCI_MULAI + "_" + u : KUNCI_MULAI;
    }

    function ubahKeTanggal(t) {
        const p = String(t).split("-");
        return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    }

    function jadikanTeks(d) {
        const b = String(d.getMonth() + 1).padStart(2, "0");
        const t = String(d.getDate()).padStart(2, "0");
        return d.getFullYear() + "-" + b + "-" + t;
    }

    function bacaMulai() {
        try {
            const u = penggunaAktif();
            return (u && localStorage.getItem(KUNCI_MULAI + "_" + u)) ||
                localStorage.getItem(KUNCI_MULAI) || null;
        } catch (e) { return null; }
    }

    /* hari terjauh yang pernah dikerjakan AKUN ini (diisi n3-auth.js saat sinkron data) */
    function bacaAkun() {
        try { return Number(localStorage.getItem(window.kunciN3 ? window.kunciN3("n3_hari_akun") : "")) || 0; } catch (e) { return 0; }
    }

    function tanggalMulai() {
        const t = bacaMulai();
        return t ? ubahKeTanggal(t) : null;
    }

    function setTanggalMulai(t) {
        try {
            localStorage.setItem(kunciMulai(), t);
            const u = penggunaAktif();
            if (u) localStorage.setItem("n3_tanggal_tetap_" + u, "1");
            if (window.N3 && N3.simpanTanggalMulai) N3.simpanTanggalMulai(t);
        } catch (e) {}
    }

    /* ---------- inti: hari maksimal yang terbuka ---------- */

    function hariKe() {
        const kini = sekarangEfektif();
        const kiniDasar = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate());
        const selisih = Math.round((kiniDasar - (tanggalMulai() || kiniDasar)) / SEHARI);
        return Math.max(1, selisih + 1);
    }

    /* ===== KUNCIAN HARI AKTIF, tapi ganti hari jam 05:00 (permintaan リズ, 4 Okt 2026) =====
       Materi tetap kebuka 1 per hari — hanya saja "hari baru" mulai jam 5 pagi,
       bukan jam 00:00. Jadi jam 1 dini hari masih dihitung hari kemarin.
       Set KUNCI_HARI = false kalau mau semua materi kebuka sekaligus. */
    const KUNCI_HARI = true;
    const JAM_GANTI_HARI = 5;                  // jam 5 pagi = hari baru

    function sekarangEfektif() {
        const d = new Date();
        d.setHours(d.getHours() - JAM_GANTI_HARI);   // 04:59 → masih dianggap hari sebelumnya
        return d;
    }

    /* Hari progres (buat tulisan "Hari N" di layar) — tidak ada hubungannya dengan kuncian. */
    function hariIni() { return Math.max(hariKe(), bacaAkun()); }

    /* Batas hari yang boleh dibuka. Mode bebas → semua (9999).
       Hitungannya ada di hariIni() di atas. */
    function maksHari() {
        return KUNCI_HARI ? hariIni() : 9999;
    }

    function lihatSemua() {
        try { return localStorage.getItem(KUNCI_SEMUA) === "1"; } catch (e) { return false; }
    }

    function terbuka(hari) {
        if (lihatSemua()) return true;
        const n = Number(hari);
        return !isNaN(n) && n <= maksHari();
    }

    function setLihatSemua(aktif) {
        try { localStorage.setItem(KUNCI_SEMUA, aktif ? "1" : "0"); } catch (e) {}
    }

    /* ---------- tampilan catatan kunci ---------- */
    function pasangGaya() {
        if (document.getElementById("gayaKunciHari")) return;
        const s = document.createElement("style");
        s.id = "gayaKunciHari";
        s.textContent =
            ".kunci-catatan{display:flex;gap:8px;align-items:center;flex-wrap:wrap;" +
            "background:#fffbeb;border:1px solid #fcd34d;color:#78350f;border-radius:10px;" +
            "padding:9px 12px;margin:10px 0;font-size:.85rem;line-height:1.45}" +
            ".kunci-catatan.buka{background:#eff6ff;border-color:#93c5fd;color:#1e3a8a}" +
            ".kunci-catatan b{font-weight:700}" +
            ".kunci-catatan button{margin-left:auto;background:#f59e0b;color:#fff;border:0;" +
            "border-radius:8px;padding:7px 12px;font-size:.8rem;font-weight:700;cursor:pointer;min-height:34px}" +
            ".kunci-catatan.buka button{background:#2563eb}" +
            ".kunci-catatan button:active{transform:scale(.97)}" +
            ".kunci-catatan .kunci-tombol{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}" +
            ".kunci-catatan .kunci-tgl{background:#fff;color:#78350f;border:1px solid #fcd34d}" +
            ".kunci-catatan.buka .kunci-tgl{background:#fff;color:#1e3a8a;border-color:#93c5fd}";
        (document.head || document.documentElement).appendChild(s);
    }

    function tanggalIndah(d) {
        const bulan = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
        return d.getDate() + " " + bulan[d.getMonth()] + " " + d.getFullYear();
    }

    /**
     * Bikin elemen catatan kunci.
     * @param {number} hariTerkunciAwal  hari terkecil yang masih terkunci (0 kalau tidak ada)
     * @param {number} jmlTerkunci       jumlah item yang disembunyikan
     * @param {function} onUbah          dipanggil setelah tombol ditekan (untuk render ulang)
     * @returns {HTMLElement|null}
     */
    function catatan(hariTerkunciAwal, jmlTerkunci, onUbah) {
        if (!KUNCI_HARI) return null;      // mode bebas: tidak ada catatan kuncian sama sekali
        pasangGaya();
        if (!jmlTerkunci && !lihatSemua()) return null;

        const div = document.createElement("div");
        let pesan;
        if (lihatSemua()) {
            div.className = "kunci-catatan buka";
            pesan = "🔓 <b>Mode lihat semua</b> — semua hari ditampilkan (termasuk yang belum kebuka).";
        } else {
            div.className = "kunci-catatan";
            const mulai = tanggalMulai();
            pesan = "🔒 <b>" + jmlTerkunci + " materi</b> masih terkunci" +
                (hariTerkunciAwal ? " (mulai Hari " + hariTerkunciAwal + ")" : "") +
                ". <b>1 hari = 1 materi baru</b> — hari ini Hari <b>" + maksHari() + "</b>" +
                (mulai ? " (mulai " + tanggalIndah(mulai) + ")" : "") + ".";
        }
        div.innerHTML = "<span>" + pesan + "</span>" +
            '<span class="kunci-tombol">' +
            '<button type="button" class="kunci-utama">' + (lihatSemua() ? "Kunci lagi" : "Tampilkan semua") + "</button>" +
            '<button type="button" class="kunci-tgl" title="Kalau progres kelihatan balik ke Hari 1">Atur tanggal</button>' +
            "</span>";
        div.querySelector(".kunci-utama").addEventListener("click", function () {
            setLihatSemua(!lihatSemua());
            if (typeof onUbah === "function") onUbah();
        });
        // pulihkan "tanggal mulai" (mis. sesudah dibuka di browser lain atau ke-lock ke Hari 1)
        div.querySelector(".kunci-tgl").addEventListener("click", function () {
            const sekarang = jadikanTeks(sekarangEfektif());
            const jawab = window.prompt("Tanggal mulai belajar (YYYY-MM-DD).\nTanggal itu jadi Hari 1, besoknya Hari 2, dan seterusnya.", bacaMulai() || sekarang);
            if (!jawab) return;
            const bersih = String(jawab).trim();
            if (!/^\d{4}-\d{2}-\d{2}$/.test(bersih) || jadikanTeks(ubahKeTanggal(bersih)) !== bersih) { window.alert("Formatnya harus YYYY-MM-DD, contoh 2026-09-11"); return; }
            if (bersih > sekarang) { window.alert("Tanggal mulai tidak boleh lewat dari hari ini."); return; }
            setTanggalMulai(bersih);
            if (typeof onUbah === "function") onUbah();
        });
        return div;
    }

    window.N3Unlock = {
        maksHari: maksHari,
        terbuka: terbuka,
        lihatSemua: lihatSemua,
        setLihatSemua: setLihatSemua,
        catatan: catatan,
        // tambahan untuk halaman "Mulai dari sini" & dashboard
        tanggalMulai: tanggalMulai,
        setTanggalMulai: setTanggalMulai,
        hariKe: function () { return hariIni(); },
        jamGantiHari: function () { return JAM_GANTI_HARI; },
        hariEfektif: function () { return jadikanTeks(sekarangEfektif()); },
        kunciAktif: function () { return KUNCI_HARI; },
        tanggalIndah: tanggalIndah
    };
})();
