/* ==========================================================================
   ../aset/n3-srs.js — JADWAL ULANG KATA (spaced repetition) untuk halaman Review
   --------------------------------------------------------------------------
   Cara kerja (kotak Leitner):
       kotak 0 → ulang besok         kotak 3 → 14 hari lagi
       kotak 1 → 3 hari lagi         kotak 4 → 30 hari lagi
       kotak 2 → 7 hari lagi         kotak 5 → 60 hari · kotak 6 → 120 hari
   "Sudah ingat" → naik satu kotak.  "Belum ingat" → turun ke kotak 0 (besok lagi).
   Disimpan di localStorage (per akun & tingkat) dan di tabel srs. Tidak mengubah data apa pun
   yang lama — kalau ingin dibuang: hapus berkas ini dari halaman.
   ========================================================================== */
(function () {
    "use strict";

    const HARI_KOTAK = [1, 3, 7, 14, 30, 60, 120];   // jeda (hari) untuk kotak 0..6
    const MAKS_KOTAK = HARI_KOTAK.length - 1;
    const MAKS_SESI = 30;                            // batas kata per sesi (biar tidak kebanjiran)
    const SEHARI = 24 * 60 * 60 * 1000;

    function kunci() { return window.kunciN3("n3_srs"); }

    function baca() {
        try { return JSON.parse(localStorage.getItem(kunci()) || "{}") || {}; } catch (e) { return {}; }
    }

    function simpan(d) {
        try { localStorage.setItem(kunci(), JSON.stringify(d)); } catch (e) {}
    }

    /* ---------- sinkron ke akun (biar jadwal ikut pindah HP) ---------- */
    let dorongTimer = null, sinkronSiap = false;
    const belumKirim = {};                       // kata yang berubah dan belum sampai server

    function klien() { return window.N3 && N3.pengguna && N3.klien ? N3.klien() : null; }

    /* kapan kata terakhir dinilai = tanggal jatuh tempo dikurangi jeda kotaknya */
    function dinilaiPada(x) {
        const p = String(x.t || "1970-01-01").slice(0, 10).split("-").map(Number);
        return Date.UTC(p[0], p[1] - 1, p[2]) - HARI_KOTAK[Math.max(0, Math.min(MAKS_KOTAK, Number(x.k) || 0))] * SEHARI;
    }

    /* Aturan gabung dua catatan: yang TERAKHIR dinilai menang; kalau harinya sama,
       yang lebih banyak ulangannya. (Dulu kotak tertinggi yang menang, jadi kata yang
       baru saja salah bisa balik dianggap hafal.) */
    function gabung(a, b) {
        const out = Object.assign({}, b);
        Object.keys(a).forEach(function (k) {
            const x = a[k], y = b[k];
            if (!y) { out[k] = x; return; }
            const beda = dinilaiPada(x) - dinilaiPada(y);
            const samaPersis = beda === 0 && Number(x.k) === Number(y.k) && Number(x.n) === Number(y.n);
            if (samaPersis) y.bisa = x.bisa;         // server tidak menyimpan tanda ini
            out[k] = samaPersis ? y : (beda > 0 || (beda === 0 && (Number(x.n) || 0) >= (Number(y.n) || 0)) ? x : y);
        });
        return out;
    }

    async function kirim() {
        clearTimeout(dorongTimer);
        const sb = klien(), kata = Object.keys(belumKirim);
        if (!sb || !sinkronSiap || !kata.length) return;
        const d = baca(), uid = N3.pengguna.id, level = window.levelN3();
        const baris = kata.filter(function (k) { return d[k]; }).map(function (k) {
            return { user_id: uid, level: level, kata: k, kotak: Number(d[k].k) || 0, n: Number(d[k].n) || 0,
                     salah: Number(d[k].salah) || 0, t: d[k].t || null };
        });
        kata.forEach(function (k) { delete belumKirim[k]; });
        for (let i = 0; i < baris.length; i += 500) {
            const potong = baris.slice(i, i + 500);
            let res = await sb.from("srs").upsert(potong, { onConflict: "user_id,kata,level" });
            // 42P10 = kunci tabelnya tanpa level
            if (res.error && res.error.code === "42P10") res = await sb.from("srs").upsert(potong, { onConflict: "user_id,kata" });
            if (res.error) {
                console.warn("[N3] jadwal ulang belum terkirim:", res.error.message);
                potong.forEach(function (b) { belumKirim[b.kata] = 1; });
            }
        }
    }
    function dorong() { clearTimeout(dorongTimer); dorongTimer = setTimeout(kirim, 4000); }

    async function sinkron() {
        const sb = klien();
        if (!sb) return false;
        const res = await N3.ambilSemua(function () {
            return sb.from("srs").select("kata,kotak,n,salah,t").eq("user_id", N3.pengguna.id).eq("level", window.levelN3()).order("kata");
        });
        if (res.error) { console.warn("[N3] jadwal ulang belum bisa diambil:", res.error.message); return false; }
        const server = {};
        res.data.forEach(function (x) { server[x.kata] = { k: x.kotak, n: x.n, salah: x.salah, t: x.t }; });
        const gab = gabung(baca(), server);
        simpan(gab);
        Object.keys(gab).forEach(function (k) { if (gab[k] !== server[k]) belumKirim[k] = 1; });
        sinkronSiap = true;
        dorong();
        if (typeof window.renderKotakAlat === "function") window.renderKotakAlat();
        if (typeof window.perbaruiRingkasan === "function") window.perbaruiRingkasan();
        return true;
    }

    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") kirim();
    });
    document.addEventListener("DOMContentLoaded", function () {
        if (window.N3) N3.tungguSiap(30000).then(sinkron).catch(function (e) { console.warn("[N3] sinkron jadwal gagal:", e); });
    });

    /* Review & P3K cuma untuk kosakata: halaman mendaftarkan kata dari berkas datanya,
       selain itu (pola bunpou) tidak ditampilkan. Catatannya tidak dihapus. */
    let daftarKosakata = null;
    function hanyaKata(daftar) {
        daftarKosakata = new Set(daftar.map(function (k) { return String(k).trim(); }));
    }
    function bacaKosakata() {
        const semua = baca();
        if (daftarKosakata) Object.keys(semua).forEach(function (k) { if (!daftarKosakata.has(k)) delete semua[k]; });
        return semua;
    }

    function hariIni() {
        const d = new Date();
        return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    function teksTanggal(d) {
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }

    function tambahHari(n) {
        const d = hariIni();
        d.setDate(d.getDate() + n);
        return teksTanggal(d);
    }

    /* ---------- catat hasil satu kata ---------- */
    function catat(kata, benar, lambat) {
        if (!kata) return null;
        const k = String(kata).trim();
        if (!k) return null;

        const semua = baca();
        const s = semua[k] || { k: -1, n: 0, salah: 0 };
        s.n = (s.n || 0) + 1;
        if (benar && !lambat) {
            // benar & cepat → naik satu tingkat (kata baru mulai dari kotak 0 = besok)
            s.k = Math.min(MAKS_KOTAK, Number(s.k) + 1);
        } else if (benar) {
            // benar tapi lambat (> ambang) → tingkat TIDAK naik, jadi muncul lagi lebih cepat
            s.k = Math.max(0, Number(s.k) < 0 ? 0 : Number(s.k));
        } else {
            s.k = 0;
            s.salah = (s.salah || 0) + 1;
        }
        s.bisa = !!benar && !lambat;
        s.t = tambahHari(HARI_KOTAK[Math.max(0, Math.min(MAKS_KOTAK, Number(s.k)))]);
        s.terakhir = new Date().toISOString();
        semua[k] = s;
        simpan(semua);
        belumKirim[k] = 1;
        dorong();
        return s;
    }

    /* ---------- daftar kata yang jatuh tempo (termasuk yang telat) ---------- */
    function jatuhTempo() {
        const hari = teksTanggal(hariIni());
        const semua = bacaKosakata();
        return Object.keys(semua).filter(function (k) {
            const s = semua[k] || {};
            return s.t && String(s.t) <= hari;
        }).sort(function (a, b) {
            const sa = semua[a], sb = semua[b];
            return String(sa.t).localeCompare(String(sb.t)) || (sb.salah || 0) - (sa.salah || 0);
        }).slice(0, MAKS_SESI);
    }

    /* ---------- ringkasan untuk tampilan ---------- */
    function statistik() {
        const semua = bacaKosakata();
        const hari = teksTanggal(hariIni());
        const out = { total: 0, jatuhTempo: 0, baru: 0, sedang: 0, kuat: 0, kotak: [0, 0, 0, 0, 0, 0, 0] };
        Object.keys(semua).forEach(function (k) {
            const s = semua[k] || {};
            const b = Math.max(0, Math.min(MAKS_KOTAK, Number(s.k) || 0));
            out.total++;
            out.kotak[b]++;
            if (s.t && String(s.t) <= hari) out.jatuhTempo++;
            if (b <= 1) out.baru++;
            else if (b <= 3) out.sedang++;
            else out.kuat++;
        });
        return out;
    }

    function kataTerdekat() {
        const semua = bacaKosakata();
        let dekat = null;
        Object.keys(semua).forEach(function (k) {
            const t = semua[k] && semua[k].t;
            if (!t) return;
            if (!dekat || String(t) < String(dekat)) dekat = String(t);
        });
        return dekat;
    }

    /* terakhir dijawab benar & cepat, dan belum waktunya diulang lagi */
    function sudahBisa(kata) {
        const s = baca()[String(kata).trim()];
        return !!s && (s.bisa === undefined ? Number(s.k) >= 1 : s.bisa) && String(s.t) > teksTanggal(hariIni());
    }

    /* kata yang paling sering salah (Kotak P3K) */
    function palingSalah(n) {
        const semua = bacaKosakata();
        return Object.keys(semua).filter(function (k) { return (semua[k].salah || 0) > 0 && !sudahBisa(k); })
            .sort(function (a, b) { return semua[b].salah - semua[a].salah; })
            .slice(0, n).map(function (k) { return { kata: k, salah: semua[k].salah }; });
    }

    function lupakanSemua() {
        try { localStorage.removeItem(kunci()); } catch (e) {}
    }

    window.N3SRS = {
        catat: catat,
        jatuhTempo: jatuhTempo,
        statistik: statistik,
        kataTerdekat: kataTerdekat,
        lupakanSemua: lupakanSemua,
        palingSalah: palingSalah,
        sudahBisa: sudahBisa,
        HARI_KOTAK: HARI_KOTAK,
        MAKS_SESI: MAKS_SESI,
        sinkron: sinkron,
        hanyaKata: hanyaKata,
        _gabung: gabung
    };
})();
