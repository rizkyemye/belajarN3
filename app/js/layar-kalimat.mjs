// Latihan menulis kalimat: layar penuh. Lihat arti, ketik kalimat Jepang, lalu bandingkan dengan jawaban contoh.
import { ungkap } from './ungkap.mjs';
import { nilaiKalimat, bedaKalimat } from './kalimat.mjs';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TUTUP = Symbol('tutup');
const potong = (seg) => seg.map((p) => (p.x ? `<mark>${esc(p.t)}</mark>` : esc(p.t))).join('');
const tandaBeda = (jawab, kalimat) => { if (!String(jawab).trim()) return ''; const b = bedaKalimat(jawab, kalimat); return `<small class="beda">Jawabanmu: ${potong(b.jawab)}<br>Contoh: ${potong(b.contoh)}</small>`; };

/** `paket` dari paketKalimat. `salahkan(kunci)`/`benarkan(kunci)` memperbarui jadwal ulang; `catat(betul)` mencatat statistik. */
export async function mulaiKalimat(root, { paket, suara, salahkan = () => {}, benarkan = () => {}, catat = () => {} }) {
  const el = document.createElement('div');
  el.className = 'alur';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Latihan menulis kalimat');
  el.innerHTML = '<div class="alur-atas"><button class="tutup" id="alur-tutup" type="button" aria-label="Tutup">×</button><div class="bar"><i id="alur-bar" style="width:0%"></i></div></div><div class="alur-badan" id="alur-badan"></div>';
  root.appendChild(el);
  ungkap(el, { warna: '#1cb0f6' });
  const badan = el.querySelector('#alur-badan'), bar = el.querySelector('#alur-bar');
  let tutup; const tutupP = new Promise((r) => { tutup = r; });
  const tahan = (p) => Promise.race([p, tutupP.then(() => { throw TUTUP; })]);
  const klik = (sel) => tahan(new Promise((r) => badan.querySelector(sel).addEventListener('click', r, { once: true })));
  el.querySelector('#alur-tutup').addEventListener('click', () => { suara.bunyi('klik'); tutup(); });
  let benar = 0;
  try {
    for (let i = 0; i < paket.length; i++) {
      const s = paket[i];
      bar.style.width = `${(i / paket.length) * 100}%`;
      badan.innerHTML = `<div class="soal" data-tipe="kalimat"><div class="kecil">Tulis dalam bahasa Jepang · ${i + 1}/${paket.length}</div>
        <div class="tanya">${esc(s.arti)}</div>
        <input class="isian" id="kl-isi" type="text" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="日本語で書いてね" aria-label="Jawaban dalam bahasa Jepang"></div>
        <div class="umpan" id="umpan" hidden></div>
        <div class="aksi2"><button class="tombol" id="kl-periksa" type="button">Periksa</button></div>`;
      const isi = badan.querySelector('#kl-isi');
      isi.focus();
      await tahan(new Promise((r) => { badan.querySelector('#kl-periksa').addEventListener('click', r, { once: true }); isi.addEventListener('keydown', (e) => { if (e.key === 'Enter') r(); }, { once: true }); }));
      const nilai = nilaiKalimat(isi.value, s.kalimat, s.lain);
      isi.disabled = true;
      const um = badan.querySelector('#umpan');
      um.hidden = false;
      um.className = 'umpan ' + (nilai === 'benar' ? 'ok' : 'gagal');
      um.innerHTML = `<div class="umpan-isi"><div><b>${nilai === 'benar' ? 'Benar!' : nilai === 'hampir' ? 'Hampir benar' : 'Belum tepat'}</b><small>Contoh jawaban: ${esc(s.kalimat)}</small>${nilai === 'benar' ? '' : tandaBeda(isi.value, s.kalimat)}</div></div>`;
      badan.querySelector('.aksi2').innerHTML = nilai === 'benar' ? '<button class="tombol" id="kl-lanjut" type="button">Lanjut</button>'
        : '<button class="tombol abu" id="kl-juga" type="button">Jawabanku juga benar</button><button class="tombol" id="kl-lanjut" type="button">Lanjut</button>';
      suara.bunyi(nilai === 'benar' ? 'benar' : 'salah');
      let betul = nilai === 'benar';
      if (!betul) {
        const pilih = await tahan(new Promise((r) => {
          badan.querySelector('#kl-juga').addEventListener('click', () => r('juga'), { once: true });
          badan.querySelector('#kl-lanjut').addEventListener('click', () => r('lanjut'), { once: true });
        }));
        betul = pilih === 'juga';
      } else await klik('#kl-lanjut');
      if (betul) { benar++; benarkan(s.kunci); } else salahkan(s.kunci);
      catat(betul);
    }
    bar.style.width = '100%';
    badan.innerHTML = `<div class="hasil"><h1>Selesai</h1><p class="skor">${benar} dari ${paket.length} benar</p></div><div class="aksi2"><button class="tombol" id="kl-tutup" type="button">Tutup</button></div>`;
    suara.bunyi('langkah');
    await klik('#kl-tutup');
  } catch (e) { if (e !== TUTUP) throw e; } finally { el.remove(); }
  return { benar, total: paket.length };
}
