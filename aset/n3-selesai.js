/* ==========================================================================
   ../aset/n3-selesai.js — ceklis "sudah dipelajari / dikerjakan" yang ikut akun
   --------------------------------------------------------------------------
   Dipakai Bunpou (per pola) dan Dokkai (per bacaan). Tabel: tanda_selesai
   (lihat schema-tanda-selesai.sql).

   · Disimpan di localStorage (per akun & tingkat) lebih dulu, jadi langsung terasa
   · Lalu disinkron ke akun lewat klien Supabase milik n3-auth.js (N3.klien())
   · Gagal kirim (offline) → tetap diingat, dikirim lagi waktu halaman dibuka
   · Data lama di localStorage (mis. hasil Dokkai) ikut naik ke akun sekali

   Pakai:
     const S = N3Selesai.buka("bunpou", "n3_bunpou_dipelajari", function () { render(); });
     S.ada(kunci)  S.ambil(kunci)  S.jumlah()
     S.catat(kunci, {benar, total, tgl})   // tandai / perbarui
     S.hapus(kunci)                        // batalkan tanda
   ========================================================================== */
(function () {
    "use strict";

    function bacaJson(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
    function tulisJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    const hariIni = () => new Date().toISOString().slice(0, 10);

    /* jenis      : nama di tabel ('bunpou' | 'dokkai' | 'dokkai-info')
       kunciLokal : nama kunci localStorage (di-wrap kunciN3 → per akun & tingkat)
       padaSegar  : dipanggil kalau data dari akun mengubah isi lokal            */
    function buka(jenis, kunciLokal, padaSegar) {
        const kLokal = () => window.kunciN3(kunciLokal);
        const kAntri = () => window.kunciN3(kunciLokal + "_antri");     // {kunci: "tambah" | "hapus"}
        const baca = () => bacaJson(kLokal(), {});
        const antri = () => bacaJson(kAntri(), {});

        const klien = () => (window.N3 && N3.pengguna && N3.klien) ? N3.klien() : null;

        function baris(kunci, nilai) {
            nilai = nilai || {};
            return {
                user_id: N3.pengguna.id, level: window.levelN3(), jenis: jenis, kunci: String(kunci),
                benar: nilai.benar == null ? null : Number(nilai.benar),
                total: nilai.total == null ? null : Number(nilai.total),
                tgl: nilai.tgl || hariIni()
            };
        }

        let jalan = null;
        function kirimAntri() {
            if (jalan) return jalan;
            jalan = (async function () {
                const sb = klien();
                if (!sb) return;
                const a = antri(), data = baca();
                for (const kunci of Object.keys(a)) {
                    let error = null;
                    if (a[kunci] === "tambah" && data[kunci]) {
                        ({ error } = await sb.from("tanda_selesai").upsert(baris(kunci, data[kunci]), { onConflict: "user_id,level,jenis,kunci" }));
                    } else if (a[kunci] === "hapus") {
                        ({ error } = await sb.from("tanda_selesai").delete()
                            .eq("user_id", N3.pengguna.id).eq("level", window.levelN3()).eq("jenis", jenis).eq("kunci", String(kunci)));
                    }
                    // 23xxx = ditolak aturan tabel (dikirim ulang pun tetap ditolak) → jangan diantre selamanya
                    if (!error || /^23/.test(String(error.code || ""))) {
                        const baru = antri();
                        if (baru[kunci] === a[kunci]) { delete baru[kunci]; tulisJson(kAntri(), baru); }
                    } else { break; }
                }
            })().catch(function (e) { console.warn("[selesai] kirim gagal:", e); })
                .finally(function () { jalan = null; });
            return jalan;
        }

        async function sinkron() {
            try {
                if (window.N3 && N3.tungguSiap) await N3.tungguSiap();
                const sb = klien();
                if (!sb) return;
                await kirimAntri();
                const { data: rows, error } = await sb.from("tanda_selesai")
                    .select("kunci,benar,total,tgl")
                    .eq("user_id", N3.pengguna.id).eq("level", window.levelN3()).eq("jenis", jenis).limit(5000);
                if (error) throw error;
                const data = baca(), a = antri();
                let berubah = false;
                const diServer = {};
                (rows || []).forEach(function (r) {
                    diServer[r.kunci] = true;
                    if (a[r.kunci] === "hapus") return;                       // baru dibatalkan di sini, belum sampai server
                    const lama = data[r.kunci];
                    // skor terbaik menang
                    if (!lama || (r.benar != null && (lama.benar == null || r.benar > lama.benar))) {
                        data[r.kunci] = { benar: r.benar, total: r.total, tgl: r.tgl };
                        berubah = true;
                    }
                });
                // tanda lokal yang belum ada di akun (data lama / habis offline) → naik ke akun
                const naik = Object.keys(data).filter(function (k) { return !diServer[k] && a[k] !== "hapus"; });
                if (naik.length) {
                    const q = antri();
                    naik.forEach(function (k) { q[k] = "tambah"; });
                    tulisJson(kAntri(), q);
                }
                if (berubah) { tulisJson(kLokal(), data); if (padaSegar) padaSegar(); }
                if (naik.length) await kirimAntri();
            } catch (e) { console.warn("[selesai] sinkron gagal, pakai data di HP ini:", e); }
        }

        function catat(kunci, nilai) {
            kunci = String(kunci);
            const data = baca();
            data[kunci] = Object.assign({ tgl: hariIni() }, nilai || {});
            tulisJson(kLokal(), data);
            const a = antri(); a[kunci] = "tambah"; tulisJson(kAntri(), a);
            kirimAntri();
        }
        function hapus(kunci) {
            kunci = String(kunci);
            const data = baca();
            delete data[kunci];
            tulisJson(kLokal(), data);
            const a = antri(); a[kunci] = "hapus"; tulisJson(kAntri(), a);
            kirimAntri();
        }

        sinkron();
        return {
            ada: function (k) { return !!baca()[String(k)]; },
            ambil: function (k) { return baca()[String(k)] || null; },
            jumlah: function () { return Object.keys(baca()).length; },
            catat: catat,
            hapus: hapus,
            sinkron: sinkron
        };
    }

    window.N3Selesai = { buka: buka };
})();
