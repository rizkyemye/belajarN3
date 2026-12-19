/* Penghitung kunjungan yang menjaga privasi (GoatCounter: tanpa cookie, tanpa data pribadi).
   Aktif hanya bila KODE diisi. Daftar gratis di goatcounter.com, pilih kode situs (mis. "belajarn3"), tulis di bawah.
   Menghormati pengaturan Do Not Track. */
(function () {
  var KODE = "rizkyemye";
  if (!KODE || navigator.doNotTrack === "1") return;
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.setAttribute("data-goatcounter", "https://" + KODE + ".goatcounter.com/count");
  document.head.appendChild(s);
})();
