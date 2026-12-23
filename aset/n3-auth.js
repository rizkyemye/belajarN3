/* ==========================================================================
   N3 AUTH + SYNC (Supabase)
   Login pakai USERNAME + SANDI (tanpa email), data belajar disimpan di server.

   Cara pakai: file ini dimuat SEBELUM app.js.
   Kalau ../aset/supabase-config.js belum diisi, file ini tidak mengubah apa pun —
   web tetap jalan seperti sekarang (mode lokal).

   Yang dipakai dari ../aset/app.js (kompatibel, tidak diubah formatnya):
     study_time_<username>_<YYYY-MM-DD>      -> detik belajar per hari (cache lokal)
     session_done_<username>_<tingkat>_day_<n>_<sesi>  -> penanda sesi selesai (cache lokal)
   Progres lain memakai kunciN3("nama") -> "nama:<username>:<tingkat>", jadi akun dan
   tingkat yang berbeda di HP yang sama tidak pernah bercampur.
   ========================================================================== */
(function () {
    "use strict";

    const CFG = window.N3_SUPABASE || {};
    const AKTIF = !!(CFG.url && CFG.anonKey);
    const DOMAIN = "@n3master.local";        // email palsu: username@n3master.local
    const KUNCI_USER = "n3_username";
    const KUNCI_NAMA = "n3_display";
    const KUNCI_PENDING = "n3_pending";

    let sb = null;
    let pengguna = null;                     // { id, username, nama }
    let selesaiSiap;                         // resolver untuk N3.tungguSiap()
    const janjiSiap = new Promise(function (r) { selesaiSiap = r; });

    /* ================= util ================= */
    function emailDari(u) {
        return String(u || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "") + DOMAIN;
    }
    function usernameValid(u) {
        return /^[a-z0-9_]{3,20}$/.test(String(u || "").trim().toLowerCase());
    }
    function kunciHari(u, tanggal) { return "study_time_" + u + "_" + tanggal; }
    function kunciSesi(u, day, sesi) { return "session_done_" + u + "_" + levelKini() + "_day_" + day + "_" + sesi; }
    function bacaJson(kunci, cadangan) {
        try { return JSON.parse(localStorage.getItem(kunci)) || cadangan; } catch (e) { return cadangan; }
    }

    // tingkat aktif: halaman tingkat -> ?lv= di alamat -> pilihan terakhir
    function levelKini() {
        const dariAlamat = /[?&]lv=(N[345])/i.exec(location.search);
        return String(window.N3_LEVEL || (dariAlamat && dariAlamat[1]) || localStorage.getItem("n3_level") || "N3").toUpperCase();
    }
    window.levelN3 = levelKini;
    window.kunciN3 = function (nama) {
        return nama + ":" + (localStorage.getItem(KUNCI_USER) || "-") + ":" + levelKini();
    };
    window.simpanTingkat = function (lv) { try { localStorage.setItem("n3_level", lv); } catch (e) {} };

    /* ================= pindahkan kunci lama (sekali) =================
       Dulu progres disimpan tanpa nama akun & tingkat. Dipindah ke akun yang sedang masuk.
       Kalau pemiliknya tidak jelas (beberapa akun, tidak ada yang masuk), datanya dibiarkan. */
    (function pindahkanKunciLama() {
        try {
            if (localStorage.getItem("n3_kunci_v2")) return;
            let u = localStorage.getItem(KUNCI_USER);
            if (!u) {
                const akun = Object.keys(localStorage).filter(function (k) { return k.indexOf("n3_level_") === 0; });
                if (akun.length === 1) u = akun[0].slice("n3_level_".length);
            }
            if (u) {
                const lv = String(localStorage.getItem("n3_level_" + u.toLowerCase()) || localStorage.getItem("n3_level") || "N3").toUpperCase();
                const pindah = function (lama, baru) {
                    const isi = localStorage.getItem(lama);
                    if (isi === null) return;
                    if (localStorage.getItem(baru) === null) localStorage.setItem(baru, isi);
                    localStorage.removeItem(lama);
                };
                ["completed_quiz_days", "bunpou_selesai", "saved_day_sessions", "saved_correct_count", "saved_quiz_day",
                 "saved_session_idx", "n3_hari_kuis", "n3_dokkai_hasil", "n3_dokkai_terakhir", "n3_bunpou_buka"]
                    .forEach(function (nama) { pindah(nama, nama + ":" + u + ":" + lv); });
                pindah("n3_kata_" + u, "n3_kata:" + u + ":" + lv);
                pindah("n3_srs_" + u, "n3_srs:" + u + ":" + lv);
                const awalan = "session_done_" + u + "_day_";
                Object.keys(localStorage).forEach(function (k) {
                    if (k.indexOf(awalan) === 0) pindah(k, "session_done_" + u + "_" + lv + "_day_" + k.slice(awalan.length));
                });
                if (localStorage.getItem("n3_tanggal_mulai_" + u)) localStorage.removeItem("n3_tanggal_mulai");
                simpanPending(bacaPending().map(function (it) { return Object.assign({ id: idBaru(), user: u }, it); }));
            }
            localStorage.setItem("n3_kunci_v2", "1");
        } catch (e) { console.warn("[N3] kunci lama belum bisa dipindah:", e); }
    })();

    /* ================= pemulihan sesi (sinkron, sebelum ../aset/app.js jalan) =========
       Supaya ../aset/app.js langsung melihat "sudah login" tanpa nunggu jaringan.      */
    (function pulihkanCepat() {
        if (!AKTIF) return;
        const u = localStorage.getItem(KUNCI_USER);
        const adatoken = Object.keys(localStorage).some(function (k) {
            return k.indexOf("sb-") === 0 && k.indexOf("-auth-token") !== -1;
        });
        if (u && adatoken) localStorage.setItem("jlpt_current_user", u);
    })();

    /* ================= antrean tulis (kalau jaringan bermasalah) ============= */
    function bacaPending() { return bacaJson(KUNCI_PENDING, []); }
    function idBaru() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
    function simpanPending(arr) {
        try { localStorage.setItem(KUNCI_PENDING, JSON.stringify(arr.slice(-3000))); } catch (e) {}
    }
    // tiap item membawa nama akunnya, supaya tidak pernah terkirim atas nama akun lain
    function antre(item) {
        item.level = item.level || levelKini();
        item.id = item.id || idBaru();
        item.user = item.user || (pengguna ? pengguna.username : localStorage.getItem(KUNCI_USER) || "");
        simpanPending(bacaPending().concat(item));
    }

    let sedangKirim = null;
    function kirimAntrean() {
        if (!sb || !pengguna) return Promise.resolve();
        if (!sedangKirim) sedangKirim = kirimSatuSatu().finally(function () { sedangKirim = null; });
        return sedangKirim;
    }
    async function kirimSatuSatu() {
        const aku = pengguna.username;
        for (const it of bacaPending().filter(function (x) { return x.user === aku; })) {
            if (!pengguna || pengguna.username !== aku) return;
            if (!(await kirimKeServer(it))) continue;
            // baca ulang: selama mengirim bisa ada catatan baru yang masuk
            simpanPending(bacaPending().filter(function (x) { return x.id !== it.id; }));
        }
    }
    function kirimAtauAntre(item) {
        item.level = levelKini();
        if (!sb || !pengguna) return antre(item);
        item.user = pengguna.username;
        kirimKeServer(item).then(function (ok) { if (!ok) antre(item); });
    }

    // 23xxx = ditolak aturan tabel: dikirim ulang pun tetap ditolak, jadi jangan diantre selamanya
    function beres(error, it) {
        if (!error) return true;
        if (!/^23/.test(String(error.code || ""))) return false;
        console.warn("[N3] ditolak server:", it, error.message);
        return true;
    }

    async function kirimKeServer(it) {
        try {
            if (it.jenis === "detik") {
                const { error } = await sb.rpc("add_study_seconds", {
                    p_day: it.day, p_session: it.session, p_seconds: it.detik,
                    p_level: it.level || levelKini()
                });
                return beres(error, it);
            }
            if (it.jenis === "kata") {
                const { error } = await sb.rpc("catat_kata", {
                    p_kata: it.kata, p_day: it.day,
                    p_benar: !!it.benar, p_detik: Math.round(it.detik || 0),
                    p_ambang: it.ambang || 30, p_level: it.level || levelKini()
                });
                return beres(error, it);
            }
            if (it.jenis === "selesai") {
                const { error } = await sb.rpc("mark_session_done", {
                    p_day: it.day, p_session: it.session,
                    p_benar: it.benar || 0, p_total: it.total || 0,
                    p_level: it.level || levelKini()
                });
                return beres(error, it);
            }
            return true;
        } catch (e) { return false; }
    }

    /* ================= API publik ================= */
    const N3 = {
        aktif: AKTIF,
        pengguna: null,
        siap: false,

        // dipanggil ../aset/app.js saat ada sesi belajar selesai
        // tunda = halaman sedang ditutup: simpan di antrean, dikirim waktu dibuka lagi
        kirimDetik: function (day, session, detik, tunda) {
            if (!AKTIF || !detik || detik <= 0) return;
            const item = { jenis: "detik", day: Number(day) || 0, session: String(session || ""), detik: Math.round(detik) };
            if (tunda) antre(item); else kirimAtauAntre(item);
        },

        // dipanggil ../aset/app.js saat satu sesi (pagi/siang/malam) ditandai selesai
        kirimSelesai: function (day, session, benar, total) {
            if (!AKTIF) return;
            const item = {
                jenis: "selesai", day: Number(day) || 0, session: String(session || ""),
                benar: Number(benar) || 0, total: Number(total) || 0
            };
            kirimAtauAntre(item);
        },

        masuk: masuk,
        daftar: daftar,
        level: function () { return (pengguna && pengguna.level) || ""; },
        keluar: keluar,
        statistik: statistik,
        papanPeringkat: papanPeringkat,
        namaPengguna: function () { return pengguna ? pengguna.username : ""; },
        // --- Review Kosakata ---
        catatKata: catatKata,
        kataSusah: kataSusah,
        hariSelesai: hariSelesai,
        tandaiHariKuis: tandaiHariKuis,
        muatKata: muatKataDariServer,
        imporWaktuLama: imporWaktuLama,
        gantiSandi: gantiSandi,
        hapusAkun: hapusAkun,
        // --- kode pemulihan / lupa sandi ---
        pasangKodeBaru: pasangKodeBaru,
        statusKode: statusKode,
        lupaSandi: lupaSandi,

        // halaman lain bisa: await N3.tungguSiap()
        // Halaman lain: await N3.tungguSiap(). Diberi batas waktu supaya halaman TIDAK menggantung
        // kalau jaringan/server lambat atau tidak terjangkau.
        tungguSiap: function (ms) {
            const batas = (Number(ms) > 0) ? Number(ms) : 6000;   // ponytail: 6 detik; naikkan kalau server memang lambat
            return Promise.race([janjiSiap, new Promise(function (r) { setTimeout(function () { r(false); }, batas); })]);
        },
        // kirim ulang data yang sempat gagal (dipakai juga oleh dashboard)
        cekAntrean: function () { return kirimAntrean(); },
        jumlahAntrean: function () { return bacaPending().length; },
        segarkan: function () { return sinkronData(); },
        ambilSemua: ambilSemua,
        klien: function () { return sb; },               // dipakai n3-srs.js, supaya cuma ada satu sambungan
        belumTerkirim: belumTerkirim,
        simpanTanggalMulai: simpanTanggalMulai
    };
    window.N3 = N3;

    /* ================= login / daftar / keluar ================= */
    async function masuk(username, sandi) {
        if (!sb) throw new Error("Belum tersambung ke server.");
        const u = String(username || "").trim().toLowerCase();
        if (!usernameValid(u)) throw new Error("Username 3–20 karakter, pakai huruf kecil/angka/underscore.");
        if (!sandi || sandi.length < 6) throw new Error("Sandi minimal 6 karakter.");

        const { data, error } = await sb.auth.signInWithPassword({ email: emailDari(u), password: sandi });
        if (error) {
            if (/Invalid login credentials/i.test(error.message)) throw new Error("Username atau sandi salah.");
            if (/Email not confirmed/i.test(error.message)) throw new Error("Konfirmasi email masih aktif di Supabase — matikan dulu (lihat panduan).");
            throw new Error(error.message);
        }
        await pasangPengguna(data.user);
        simpanSesiLokal();
        if (pengguna.level) window.simpanTingkat(pengguna.level);
        await sinkronData();
    }

    async function daftar(username, sandi, nama, level) {
        if (!sb) throw new Error("Belum tersambung ke server.");
        const u = String(username || "").trim().toLowerCase();
        if (!usernameValid(u)) throw new Error("Username 3–20 karakter, pakai huruf kecil/angka/underscore.");
        if (!sandi || sandi.length < 6) throw new Error("Sandi minimal 6 karakter.");

        // cek username dulu biar pesannya jelas
        try {
            const { data: tersedia } = await sb.rpc("username_tersedia", { p_username: u });
            if (tersedia === false) throw new Error("Username sudah dipakai, pilih yang lain.");
        } catch (e) {
            if (e && e.message && e.message.indexOf("sudah dipakai") !== -1) throw e;
        }

        const { data, error } = await sb.auth.signUp({
            email: emailDari(u),
            password: sandi,
            options: { data: { username: u, display_name: (nama && nama.trim()) || u, level: (level || "N3") } }
        });
        if (error) {
            if (/already registered/i.test(error.message)) throw new Error("Username sudah dipakai, pilih yang lain.");
            throw new Error(error.message);
        }
        if (!data.session) {
            // artinya konfirmasi email masih menyala
            throw new Error("Akun dibuat, tapi Supabase masih minta konfirmasi email. Matikan 'Confirm email' di Supabase (lihat panduan) lalu coba masuk.");
        }
        await pasangPengguna(data.user);
        simpanSesiLokal();

        // sekalian bikinkan kode pemulihan (biar user nggak terkunci kalau lupa sandi)
        let kodeBaru = null;
        try { kodeBaru = await pasangKodeBaru(); }
        catch (e) { console.warn("[N3] kode pemulihan belum bisa dibuat:", e); }
        return kodeBaru;
    }

    async function keluar() {
        try { localStorage.removeItem("n3_gate_lewat"); localStorage.removeItem("n3_baru_keluar"); } catch (e) {}
        // kirim sisa antrean dulu, tapi jangan sampai tombol Keluar macet kalau jaringan mati
        try { await Promise.race([kirimAntrean(), new Promise(function (r) { setTimeout(r, 3000); })]); } catch (e) {}
        try { if (sb) await sb.auth.signOut(); } catch (e) {}
        localStorage.removeItem(KUNCI_USER);
        localStorage.removeItem(KUNCI_NAMA);
        localStorage.removeItem("jlpt_current_user");
        localStorage.removeItem("n3_level");
        localStorage.removeItem("n3_tulis_level");
        pengguna = null; N3.pengguna = null;
        // ganti akun -> langsung ke halaman login (bukan overlay di halaman ini)
        try {
            const j = location.pathname;
            if (/login\.html$/i.test(j)) { location.reload(); return; }        // sudah di halaman login
            if (/\/(fitur|app)\//.test(j)) location.href = "../fitur/login.html";         // /fitur/xxx.html, /app/ -> /fitur/login.html
            else if (/\/(n[345])\//.test(j)) location.href = "../fitur/login.html";  // /n5/ -> /fitur/login.html
            else location.href = "fitur/login.html";                            // pemilih tingkat / -> /fitur/login.html
        } catch (e) { location.reload(); }
    }

    function simpanSesiLokal() {
        if (!pengguna) return;
        localStorage.setItem(KUNCI_USER, pengguna.username);
        localStorage.setItem(KUNCI_NAMA, pengguna.nama || pengguna.username);
        localStorage.setItem("jlpt_current_user", pengguna.username);
    }

    async function pasangPengguna(user) {
        let username = (user.user_metadata && user.user_metadata.username) || "";
        let nama = (user.user_metadata && user.user_metadata.display_name) || username;
        try {
            const { data } = await sb.from("profiles").select("username,display_name").eq("id", user.id).single();
            if (data) { username = data.username || username; nama = data.display_name || username; }
        } catch (e) {}
        let lv = (user.user_metadata && user.user_metadata.level) || "";
        try { if (!lv) lv = localStorage.getItem("n3_level_" + String(username).toLowerCase()) || localStorage.getItem("n3_level") || ""; } catch (e) {}
        pengguna = { id: user.id, username: username || ("user_" + String(user.id).slice(0, 6)), nama: nama || username, level: lv || "" };
        N3.pengguna = pengguna;
        try {
            if (lv) {
                // jangan timpa tingkat yang sedang dibuka: akun N3 yang melihat /n5/ tetap di N5
                if (!localStorage.getItem("n3_level")) window.simpanTingkat(lv);
                localStorage.setItem("n3_level_" + String(pengguna.username).toLowerCase(), lv);
            }
            const mulai = user.user_metadata && user.user_metadata.tanggal_mulai;
            if (mulai) { localStorage.setItem("n3_tanggal_mulai_" + pengguna.username, mulai); localStorage.setItem("n3_tanggal_tetap_" + pengguna.username, "1"); }
        } catch (e) {}
    }

    /* Supabase mengirim paling banyak 1.000 baris sekali minta, jadi diambil per halaman. */
    async function ambilSemua(buat) {
        let semua = [];
        for (let n = 0; ; n += 1000) {
            const { data, error } = await buat().range(n, n + 999);
            if (error) return { data: null, error: error };
            semua = semua.concat(data || []);
            if (!data || data.length < 1000) return { data: semua, error: null };
        }
    }

    /* tanggal mulai yang diatur sendiri ikut tersimpan di akun, jadi sama di semua HP */
    async function simpanTanggalMulai(tanggal) {
        if (!sb || !pengguna) return;
        try { const { error } = await sb.auth.updateUser({ data: { tanggal_mulai: tanggal } }); if (error) throw error; }
        catch (e) { console.warn("[N3] tanggal mulai belum tersimpan di akun:", e); }
    }

    /* ================= tarik data server -> cache lokal ================= */
    let detikServer = null;         // { "YYYY-MM-DD": detik } menurut server
    let hariKuisServer = [];

    // catatan yang benar-benar cuma ada di HP ini (dipakai kartu impor di Dashboard)
    function belumTerkirim() {
        if (!detikServer || !pengguna || bacaPending().some(function (x) { return x.user === pengguna.username; })) return { tanggal: [], hari: [] };
        const awalan = "study_time_" + pengguna.username + "_";
        const tanggal = [];
        Object.keys(localStorage).forEach(function (k) {
            if (k.indexOf(awalan) !== 0) return;
            const t = k.slice(awalan.length), sisa = (parseInt(localStorage.getItem(k)) || 0) - (detikServer[t] || 0);
            if (/^\d{4}-\d{2}-\d{2}$/.test(t) && sisa > 0) tanggal.push({ tanggal: t, detik: sisa });
        });
        return { tanggal: tanggal, hari: hariSelesai().filter(function (d) { return hariKuisServer.indexOf(d) === -1; }) };
    }

    async function sinkronData() {
        if (!sb || !pengguna) return;
        try {
            const ses = await ambilSemua(function () { return sb.from("study_sessions").select("tanggal,day_no,session,detik,level").eq("user_id", pengguna.id).order("tanggal").order("day_no").order("session"); });
            const prg = await sb.from("progress").select("day_no,session,selesai").eq("user_id", pengguna.id).eq("level", levelKini());

            if (ses.data) {
                const perTanggal = {};
                ses.data.forEach(function (r) {
                    perTanggal[r.tanggal] = (perTanggal[r.tanggal] || 0) + (r.detik || 0);
                });
                detikServer = perTanggal;
                // pakai yang terbesar: catatan di HP bisa lebih baru daripada server kalau sempat offline
                Object.keys(perTanggal).forEach(function (t) {
                    const k = kunciHari(pengguna.username, t);
                    localStorage.setItem(k, String(Math.max(perTanggal[t], parseInt(localStorage.getItem(k)) || 0)));
                });
                aturTanggalMulai(Object.keys(perTanggal).sort()[0]);
            }
            if (prg.data) {
                prg.data.forEach(function (r) {
                    if (r.selesai) localStorage.setItem(kunciSesi(pengguna.username, r.day_no, r.session), "true");
                });
                hariKuisServer = prg.data.filter(function (r) { return r.selesai && r.session === "kuis"; }).map(function (r) { return Number(r.day_no); });
                simpanHariKuis(hariKuisServer);
            }
            /* Hari terjauh menurut AKUN (bukan cuma HP/browser ini).
               Ini yang bikin kuncian hari tidak reset kalau dibuka dari tempat lain. */
            let maksAkun = 0;
            (ses.data || []).filter(function (r) { return r.level === levelKini(); }).concat(prg.data || [])
                .forEach(function (r) { maksAkun = Math.max(maksAkun, Number(r.day_no) || 0); });
            if (maksAkun > 0) localStorage.setItem(window.kunciN3("n3_hari_akun"), String(maksAkun));

            segarkanTampilan();
        } catch (e) { console.warn("Sinkron data gagal:", e); }
    }

    /* Hari 1 = hari pertama akun ini belajar (menurut server), kecuali tanggalnya diatur sendiri. */
    function aturTanggalMulai(pertama) {
        const k = "n3_tanggal_mulai_" + pengguna.username;
        if (localStorage.getItem("n3_tanggal_tetap_" + pengguna.username)) return;
        const calon = [pertama, localStorage.getItem(k), localStorage.getItem("n3_tanggal_mulai")].filter(Boolean).sort()[0];
        if (calon) localStorage.setItem(k, calon);
        else if (window.N3Unlock) localStorage.setItem(k, N3Unlock.hariEfektif());
        localStorage.removeItem("n3_tanggal_mulai");
    }

    function segarkanTampilan() {
        try {
            if (typeof window.renderCalendar === "function") window.renderCalendar();
            if (typeof window.updateStatsBar === "function") window.updateStatsBar();
            if (typeof window.renderSapaan === "function") window.renderSapaan();
            /* setelah data akun turun, pemilih hari harus dibangun ulang —
               kalau tidak, dia masih menampilkan kuncian lama (Hari 1) */
            if (typeof window.populateDirectStudyDropdown === "function") window.populateDirectStudyDropdown();
            if (typeof window.populateQuizDayDropdown === "function") window.populateQuizDayDropdown();
            if (typeof window.isiPilihanHariBunpou === "function") window.isiPilihanHariBunpou();
            if (typeof window.updateProfileDisplay === "function") window.updateProfileDisplay();
        } catch (e) {}
    }

    /* ================= statistik & papan peringkat ================= */
    async function statistik() {
        if (!sb || !pengguna) return null;
        const { data, error } = await sb.from("v_leaderboard").select("*").eq("id", pengguna.id).single();
        if (error) return null;
        return data;
    }

    async function papanPeringkat(batas) {
        if (!sb || !pengguna) return [];
        const { data, error } = await sb.from("v_leaderboard")
            .select("*").order("xp", { ascending: false }).limit(batas || 50);
        if (error) return [];
        return data || [];
    }

    /* ================= REVIEW KOSAKATA: catatan per kata =================
       Mirror lokal (biar tetap jalan walau offline / belum jalankan SQL baru):
         n3_kata:<username>:<tingkat> = { "<kanji>": {day, benar, salah, lambat, detik_total, terakhir} }
       Server: tabel word_stats lewat RPC catat_kata.                        */
    function kunciKata() { return window.kunciN3("n3_kata"); }

    function bacaKata() {
        try { return JSON.parse(localStorage.getItem(kunciKata()) || "{}") || {}; } catch (e) { return {}; }
    }
    function simpanKata(obj) {
        try { localStorage.setItem(kunciKata(), JSON.stringify(obj)); } catch (e) {}
    }

    function catatKata(kata, day, benar, detik, ambang) {
        if (!kata) return;
        const amb = Number(ambang) || 30;
        const d = Math.max(0, Math.round(Number(detik) || 0));

        // 1) mirror lokal (langsung, biar tampilan responsif)
        const semua = bacaKata();
        const k = String(kata).trim();
        const s = semua[k] || { day: Number(day) || 0, benar: 0, salah: 0, lambat: 0, detik_total: 0, terakhir: "" };
        if (benar) s.benar++; else s.salah++;
        if (d >= amb) s.lambat++;
        s.detik_total += d;
        s.day = Number(day) || s.day;
        s.terakhir = new Date().toISOString();
        semua[k] = s;
        simpanKata(semua);

        // 3) jadwal ulang (SRS) — kalau modul ../aset/n3-srs.js dimuat di halaman ini
        try { if (window.N3SRS && N3SRS.catat) N3SRS.catat(k, !!benar, !!benar && d >= amb); } catch (e) {}

        // 2) kirim ke server
        if (!AKTIF) return;
        const item = { jenis: "kata", kata: k, day: Number(day) || 0, benar: !!benar, detik: d, ambang: amb };
        kirimAtauAntre(item);
    }

    function simpanHariKuis(hari) {
        const k = window.kunciN3("n3_hari_kuis"), arr = bacaJson(k, []).map(Number);
        hari.forEach(function (d) { if (arr.indexOf(Number(d)) === -1) arr.push(Number(d)); });
        try { localStorage.setItem(k, JSON.stringify(arr.sort(function (x, y) { return x - y; }))); } catch (e) {}
    }

    async function muatKataDariServer() {
        if (!sb || !pengguna) return;
        try {
            const { data } = await ambilSemua(function () { return sb.from("word_stats")
                .select("kata,day_no,benar,salah,lambat,detik_total,terakhir").eq("user_id", pengguna.id).eq("level", levelKini()).order("kata"); });
            if (!data) return;
            const lokal = bacaKata();
            data.forEach(function (r) {
                lokal[r.kata] = {
                    day: r.day_no, benar: r.benar, salah: r.salah, lambat: r.lambat,
                    detik_total: r.detik_total, terakhir: r.terakhir
                };
            });
            simpanKata(lokal);
        } catch (e) { /* tabel belum dipasang? biarkan pakai mirror lokal */ }
    }

    // kata yang perlu diulang (salah atau lama), hanya dari hari yang kuisnya sudah selesai
    function kataSusah(ambang) {
        const amb = Number(ambang) || 30;
        const semua = bacaKata();
        const hariOK = hariSelesai();
        const hasil = [];
        Object.keys(semua).forEach(function (k) {
            const s = semua[k] || {};
            if (!hariOK.includes(Number(s.day))) return;      // hari belum selesai -> jangan muncul
            if (window.N3SRS && N3SRS.sudahBisa(k)) return;   // jawaban terakhir benar -> tunggu jadwal ulangnya
            const rataKata = (s.detik_total || 0) / Math.max((s.benar || 0) + (s.salah || 0), 1);
            // masuk daftar "perlu diulang" kalau pernah salah, pernah lama, ATAU rata-rata jawabnya lebih lambat dari ambang
            if ((s.salah || 0) > 0 || (s.lambat || 0) > 0 || rataKata > amb) {
                hasil.push({
                    kata: k, day: Number(s.day) || 0,
                    benar: s.benar || 0, salah: s.salah || 0, lambat: s.lambat || 0,
                    detik_total: s.detik_total || 0,
                    skor: (s.salah || 0) * 3 + ((s.lambat || 0) + (rataKata > amb ? 1 : 0)) * 2,
                    rata_detik: Math.round(((s.detik_total || 0) / Math.max((s.benar || 0) + (s.salah || 0), 1)) * 10) / 10
                });
            }
        });
        return hasil.sort(function (a, b) { return b.skor - a.skor || b.rata_detik - a.rata_detik; });
    }

    // hari yang kuisnya sudah selesai (gabungan lokal + server)
    function hariSelesai() {
        const hari = [];
        function tambah(d) { d = Number(d); if (d && hari.indexOf(d) === -1) hari.push(d); }
        bacaJson(window.kunciN3("completed_quiz_days"), []).forEach(tambah);
        bacaJson(window.kunciN3("n3_hari_kuis"), []).forEach(tambah);
        return hari.sort(function (a, b) { return a - b; });
    }

    // dipanggil ../aset/quiz.js saat satu hari selesai dikerjakan
    function tandaiHariKuis(day, benar, total) {
        if (!day) return;
        simpanHariKuis([day]);
        N3.kirimSelesai(day, "kuis", benar, total);
    }

    /* ================= impor data lama (dari HP, sekali klik) =================
       Dipakai kalau waktu belajar sudah tercatat di HP sebelum web tersambung
       ke server. Idempoten: kirim dua kali tidak bikin dobel.               */
    async function imporWaktuLama(daftarTanggal) {
        if (!AKTIF || !sb || !pengguna) return { kirim: 0, gagal: 0 };
        let kirim = 0, gagal = 0;
        for (const it of (daftarTanggal || [])) {
            try {
                const { error } = await sb.rpc("impor_waktu_lama", {
                    p_tanggal: it.tanggal, p_detik: Math.round(it.detik)
                });
                if (error) gagal++; else kirim++;
            } catch (e) { gagal++; }
        }
        return { kirim: kirim, gagal: gagal };
    }

    /* ================= ganti sandi (tanpa email, karena akun pakai username) === */
    async function gantiSandi(baru) {
        if (!AKTIF || !sb) throw new Error("Belum tersambung ke server.");
        if (!baru || String(baru).length < 6) throw new Error("Sandi baru minimal 6 karakter.");
        const { error } = await sb.auth.updateUser({ password: String(baru) });
        if (error) throw new Error(error.message);
        return true;
    }

    /* ================= hapus akun sendiri (schema-hapus-akun.sql) ================= */
    // Data satu akun di perangkat ini. Pola dibuat pas supaya akun "a" tidak ikut menghapus milik "a_b".
    function kunciMilik(k, u) {
        return k.indexOf(":" + u + ":") !== -1
            || k === "n3_level_" + u || k === "n3_tanggal_mulai_" + u || k === "n3_tanggal_tetap_" + u
            || new RegExp("^study_time_" + u + "_\\d{4}-\\d{2}-\\d{2}$").test(k)
            || new RegExp("^session_done_" + u + "_N[345]_day_").test(k);
    }
    async function hapusAkun(sandi) {
        if (!sb || !pengguna) throw new Error("Harus masuk dulu.");
        if (!sandi) throw new Error("Isi sandimu dulu.");
        const u = pengguna.username;
        let hasil;
        try { hasil = await sb.rpc("hapus_akun", { p_sandi: String(sandi) }); }
        catch (e) { throw new Error("Tidak tersambung ke server. Akunmu belum dihapus, coba lagi nanti."); }
        if (hasil.error) {
            if (/hapus_akun/i.test(hasil.error.message)) throw new Error("Hapus akun belum aktif. Hubungi pemilik situs.");
            throw new Error("Gagal menghapus. Akunmu belum dihapus, coba lagi nanti.");
        }
        if (!hasil.data || hasil.data.ok !== true) throw new Error((hasil.data && hasil.data.pesan) || "Gagal menghapus. Akunmu belum dihapus.");
        // server sudah menghapus semuanya; sisanya bersihkan perangkat ini
        pengguna = null; N3.pengguna = null;
        try { await sb.auth.signOut({ scope: "local" }); } catch (e) {}
        try {
            simpanPending(bacaPending().filter(function (x) { return x.user !== u; }));
            Object.keys(localStorage).forEach(function (k) { if (kunciMilik(k, u)) localStorage.removeItem(k); });
            [KUNCI_USER, KUNCI_NAMA, "jlpt_current_user", "n3_level", "n3_tulis_level"].forEach(function (k) { localStorage.removeItem(k); });
        } catch (e) {}
        return true;
    }

    /* ================= kode pemulihan (buat lupa sandi mandiri) ================= */
    function buatKodeAcak() {
        const AB = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // tanpa I/O/0/1 biar tak salah baca
        let k = "";
        let acak = null;
        try { acak = window.crypto.getRandomValues(new Uint8Array(8)); } catch (e) { acak = null; }
        for (let i = 0; i < 8; i++) {
            const n = acak ? (acak[i] % AB.length) : Math.floor(Math.random() * AB.length);
            k += AB[n];
        }
        return k.slice(0, 4) + "-" + k.slice(4);
    }

    // bikin kode baru (disimpan di server dalam bentuk hash) -> kode dikembalikan sekali
    async function pasangKodeBaru() {
        if (!sb || !pengguna) throw new Error("Harus login dulu.");
        const kode = buatKodeAcak();
        const { data, error } = await sb.rpc("set_kode_pemulihan", { p_kode: kode });
        if (error) {
            if (/set_kode_pemulihan/i.test(error.message))
                throw new Error("Fitur kode pemulihan belum aktif. Jalankan schema-reset.sql di Supabase dulu.");
            throw new Error(error.message);
        }
        if (data && data.ok === false) throw new Error(data.pesan || "Gagal menyimpan kode.");
        return kode;
    }

    // apakah akun ini sudah punya kode pemulihan?
    async function statusKode() {
        if (!sb || !pengguna) return null;
        const { data, error } = await sb.from("profiles").select("kode_dibuat").eq("id", pengguna.id).maybeSingle();
        if (error) return null;
        return { ada: !!(data && data.kode_dibuat), dibuat: data ? data.kode_dibuat : null };
    }

    // lupa sandi: username + kode pemulihan -> sandi baru (tanpa email, tanpa login)
    async function lupaSandi(username, kode, sandiBaru) {
        if (!sb) throw new Error("Belum tersambung ke server.");
        if (String(sandiBaru || "").length < 6) throw new Error("Sandi baru minimal 6 karakter.");
        const { data, error } = await sb.rpc("reset_sandi_dengan_kode", {
            p_username: String(username || "").trim().toLowerCase(),
            p_kode: String(kode || ""),
            p_sandi_baru: String(sandiBaru)
        });
        if (error) {
            if (/reset_sandi_dengan_kode/i.test(error.message))
                throw new Error("Fitur lupa sandi belum aktif. Jalankan schema-reset.sql di Supabase dulu.");
            throw new Error(error.message);
        }
        if (data && data.ok === false) throw new Error(data.pesan || "Gagal mengganti sandi.");
        return true;
    }

    /* ================= gerbang login (overlay) ================= */
    function gerbang() {
        if (!AKTIF) return null;
        let g = document.getElementById("n3Gate");
        if (g) return g;

        g = document.createElement("div");
        g.id = "n3Gate";
        g.innerHTML = [
            '<div class="n3-gate-card">',
            '  <div class="n3-gate-logo">🌸 JLPT Master</div>',
            '  <p class="n3-gate-sub">Masuk dulu ya biar jam belajar & progress kamu tersimpan di server 👇</p>',
            '  <div class="n3-gate-tabs">',
            '    <button class="n3-tab aktif" data-mode="masuk">Masuk</button>',
            '    <button class="n3-tab" data-mode="daftar">Daftar Baru</button>',
            '  </div>',
            '  <input id="n3User" class="n3-input" type="text" autocomplete="username" placeholder="Username (huruf kecil, contoh: emye)">',
            '  <input id="n3Pass" class="n3-input" type="password" autocomplete="current-password" placeholder="Sandi (minimal 6 karakter)">',
            '  <input id="n3Nama" class="n3-input" type="text" placeholder="Nama tampilan (opsional)" style="display:none">',
            '  <div id="n3LevelWrap" class="n3-level-wrap" style="display:none">',
            '    <div class="n3-level-judul">Pilih levelmu <span>(wajib — materi & latihan mengikuti level ini)</span></div>',
            '    <div class="n3-level" id="n3Level">',
            '      <button type="button" class="n3-lv" data-lv="N5"><b>N5</b><span>pemula</span></button>',
            '      <button type="button" class="n3-lv" data-lv="N4"><b>N4</b><span>dasar</span></button>',
            '      <button type="button" class="n3-lv" data-lv="N3"><b>N3</b><span>menengah</span></button>',
            '    </div>',
            '  </div>',
            '  <div id="n3Pesan" class="n3-pesan"></div>',
            '  <button id="n3Kirim" class="n3-btn">Masuk ➔</button>',
            '  <p class="n3-gate-note">Data kamu (jam belajar, progress, level) tersimpan di server, jadi bisa dibuka dari HP mana pun 🌸</p>',
            '  <button id="n3Lupa" class="n3-lupa" type="button">🔑 Lupa sandi?</button>',
            '  <div id="n3Reset" class="n3-reset" style="display:none">',
            '    <div class="n3-reset-judul">Masukkan username + kode pemulihan kamu</div>',
            '    <input id="n3RUser" class="n3-input" type="text" placeholder="Username">',
            '    <input id="n3RKode" class="n3-input" type="text" placeholder="Kode pemulihan (contoh: K7F2-9QX4)">',
            '    <input id="n3RPass" class="n3-input" type="password" placeholder="Sandi baru (minimal 6 karakter)">',
            '    <input id="n3RPass2" class="n3-input" type="password" placeholder="Ulangi sandi baru">',
            '    <div id="n3RPesan" class="n3-pesan"></div>',
            '    <button id="n3RKirim" class="n3-btn" type="button">Ganti sandi ➔</button>',
            '    <button id="n3RBatal" class="n3-lupa" type="button">← Balik ke halaman masuk</button>',
            '  </div>',
            '  <div id="n3KodeBox" class="n3-kode-box" style="display:none"></div>',
            '</div>'
        ].join("\n");
        document.body.appendChild(g);

        let mode = "masuk";
        const elUser = g.querySelector("#n3User");
        const elPass = g.querySelector("#n3Pass");
        const elNama = g.querySelector("#n3Nama");
        const elPesan = g.querySelector("#n3Pesan");
        const elKirim = g.querySelector("#n3Kirim");
        if (!elUser || !elPass || !elKirim || !elPesan) {
            console.warn("[N3] form login tidak lengkap di halaman ini.");
            return g;
        }

        g.querySelectorAll(".n3-tab").forEach(function (t) {
            t.addEventListener("click", function () {
                mode = t.dataset.mode;
                g.querySelectorAll(".n3-tab").forEach(function (x) { x.classList.remove("aktif"); });
                t.classList.add("aktif");
                elNama.style.display = (mode === "daftar") ? "block" : "none";
                const w = g.querySelector("#n3LevelWrap");
                if (w) w.style.display = (mode === "daftar") ? "block" : "none";
                elKirim.textContent = (mode === "daftar") ? "Daftar & Mulai ➔" : "Masuk ➔";
                elPesan.textContent = "";
            });
        });

        let levelDipilih = "";
        g.querySelectorAll("#n3Level .n3-lv").forEach(function (b) {
            b.addEventListener("click", function () {
                g.querySelectorAll("#n3Level .n3-lv").forEach(function (x) { x.classList.remove("aktif"); });
                b.classList.add("aktif");
                levelDipilih = b.dataset.lv || "";
            });
        });

        async function kirim() {
            elPesan.className = "n3-pesan";
            elPesan.textContent = "Memproses…";
            elKirim.disabled = true;
            let kodeBaru = null;
            try {
                if (mode === "daftar") {
                    if (!levelDipilih) {
                        elPesan.textContent = "Pilih levelmu dulu ya (N5 / N4 / N3) 👇";
                        elPesan.className = "n3-pesan err";
                        elKirim.disabled = false;
                        return;
                    }
                    kodeBaru = await daftar(elUser.value, elPass.value, elNama.value, levelDipilih);
                    try {
                        window.simpanTingkat(levelDipilih);
                        localStorage.setItem("n3_level_" + String(elUser.value).trim().toLowerCase(), levelDipilih);
                    } catch (e) {}
                } else {
                    await masuk(elUser.value, elPass.value);
                }
                if (kodeBaru) {          // daftar baru: tunjukkan kode pemulihan dulu
                    elPesan.textContent = "";
                    elKirim.disabled = false;
                    tampilkanKode(kodeBaru);
                    return;
                }
                try { localStorage.removeItem("n3_gate_lewat"); localStorage.removeItem("n3_baru_keluar"); } catch (e) {}
                elPesan.textContent = "Berhasil! Memuat data…";
                elPesan.className = "n3-pesan ok";
                setTimeout(function () { location.reload(); }, 400);
            } catch (err) {
                elPesan.textContent = (err && err.message) ? err.message : String(err);
                elPesan.className = "n3-pesan err";
            } finally {
                elKirim.disabled = false;
            }
        }

        elKirim.addEventListener("click", kirim);
        [elUser, elPass, elNama].forEach(function (el) {
            el.addEventListener("keydown", function (e) { if (e.key === "Enter") kirim(); });
        });

        /* ---------- lupa sandi ---------- */
        const elLupa   = g.querySelector("#n3Lupa");
        const elReset  = g.querySelector("#n3Reset");
        const elRUser  = g.querySelector("#n3RUser");
        const elRKode  = g.querySelector("#n3RKode");
        const elRPass  = g.querySelector("#n3RPass");
        const elRPass2 = g.querySelector("#n3RPass2");
        const elRPesan = g.querySelector("#n3RPesan");
        const elRKirim = g.querySelector("#n3RKirim");
        const elRBatal = g.querySelector("#n3RBatal");
        const elKodeBox = g.querySelector("#n3KodeBox");
        const elemenLogin = [elUser, elPass, elNama, elKirim];

        function gantiPanel(mana) {
            const login = (mana === "login");
            if (elReset) elReset.style.display = login ? "none" : "block";
            elemenLogin.forEach(function (x) { if (x) x.style.display = login ? "" : "none"; });
            g.querySelectorAll(".n3-tab").forEach(function (x) { x.style.display = login ? "" : "none"; });
            if (elLupa) elLupa.style.display = login ? "block" : "none";
            if (elKodeBox) elKodeBox.style.display = "none";
            if (elRPesan) { elRPesan.textContent = ""; elRPesan.className = "n3-pesan"; }
            if (!login && elRUser) {
                elRUser.value = elUser.value || "";
                setTimeout(function () { (elRUser.value ? elRKode : elRUser).focus(); }, 60);
            }
        }

        if (elLupa && elReset && elRKirim) {
            elLupa.addEventListener("click", function () { gantiPanel("lupa"); });
            if (elRBatal) elRBatal.addEventListener("click", function () { gantiPanel("login"); });
            if (elRKode) elRKode.addEventListener("input", function () {
                elRKode.value = elRKode.value.toUpperCase();
            });
            elRKirim.addEventListener("click", async function () {
                elRPesan.className = "n3-pesan";
                elRPesan.textContent = "Memproses…";
                elRKirim.disabled = true;
                try {
                    if (elRPass.value !== elRPass2.value) throw new Error("Sandi baru dan ulangannya belum sama.");
                    await lupaSandi(elRUser.value, elRKode.value, elRPass.value);
                    elRPesan.textContent = "✅ Sandi berhasil diganti! Sekarang login pakai sandi baru.";
                    elRPesan.className = "n3-pesan ok";
                    mode = "masuk";
                    elUser.value = String(elRUser.value || "").trim().toLowerCase();
                    elPass.value = "";
                    if (elRKode) elRKode.value = "";
                    elRPass.value = ""; elRPass2.value = "";
                    setTimeout(function () { gantiPanel("login"); elPass.focus(); }, 1500);
                } catch (err) {
                    elRPesan.textContent = (err && err.message) ? err.message : String(err);
                    elRPesan.className = "n3-pesan err";
                } finally {
                    elRKirim.disabled = false;
                }
            });
        }

        /* ---------- tampilkan kode pemulihan sekali (habis daftar / buat baru) ---------- */
        function tampilkanKode(kode) {
            if (!elKodeBox) return;
            const aman = String(kode).replace(/[^A-Z0-9\-]/g, "");
            elKodeBox.innerHTML =
                '<div class="kode-judul">🔑 Ini kode pemulihan kamu</div>' +
                '<div class="kode-besar">' + aman + '</div>' +
                '<button class="n3-btn kecil" id="n3Salin" type="button">📋 Salin kode</button>' +
                '<div class="kode-ket">Kode ini <b>satu-satunya cara</b> ganti sandi kalau kamu lupa. ' +
                'Screenshot atau tulis di catatan HP ya. Jangan dikasih ke siapa pun 🌸</div>' +
                '<button class="n3-btn" id="n3Lanjut" type="button">Sudah kusimpan, mulai belajar ➔</button>';
            elKodeBox.style.display = "block";
            elemenLogin.forEach(function (x) { if (x) x.style.display = "none"; });
            g.querySelectorAll(".n3-tab").forEach(function (x) { x.style.display = "none"; });
            if (elReset) elReset.style.display = "none";
            if (elLupa) elLupa.style.display = "none";
            const btnSalin = g.querySelector("#n3Salin");
            if (btnSalin) btnSalin.addEventListener("click", function () {
                try {
                    if (navigator.clipboard) navigator.clipboard.writeText(aman);
                    btnSalin.textContent = "✅ Tersalin!";
                } catch (e) { btnSalin.textContent = "Salin manual ya"; }
            });
            const lanjut = g.querySelector("#n3Lanjut");
            if (lanjut) lanjut.addEventListener("click", function () { location.reload(); });
        }
        N3._tampilkanKode = tampilkanKode;

        return g;
    }

    /* Belum masuk: halaman selain login.html langsung dialihkan ke login.html (tanpa pop-up).
       ?kembali= dipakai login.html untuk mengembalikan pengguna ke halaman fitur asalnya. */
    function perluMasuk() {
        if (/login\.html$/i.test(location.pathname)) { tampilkanGerbang(true); return; }
        const ke = /\/(fitur|app|n[345])\//.test(location.pathname) ? "../fitur/login.html" : "fitur/login.html";
        location.replace(ke + "?kembali=" + encodeURIComponent(location.pathname + location.search));
    }

    function tampilkanGerbang(tampil) {
        const g = gerbang();
        if (!g) return;
        g.style.display = tampil ? "flex" : "none";
    }

    /* ================= jalan ================= */
    /* Pustaka Supabase diambil dari CDN. Kalau jaringannya lemot atau CDN-nya
       diblokir, window.supabase belum ada saat baris ini jalan — dulu itu bikin
       "TypeError: Cannot read properties of undefined (reading 'createClient')"
       dan halaman mati tanpa pesan. Sekarang: tunggu sampai ~10 detik, lalu
       kalau tetap tidak ada, jalan dalam mode lokal + kasih tahu pengguna. */
    function gagalMuat(pesan) {
        if (document.getElementById("n3CdnError")) return;
        const d = document.createElement("div");
        d.id = "n3CdnError";
        d.style.cssText = "position:fixed;left:10px;right:10px;top:10px;z-index:9999;background:#7f1d1d;color:#fff;"
            + "padding:12px 14px;border-radius:12px;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)";
        d.innerHTML = "⚠️ " + pesan + ' <button type="button" style="margin-left:8px;padding:6px 10px;border:0;border-radius:8px;font:700 13px system-ui;cursor:pointer">Muat ulang</button>';
        d.querySelector("button").addEventListener("click", function () { location.reload(); });
        document.body.appendChild(d);
    }

    function mulai() {
        if (!AKTIF) { console.info("[N3] ../aset/supabase-config.js belum diisi — jalan mode lokal."); selesaiSiap(); return; }

        if (!window.supabase) {
            /* Salinan LOKAL didahulukan: tidak perlu internet, jadi tidak bisa diblokir jaringan.
               Kalau berkas lokal tidak ada (belum diunggah), baru pakai CDN cadangan. */
            if (!window.__n3CdnCadangan) {
                window.__n3CdnCadangan = true;
                const muat = function (src, lanjut) {
                    const s = document.createElement("script");
                    s.src = src;
                    s.onload = function () { console.info("[N3] pustaka Supabase dimuat:", src); };
                    s.onerror = function () { console.warn("[N3] gagal memuat:", src); if (lanjut) lanjut(); };
                    document.head.appendChild(s);
                };
                muat("../aset/supabase-js.js", function () {
                    muat("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js", function () {
                        muat("https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.js");
                    });
                });
            }
            let n = 0;
            const tunggu = setInterval(function () {
                if (window.supabase) { clearInterval(tunggu); mulai(); return; }
                if (++n > 100) {                    // 100 x 250ms = 25 detik
                    clearInterval(tunggu);
                    console.warn("[N3] pustaka Supabase gagal dimuat (CDN lambat / diblokir). Halaman jalan mode lokal.");
                    const pesan = "Koneksi ke server sedang lambat. Coba tekan Muat ulang sebentar lagi — progresmu tetap aman di perangkat ini.";
                    const k = document.querySelector(".n3-gate-card") || document.body;
                    if (k && !document.getElementById("n3CatatanJaringan")) {
                        const d = document.createElement("p");
                        d.id = "n3CatatanJaringan";
                        d.className = "n3-gate-note";
                        d.style.cssText = "margin:10px 0 0;color:#64748b;font-size:.82rem;line-height:1.55;text-align:center";
                        d.innerHTML = pesan + ' <a href="#" style="color:#4F46E5;font-weight:700">Muat ulang</a>';
                        d.querySelector("a").addEventListener("click", function (e) { e.preventDefault(); location.reload(); });
                        k.appendChild(d);
                    }
                    console.warn("[N3] supabase gagal dimuat, dicatat di kartu (tanpa bilah merah).");
                    selesaiSiap();
                }
            }, 250);
            return;
        }

        sb = window.supabase.createClient(CFG.url, CFG.anonKey);
        N3.siap = true;

        sb.auth.getSession().then(async function (res) {
            const sesi = res && res.data ? res.data.session : null;
            if (sesi && sesi.user) {
                await pasangPengguna(sesi.user);
                simpanSesiLokal();
                tampilkanGerbang(false);
                await kirimAntrean();
                await sinkronData();
                await muatKataDariServer();
            } else {
                perluMasuk();
            }
            selesaiSiap();
        }).catch(function (e) {
            console.warn("[N3] gagal cek sesi:", e);
            perluMasuk();
            selesaiSiap();
        });

        // simpan otomatis di tengah sesi belajar (biar nggak hilang kalau HP dikunci)
        setInterval(function () { if (pengguna) kirimAntrean(); }, 60000);
    }

    window.N3TampilkanGerbang = tampilkanGerbang;
    window.N3Keluar = keluar;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mulai);
    } else {
        mulai();
    }
})();
