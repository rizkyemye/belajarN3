/* ../aset/nav-statis.js — menu untuk halaman fitur.
   Sengaja memakai class yang SAMA dengan halaman utama (tab-navigation, nav-bawah, rail-alat,
   aksi-grid, fab-aksi), jadi tampilannya ikut ../aset/tema-baru.css. Tidak ada gaya menu sendiri. */
(function () {
    if (window.__navStatis) return;
    window.__navStatis = true;

    /* Gaya Hangat saja yang berlaku di halaman fitur (dipilih lewat panel 🎨 di beranda); dimuat terakhir. */
    try {
        if (localStorage.getItem("n3_gaya") === "hangat" && !document.querySelector("link[data-gaya]")) {
            const g = document.createElement("link");
            g.rel = "stylesheet"; g.setAttribute("data-gaya", "hangat"); g.href = "../aset/gaya-hangat.css?v=1";
            document.head.appendChild(g);
        }
    } catch (e) {}

    const TAB = [["calendar", "暦", "Kalender"], ["study", "学", "Belajar"], ["bunpou", "文", "Bunpou"],
                 ["kanji", "漢", "Kanji"], ["dokkai", "読", "Dokkai"], ["doushi", "動", "Kata Kerja"]];
    const ALAT = [["quiz", "📝", "Buka Quiz"], ["tulis", "✍️", "Tulis Kanji"], ["bushu", "🧩", "Bushu"],
                  ["dashboard", "📊", "Dashboard"], ["review", "🔁", "Review"], ["bicara", "🗣", "Bicara"]];

    function tingkat() {
        try {
            const t = (localStorage.getItem("n3_level") || localStorage.getItem("jlpt_level") || "N3").toUpperCase();
            return ["N3", "N4", "N5"].indexOf(t) >= 0 ? t : "N3";
        } catch (e) { return "N3"; }
    }

    function pasang() {
        if (document.body.classList.contains("gerbang")) return;   // halaman masuk/daftar: tanpa menu
        const wadah = document.querySelector(".app-container, .wrap");
        if (!wadah || document.querySelector(".rail-alat")) return;
        const lv = tingkat(), utama = "../" + lv.toLowerCase() + "/";
        const halaman = location.pathname.split("/").pop().replace(/\.html$/, "");

        const tabs = document.createElement("nav");
        tabs.className = "tab-navigation";
        tabs.setAttribute("aria-label", "Menu utama");
        tabs.innerHTML = TAB.map(function (t) {
            return '<a class="tab-btn" href="' + utama + '#' + t[0] + '"><span class="tab-ikon" aria-hidden="true">' + t[1] + "</span>" + t[2] + "</a>";
        }).join("");
        const kepala = wadah.querySelector(".header-container");
        wadah.insertBefore(tabs, kepala ? kepala.nextSibling : wadah.firstChild);

        const bawah = document.createElement("nav");
        bawah.className = "nav-bawah";
        bawah.setAttribute("aria-label", "Menu utama");
        bawah.innerHTML = TAB.map(function (t, i) {
            return '<a class="nb-item" style="--i:' + i + '" href="' + utama + '#' + t[0] + '"><span class="nb-kanji">' + t[1] +
                   '</span><span class="nb-teks">' + t[2] + "</span></a>";
        }).join("");
        document.body.appendChild(bawah);

        const grid = document.createElement("div");
        grid.className = "aksi-grid";
        grid.innerHTML = ALAT.map(function (a) {
            const ini = halaman === a[0] || (a[0] === "quiz" && halaman === "quiz-bunpou");
            return '<a class="tombol-aksi' + (ini ? " utama" : "") + '"' + (ini ? ' aria-current="page"' : "") +
                   ' href="../fitur/' + a[0] + ".html" + (a[0] === "tulis" ? "?mode=kanji&level=" + lv : "") +
                   '"><span class="ta-ikon" aria-hidden="true">' + a[1] + '</span><span class="ta-teks">' + a[2] + "</span></a>";
        }).join("") + '<button type="button" class="tombol-aksi"><span class="ta-ikon" aria-hidden="true">🚪</span><span class="ta-teks">Keluar</span></button>';
        grid.querySelector("button").addEventListener("click", async function () {
            if (window.N3Keluar) await window.N3Keluar();
            location.href = "../fitur/login.html";
        });

        const rail = document.createElement("aside");
        rail.className = "rail-alat";
        rail.setAttribute("aria-label", "Alat lain");
        rail.innerHTML = '<span class="rail-logo"><img src="../aset/logo.svg" alt="BelajarN3" width="46" height="46">' +
            '<span class="logo-lv" aria-hidden="true">' + lv + '</span></span><span class="rail-garis" aria-hidden="true"></span>';

        const fab = document.createElement("button");
        fab.type = "button";
        fab.className = "fab-aksi";
        fab.setAttribute("aria-label", "Menu lain");
        fab.setAttribute("popovertarget", "menuAksi");
        fab.innerHTML = '<span class="fab-tanda" aria-hidden="true">⋯</span><span class="fab-silang" aria-hidden="true">✕</span>';
        grid.addEventListener("toggle", function (e) { fab.classList.toggle("terbuka", e.newState === "open"); });

        const lebar = matchMedia("(min-width: 701px)");
        function atur() {
            if (lebar.matches) {
                fab.remove();
                grid.removeAttribute("popover"); grid.removeAttribute("id");
                grid.classList.add("aksi-di-rail");
                rail.appendChild(grid);
                document.body.appendChild(rail);
                document.body.classList.add("ada-rail");
            } else {
                rail.remove();
                document.body.classList.remove("ada-rail");
                grid.classList.remove("aksi-di-rail");
                grid.id = "menuAksi"; grid.setAttribute("popover", "auto");
                document.body.appendChild(grid);
                document.body.appendChild(fab);
            }
        }
        lebar.addEventListener("change", atur);
        atur();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pasang);
    else pasang();
})();
