// Tab Belajar > Bicara: ucapkan kalimat contoh lewat mic (atau nilai sendiri). Kata yang gagal masuk daftar "kata salah".
import { ungkap } from './ungkap.mjs';
import { nilaiBicara, kartuHari, kartuSalah } from './bicara-app.mjs';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TUTUP = Symbol('tutup');

/** `kartu` = hasil siapkanKartu; `hariBuka` = hari yang sudah terbuka; `salahDaftar()` = kata salah; `catat(kata, benar)`; `B` = {terbaik, entriCocok, dengar}. */
export function renderBicara(el, { kartu, hariBuka, salahDaftar, mulai }) {
  const hari = [...new Set(kartu.map((k) => k.day))].filter((h) => h >= 1 && h <= hariBuka).sort((a, b) => b - a);
  const nSalah = kartuSalah(kartu, salahDaftar()).length;
  el.innerHTML = `<div class="kepala"><a class="kembali" href="#belajar">‹ Pembelajaran</a><h1>Bicara</h1>
    <div class="redup">Terjemahan Indonesia muncul, kamu ucapkan kalimat Jepangnya lewat mic.</div></div><div class="daftar">
    <div class="kartu"><div class="redup">Latihan per hari</div><div class="baris" style="justify-content:flex-start;gap:8px">
      <select id="bc-hari" aria-label="Pilih hari" ${hari.length ? '' : 'disabled'}>${hari.map((h) => `<option value="${h}">Hari ${h} (${kartuHari(kartu, h).length} kalimat)</option>`).join('')}</select>
      <button class="tombol" id="bc-mulai-hari" type="button" style="height:44px" ${hari.length ? '' : 'disabled'}>Mulai</button></div>
      ${hari.length ? '' : '<div class="redup">Selesaikan sesi Hari 1 dulu.</div>'}</div>
    <button class="tautan" id="bc-salah" type="button" ${nSalah ? '' : 'disabled'}>Kata yang sering salah<small>${nSalah ? nSalah + ' kata punya kalimat untuk diucapkan' : 'Belum ada yang perlu diulang. Bagus!'}</small></button></div>`;
  el.querySelector('#bc-mulai-hari').addEventListener('click', () => {
    const h = Number(el.querySelector('#bc-hari').value);
    mulai(`Bicara hari ${h}`, kartuHari(kartu, h));
  });
  el.querySelector('#bc-salah').addEventListener('click', () => mulai('Kata yang sering salah', kartuSalah(kartu, salahDaftar())));
}

