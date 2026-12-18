/* pwa.js — daftarkan service worker supaya situs bisa dipasang & tetap terbuka saat sinyal jelek. */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var skrip = document.currentScript;
  window.addEventListener('load', function () {
    try {
      var sw = new URL('../sw.js', skrip.src).href;
      navigator.serviceWorker.register(sw).catch(function () {});
    } catch (e) {}
  });
})();
