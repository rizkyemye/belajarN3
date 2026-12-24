// Simulasi hari ujian: layar penuh. Jawaban tidak dikoreksi di tengah jalan; waktu per bagian berjalan mundur.
import { ungkap, ungkapBerikutnya } from './ungkap.mjs';
import { ucapSoal, hentikanSuara } from './suara-mp3.mjs';
import { htmlNaskah } from './furigana.mjs';
import { buatLaporan, pasangLapor } from './lapor.mjs';
import { jelaskanSalah } from './bunpou-soal.mjs';
import { nilaiUjian, sisaDetik, NAMA_BAGIAN } from './ujian.mjs';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TUTUP = Symbol('tutup');
const menit = (d) => `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`;

/** `ujian` dari susunUjian. `salahkan(kunci)` dipanggil untuk soal yang salah. Mengembalikan hasil nilaiUjian atau null bila ditutup. */
export async function mulaiUjian(root, { level, ujian, suara, pengecoh = null, lapor = null, salahkan = () => {}, sekarang = () => Date.now() }) {
  const el = document.createElement('div');
  el.className = 'alur';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Simulasi ujian ' + level);
  el.innerHTML = `<div class="alur-atas"><button class="tutup" id="alur-tutup" type="button" aria-label="Tutup">×</button>
    <div class="bar"><i id="alur-bar" style="width:0%"></i></div><b class="ujian-waktu" id="ujian-waktu" aria-live="off"></b></div><div class="alur-badan" id="alur-badan"></div>`;
  root.appendChild(el);
  ungkap(el, { warna: '#ffc800' });
  const badan = el.querySelector('#alur-badan'), bar = el.querySelector('#alur-bar'), jam = el.querySelector('#ujian-waktu');
  let tutup; const tutupP = new Promise((r) => { tutup = r; });
  const tahan = (p) => Promise.race([p, tutupP.then(() => { throw TUTUP; })]);
  const klik = (sel) => tahan(new Promise((r) => badan.querySelector(sel).addEventListener('click', r, { once: true })));
  el.querySelector('#alur-tutup').addEventListener('click', async () => { suara.bunyi('klik'); hentikanSuara(); tutup(); });

  const bagian = ujian.bagian.filter((b) => b.paket.length);
  const hasil = [], salahan = [];
  try {
    const totalSoal = bagian.reduce((a, b) => a + b.paket.length, 0);
    badan.innerHTML = `<div class="hasil"><h1>Simulasi ujian ${esc(level)}</h1>
      <p class="redup">${totalSoal} soal dalam ${bagian.length} bagian, masing-masing punya batas waktu. Jawaban baru dikoreksi di akhir. Lulus bila total ≥ 60% dan tiap bagian ≥ 32%.</p>
      <ul class="ujian-bagian">${bagian.map((b) => `<li><b>${esc(b.nama)}</b><small>${b.paket.length} soal · ${Math.round(b.detik / 60)} menit</small></li>`).join('')}</ul></div>
      <div class="aksi2"><button class="tombol" id="mulai-ujian" type="button">Mulai ujian</button></div>`;
    await klik('#mulai-ujian');
    ungkapBerikutnya(badan, { warna: '#ffc800' });
    suara.bunyi('klik');
    let selesaiSoal = 0;
    for (const b of bagian) {
      badan.innerHTML = `<div class="hasil"><h1>${esc(b.nama)}</h1><p class="redup">${b.paket.length} soal · ${Math.round(b.detik / 60)} menit. Waktu mulai berjalan saat kamu menekan Mulai.</p></div>
        <div class="aksi2"><button class="tombol" id="mulai-bagian" type="button">Mulai</button></div>`;
      jam.textContent = '';
      await klik('#mulai-bagian');
      ungkapBerikutnya(badan, { warna: '#ffc800' });
      const mulai = sekarang();
      let habis; const habisP = new Promise((r) => { habis = r; });
      const tik = () => {
        const s = sisaDetik(mulai, b.detik, sekarang());
        jam.textContent = menit(s); jam.classList.toggle('mepet', s <= 60);
        if (s <= 0) habis();
      };
      tik();
      const iv = setInterval(tik, 1000);
      let benar = 0, jawab = 0, waktuHabis = false;
      try {
        for (let i = 0; i < b.paket.length && !waktuHabis; i++) {
          const s = b.paket[i];
          bar.style.width = Math.round(((selesaiSoal + i) / totalSoal) * 100) + '%';
          badan.innerHTML = `${s.bacaan ? `<div class="bacaan"><h1>${esc(s.bacaan.judul)}</h1><div class="teks-bacaan">${esc(s.bacaan.teks).replace(/\n/g, '<br>')}</div></div>` : ''}
            <div class="soal" data-benar="${s.benar}" data-tipe="${s.tipe}"><div class="kecil">${esc(b.nama)} · ${i + 1}/${b.paket.length}</div><div class="tanya">${esc(s.tanya)}</div>${s.suara ? '<button class="tombol abu putar" id="putar" type="button">🔊 Putar kalimat</button>' : ''}
            <div class="opsi-daftar">${s.pilihan.map((p, j) => `<button class="opsi${s.sembunyi ? ' angka' : ''}" type="button" data-i="${j}">${s.sembunyi ? j + 1 : esc(p)}</button>`).join('')}</div></div>
            <div class="aksi2"><button class="tombol" id="lanjut-ujian" type="button" disabled>${i === b.paket.length - 1 ? 'Selesai bagian' : 'Lanjut'}</button></div>`;
          let pilih = null;
          if (s.suara) { badan.querySelector('#putar').addEventListener('click', () => ucapSoal(s)); ucapSoal(s); }
          const opsi = badan.querySelectorAll('.opsi'), lanjut = badan.querySelector('#lanjut-ujian');
          opsi.forEach((o) => o.addEventListener('click', () => {
            pilih = Number(o.dataset.i); suara.bunyi('klik');
            opsi.forEach((x) => x.classList.toggle('dipilih', x === o)); lanjut.disabled = false;
          }));
          const hasilKlik = await tahan(Promise.race([new Promise((r) => lanjut.addEventListener('click', () => r('lanjut'), { once: true })), habisP.then(() => 'habis')]));
          if (s.suara) hentikanSuara();
          if (pilih !== null) {
            jawab++;
            const betul = pilih === s.benar;
            if (betul) benar++; else salahan.push({ bagian: b.id, soal: s, pilih });
            if (!betul && s.kunci) salahkan(s.kunci);
          }
          if (hasilKlik === 'habis') waktuHabis = true;
        }
      } finally { clearInterval(iv); }
      hasil.push({ id: b.id, benar, total: b.paket.length, dijawab: jawab, waktuHabis });
      selesaiSoal += b.paket.length;
      for (const s of b.paket.slice(jawab)) { salahan.push({ bagian: b.id, soal: s, pilih: null }); if (s.kunci) salahkan(s.kunci); }   // tak sempat dijawab = salah
      suara.bunyi('langkah');
    }
    bar.style.width = '100%'; jam.textContent = '';
    const n = nilaiUjian(hasil.map(({ id, benar, total }) => ({ id, benar, total })));
    const persen = (x) => Math.round(x * 100);
    badan.innerHTML = `<div class="hasil"><h1>${n.lulus ? 'Lulus simulasi!' : 'Belum lulus simulasi'}</h1>
        <p class="skor">${n.total.benar} dari ${n.total.total} benar (${persen(n.total.persen)}%)</p>
        <ul class="ujian-bagian">${n.bagian.map((x, i) => `<li class="${x.lulus ? 'ok' : 'gagal'}"><b>${esc(NAMA_BAGIAN[x.id])}</b><small>${x.benar}/${x.total} · ${persen(x.persen)}%${hasil[i].waktuHabis ? ' · waktu habis' : ''}${x.lulus ? '' : ' · di bawah batas'}</small></li>`).join('')}</ul>
        <p class="redup">${n.lulus ? 'Pertahankan! Ulangi lagi sebelum hari ujian.' : 'Syarat lulus: total ≥ 60% dan tiap bagian ≥ 32%. Soal yang salah masuk daftar ulang.'}</p></div>
      <div class="aksi2">${salahan.length ? '<button class="tombol abu" id="lihat-salah" type="button">Lihat pembahasan</button>' : ''}<button class="tombol" id="selesai-ujian" type="button">Selesai</button></div>`;
    suara.bunyi(n.lulus ? 'hari' : 'salah');
    const pilih = await tahan(new Promise((r) => {
      badan.querySelector('#selesai-ujian').addEventListener('click', () => r('selesai'), { once: true });
      const l = badan.querySelector('#lihat-salah'); if (l) l.addEventListener('click', () => r('salah'), { once: true });
    }));
    if (pilih === 'salah') {
      badan.innerHTML = `<div class="hasil"><h1>Pembahasan</h1></div><ul class="ujian-bahas">${salahan.map(({ soal, pilih: p }) => `<li><small>${esc(soal.label)}</small>
        <b>${esc(soal.tanya)}</b><div>Jawabanmu: <span class="salah-teks">${p === null ? '(kosong)' : esc(soal.pilihan[p])}</span></div>
        <div>Benar: <span class="benar-teks">${esc(soal.pilihan[soal.benar])}</span></div>${soal.naskah ? htmlNaskah(soal.naskah) : soal.contoh ? `<small>${esc(soal.contoh)}${soal.contohArti ? ' — ' + esc(soal.contohArti) : ''}</small>` : ''}${jelaskanSalah(soal, p, pengecoh) ? `<small class="kenapa">${esc(jelaskanSalah(soal, p, pengecoh)).replace(/\n/g, '<br>')}</small>` : ''}<div class="lapor"></div></li>`).join('')}</ul>
        <div class="aksi2"><button class="tombol" id="tutup-bahas" type="button">Selesai</button></div>`;
      if (lapor) badan.querySelectorAll('.ujian-bahas .lapor').forEach((e, i) => pasangLapor(e, (alasan) => lapor(buatLaporan({ level, soal: salahan[i].soal, pilih: salahan[i].pilih, alasan }))));
      await klik('#tutup-bahas');
    }
    return n;
  } catch (e) { if (e !== TUTUP) throw e; return null; } finally { el.remove(); }
}
