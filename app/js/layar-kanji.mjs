// Tab Belajar > Kanji: daftar kanji per hari, rincian satu kanji (goresan beranimasi, bacaan, contoh kata), dan tombol latihan tulis.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** `hari` = [{hari, huruf}]; `ada(k)` = kanji punya data goresan. */
export function renderKanji(el, { level, hari, buka, tulisHari, kuisHari, kuisCampur, selesai = new Set(), ada = () => true }) {
  const kosong = !hari.length;
  el.innerHTML = `<div class="kepala"><a class="kembali" href="#belajar">‹ Pembelajaran</a><h1>Kanji ${esc(level)}</h1>
    <div class="redup">${kosong ? 'Belum ada daftar kanji untuk tingkat ini.' : 'Ketuk kanji untuk melihat urutan goresan, bacaan, dan contoh kata.'}</div></div>
    ${kosong ? '' : `<div class="kartu kj-kuis"><div class="baris"><div><b>Kuis bacaan on・kun</b><div class="redup">Tebak onyomi dan kunyomi. Terpisah dari kuis harian.</div></div>
      <button class="tombol" type="button" id="kj-kuis-campur">Mulai</button></div></div>`}
    <div class="daftar">${hari.map((h) => `<div class="kartu kj-hari"><div class="baris"><b>Hari ${h.hari}${selesai.has(h.hari) ? ' <span class="kj-tanda" title="Semua kanji hari ini sudah ditulis">✓ Sudah ditulis</span>' : ''}</b>
      <span><button class="tombol abu kj-kuis-hari" type="button" data-hari="${h.hari}">Kuis</button> <button class="tombol abu kj-tulis" type="button" data-hari="${h.hari}" ${h.huruf.some(ada) ? '' : 'disabled'}>✎ Tulis</button></span></div>
      <div class="kj-grid">${h.huruf.map((k) => `<button type="button" class="kj" data-k="${esc(k)}" aria-label="Kanji ${esc(k)}">${esc(k)}</button>`).join('')}</div></div>`).join('')}</div>`;
  el.querySelectorAll('.kj').forEach((b) => b.addEventListener('click', () => buka(b.dataset.k)));
  const kc = el.querySelector('#kj-kuis-campur'); if (kc) kc.addEventListener('click', () => kuisCampur());
  el.querySelectorAll('.kj-kuis-hari').forEach((b) => b.addEventListener('click', () => kuisHari(Number(b.dataset.hari))));
  el.querySelectorAll('.kj-tulis').forEach((b) => b.addEventListener('click', () => tulisHari(Number(b.dataset.hari))));
}

/** Lembar rincian satu kanji. `info` dari rincianKanji, `s` = jalur goresan (boleh kosong). `tulis()` membuka latihan tulis. */
export function bukaRincian(root, { info, s = [], suara, gerak, tulis }) {
  const el = document.createElement('div');
  el.className = 'alur';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Kanji ' + info.k);
  const kata = info.kata.map((x) => `<li><b>${esc(x.w)}</b><small>${esc(x.a)}</small></li>`).join('');
  el.innerHTML = `<div class="alur-atas"><button class="tutup" type="button" aria-label="Tutup">×</button><div style="flex:1"></div></div>
    <div class="alur-badan"><div class="kj-besar">
      ${s.length ? `<div class="papan"><svg class="panduan" viewBox="0 0 109 109" aria-hidden="true">${s.map((d) => `<path d="${d}"/>`).join('')}</svg><svg class="nomor" viewBox="0 0 109 109" aria-hidden="true"></svg></div>`
        : `<div class="kj-huruf">${esc(info.k)}</div>`}</div>
      <div class="kartu"><div class="baris"><span class="redup">On</span><b>${esc(info.on || '-')}</b></div>
        <div class="baris"><span class="redup">Kun</span><b>${esc(info.kun || '-')}</b></div>
        <div class="baris"><span class="redup">Arti</span><b>${esc(info.arti || '-')}</b></div>
        ${info.tiang ? `<div class="baris"><span class="redup">Goresan</span><b>${info.tiang}</b></div>` : ''}</div>
      ${kata ? `<ul class="kj-kata">${kata}</ul>` : ''}</div>
    <div class="aksi2">${s.length ? '<button class="tombol abu" id="kj-ulang" type="button">↻ Putar goresan</button><button class="tombol" id="kj-tulis" type="button">✎ Latihan tulis</button>' : ''}</div>`;
  root.appendChild(el);
  const tutup = () => { suara.bunyi('klik'); el.remove(); };
  el.querySelector('.tutup').addEventListener('click', tutup);
  if (!s.length) return;
  const ps = el.querySelectorAll('.panduan path'), ns = el.querySelector('.nomor');
  ps.forEach((p, i) => {
    const t = p.getPointAtLength(0);
    ns.insertAdjacentHTML('beforeend', `<circle cx="${t.x}" cy="${t.y}" r="4.2"/><text x="${t.x}" y="${t.y + 1.6}" text-anchor="middle">${i + 1}</text>`);
  });
  const putar = () => {
    if (!gerak) return;
    ps.forEach((p, i) => {
      const n = p.getTotalLength();
      p.style.transition = 'none'; p.style.strokeDasharray = n; p.style.strokeDashoffset = n;
      p.getBoundingClientRect();
      p.style.transition = 'stroke-dashoffset .5s ease';
      setTimeout(() => { p.style.strokeDashoffset = 0; }, 350 * (i + 1));
    });
  };
  putar();
  el.querySelector('#kj-ulang').addEventListener('click', () => { suara.bunyi('klik'); putar(); });
  el.querySelector('#kj-tulis').addEventListener('click', () => { el.remove(); tulis(); });
}
