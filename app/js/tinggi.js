// iPhone, aplikasi terpasang di Layar Utama: iOS kadang melaporkan tinggi halaman kurang setinggi bilah jam (mis. 793 dari 852),
// padahal layarnya terpakai penuh, sehingga ada pita kosong di bawah menu. innerHeight dan dvh bisa salah sendiri-sendiri, jadi di iPhone
// terpasang yang tegak --layar selalu diisi tinggi layar sebenarnya. Halaman yang kegeser setinggi bilah jam dikembalikan ke atas.
// Skrip biasa (bukan modul) dan dipanggil di <head> supaya sudah benar sejak layar pembuka.
(function () {
  function tinggiLayar(w) {
    var s = w.screen, tegak = w.innerHeight > w.innerWidth;
    if (!(w.navigator && w.navigator.standalone === true) || !s || !tegak) return 0;
    var lebar = Math.min(s.width, s.height), tinggi = Math.max(s.width, s.height), kurang = tinggi - w.innerHeight;
    return w.innerWidth === lebar && kurang >= 0 && kurang <= 70 ? tinggi : 0;      // jendela iPad yang mengecil tidak ikut
  }
  if (typeof module !== 'undefined') { module.exports = tinggiLayar; return; }
  function mengetik() { var a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|button)$/.test(a.type); }
  function pasang() {
    if (mengetik()) return;                          // papan ketik mengecilkan halaman sementara
    var t = tinggiLayar(window), g = document.documentElement.style;
    if (t) g.setProperty('--layar', t + 'px'); else g.removeProperty('--layar');
  }
  // Isi app bergulir di dalam kotaknya sendiri; dokumennya sendiri tidak pernah perlu bergeser, kecuali saat mengetik.
  function luruskan() { if (!mengetik() && (window.scrollY || window.scrollX)) window.scrollTo(0, 0); }
  function semua() { pasang(); luruskan(); }
  function nanti() { setTimeout(semua, 60); setTimeout(semua, 350); }      // iOS baru selesai menggeser setelah papan ketik turun
  var tunda = 0;
  pasang();
  window.addEventListener('scroll', function () { clearTimeout(tunda); tunda = setTimeout(luruskan, 120); }, { passive: true });
  window.addEventListener('resize', semua);
  window.addEventListener('load', nanti);
  window.addEventListener('pageshow', nanti);
  window.addEventListener('orientationchange', nanti);
  document.addEventListener('focusout', nanti);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) nanti(); });
})();