/** Sesi latihan: daftar kartu satu per satu. Mengembalikan {lolos, belum}. */
export async function mulaiBicara(root, { judul, daftar, suara, B, catat }) {
  const el = document.createElement('div');
  el.className = 'alur';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', judul);
  el.innerHTML = `<div class="alur-atas"><button class="tutup" id="alur-tutup" type="button" aria-label="Tutup">×</button>
    <div class="bar"><i id="alur-bar" style="width:0%"></i></div></div><div class="alur-badan" id="alur-badan"></div>`;
  root.appendChild(el);
  ungkap(el, { warna: '#1cb0f6' });
  const badan = el.querySelector('#alur-badan'), bar = el.querySelector('#alur-bar');
  let rekam = null, tutup; const tutupP = new Promise((r) => { tutup = r; });
  el.querySelector('#alur-tutup').addEventListener('click', () => { suara.bunyi('klik'); if (rekam) rekam.batal(); tutup(); });
  const tahan = (p) => Promise.race([p, tutupP.then(() => { throw TUTUP; })]);
  const pilih = (peta) => tahan(new Promise((res) => {
    for (const [id, nilai] of Object.entries(peta)) badan.querySelector('#' + id).addEventListener('click', () => res(nilai), { once: true });
  }));
  const ucap = (teks) => {
    if (!('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(teks); u.lang = 'ja-JP'; u.rate = 0.9;
      const v = speechSynthesis.getVoices().find((s) => /^ja/i.test(s.lang)); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* abaikan */ }
  };
  const kepala = (x, i, coba) => `<div class="redup">${i + 1} / ${daftar.length}${coba === 2 ? ' · percobaan 2' : ''}</div>
    <div class="bc-id">${esc(x.id)}</div><div class="bc-kata">Pakai kata: <b>${esc(x.kata)}</b>${x.yomi && x.yomi !== x.kata ? ' ' + esc(x.yomi) : ''}</div>`;
  const benarJp = (x) => `<div class="bc-benar"><span class="redup">kalimat benar</span>${x.furiHtml || esc(x.jp)}<br><button class="tombol abu bc-suara" id="bc-ucap" type="button">🔊 Putar suara</button></div>`;
  let lolos = 0, belum = 0;

  /** Penilaian sendiri; mengembalikan true/false (ingat). */
  async function manual(x, i, coba, pesan) {
    badan.innerHTML = kepala(x, i, coba) + benarJp(x) + `<p class="redup">${esc(pesan)}</p>
      <div class="aksi2"><button class="tombol abu" id="bc-belum" type="button">🔁 Belum ingat</button><button class="tombol" id="bc-sudah" type="button">✅ Sudah ingat</button></div>`;
    badan.querySelector('#bc-ucap').addEventListener('click', () => ucap(x.jp));
    return pilih({ 'bc-belum': false, 'bc-sudah': true });
  }

  try {
    for (let i = 0; i < daftar.length; i++) {
      bar.style.width = Math.round((i / daftar.length) * 100) + '%';
      const x = daftar[i];
      let coba = 1, nilai = null;
      while (!nilai) {
        badan.innerHTML = kepala(x, i, coba) + `<button class="tombol" id="bc-mic" type="button">Ketuk mic, lalu ngomong</button>
          <p class="redup" id="bc-info">Suara dikirim ke layanan pengenal suara peramban (Google di Chrome).</p>
          <button class="tombol abu" id="bc-manual" type="button">Tidak bisa ngomong? Nilai sendiri</button>`;
        const aksi = await pilih({ 'bc-mic': 'mic', 'bc-manual': 'manual' });
        if (aksi === 'manual') { const ok = await manual(x, i, coba, 'Nilai sendiri aja ya: seberapa ingat kamu ngomong kalimat ini?'); nilai = { benar: ok }; break; }
        rekam = B.dengar();
        const m = badan.querySelector('#bc-mic');
        m.textContent = '✅ Kirim voice';
        badan.querySelector('#bc-info').textContent = 'Mendengarkan… diam sebentar tidak apa-apa. Tekan Kirim voice kalau sudah selesai.';
        m.addEventListener('click', () => { m.disabled = true; m.textContent = 'Memproses…'; rekam.kirim(); }, { once: true });
        const pindah = new Promise((res) => badan.querySelector('#bc-manual').addEventListener('click', () => res({ manual: true }), { once: true }));
        const h = await tahan(Promise.race([rekam, pindah]));
        if (h && h.manual) rekam.batal();
        rekam = null;
        if (h && h.manual) { const ok = await manual(x, i, coba, 'Nilai sendiri aja ya: seberapa ingat kamu ngomong kalimat ini?'); nilai = { benar: ok }; break; }
        if (!h || h.tidakDukung || h.ditolak || h.gagal) {
          const ok = await manual(x, i, coba, 'Mic tidak bisa dipakai di sini, nilai sendiri aja ya.'); nilai = { benar: ok }; break;
        }
        if (!h.teks) {
          badan.innerHTML = kepala(x, i, coba) + '<div class="bc-status">Tidak kedengaran, coba lagi</div><div class="aksi2"><button class="tombol" id="bc-lagi" type="button">Coba lagi</button></div>';
          await pilih({ 'bc-lagi': 1 }); continue;
        }
        const r = B.terbaik([h.teks].concat(h.alternatif || []), B.entriCocok(x));
        const n = nilaiBicara(coba, !!r.lolos);
        suara.bunyi(r.lolos ? 'benar' : 'salah');
        badan.innerHTML = kepala(x, i, coba) + `<div class="bc-status ${r.lolos ? 'ok' : ''}" role="status">${r.lolos ? 'Mantap' : coba === 1 ? 'Hampir, coba sekali lagi' : 'Belum pas'}</div>
          <div class="bc-benar"><span class="redup">terdengar</span>${esc(r.ucapan)}</div>${benarJp(x)}
          <div class="aksi2">${r.lolos ? '' : '<button class="tombol abu" id="bc-sebenarnya" type="button">Sebenarnya sudah benar</button>'}<button class="tombol" id="bc-lanjut" type="button">${n ? 'Lanjut' : 'Coba lagi'}</button></div>`;
        badan.querySelector('#bc-ucap').addEventListener('click', () => ucap(x.jp));
        const p = await pilih(r.lolos ? { 'bc-lanjut': 'lanjut' } : { 'bc-lanjut': 'lanjut', 'bc-sebenarnya': 'benar' });
        if (p === 'benar') nilai = { benar: true };
        else if (n) nilai = n; else coba = 2;
      }
      catat(x.kata, nilai.benar);
      if (nilai.benar) lolos++; else belum++;
    }
    bar.style.width = '100%';
    badan.innerHTML = `<div class="hasil"><h1>Selesai!</h1><p class="redup"><b>${lolos}</b> kalimat lolos, <b>${belum}</b> belum.</p></div>
      <div class="aksi2"><button class="tombol" id="bc-beres" type="button">Kembali</button></div>`;
    suara.bunyi('langkah');
    await pilih({ 'bc-beres': 1 });
  } catch (e) { if (e !== TUTUP) throw e; } finally { if (rekam) rekam.batal(); el.remove(); }
  return { lolos, belum };
}
