// iPhone, aplikasi terpasang di Layar Utama: iOS kadang melaporkan tinggi halaman kurang setinggi bilah jam (mis. 793 dari 852),
// padahal layarnya terpakai penuh, sehingga ada pita kosong di bawah menu. Di keadaan itu saja, --layar diisi tinggi layar sebenarnya.
// Skrip biasa (bukan modul) dan dipanggil di <head> supaya sudah benar sejak layar pembuka.
(function () {
  function tinggiLayar(w) {
    var s = w.screen, tegak = w.innerHeight > w.innerWidth;
    if (!(w.navigator && w.navigator.standalone === true) || !s || !tegak) return 0;
    var lebar = Math.min(s.width, s.height), tinggi = Math.max(s.width, s.height), kurang = tinggi - w.innerHeight;
    return w.innerWidth === lebar && kurang > 0 && kurang <= 70 ? tinggi : 0;      // jendela iPad yang mengecil tidak ikut
  }
  if (typeof module !== 'undefined') { module.exports = tinggiLayar; return; }
  function pasang() {
    var t = tinggiLayar(window), g = document.documentElement.style;
    if (t) g.setProperty('--layar', t + 'px'); else g.removeProperty('--layar');
  }
  pasang();
  window.addEventListener('resize', pasang);
  window.addEventListener('pageshow', pasang);
})();
