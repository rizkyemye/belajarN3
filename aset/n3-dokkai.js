/* ==========================================================================
   TAB DOKKAI (読解) — bacaan + soal pemahaman, temanya sesuai hari belajar
   Data: ../aset/dokkai.json (dibuat otomatis; furigana sudah tertanam sebagai <ruby>)
   ========================================================================== */
(function () {
    "use strict";

    const KUNCI_HASIL = "n3_dokkai_hasil";     // {"5": {benar, total, tgl}}
    const KUNCI_TERAKHIR = "n3_dokkai_terakhir";
    const KUNCI_HASIL_INFO = "n3_dokkai_info_hasil";  // {"n3-email": {benar, total, tgl}}
    const IKON = { email: "✉️", poster: "📌", jadwal: "🗓️" };
    const LABEL = { email: "Email", poster: "Poster", jadwal: "Jadwal" };

    let semua = null;
    let hariAktif = null;
    let pakaiFurigana = true;
    let tampilArti = false;
    let ukuran = localStorage.getItem("n3_dokkai_ukuran") || "sedang";   // kecil | sedang | besar
    let jawaban = {};
    let diperiksa = false;
    let sudahMuat = false;
    // mode "harian" = bacaan per hari (terkunci per hari) · "info" = email/poster/jadwal (情報検索), selalu terbuka
    let mode = localStorage.getItem("n3_dokkai_mode") === "info" ? "info" : "harian";
    let info = null;
    let infoAktif = null;

    /* hasil dokkai ikut disimpan di akun (../aset/n3-selesai.js), bukan cuma di HP ini */
    const segar = () => { if (sudahMuat && semua) render(); if (typeof window.renderTugasHari === "function") window.renderTugasHari(); };
    const akunHarian = window.N3Selesai ? N3Selesai.buka("dokkai", KUNCI_HASIL, segar) : null;
    const akunInfo = window.N3Selesai ? N3Selesai.buka("dokkai-info", KUNCI_HASIL_INFO, segar) : null;

    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const $ = (s) => document.querySelector(s);

    function bacaHasil() { try { return JSON.parse(localStorage.getItem(kunciN3(KUNCI_HASIL)) || "{}"); } catch (e) { return {}; } }
    function simpanHasil(h) { try { localStorage.setItem(kunciN3(KUNCI_HASIL), JSON.stringify(h)); } catch (e) {} }
    function bacaHasilInfo() { try { return JSON.parse(localStorage.getItem(kunciN3(KUNCI_HASIL_INFO)) || "{}"); } catch (e) { return {}; } }
    function simpanHasilInfo(h) { try { localStorage.setItem(kunciN3(KUNCI_HASIL_INFO), JSON.stringify(h)); } catch (e) {} }
    const levelHalaman = () => String(window.N3_LEVEL || "").toUpperCase()
        || String(localStorage.getItem("n3_level") || "").toUpperCase() || "N3";
    const itemAktif = () => (mode === "info" ? (info || []).find((x) => x.id === infoAktif) : semua && semua[hariAktif]);
    const ikonInfo = (x) => (/kereta|bus/.test(x.id) ? "🚃" : IKON[x.format] || "📄");

    function muatInfo() {
        return fetch("../aset/dokkai-info.json?v=1")
            .then((r) => (r.ok ? r.json() : {}))
            .then((json) => { info = (json && json[levelHalaman()]) || []; if (!infoAktif && info.length) infoAktif = info[0].id; })
            .catch(() => { info = []; });
    }

    /* isi email / poster / jadwal: string furigana sudah berupa <ruby> buatan sendiri, string polos di-escape */
    function htmlInfo(item) {
        const isi = pakaiFurigana ? item.isi_furi : item.isi;
        const T = (s) => (pakaiFurigana ? String(s) : esc(s)).replace(/\n/g, "<br>");
        const blok = isi.blok.map((b) => {
            if (b.judul) return `<div class="info-judul">${T(b.judul)}</div>`;
            if (b.p) return `<p>${T(b.p)}</p>`;
            if (b.ttd) return `<div class="info-ttd">${T(b.ttd)}</div>`;
            if (b.catatan) return `<ul class="info-catatan">${b.catatan.map((c) => `<li>${T(c)}</li>`).join("")}</ul>`;
            if (b.daftar) return `<dl class="info-daftar">${b.daftar.map((r) => `<div><dt>${T(r[0])}</dt><dd>${T(r[1])}</dd></div>`).join("")}</dl>`;
            if (b.tabel) return `<div class="info-tabel-wrap"><table class="info-tabel">
                <thead><tr>${b.tabel.kolom.map((k) => `<th>${T(k)}</th>`).join("")}</tr></thead>
                <tbody>${b.tabel.baris.map((r) => `<tr>${r.map((c) => `<td${/^[0-9:〜~\s]+$/.test(c) ? ' class="waktu"' : ""}>${T(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
            return "";
        }).join("");
        const kepala = isi.kepala ? `<div class="info-email-kepala">${isi.kepala.map((r) =>
            `<div class="info-kepala-baris"><span class="info-label">${T(r[0])}</span><span>${T(r[1])}</span></div>`).join("")}</div>` : "";
        return `<div class="info-dok info-${item.format} ukuran-${ukuran}">${kepala}<div class="info-badan">${blok}</div></div>`;
    }

    function daftarHari() {
        return Object.keys(semua || {}).map(Number).sort((a, b) => a - b);
    }

    // kunci per hari: bacaan hari ke-N baru muncul setelah hari itu kebuka di tab Belajar
    const hariTerbuka = (h) => !window.N3Unlock || window.N3Unlock.terbuka(h);
    function daftarHariTerbuka() { return daftarHari().filter(hariTerbuka); }
    function hariTerkunci() { return daftarHari().filter((d) => !hariTerbuka(d)); }

    function pilihHari(d) {
        hariAktif = d;
        jawaban = {}; diperiksa = false;
        try { localStorage.setItem(kunciN3(KUNCI_TERAKHIR), String(d)); } catch (e) {}
        render();
    }

    function render() {
        const wrap = $("#isiDokkai");
        if (!wrap || !semua) return;
        if (mode === "info" && !info) { muatInfo().then(render); return; }
        const hari = itemAktif();
        const infoMode = mode === "info";
        if (!hari) { wrap.innerHTML = '<div class="dokkai-kosong">Materi untuk hari ini belum ada 🙈</div>'; return; }
        const hasil = bacaHasil();
        const hasilInfo = bacaHasilInfo();
        const hariList = daftarHariTerbuka();
        const terkunci = hariTerkunci();

        let html = `
        <div class="kartu dokkai-header">
            <h2>📖 読解 · Dokkai</h2>
            <div class="dokkai-mode" role="tablist" aria-label="Jenis bacaan">
                <button type="button" role="tab" data-mode="harian" aria-selected="${!infoMode}" class="${infoMode ? "" : "aktif"}">📖 Bacaan harian</button>
                <button type="button" role="tab" data-mode="info" aria-selected="${infoMode}" class="${infoMode ? "aktif" : ""}">✉️ Email &amp; info</button>
            </div>
            <p class="catatan">${infoMode
                ? "Latihan 情報検索 seperti di JLPT: email, poster, dan jadwal. Cari informasi yang ditanya, lalu jawab soalnya 👇"
                : "Bacaan + soal pemahaman per hari. Baca dulu tanpa lihat artinya, baru jawab soal di bawah 👇"}</p>
            <div id="dokkaiKunci"></div>
            <div class="dokkai-chips">
                ${infoMode ? info.map((x) => {
                    const selesai = hasilInfo[x.id];
                    return `<button class="dokkai-chip ${x.id === infoAktif ? "aktif" : ""} ${selesai ? "selesai" : ""}" data-info="${esc(x.id)}">
                        ${ikonInfo(x)} ${esc(LABEL[x.format] || "")}${selesai ? " ✓" : ""}<span class="dokkai-tema">${esc(x.judul)}</span></button>`;
                }).join("") : hariList.map((d) => {
                    const h = semua[d];
                    const selesai = hasil[d];
                    return `<button class="dokkai-chip ${d === hariAktif ? "aktif" : ""} ${selesai ? "selesai" : ""}" data-hari="${d}">
                        Hari ${d}${selesai ? " ✓" : ""}<span class="dokkai-tema">${esc(h.tema_jp)}</span></button>`;
                }).join("")}
            </div>
            <div class="dokkai-tombol-baris">
                <span class="saklar-baris">
                    <span class="saklar-label">ふりがな</span>
                    <button class="saklar ${pakaiFurigana ? "nyala" : ""}" id="btnFurigana"
                            role="switch" aria-checked="${pakaiFurigana ? "true" : "false"}" aria-label="Furigana (bacaan di atas kanji)">
                        <span class="saklar-ikon saklar-c" aria-hidden="true">✓</span>
                        <span class="saklar-ikon saklar-x" aria-hidden="true">✕</span>
                        <span class="saklar-knob" aria-hidden="true"></span>
                    </button>
                </span>
                <span class="saklar-baris">
                    <span class="saklar-label">Artinya</span>
                    <button class="saklar ${tampilArti ? "nyala" : ""}" id="btnArti"
                            role="switch" aria-checked="${tampilArti ? "true" : "false"}" aria-label="Tampilkan arti bacaan">
                        <span class="saklar-ikon saklar-c" aria-hidden="true">✓</span>
                        <span class="saklar-ikon saklar-x" aria-hidden="true">✕</span>
                        <span class="saklar-knob" aria-hidden="true"></span>
                    </button>
                </span>
                <span class="dokkai-ukuran">
                    <button data-ukuran="kecil" class="${ukuran === "kecil" ? "aktif" : ""}" title="huruf kecil">小</button>
                    <button data-ukuran="sedang" class="${ukuran === "sedang" ? "aktif" : ""}" title="huruf sedang">中</button>
                    <button data-ukuran="besar" class="${ukuran === "besar" ? "aktif" : ""}" title="huruf besar">大</button>
                </span>
            </div>
        </div>

        <div class="kartu dokkai-bacaan">
            <div class="dokkai-judul">${pakaiFurigana ? hari.judul_furi || esc(hari.judul) : esc(hari.judul)}</div>
            ${infoMode
                ? `<div class="catatan">${ikonInfo(hari)} ${esc(hari.tema_id)}</div>${htmlInfo(hari)}`
                : `<div class="catatan">Hari ${hari.day} · ${esc(hari.tema_jp)}（${esc(hari.tema_id)}）</div>
            <div class="dokkai-teks ukuran-${ukuran}">${(pakaiFurigana && hari.furi ? hari.furi : esc(hari.teks)).replace(/\n\n/g, "</p><p>").replace(/^/, "<p>") + "</p>"}</div>`}
            ${hari.kotoba && hari.kotoba.length ? `<div class="dokkai-kotoba">
                <div class="label-kecil">KATA PENTING</div>
                ${hari.kotoba.map((k) => `<span class="dokkai-kata"><b>${esc(k.kata)}</b> ${esc(k.arti)}</span>`).join("")}
            </div>` : ""}
            ${tampilArti ? `<div class="dokkai-arti"><b>Inti bacaan:</b> ${esc(hari.terjemahan)}</div>` : ""}
            <div class="dokkai-tandai" id="dokkaiTandai"></div>
        </div>

        <div class="kartu dokkai-soal">
            <h3>📝 Soal pemahaman</h3>
            ${hari.soal.map((s, i) => `
                <div class="dokkai-soal-item" id="soal-${i}">
                    <div class="dokkai-pertanyaan"><b>${i + 1}.</b> ${pakaiFurigana ? s.t_furi || esc(s.t) : esc(s.t)}</div>
                    <div class="dokkai-pilihan">
                        ${s.pilihan.map((p, j) => `
                            <button class="dokkai-opsi ${jawaban[i] === j ? "dipilih" : ""}" data-soal="${i}" data-opsi="${j}">
                                <span class="huruf">${"abcd"[j]}</span> ${esc(p)}
                            </button>`).join("")}
                    </div>
                    <div class="dokkai-bahas" id="bahas-${i}" style="display:none"></div>
                </div>`).join("")}
            <div class="dokkai-aksi">
                <button class="tombol-utama" id="btnPeriksa">Periksa jawaban ➔</button>
                <button class="tombol-batal" id="btnUlangi">Ulangi soal ini</button>
            </div>
            <div id="dokkai-skor"></div>
        </div>`;

        wrap.innerHTML = html;
        isiTandai();
        const kotakKunci = $("#dokkaiKunci");
        if (kotakKunci && window.N3Unlock && !infoMode) {
            const note = window.N3Unlock.catatan(terkunci.length ? terkunci[0] : 0, terkunci.length, () => {
                if (!hariList.length) {
                    const baru = daftarHariTerbuka();
                    if (baru.length) hariAktif = baru[baru.length - 1];
                } else if (!daftarHariTerbuka().includes(hariAktif)) {
                    hariAktif = daftarHariTerbuka()[0];
                }
                render();
            });
            if (note) kotakKunci.appendChild(note);
        }
        pasangAksi();
    }

    /* tanda "sudah dibaca" manual: untuk bacaan yang dibaca tanpa menjawab soal.
       Kalau soal sudah diperiksa, yang tampil skornya (tanda otomatis, tidak perlu dibatalkan). */
    function kunciAktif() { return mode === "info" ? (itemAktif() || {}).id : hariAktif; }
    function isiTandai() {
        const kotak = $("#dokkaiTandai");
        const k = kunciAktif();
        if (!kotak || k == null) return;
        const h = (mode === "info" ? bacaHasilInfo() : bacaHasil())[k];
        if (h && h.benar != null) {
            kotak.innerHTML = `<span class="dokkai-tandai-skor">✓ Sudah dikerjakan · skor terbaik ${h.benar}/${h.total}</span>`;
        } else {
            kotak.innerHTML = `<button type="button" class="dokkai-tandai-btn${h ? " aktif" : ""}" id="btnTandai">${h ? "✓ Sudah dibaca (ketuk untuk batal)" : "☐ Tandai sudah dibaca"}</button>`;
            $("#btnTandai").addEventListener("click", ubahTandai);
        }
    }
    function ubahTandai() {
        const k = kunciAktif(), infoMode = mode === "info";
        const akun = infoMode ? akunInfo : akunHarian;
        if (k == null || !akun) return;
        const sudah = !!(infoMode ? bacaHasilInfo() : bacaHasil())[k];
        if (sudah) akun.hapus(k); else akun.catat(k, { benar: null, total: null });
        isiTandai();
        const chip = document.querySelector(infoMode ? `#isiDokkai .dokkai-chip[data-info="${k}"]` : `#isiDokkai .dokkai-chip[data-hari="${k}"]`);
        if (chip) {
            chip.classList.toggle("selesai", !sudah);
            chip.innerHTML = sudah ? chip.innerHTML.replace(" ✓<span", "<span") : chip.innerHTML.replace("<span", " ✓<span");
        }
        if (typeof window.renderTugasHari === "function") window.renderTugasHari();
    }

    function pasangAksi() {
        document.querySelectorAll("#isiDokkai .dokkai-chip").forEach((b) =>
            b.addEventListener("click", () => {
                if (b.dataset.info) { infoAktif = b.dataset.info; jawaban = {}; diperiksa = false; render(); }
                else pilihHari(Number(b.dataset.hari));
            }));
        document.querySelectorAll("#isiDokkai .dokkai-mode button").forEach((b) =>
            b.addEventListener("click", () => {
                if (b.dataset.mode === mode) return;
                mode = b.dataset.mode; jawaban = {}; diperiksa = false;
                try { localStorage.setItem("n3_dokkai_mode", mode); } catch (e) {}
                render();
            }));

        const bf = $("#btnFurigana");
        if (bf) bf.addEventListener("click", () => { pakaiFurigana = !pakaiFurigana; render(); });
        const ba = $("#btnArti");
        if (ba) ba.addEventListener("click", () => { tampilArti = !tampilArti; render(); });
        document.querySelectorAll("#isiDokkai .dokkai-ukuran button").forEach((b) =>
            b.addEventListener("click", () => {
                ukuran = b.dataset.ukuran;
                try { localStorage.setItem("n3_dokkai_ukuran", ukuran); } catch (e) {}
                render();
            }));

        document.querySelectorAll("#isiDokkai .dokkai-opsi").forEach((b) =>
            b.addEventListener("click", () => {
                if (diperiksa) return;
                jawaban[Number(b.dataset.soal)] = Number(b.dataset.opsi);
                render();
            }));

        const bp = $("#btnPeriksa");
        if (bp) bp.addEventListener("click", periksa);
        const bu = $("#btnUlangi");
        if (bu) bu.addEventListener("click", () => { jawaban = {}; diperiksa = false; render(); });
    }

    function periksa() {
        const hari = itemAktif();
        if (!hari) return;
        if (Object.keys(jawaban).length < hari.soal.length) {
            alert(`Masih ada soal yang belum dijawab (${Object.keys(jawaban).length}/${hari.soal.length}) 💪`);
            return;
        }
        diperiksa = true;
        let benar = 0;
        hari.soal.forEach((s, i) => {
            const box = document.getElementById("bahas-" + i);
            const opsi = document.querySelectorAll(`#isiDokkai .dokkai-opsi[data-soal="${i}"]`);
            const tepat = jawaban[i] === s.jawab;
            if (tepat) benar++;
            opsi.forEach((b, j) => {
                b.classList.remove("dipilih");
                if (j === s.jawab && !tepat) b.classList.add("jawaban-benar");
                if (j === jawaban[i] && !tepat) b.classList.add("jawaban-salah");
                if (j === s.jawab && tepat) b.classList.add("jawaban-benar");
            });
            if (box) {
                box.style.display = "block";
                box.className = "dokkai-bahas " + (tepat ? "ok" : "salah");
                box.innerHTML = `${tepat ? "✅ Benar!" : "❌ Kurang tepat — jawabannya <b>" + "abcd"[s.jawab] + "</b>. "} ${esc(s.bahas || "")}`;
            }
        });

        const total = hari.soal.length;
        const infoMode = mode === "info";
        const kunci = infoMode ? hari.id : hariAktif;
        const hasil = infoMode ? bacaHasilInfo() : bacaHasil();
        const lama = hasil[kunci];
        if (!lama || lama.benar == null || benar > lama.benar) {
            hasil[kunci] = { benar, total, tgl: new Date().toISOString().slice(0, 10) };
            (infoMode ? simpanHasilInfo : simpanHasil)(hasil);
            const akun = infoMode ? akunInfo : akunHarian;
            if (akun) akun.catat(kunci, hasil[kunci]);
        }

        const skor = $("#dokkai-skor");
        if (skor) {
            const persen = Math.round((benar / total) * 100);
            skor.innerHTML = `<div class="dokkai-skor">
                <b>${benar}/${total} (${persen}%)</b>
                ${benar === total ? "🎉 Sempurna! Bacaan ini sudah kamu kuasai." : benar * 2 >= total ? "Bagus! Baca ulang bagian yang salah ya." : "Belum apa-apa — baca pelan-pelan lagi, lalu coba ulang 🙂"}
                <div class="catatan">Skor terbaikmu untuk ${infoMode ? esc(hari.judul) : "Hari " + hariAktif} disimpan di akunmu.</div>
            </div>`;
        }
        const chip = document.querySelector(infoMode ? `#isiDokkai .dokkai-chip[data-info="${hari.id}"]`
            : `#isiDokkai .dokkai-chip[data-hari="${hariAktif}"]`);
        if (chip && !chip.classList.contains("selesai")) { chip.classList.add("selesai"); chip.innerHTML = chip.innerHTML.replace("<span", " ✓<span"); }
        isiTandai();
        // kartu tugas harian di bawah kalender ikut diperbarui
        if (typeof window.renderTugasHari === "function") { window.renderTugasHari(); }
    }

    function muat() {
        sudahMuat = true;
        fetch((function () {                       /* berkas bacaan mengikuti tingkat halaman */
        const lv = String(window.N3_LEVEL || "").toUpperCase()
            || String(localStorage.getItem("n3_level") || "").toUpperCase() || "N3";
        return lv === "N5" ? "../aset/dokkai-n5.json?v=3"
             : lv === "N4" ? "../aset/dokkai-n4.json?v=3"
             : "../aset/dokkai.json?v=14";
    })())
            .then((r) => (r.ok ? r.json() : {}))
            .then((json) => {
                semua = json && Object.keys(json).length ? json : {};
                if (!Object.keys(semua).length) {
                    $("#isiDokkai").innerHTML = '<div class="dokkai-kosong">Materi dokkai belum tersedia 😢<br>Pastikan ../aset/dokkai.json sudah di-upload.</div>';
                    return;
                }
                const terakhir = Number(localStorage.getItem(kunciN3(KUNCI_TERAKHIR)) || 0);
                const daftar = daftarHariTerbuka();
                // default = hari terakhir yang sudah kebuka (hari yang sedang dipelajari sekarang)
                hariAktif = daftar.indexOf(terakhir) !== -1 ? terakhir : daftar[daftar.length - 1];
                render();
                // data dokkai baru siap → hitungan "ada N hari dokkainya belum selesai" di kartu tugas ikut segar
                if (typeof window.segarkanTugasHari === "function") window.segarkanTugasHari();
            })
            .catch((e) => {
                console.warn("[dokkai] gagal muat:", e);
                const w = $("#isiDokkai");
                if (w) w.innerHTML = '<div class="dokkai-kosong">Gagal memuat ../aset/dokkai.json 😢</div>';
            });
    }

    window.initDokkaiUI = function () {
        if (!sudahMuat) { muat(); return; }
        if (semua) render();
    };

    // daftar hari yang bacaan dokkainya sudah tersedia & sudah kebuka (untuk hitungan kartu tugas)
    window.hariDokkaiAda = function () {
        try {
            if (!sudahMuat) { muat(); return []; }   // hitungan menyusul begitu datanya siap
            return daftarHariTerbuka();
        } catch (e) { return []; }
    };
})();
