/* ==========================================================================
   TAB KANJI (漢字) — 音読み / 訓読み + contoh kata dari materi sendiri
   Dimuat oleh index.html. Data: ../aset/kanji.json (824 kanji, sumber KANJIDIC via
   dataset kanji-data, lisensi MIT).
   ========================================================================== */
(function () {
    "use strict";

    let semuaKanji = [];      // array dari ../aset/kanji.json
    let sudahMuat = false;
    let q = "";
    let filterHari = "all";
    let batas = 60;           // tampilkan bertahap biar HP tetap ringan

    // tingkat halaman (N5 / N4 / N3) — dipakai untuk menyaring kanji
    const LV = (function () {
        const s = String(window.N3_LEVEL || "").toUpperCase()
            || String((localStorage.getItem("n3_level") || "")).toUpperCase() || "N3";
        return s === "N5" ? 5 : (s === "N4" ? 4 : 3);
    })();

    // kunci per hari (aturan sama dengan tab Belajar)
    function hariTerbuka(h) { return !window.N3Unlock || window.N3Unlock.terbuka(h); }
    // kanji yang tidak terikat hari mana pun selalu tampil
    function kanjiTerbuka(k) {
        // tiap tingkat hanya kanjinya sendiri (sama dengan halaman Tulis)
        if ((Number(k.jlpt) || 3) !== LV) return false;
        const daftar = k.hari || [];
        return daftar.length === 0 || daftar.some(hariTerbuka);
    }
    function kunciJml() {
        if (!window.N3Unlock || window.N3Unlock.lihatSemua()) return 0;
        return semuaKanji.filter(function (k) { return !kanjiTerbuka(k); }).length;
    }
    function hariTerkunciTerkecil() {
        let min = 0;
        semuaKanji.forEach(function (k) {
            (k.hari || []).forEach(function (h) { if (!hariTerbuka(h) && (!min || h < min)) min = h; });
        });
        return min;
    }

    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    function tampilkanDaftar() {
        let arr = semuaKanji.filter(kanjiTerbuka);

        if (filterHari !== "all") {
            arr = arr.filter(function (k) { return (k.hari || []).indexOf(Number(filterHari)) !== -1; });
        }
        if (q.trim()) {
            const cari = q.trim().toLowerCase();
            arr = arr.filter(function (k) {
                const teks = [k.kanji, (k.on || []).join(" "), (k.kun || []).join(" "),
                              (k.arti || []).join(" "),
                              (k.kata || []).map(function (x) { return x.kata + " " + x.arti; }).join(" ")]
                              .join(" ").toLowerCase();
                return teks.indexOf(cari) !== -1;
            });
        }

        const info = document.getElementById("kanjiInfo");
        if (info) {
            info.textContent = arr.length + " kanji" +
                (filterHari === "all" ? " · semua hari" : " · Hari " + filterHari) +
                (q.trim() ? ' · cari: "' + q.trim() + '"' : "");
        }

        const terkunci = kunciJml();
        const head = document.querySelector(".kanji-header-card");
        if (head) {
            const lama = head.querySelector(".kunci-catatan");
            if (lama) lama.remove();
            const note = window.N3Unlock ? window.N3Unlock.catatan(hariTerkunciTerkecil(), terkunci, function () { batas = 60; bikinChip(); tampilkanDaftar(); }) : null;
            if (note) { const chips = document.getElementById("kanjiHari"); if (chips && chips.parentNode === head) head.insertBefore(note, chips); else head.appendChild(note); }
        }

        const list = document.getElementById("kanjiList");
        if (!list) return;
        if (!arr.length) {
            list.innerHTML = '<div class="kanji-kosong">Tidak ada kanji yang cocok 🙈<br>Coba kata kunci lain ya〜</div>';
            return;
        }

        const tampil = arr.slice(0, batas);
        let html = "";
        tampil.forEach(function (k) {
            const on = (k.on || []).length ? (k.on || []).join(" · ") : "—";
            const kun = (k.kun || []).length ? (k.kun || []).join(" · ") : "—";
            const contoh = (k.kata || []).map(function (x) {
                return '<span class="kanji-kata"><b>' + esc(x.kata) + "</b> " + esc(x.arti) + "</span>";
            }).join("");
            html += '<div class="kanji-item" data-kanji="' + esc(k.kanji) + '" role="button" tabindex="0" aria-expanded="false" title="Lihat cara menulis">' +
                '<div class="kanji-badge">' + esc(k.kanji) + "</div>" +
                '<div class="kanji-isi">' +
                    '<div class="kanji-baris"><span class="kanji-label on">音読み</span><span class="kanji-baca">' + esc(on) + "</span></div>" +
                    '<div class="kanji-baris"><span class="kanji-label kun">訓読み</span><span class="kanji-baca">' + esc(kun) + "</span></div>" +
                    '<div class="kanji-baris"><span class="kanji-label arti">Arti</span><span class="kanji-arti">' + esc((k.arti || []).join(" · ") || "—") + "</span></div>" +
                    '<div class="kanji-meta">' +
                        (k.tiang ? esc(k.tiang) + " goresan" : "") +
                        (k.jlpt ? " · JLPT N" + esc(k.jlpt) : " · di luar daftar JLPT") +
                        ((k.hari || []).length ? " · muncul di hari " + esc((k.hari || []).slice(0, 8).join(", ")) + ((k.hari || []).length > 8 ? "…" : "") : "") +
                    "</div>" +
                    (contoh ? '<div class="kanji-contoh">' + contoh + "</div>" : "") +
                "</div>" +
            "</div>";
        });

        if (arr.length > tampil.length) {
            html += '<button class="kanji-more" onclick="tambahKanji()">Tampilkan ' + Math.min(60, arr.length - tampil.length) + ' kanji lagi ➔</button>';
        }
        list.innerHTML = html;
    }

    function bikinChip() {
        const chips = document.getElementById("kanjiHari");
        if (!chips) return;
        const hitung = {};
        semuaKanji.forEach(function (k) {
            (k.hari || []).forEach(function (h) { hitung[h] = (hitung[h] || 0) + 1; });
        });
        const hari = Object.keys(hitung).map(Number).sort(function (a, b) { return a - b; });

        let html = '<button class="kanji-chip aktif" data-hari="all">Semua <span class="kanji-n">' + semuaKanji.filter(kanjiTerbuka).length + "</span></button>";
        hari.filter(hariTerbuka).forEach(function (h) {
            html += '<button class="kanji-chip" data-hari="' + h + '">Hari ' + h + ' <span class="kanji-n">' + hitung[h] + "</span></button>";
        });
        chips.innerHTML = html;

        chips.querySelectorAll(".kanji-chip").forEach(function (btn) {
            btn.addEventListener("click", function () {
                chips.querySelectorAll(".kanji-chip").forEach(function (b) { b.classList.remove("aktif"); });
                btn.classList.add("aktif");
                filterHari = btn.dataset.hari === "all" ? "all" : Number(btn.dataset.hari);
                batas = 60;
                tampilkanDaftar();
            });
        });
    }

    function pasangKontrol() {
        const cari = document.getElementById("kanjiCari");
        if (cari && !cari.dataset.wired) {
            cari.dataset.wired = "1";
            cari.addEventListener("input", function (e) {
                q = e.target.value;
                batas = 60;
                tampilkanDaftar();
            });
        }
    }

    /* ---------- ketuk kartu → melebar, goresan digambar berulang (seperti GIF) ---------- */
    let goresan = null;
    function muatGoresan() {
        if (!goresan) goresan = fetch("../aset/kanji-svg.json?v=2").then(function (r) { return r.json(); })
            .catch(function (e) { goresan = null; throw e; });
        return goresan;
    }
    /* garis bantu, bayangan huruf, tiap goresan merah saat ditulis lalu hitam, nomor urut */
    function animasi(kotak, garis) {
        const DETIK = 0.9, total = garis.length * DETIK + 1.5;
        const t = function (x) { return (x / total).toFixed(4); };
        const putar = function (tag, isi) { return "<" + tag + ' dur="' + total + 's" repeatCount="indefinite" ' + isi + "/>"; };
        let tinta = "", nomor = "";
        garis.forEach(function (d, i) {
            const a = t(i * DETIK), b = t(i * DETIK + DETIK * 0.8), awal = /^M\s*([\d.]+)[ ,]([\d.]+)/.exec(d);
            tinta += '<path class="tinta" pathLength="1" d="' + d + '">' +
                putar("animate", 'attributeName="stroke-dashoffset" values="1.05;1.05;0;0" keyTimes="0;' + a + ";" + b + ';1"') +
                putar("animate", 'attributeName="stroke" calcMode="discrete" values="#e11d48;#1f2740" keyTimes="0;' + t((i + 1) * DETIK) + '"') +
                "</path>";
            if (awal) nomor += '<text x="' + (awal[1] - 4) + '" y="' + (awal[2] - 4) + '" opacity="0">' + (i + 1) +
                putar("animate", 'attributeName="opacity" calcMode="discrete" values="0;1" keyTimes="0;' + a + '"') + "</text>";
        });
        kotak.innerHTML = '<svg viewBox="0 0 109 109" aria-label="Urutan goresan">' +
            '<path class="bantu" d="M54.5 3V106M3 54.5H106"/>' +
            garis.map(function (d) { return '<path class="bayang" d="' + d + '"/>'; }).join("") +
            tinta + nomor + "</svg>";
    }
    function bukaTutup(kartu) {
        const lama = kartu.querySelector(".kanji-tulis");
        document.querySelectorAll("#kanjiList .kanji-item.lebar").forEach(function (x) {
            x.classList.remove("lebar"); x.setAttribute("aria-expanded", "false");
            const k = x.querySelector(".kanji-tulis"); if (k) k.remove();
        });
        if (lama) return;
        const kotak = document.createElement("div");
        kotak.className = "kanji-tulis";
        kotak.textContent = "memuat…";
        kartu.appendChild(kotak);
        kartu.classList.add("lebar");
        kartu.setAttribute("aria-expanded", "true");
        muatGoresan().then(function (d) {
            const g = d[kartu.dataset.kanji];
            if (g && g.s && g.s.length) animasi(kotak, g.s); else kotak.textContent = "Data goresan belum ada.";
        }).catch(function () { kotak.textContent = "Gagal memuat goresan."; });
        kartu.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    ["click", "keydown"].forEach(function (jenis) {
        document.addEventListener(jenis, function (e) {
            if (jenis === "keydown" && e.key !== "Enter" && e.key !== " ") return;
            const kartu = e.target.closest && e.target.closest("#kanjiList .kanji-item");
            if (!kartu) return;
            e.preventDefault();
            bukaTutup(kartu);
        });
    });

    window.tambahKanji = function () { batas += 60; tampilkanDaftar(); };

    /* Jatah kanji harian (kanji-harian.json): N3 = 20/hari, N4 = 15, N5 = 10.
       Kalau berkasnya ada, `hari` tiap kanji diganti jatah harian yang rata —
       jadi chip "Hari N" menampilkan tepat 20 kanji, bukan tumpang tindih 136.
       Kalau tidak ada, tetap pakai `hari` asli (selaras kosakata). */
    function pakaiJatahHarian() {
        return fetch("../aset/kanji-harian.json")
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) {
                /* LV itu ANGKA: 5 / 4 / 0 (0 = halaman N3). Kunci di ../aset/kanji-harian.json
                   berupa teks "N3"/"N4"/"N5", jadi harus diterjemahkan dulu. */
                const t = d && (d["N" + LV] || d[String(LV)]);
                if (!t || !t.hari) return;
                const peta = {};
                Object.keys(t.hari).forEach(function (nomor) {
                    t.hari[nomor].forEach(function (ch) { peta[ch] = Number(nomor); });
                });
                semuaKanji.forEach(function (k) {
                    /* Hanya tingkat halaman ini yang punya jatah harian. Kanji tingkat lain
                       dikosongkan harinya supaya chip "Hari N" tetap tepat 20 kanji —
                       mereka tetap ada di "Semua" dan lewat pencarian. */
                    k.hari = peta[k.kanji] ? [peta[k.kanji]] : [];
                });
            })
            .catch(function () {});
    }

    window.initKanjiUI = function () {
        if (sudahMuat) { pasangKontrol(); tampilkanDaftar(); return; }
        sudahMuat = true;
        fetch("../aset/kanji.json")
            .then(function (r) { return r.ok ? r.json() : {}; })
            .then(function (json) {
                semuaKanji = Object.keys(json || {}).map(function (k) { return json[k]; });
                return pakaiJatahHarian();
            })
            .then(function () {
                pasangKontrol();
                bikinChip();
                tampilkanDaftar();
            })
            .catch(function (e) {
                console.warn("gagal muat ../aset/kanji.json", e);
                const list = document.getElementById("kanjiList");
                if (list) list.innerHTML = '<div class="kanji-kosong">Gagal memuat ../aset/kanji.json 😢<br>Pastikan file itu sudah di-upload ya.</div>';
            });
    };
})();
