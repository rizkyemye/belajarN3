// Alur belajar terpandu: overlay layar penuh yang menjalankan langkah-langkah satu hari berurutan.
import { maskot } from './maskot.mjs';
import { buatPaket, uraiKata } from './soal.mjs';
import { paketBunpou } from './bunpou-soal.mjs';
import { paketKanjiHari } from './kanji.mjs';
import { bagiSesi, antrianKartu, lulus, kataTes, butuhBenar } from './sesi.mjs';
import { kataUlang } from './ulang.mjs';
import { wajibHari } from './layar-peta.mjs';
import { pintuMasuk } from './progres.mjs';
import { ucapJepang } from './ucap.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TUTUP = Symbol('tutup');
const JUDUL = { 'bunpou-soal': 'Soal bunpou ★', 'kanji-soal': 'Kuis kanji on・kun', tes: 'Tes kemarin', sesi1: 'Sesi pagi', sesi2: 'Sesi siang', sesi3: 'Sesi malam', bunpou: 'Bunpou', dokkai: 'Dokkai', kuis: 'Kuis harian', ulang: 'Ulang cerdas', dokkai: 'Dokkai' };

/** Jalankan alur hari `hari`, mulai dari `dari` (opsional). Selesai ketika ditutup atau hari beres. */
export async function mulaiAlur(root, { hari, dari, data, progres, jumlahHari, suara, gerak, salah, latihan, hariKanji = 1, acak = Math.random }) {
  const el = document.createElement('div');
  el.className = 'alur';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', latihan ? latihan.judul : 'Belajar Hari ' + hari);
  el.innerHTML = `<div class="alur-atas"><button class="tutup" id="alur-tutup" type="button" aria-label="Tutup">×</button>
    <div class="bar"><i id="alur-bar" style="width:0%"></i></div></div><div class="alur-badan" id="alur-badan"></div>`;
  root.appendChild(el);
  const badan = el.querySelector('#alur-badan'), bar = el.querySelector('#alur-bar');
  let tutup; const tutupP = new Promise((r) => { tutup = r; });
  el.querySelector('#alur-tutup').addEventListener('click', () => { suara.bunyi('klik'); tutup(); });
  const tahan = (p) => Promise.race([p, tutupP.then(() => { throw TUTUP; })]);
  const klik = (sel) => tahan(new Promise((r) => badan.querySelector(sel).addEventListener('click', r, { once: true })));
  const persen = (x) => { bar.style.width = Math.round(x * 100) + '%'; };
  const ollie = (e, u) => maskot(e, u);

  const wajib = latihan ? [] : wajibHari(data, hari);
  const sudah = () => progres.selesaiLangkah(hari);
  const opsiSoal = { tanpaKanji: !latihan && hari < hariKanji };   // N5: soal kanji menunggu kana selesai
  const berikut = () => wajib.find((l) => !sudah().includes(l));
  const kolam = data.semua;
  const kataHari = latihan ? [] : data.hari(hari).kotoba;

  // --- layar: kartu kosakata
  async function sesiKartu(idx) {
    const kata = bagiSesi(kataHari)[idx];
    const a = antrianKartu(kata);
    const total = kata.length;
    while (!a.selesai()) {
      const u = uraiKata(a.sekarang());
      persen((total - a.sisa()) / Math.max(1, total));
      badan.innerHTML = `<div class="kartu-kata" id="balik" role="button" tabindex="0">
          <div class="kecil">${a.sisa()} kartu lagi</div>
          <div class="besar">${esc(u.kanji || u.kana || u.front)}</div>
          <div class="isi-balik" hidden><div class="kana">${esc(u.kana && u.kana !== (u.kanji || '') ? u.kana : '')}</div><div class="arti">${esc(u.arti)}</div>
            ${u.contoh ? `<div class="contoh">${esc(u.contoh)}<small>${esc(u.contohArti)}</small></div>` : ''}</div>
          <div class="petunjuk">Ketuk untuk lihat arti</div></div>
        <div class="aksi2"><button class="tombol abu" id="lupa" type="button" disabled>Lupa</button><button class="tombol" id="ingat" type="button" disabled>Ingat</button></div>`;
      const kartu = badan.querySelector('#balik');
      const buka = () => { suara.bunyi('pop'); kartu.querySelector('.isi-balik').hidden = false; kartu.querySelector('.petunjuk').hidden = true; badan.querySelectorAll('.aksi2 .tombol').forEach((b) => { b.disabled = false; }); };
      await tahan(new Promise((r) => { kartu.addEventListener('click', r, { once: true }); }));
      buka();
      const ingat = await tahan(new Promise((r) => {
        badan.querySelector('#ingat').addEventListener('click', () => r(true), { once: true });
        badan.querySelector('#lupa').addEventListener('click', () => r(false), { once: true });
      }));
      suara.bunyi('klik');
      a.jawab(ingat);
    }
    persen(1);
    return { selesai: true };
  }

  // --- layar: bunpou
  async function sesiBunpou() {
    const daftar = data.hari(hari).bunpou;
    for (let i = 0; i < daftar.length; i++) {
      persen(i / daftar.length);
      const b = daftar[i];
      const [arti, ...sisa] = String(b.back).split('\n\n');
      badan.innerHTML = `<div class="kartu-kata"><div class="kecil">Pola ${i + 1} dari ${daftar.length}</div>
          <div class="besar">${esc(b.front)}</div><div class="arti">${esc(arti)}</div>
          ${data.rumus(b.front) ? `<div class="rumus"><small>Rumus</small>${esc(data.rumus(b.front))}</div>` : ''}
          <div class="contoh">${esc(sisa.join('\n').replace('【Contoh Kalimat】', '').trim()).replace(/\n/g, '<br>')}</div></div>
        <div class="aksi2"><button class="tombol" id="paham" type="button">Paham</button></div>`;
      await klik('#paham');
      suara.bunyi('klik');
    }
    persen(1);
    return { selesai: true };
  }

  // --- layar: kuis / tes (pilihan ganda, 5 jenis)
  async function jalankanSoal(paket) {
    let benar = 0;
    for (let i = 0; i < paket.length; i++) {
      const s = paket[i];
      persen(i / paket.length);
      badan.innerHTML = `<div class="soal" data-benar="${s.benar}" data-tipe="${s.tipe}"><div class="kecil">${esc(s.label)} · ${i + 1}/${paket.length}</div>
          <div class="tanya">${esc(s.tanya)}</div>${s.suara ? '<button class="tombol abu putar" id="putar" type="button">🔊 Putar kalimat</button>' : ''}
          <div class="opsi-daftar">${s.pilihan.map((p, j) => `<button class="opsi" type="button" data-i="${j}">${esc(p)}</button>`).join('')}</div></div>
        <div class="umpan" id="umpan" hidden></div>`;
      if (s.suara) { badan.querySelector('#putar').addEventListener('click', () => ucapJepang(s.suara)); ucapJepang(s.suara); }
      const pilih = await tahan(new Promise((r) => badan.querySelectorAll('.opsi').forEach((b) => b.addEventListener('click', () => r(Number(b.dataset.i)), { once: true }))));
      const betul = pilih === s.benar;
      badan.querySelectorAll('.opsi').forEach((b) => { b.disabled = true; });
      badan.querySelector(`.opsi[data-i="${s.benar}"]`).classList.add('benar');
      if (!betul) badan.querySelector(`.opsi[data-i="${pilih}"]`).classList.add('salah');
      suara.bunyi(betul ? 'benar' : 'salah');
      if (betul) { benar++; if (s.kunci) salah.benar(s.kunci); } else if (s.kunci) salah.tambah(s.kunci);
      const um = badan.querySelector('#umpan');
      um.hidden = false;
      um.className = 'umpan ' + (betul ? 'ok' : 'gagal');
      um.innerHTML = `<div class="umpan-isi">${ollie(betul ? 'cheer' : 'oops', 56)}<div><b>${betul ? 'Benar!' : 'Jawaban: ' + esc(s.pilihan[s.benar])}</b>${s.contoh ? `<small>${esc(s.contoh)}${s.contohArti ? '<br>' + esc(s.contohArti) : ''}</small>` : ''}</div></div>
        <button class="tombol" id="lanjut-soal" type="button">Lanjut</button>`;
      await klik('#lanjut-soal');
    }
    persen(1);
    return { benar, total: paket.length };
  }

  async function sesiKuis() {
    const paket = buatPaket(kataHari, 10, kolam, acak, salah.daftar(), opsiSoal);
    if (!paket.length) return { selesai: true };
    const h = await jalankanSoal(paket);
    badan.innerHTML = `<div class="hasil">${ollie(h.benar / h.total >= 0.7 ? 'party' : 'happy', 120)}<h1>Kuis selesai</h1><p class="skor">${h.benar} dari ${h.total} benar</p></div>
      <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
    suara.bunyi('langkah');
    await klik('#lanjut-hasil');
    return { selesai: true };
  }

  // --- layar: dokkai (bacaan pendek yang memakai kata hari ini + soal pemahaman)
  async function sesiDokkai() {
    const e = data.dokkai(hari);
    if (!e) return { selesai: true };
    const chips = (e.kata || []).map((f) => {
      const k = kataHari.find((x) => x.front === f), u = k && uraiKata(k);
      if (!u) return '';
      const tulis = u.kanji || u.front;
      return `<span class="chip"><b>${esc(tulis)}</b>${u.kana && u.kana !== tulis ? ` <small>${esc(u.kana)}</small>` : ''} · ${esc(u.arti)}</span>`;
    }).join('');
    persen(0);
    badan.innerHTML = `<div class="bacaan"><h1>${esc(e.judul)}</h1><div class="teks-bacaan">${esc(e.teks).replace(/\n/g, '<br>')}</div>
        <div class="terjemah" id="terjemah" hidden>${esc(e.arti).replace(/\n/g, '<br>')}</div>
        <button class="tombol abu" id="lihat-arti" type="button" style="height:44px">Lihat terjemahan</button>
        <div class="kata-hari"><small>Kata hari ini di bacaan</small>${chips}</div></div>
      <div class="aksi2"><button class="tombol" id="mulai-soal" type="button">Jawab soal</button></div>`;
    badan.querySelector('#lihat-arti').addEventListener('click', (ev) => {
      const t = badan.querySelector('#terjemah'); t.hidden = !t.hidden;
      ev.currentTarget.textContent = t.hidden ? 'Lihat terjemahan' : 'Sembunyikan terjemahan';
      suara.bunyi('klik');
    });
    await klik('#mulai-soal');
    suara.bunyi('klik');
    const acakUrut = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const paket = e.soal.map((q) => {
      const urut = acakUrut([0, 1, 2, 3]);
      return { tipe: 'dokkai', label: 'Soal bacaan', tanya: q.tanya, pilihan: urut.map((i) => q.pilihan[i]), benar: urut.indexOf(q.benar), kunci: '', contoh: q.jelas, contohArti: '' };
    });
    const h = await jalankanSoal(paket);
    badan.innerHTML = `<div class="hasil">${ollie(h.benar === h.total ? 'party' : 'happy', 120)}<h1>Dokkai selesai</h1><p class="skor">${h.benar} dari ${h.total} benar</p></div>
      <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
    suara.bunyi('langkah');
    await klik('#lanjut-hasil');
    return { selesai: true };
  }

  async function sesiUlang() {
    const { bahan } = kataUlang(data, hari, salah.daftar());
    const paket = buatPaket(bahan, 20, kolam, acak, salah.daftar(), opsiSoal);
    if (!paket.length) return { selesai: true };
    const h = await jalankanSoal(paket);
    badan.innerHTML = `<div class="hasil">${ollie(h.benar / h.total >= 0.7 ? 'party' : 'happy', 120)}<h1>Ulang selesai</h1><p class="skor">${h.benar} dari ${h.total} benar</p><p class="redup">Kata yang salah akan muncul lagi di ulang berikutnya.</p></div>
      <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
    suara.bunyi('langkah');
    await klik('#lanjut-hasil');
    return { selesai: true };
  }

  async function sesiTes() {
    for (;;) {
      const bahan = kataTes(data, hari);
      const paket = buatPaket(bahan, 20, kolam, acak, salah.daftar(), opsiSoal);
      if (!paket.length) return { selesai: true };
      const h = await jalankanSoal(paket);
      const ok = lulus(h.benar, h.total);
      const perlu = butuhBenar(h.total);
      badan.innerHTML = `<div class="hasil">${ollie(ok ? 'party' : 'oops', 120)}<h1>${ok ? 'Lulus!' : 'Belum lulus'}</h1>
          <p class="skor">${h.benar} dari ${h.total} benar (${Math.round((h.benar / h.total) * 100)}%)</p>
          <p class="redup">${ok ? 'Sesi hari ini sudah terbuka.' : `Butuh minimal ${perlu} benar. Soalnya diacak ulang, coba lagi!`}</p></div>
        <div class="aksi2"><button class="tombol" id="${ok ? 'lanjut-hasil' : 'ulang'}" type="button">${ok ? 'Lanjut' : 'Coba lagi'}</button></div>`;
      suara.bunyi(ok ? 'langkah' : 'salah');
      await klik(ok ? '#lanjut-hasil' : '#ulang');
      if (ok) return { selesai: true };
    }
  }

  // --- langkah tambahan (tidak wajib untuk menyelesaikan hari): soal bunpou ★ dan kuis kanji on・kun
  const EKSTRA = {
    'bunpou-soal': { ket: '5 soal bintang ★ + 5 lengkapi kalimat, gaya JLPT.', paket: () => paketBunpou(data.bunpouSoal, hari, {}, acak) },
    'kanji-soal': { ket: 'Tebak bacaan onyomi dan kunyomi kanji hari ini.', paket: () => paketKanjiHari(data.kanjiBacaan, data.level, hari, hariKanji, 10, acak) },
  };
  const adaEkstra = (id) => !latihan && hari <= jumlahHari && EKSTRA[id].paket().length > 0;
  /** Layar pembuka + kuis; true bila lanjut (selesai atau dilewati), tidak pernah dipanggil bila tak ada soal. */
  async function tambahan(id) {
    const paket = EKSTRA[id].paket();
    if (!paket.length) return true;
    badan.innerHTML = `<div class="hasil">${ollie('cheer', 110)}<h1>${JUDUL[id]}</h1><p class="redup">${EKSTRA[id].ket} Tambahan, tidak wajib untuk menyelesaikan hari.</p></div>
      <div class="aksi2"><button class="tombol abu" id="lewati-tambahan" type="button">Lewati</button><button class="tombol" id="mulai" type="button">Mulai</button></div>`;
    persen(0);
    const mau = await tahan(new Promise((r) => { badan.querySelector('#mulai').addEventListener('click', () => r(true), { once: true }); badan.querySelector('#lewati-tambahan').addEventListener('click', () => r(false), { once: true }); }));
    suara.bunyi('klik');
    if (!mau) return true;
    const h = await jalankanSoal(paket);
    persen(1);
    progres.tandai(hari, id);
    badan.innerHTML = `<div class="hasil">${ollie(h.benar >= h.total * 0.7 ? 'party' : 'happy', 110)}<h1>${JUDUL[id]} selesai</h1><p class="skor">${h.benar} dari ${h.total} benar</p></div>
      <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
    suara.bunyi('langkah');
    await klik('#lanjut-hasil');
    return true;
  }

  async function jalankan(l) {
    if (l === 'tes') return sesiTes();
    if (l === 'sesi1' || l === 'sesi2' || l === 'sesi3') return sesiKartu(Number(l.slice(4)) - 1);
    if (l === 'bunpou') return sesiBunpou();
    if (l === 'kuis') return sesiKuis();
    if (l === 'ulang') return sesiUlang();
    if (l === 'dokkai') return sesiDokkai();
    return { selesai: false };   // dokkai: belum ada
  }

  function sakura() {
    if (!gerak) return '';
    let h = '';
    for (let i = 0; i < 26; i++) h += `<span class="sakura" style="left:${Math.round(acak() * 100)}%;animation-delay:${(acak() * 1.6).toFixed(2)}s;animation-duration:${(2.6 + acak() * 2).toFixed(2)}s"></span>`;
    return `<div class="sakura-hujan" aria-hidden="true">${h}</div>`;
  }

  // --- kartu huruf (kursus Kana): depan = huruf, balik = romaji + contoh kata
  async function kartuHuruf(daftar) {
    const a = antrianKartu(daftar.map((x) => ({ ...x, front: x.k })));
    const total = daftar.length;
    while (!a.selesai()) {
      const it = a.sekarang();
      persen((total - a.sisa()) / Math.max(1, total));
      badan.innerHTML = `<div class="kartu-kata" id="balik" role="button" tabindex="0">
          <div class="kecil">${a.sisa()} kartu lagi</div>
          <div class="besar huruf">${esc(it.k)}</div>
          <div class="isi-balik" hidden><div class="arti">${esc(it.r)}</div>
            ${it.w ? `<div class="contoh">${esc(it.w)}<small>${esc(it.wr)} · ${esc(it.wa)}</small></div>` : ''}</div>
          <div class="petunjuk">Ketuk untuk lihat bacaan</div></div>
        <div class="aksi2"><button class="tombol abu" id="lupa" type="button" disabled>Lupa</button><button class="tombol" id="ingat" type="button" disabled>Ingat</button></div>`;
      const kartu = badan.querySelector('#balik');
      await tahan(new Promise((r) => { kartu.addEventListener('click', r, { once: true }); }));
      suara.bunyi('pop');
      kartu.querySelector('.isi-balik').hidden = false; kartu.querySelector('.petunjuk').hidden = true;
      badan.querySelectorAll('.aksi2 .tombol').forEach((b) => { b.disabled = false; });
      const ingat = await tahan(new Promise((r) => {
        badan.querySelector('#ingat').addEventListener('click', () => r(true), { once: true });
        badan.querySelector('#lupa').addEventListener('click', () => r(false), { once: true });
      }));
      suara.bunyi('klik');
      a.jawab(ingat);
    }
    persen(1);
  }

  // --- latihan bebas / pelajaran Kana: (kartu huruf opsional) lalu satu kuis, lalu tutup
  if (latihan) {
    let hasil = null;
    try {
      if (latihan.kartu) {
        badan.innerHTML = `<div class="hasil">${ollie('cheer', 110)}<h1>${esc(latihan.judul)}</h1>${latihan.catatan ? `<p class="redup">${esc(latihan.catatan)}</p>` : ''}</div>
          <div class="aksi2"><button class="tombol" id="mulai" type="button">Mulai</button></div>`;
        persen(0);
        await klik('#mulai');
        suara.bunyi('klik');
        await kartuHuruf(latihan.kartu);
      }
      const paket = latihan.paket || buatPaket(latihan.bahan, latihan.jumlah || 20, kolam, acak, salah.daftar());
      if (paket.length) {
        const h = await jalankanSoal(paket);
        const ok = lulus(h.benar, h.total);
        hasil = { benar: h.benar, total: h.total, lulus: ok };
        badan.innerHTML = `<div class="hasil">${ollie(ok ? 'party' : 'oops', 120)}<h1>${latihan.kartu ? (ok ? 'Lulus!' : 'Belum lulus') : esc(latihan.judul) + ' selesai'}</h1><p class="skor">${h.benar} dari ${h.total} benar</p>
          ${latihan.kartu ? `<p class="redup">${ok ? 'Pelajaran berikutnya sudah terbuka.' : 'Butuh minimal ' + butuhBenar(h.total) + ' benar. Coba lagi ya!'}</p>` : ''}</div>
          <div class="aksi2"><button class="tombol" id="selesai-latihan" type="button">Selesai</button></div>`;
        suara.bunyi(ok || !latihan.kartu ? 'langkah' : 'salah');
        await klik('#selesai-latihan');
      }
    } catch (e) { if (e !== TUTUP) throw e; } finally { el.remove(); }
    return hasil;
  }
  const sudahBeres = !berikut();
  try {
    if (EKSTRA[dari]) { await tambahan(dari); return; }
    let l = dari && wajib.includes(dari) ? dari : berikut();
    // Gerbang: sesi kosakata menunggu Tes kemarin, lalu berurutan pagi -> siang -> malam.
    for (;;) {
      if (!l) break;
      l = pintuMasuk(l, wajib, sudah());
      badan.innerHTML = `<div class="hasil">${ollie('cheer', 110)}<h1>${JUDUL[l]}</h1></div><div class="aksi2"><button class="tombol" id="mulai" type="button">Mulai</button></div>`;
      persen(0);
      await klik('#mulai');
      suara.bunyi('klik');
      const h = await jalankan(l);
      if (!h.selesai) break;
      progres.tandai(hari, l);
      if (l === (wajib.includes('bunpou') ? 'bunpou' : 'sesi3')) {
        for (const id of Object.keys(EKSTRA)) if (!sudah().includes(id) && adaEkstra(id)) await tambahan(id);
      }
      l = berikut();
      if (!l) break;
      badan.innerHTML = `<div class="hasil">${ollie('happy', 120)}<h1>${JUDUL[wajib[wajib.indexOf(l) - 1]] || 'Langkah'} beres!</h1><p class="redup">Berikutnya: ${JUDUL[l]}</p></div>
        <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
      suara.bunyi('langkah');
      await klik('#lanjut-hasil');
    }
    if (sudahBeres) return;
    // hari beres
    suara.bunyi('hari');
    badan.innerHTML = `${sakura()}<div class="hasil beres">${ollie('party', 140)}<h1>Hari ${hari} beres!</h1><p class="redup">${hari > jumlahHari ? 'Ulangan hari ini selesai. Jaga ingatanmu sampai hari ujian!' : 'Semua langkah hari ini selesai. Sampai besok!'}</p></div>
      <div class="aksi2"><button class="tombol" id="ke-peta" type="button">Ke peta</button></div>`;
    persen(1);
    await klik('#ke-peta');
  } catch (e) {
    if (e !== TUTUP) throw e;
  } finally {
    el.remove();
  }
}
