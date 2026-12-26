// Alur belajar terpandu: overlay layar penuh yang menjalankan langkah-langkah satu hari berurutan.
import { soalDokkai, ulangDokkai, ulangChoukai } from './paham-ulang.mjs';
import { maskot } from './maskot.mjs';
import { buatPaket, uraiKata } from './soal.mjs';
import { buatLaporan, pasangLapor } from './lapor.mjs';
import { paketChoukai } from './choukai.mjs';
import { bisaUcap } from './ucap.mjs';
import { paketHarian, bankDipelajari, jelaskanBunpou, jelaskanSalah } from './bunpou-soal.mjs';
import { paketTesKemarin } from './tes-kemarin.mjs';
import { bagiSesi, kataDipelajari, antrianKartu, lulus, butuhBenar } from './sesi.mjs';
import { kataUlang } from './ulang.mjs';
import { wajibHari, semuaLangkah } from './layar-peta.mjs';
import { pintuMasuk } from './progres.mjs';
import { ucapSoal, ucapKata, ucapKalimat, hentikanSuara, bukaKunciSuara } from './suara-mp3.mjs';
import { pecahKalimat } from './dengar.mjs';
import { soalKosakata } from './kosakata-soal.mjs';
import { ungkap, ungkapBerikutnya, WARNA } from './ungkap.mjs';
import { htmlKetuk } from './kamus.mjs';
import { petaFurigana, htmlFurigana, htmlNaskah } from './furigana.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TUTUP = Symbol('tutup');
const JUDUL = { 'bunpou-soal': 'Soal bunpou ★', tes: 'Tes kemarin', sesi1: 'Sesi pagi', sesi2: 'Sesi siang', sesi3: 'Sesi malam', bunpou: 'Bunpou', dokkai: 'Dokkai', choukai: 'Choukai', kuis: 'Kuis harian', ulang: 'Ulang cerdas' };

/** Jalankan alur hari `hari`, mulai dari `dari` (opsional). Selesai ketika ditutup atau hari beres. */
export async function mulaiAlur(root, { hari, dari, data, progres, jumlahHari, suara, gerak, salah, latihan, hariKanji = 1, acak = Math.random, kerja = null, saatBeres = null, kabarTerbang = null }) {
  const el = document.createElement('div');
  el.className = 'alur';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', latihan ? latihan.judul : 'Belajar Hari ' + hari);
  el.innerHTML = `<div class="alur-atas"><button class="tutup" id="alur-tutup" type="button" aria-label="Tutup">×</button>
    <div class="bar"><i id="alur-bar" style="width:0%"></i></div></div><div class="alur-badan" id="alur-badan"></div>`;
  root.appendChild(el);
  bukaKunciSuara();                                  // masih dalam ketukan: supaya kata boleh berbunyi otomatis di iPhone
  const tombolUcap = (teks) => (teks ? `<button class="ucap" type="button" data-ucap="${esc(teks)}" aria-label="Putar suara">🔊</button>` : '');
  el.addEventListener('click', (e) => { const b = e.target.closest('.ucap'); if (b) { e.stopPropagation(); ucapKalimat(b.dataset.ucap); } });
  const otomatis = () => !data.suaraNyala || data.suaraNyala();   // ikut sakelar "Suara nyala" di Profil
  if (latihan) ungkap(el);
  const badan = el.querySelector('#alur-badan'), bar = el.querySelector('#alur-bar');
  let tutup; const tutupP = new Promise((r) => { tutup = r; });
  el.querySelector('#alur-tutup').addEventListener('click', () => { suara.bunyi('klik'); hentikanSuara(); tutup(); });
  const tahan = (p) => Promise.race([p, tutupP.then(() => { throw TUTUP; })]);
  const klik = (sel) => tahan(new Promise((r) => badan.querySelector(sel).addEventListener('click', r, { once: true })));
  const persen = (x) => { bar.style.width = Math.round(x * 100) + '%'; };
  const ollie = (e, u) => maskot(e, u);

  // --- furigana (Dokkai dan Choukai): selalu ada di html, tampil/tidaknya lewat kelas `furi-mati`
  let furi = null;
  const PAKAI_FURI = new Set(['dokkai', 'dengar']);
  const siapkanFuri = async () => { if (!furi) furi = petaFurigana(data.muatFurigana ? await tahan(data.muatFurigana()) : [], data.semua); };
  const labelFuri = () => 'Furigana: ' + (el.classList.contains('furi-mati') ? 'mati' : 'nyala');
  const tombolFuri = () => (furi && furi.size ? `<button class="furi-tombol" type="button">${labelFuri()}</button>` : '');
  el.classList.toggle('furi-mati', !(data.furigana && data.furigana.nyala()));
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.furi-tombol');
    if (!b) return;
    const mati = el.classList.toggle('furi-mati');
    if (data.furigana) data.furigana.simpan(!mati);
    b.textContent = labelFuri(); suara.bunyi('klik');
  });

  const wajib = latihan ? [] : wajibHari(data, hari), semua = latihan ? [] : semuaLangkah(data, hari);   // beda hanya di Hari 1: sisanya tambahan
  const sudah = () => progres.selesaiLangkah(hari);
  const opsiSoal = { tanpaKanji: !latihan && hari < hariKanji };   // N5: soal kanji menunggu kana selesai
  const berikut = () => wajib.find((l) => !sudah().includes(l));
  const berikutTambahan = () => semua.find((l) => !sudah().includes(l));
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
            ${u.contoh ? `<div class="contoh">${tombolUcap(u.contoh)}${esc(u.contoh)}<small>${esc(u.contohArti)}</small></div>` : ''}</div>
          <div class="petunjuk">Ketuk untuk lihat arti</div></div>
        <div class="aksi2"><button class="tombol abu" id="lupa" type="button" disabled>Lupa</button><button class="tombol" id="ingat" type="button" disabled>Ingat</button></div>`;
      const kartu = badan.querySelector('#balik');
      const buka = () => { suara.bunyi('pop'); kartu.querySelector('.isi-balik').hidden = false; kartu.querySelector('.petunjuk').hidden = true; badan.querySelectorAll('.aksi2 .tombol').forEach((b) => { b.disabled = false; }); };
      await tahan(new Promise((r) => { kartu.addEventListener('click', r, { once: true }); }));
      buka();
      if (otomatis()) ucapKata(u.kana || u.front);
      const ingat = await tahan(new Promise((r) => {
        badan.querySelector('#ingat').addEventListener('click', () => r(true), { once: true });
        badan.querySelector('#lupa').addEventListener('click', () => r(false), { once: true });
      }));
      suara.bunyi('klik'); hentikanSuara();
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
          <div class="contoh">${tombolUcap(uraiKata(b).contoh)}${esc(sisa.join('\n').replace('【Contoh Kalimat】', '').trim()).replace(/\n/g, '<br>')}</div></div>
        <div class="aksi2"><button class="tombol" id="paham" type="button">Paham</button></div>`;
      await klik('#paham');
      suara.bunyi('klik'); hentikanSuara();
    }
    persen(1);
    return { selesai: true };
  }

  // --- layar: kuis / tes (pilihan ganda, 5 jenis)
  const polaSampai = (h) => Array.from({ length: h }, (_, i) => data.hari(i + 1).bunpou).flat();
  const jelas = (s) => (s.d ? jelaskanBunpou(s, s.pola ? polaSampai(s.d) : (data.hari(s.d) || {}).bunpou, data.rumus) : '');
  async function jalankanSoal(paket) {
    let benar = 0;
    if (paket.some((s) => PAKAI_FURI.has(s.tipe))) await siapkanFuri();
    for (let i = 0; i < paket.length; i++) {
      const s = paket[i], pakaiFuri = PAKAI_FURI.has(s.tipe), jp = (t) => (pakaiFuri ? htmlFurigana(t, furi) : esc(t));   // jenis lain tidak boleh membocorkan bacaan
      persen(i / paket.length);
      badan.innerHTML = `${s.bacaan ? `<div class="bacaan"><h1>${jp(s.bacaan.judul)}</h1><div class="teks-bacaan" lang="ja">${jp(s.bacaan.teks)}</div></div>` : ''}<div class="soal" data-benar="${s.benar}" data-tipe="${s.tipe}"><div class="kecil">${esc(s.label)} · ${i + 1}/${paket.length}${pakaiFuri ? tombolFuri() : ''}</div>
          <div class="tanya">${jp(s.tanya)}</div>${s.suara ? '<button class="tombol abu putar" id="putar" type="button">🔊 Putar kalimat</button>' : ''}
          <div class="opsi-daftar">${s.pilihan.map((p, j) => `<button class="opsi${s.sembunyi ? ' angka' : ''}" type="button" data-i="${j}">${s.sembunyi ? j + 1 : jp(p)}</button>`).join('')}</div></div>
        <div class="umpan" id="umpan" hidden></div>`;
      if (s.suara) { badan.querySelector('#putar').addEventListener('click', () => ucapSoal(s)); ucapSoal(s); }
      const pilih = await tahan(new Promise((r) => badan.querySelectorAll('.opsi').forEach((b) => b.addEventListener('click', () => r(Number(b.dataset.i)), { once: true }))));
      const betul = pilih === s.benar;
      badan.querySelectorAll('.opsi').forEach((b, j) => { b.disabled = true; if (s.sembunyi) { b.classList.remove('angka'); b.innerHTML = `${j + 1}. ${jp(s.pilihan[j])}`; } });   // pilihan yang tadi hanya terdengar
      badan.querySelector(`.opsi[data-i="${s.benar}"]`).classList.add('benar');
      if (!betul) badan.querySelector(`.opsi[data-i="${pilih}"]`).classList.add('salah');
      suara.bunyi(betul ? 'benar' : 'salah');
      if (data.catatStat) data.catatStat(s.tipe, betul);
      if (betul) { benar++; if (s.kunci) salah.benar(s.kunci); } else if (s.kunci) salah.tambah(s.kunci);
      const um = badan.querySelector('#umpan'), kenapa = jelaskanSalah(s, pilih, data.bunpouPengecoh);
      um.hidden = false;
      um.className = 'umpan ' + (betul ? 'ok' : 'gagal');
      um.innerHTML = `<div class="umpan-isi">${ollie(betul ? 'cheer' : 'oops', 56)}<div><b>${betul ? 'Benar!' : 'Jawaban: ' + jp(s.pilihan[s.benar])}</b>${s.contoh ? `${s.naskah ? htmlNaskah(s.naskah, furi) : `<small>${s.tipe !== 'dokkai' && !s.suara && !s.tanpaUcap ? tombolUcap(s.contoh) : ''}${jp(s.contoh)}${s.contohArti ? '<br>' + esc(s.contohArti) : ''}</small>`}${kenapa ? `<small class="jelas kenapa">${esc(kenapa).replace(/\n/g, '<br>')}</small>` : ''}${s.kataHari ? `<small class="jelas kata-hari">Kata hari ini: ${esc(s.kataHari)}</small>` : ''}${jelas(s) ? `<small class="jelas">${esc(jelas(s)).replace(/\n/g, '<br>')}</small>` : ''}` : ''}<div class="lapor"></div></div></div>
        <button class="tombol" id="lanjut-soal" type="button">Lanjut</button>`;
      if (data.lapor) pasangLapor(um.querySelector('.lapor'), (alasan) => data.lapor(buatLaporan({ level: data.level, hari: s.hari ?? hari, soal: s, pilih, alasan })));
      await klik('#lanjut-soal');
      hentikanSuara();
    }
    persen(1);
    return { benar, total: paket.length };
  }

  async function sesiKuis() {
    const dibuka = kataDipelajari(data, hari, progres), penuh = dibuka.length === kataHari.length;   // Hari 1 ringan: hanya kata yang sudah dibuka
    const jlpt = penuh ? soalKosakata(data.kosakataSoal, hari, acak) : [];
    const paket = [...buatPaket(dibuka, (dibuka.length <= 10 && !penuh ? 5 : 10) - jlpt.length, kolam, acak, salah.sering(), opsiSoal), ...jlpt];
    if (!paket.length) return { selesai: true };
    const h = await jalankanSoal(paket);
    badan.innerHTML = `<div class="hasil">${ollie(h.benar / h.total >= 0.7 ? 'party' : 'happy', 120)}<h1>Kuis selesai</h1><p class="skor">${h.benar} dari ${h.total} benar</p></div>
      <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
    suara.bunyi('langkah');
    await klik('#lanjut-hasil');
    return { selesai: true };
  }

  // --- kartu kecil arti kata di bacaan, dengan tombol simpan ke Kamusku
  const tutupKata = () => { const l = el.querySelector('.kata-lembar'); if (l) l.remove(); badan.querySelectorAll('.ketuk.pilih').forEach((x) => x.classList.remove('pilih')); };
  function pasangKetuk(kb) {
    const buka = (x) => {
      tutupKata(); x.classList.add('pilih'); suara.bunyi('pop');
      const [tulis, kana, arti] = kb.kata[Number(x.dataset.kata)], kotak = document.createElement('div');
      kotak.className = 'kata-lembar'; kotak.setAttribute('role', 'dialog'); kotak.setAttribute('aria-label', 'Arti ' + tulis);
      const gambar = () => {
        const ada = data.kamus.ada(tulis);
        kotak.innerHTML = `<div class="kl-atas"><div><b lang="ja">${esc(tulis)}</b>${kana && kana !== tulis ? `<small lang="ja">${esc(kana)}</small>` : ''}</div>${tombolUcap(kana || tulis)}<button class="tutup" type="button" aria-label="Tutup">×</button></div>
          <p>${esc(arti)}</p><button class="tombol ${ada ? 'abu' : ''}" id="simpan-kata" type="button">${ada ? '✓ Tersimpan · Hapus' : 'Simpan ke Kamusku'}</button>`;
        kotak.querySelector('.tutup').addEventListener('click', tutupKata);
        kotak.querySelector('.ucap').addEventListener('click', (ev) => { ev.stopPropagation(); ucapKata(kana || tulis); });
        kotak.querySelector('#simpan-kata').addEventListener('click', () => { if (ada) data.kamus.hapus(tulis); else data.kamus.simpan({ tulis, kana, arti }); suara.bunyi(ada ? 'klik' : 'benar'); gambar(); });
      };
      gambar(); el.appendChild(kotak);
    };
    badan.querySelector('.teks-bacaan').addEventListener('click', (ev) => { const x = ev.target.closest('.ketuk'); if (x) buka(x); else tutupKata(); });
    badan.querySelector('.teks-bacaan').addEventListener('keydown', (ev) => { const x = ev.target.closest('.ketuk'); if (x && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); buka(x); } });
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
    await siapkanFuri();
    const kb = data.kamus ? await tahan(data.kamus.muat()) : null;                    // kata yang bisa diketuk; gagal dimuat = bacaan biasa
    const isiTeks = kb ? e.teks.split('\n').map((t) => htmlKetuk(htmlFurigana(t, furi), kb.baris[t])).join('<br>') : htmlFurigana(e.teks, furi);
    badan.innerHTML = `<div class="bacaan"><div class="bacaan-atas"><h1>${htmlFurigana(e.judul, furi)}</h1>${tombolFuri()}</div><div class="teks-bacaan" lang="ja">${isiTeks}</div>${isiTeks.includes('class="ketuk"') ? '<div class="redup petunjuk-ketuk">Ketuk kata bergaris untuk lihat artinya.</div>' : ''}
        <div class="terjemah" id="terjemah" hidden>${esc(e.arti).replace(/\n/g, '<br>')}</div>
        <div class="baris-tombol"><button class="tombol abu" id="dengar-bacaan" type="button">🔊 Dengarkan</button><button class="tombol abu" id="lihat-arti" type="button">Lihat terjemahan</button></div>
        <div class="kata-hari"><small>Kata hari ini di bacaan</small>${chips}</div></div>
      <div class="aksi2"><button class="tombol" id="mulai-soal" type="button">Jawab soal</button></div>`;
    const dengar = badan.querySelector('#dengar-bacaan'); let putaran = 0;
    const siap = () => { dengar.textContent = '🔊 Dengarkan'; dengar.classList.remove('main'); };
    dengar.addEventListener('click', async () => {
      const g = ++putaran;
      if (dengar.classList.contains('main')) { hentikanSuara(); siap(); return; }
      dengar.textContent = '⏹ Berhenti'; dengar.classList.add('main');
      await ucapKalimat(pecahKalimat(e.teks));
      if (g === putaran) siap();
    });
    badan.querySelector('#lihat-arti').addEventListener('click', (ev) => {
      const t = badan.querySelector('#terjemah'); t.hidden = !t.hidden;
      ev.currentTarget.textContent = t.hidden ? 'Lihat terjemahan' : 'Sembunyikan terjemahan';
      suara.bunyi('klik');
    });
    if (kb) pasangKetuk(kb);
    await klik('#mulai-soal');
    tutupKata();
    putaran++; hentikanSuara();
    ungkapBerikutnya(badan, { warna: WARNA.dokkai });
    suara.bunyi('klik');
    const paket = [...e.soal.map((_, i) => soalDokkai(e, i, acak)), ...ulangDokkai({ data, tempo: salah.daftarTempo(), hari }, acak)];
    const h = await jalankanSoal(paket);
    badan.innerHTML = `<div class="hasil">${ollie(h.benar === h.total ? 'party' : 'happy', 120)}<h1>Dokkai selesai</h1><p class="skor">${h.benar} dari ${h.total} benar</p></div>
      <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
    suara.bunyi('langkah');
    await klik('#lanjut-hasil');
    return { selesai: true };
  }

  // --- layar: choukai (3 soal dengar). Tanpa suara di perangkat, teksnya ditampilkan supaya langkah tetap bisa selesai.
  const tanpaSuara = (paket) => (bisaUcap() ? paket : paket.map((s) => (s.suara ? { ...s, sembunyi: false, tanya: `${s.contoh}\n${s.tanya}`, label: s.label + ' (perangkat ini tidak punya suara)' } : s)));
  async function sesiChoukai() {
    bukaKunciSuara();                                // masih dalam ketukan tombol Mulai
    const [bahan, harian] = await tahan(Promise.all([data.muatDialog ? data.muatDialog() : {}, data.muatChoukai ? data.muatChoukai() : null]));
    let paket = paketChoukai({ hari, harian, dialog: bahan[data.level], cepat: data.tanggapCepat, kotoba: kataHari, kolam }, acak);
    if (!paket.length) return { selesai: true };
    paket = tanpaSuara([...paket, ...ulangChoukai({ harian, tempo: salah.daftarTempo(), hari }, acak)]);
    const h = await jalankanSoal(paket);
    badan.innerHTML = `<div class="hasil">${ollie(h.benar === h.total ? 'party' : 'happy', 120)}<h1>Choukai selesai</h1><p class="skor">${h.benar} dari ${h.total} benar</p></div>
      <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
    suara.bunyi('langkah');
    await klik('#lanjut-hasil');
    return { selesai: true };
  }

  async function sesiUlang() {
    bukaKunciSuara();
    const tempo = salah.daftarTempo(), { bahan } = kataUlang(data, hari, tempo);
    const harian = data.muatChoukai && tempo.some((k) => k.startsWith('ck:')) ? await tahan(data.muatChoukai()) : null;   // hanya diunduh bila ada yang perlu diulang
    const paket = [...buatPaket(bahan, 20, kolam, acak, salah.sering(), opsiSoal), ...ulangDokkai({ data, tempo }, acak), ...tanpaSuara(ulangChoukai({ harian, tempo }, acak))];
    if (!paket.length) return { selesai: true };
    const h = await jalankanSoal(paket);
    badan.innerHTML = `<div class="hasil">${ollie(h.benar / h.total >= 0.7 ? 'party' : 'happy', 120)}<h1>Ulang selesai</h1><p class="skor">${h.benar} dari ${h.total} benar</p><p class="redup">Soal yang salah akan muncul lagi di ulang berikutnya.</p></div>
      <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
    suara.bunyi('langkah');
    await klik('#lanjut-hasil');
    return { selesai: true };
  }

  /** Gerbang nilai yang sama untuk Tes kemarin, soal bunpou, dan kuis kanji: lulus bila >= BATAS_LULUS, soal diacak ulang bila belum. */
  async function sesiGerbang(buat, lulusTeks) {
    for (;;) {
      const paket = buat();
      if (!paket.length) return { selesai: true };
      const h = await jalankanSoal(paket);
      const ok = lulus(h.benar, h.total);
      const perlu = butuhBenar(h.total);
      badan.innerHTML = `<div class="hasil">${ollie(ok ? 'party' : 'oops', 120)}<h1>${ok ? 'Lulus!' : 'Belum lulus'}</h1>
          <p class="skor">${h.benar} dari ${h.total} benar (${Math.round((h.benar / h.total) * 100)}%)</p>
          <p class="redup">${ok ? lulusTeks : `Butuh minimal ${perlu} benar. Soalnya diacak ulang, coba lagi!`}</p></div>
        <div class="aksi2"><button class="tombol" id="${ok ? 'lanjut-hasil' : 'ulang'}" type="button">${ok ? 'Lanjut' : 'Coba lagi'}</button></div>`;
      suara.bunyi(ok ? 'langkah' : 'salah');
      await klik(ok ? '#lanjut-hasil' : '#ulang');
      if (ok) return { selesai: true };
    }
  }
  const sesiTes = () => sesiGerbang(() => paketTesKemarin({ data, hari, progres, kolam, acak, sering: salah.sering(), sejarah: salah.sejarah ? salah.sejarah() : null, opsiSoal }), 'Sesi hari ini sudah terbuka.');

  // --- soal bunpou ★: langkah wajib dengan gerbang nilai yang sama (tidak bisa dilewati)
  const EKSTRA = {
    'bunpou-soal': () => paketHarian(bankDipelajari(data.bunpouSoal, progres), hari, data.hari(hari).bunpou.length > 0, acak, salah.sejarah ? salah.sejarah() : null),
  };
  async function sesiEkstra(id) {
    const r = await sesiGerbang(EKSTRA[id], 'Langkah berikutnya sudah terbuka.');
    persen(1);
    return r;
  }

  async function jalankan(l) {
    if (l === 'tes') return sesiTes();
    if (l === 'sesi1' || l === 'sesi2' || l === 'sesi3') return sesiKartu(Number(l.slice(4)) - 1);
    if (l === 'bunpou') return sesiBunpou();
    if (EKSTRA[l]) return sesiEkstra(l);
    if (l === 'kuis') return sesiKuis();
    if (l === 'ulang') return sesiUlang();
    if (l === 'dokkai') return sesiDokkai();
    if (l === 'choukai') return sesiChoukai();
    return { selesai: false };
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
      if (it.w && otomatis()) ucapKata(it.w);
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
        ungkapBerikutnya(badan);
        await kartuHuruf(latihan.kartu);
      }
      const paket = latihan.paket || buatPaket(latihan.bahan, latihan.jumlah || 20, kolam, acak, salah.sering());
      if (paket.length) {
        const h = await jalankanSoal(paket);
        const ok = lulus(h.benar, h.total);
        hasil = { benar: h.benar, total: h.total, lulus: ok };
        badan.innerHTML = `<div class="hasil">${ollie(ok ? 'party' : 'oops', 120)}<h1>${latihan.kartu ? (ok ? 'Lulus!' : 'Belum lulus') : esc(latihan.judul) + ' selesai'}</h1><p class="skor">${h.benar} dari ${h.total} benar</p>
          ${latihan.kartu ? `<p class="redup">${ok ? 'Pelajaran berikutnya sudah terbuka.' : 'Butuh minimal ' + butuhBenar(h.total) + ' benar. Coba lagi ya!'}</p>` : latihan.pesan ? `<p class="redup">${esc(latihan.pesan)}</p>` : ''}</div>
          <div class="aksi2"><button class="tombol" id="selesai-latihan" type="button">Selesai</button></div>`;
        suara.bunyi(ok || !latihan.kartu ? 'langkah' : 'salah');
        await klik('#selesai-latihan');
      }
    } catch (e) { if (e !== TUTUP) throw e; } finally { el.remove(); }
    return hasil;
  }
  const sudahBeres = !berikut(), adaTambahan = !!berikutTambahan();
  try {
    let l = dari && semua.includes(dari) ? dari : berikut() || berikutTambahan() || wajib[wajib.length - 1], pertama = true;   // semua beres: ulangi kuisnya
    // Gerbang: sesi kosakata menunggu Tes kemarin, lalu berurutan pagi -> siang -> malam.
    for (;;) {
      if (!l) break;
      l = pintuMasuk(l, semua, sudah());
      badan.innerHTML = `<div class="hasil">${ollie('cheer', 110)}<h1>${JUDUL[l]}</h1></div><div class="aksi2"><button class="tombol" id="mulai" type="button">Mulai</button></div>`;
      persen(0);
      if (pertama) { ungkap(el, { warna: WARNA[l] }); pertama = false; } else ungkap(badan, { warna: WARNA[l] });
      await klik('#mulai');
      suara.bunyi('klik');
      ungkapBerikutnya(badan, { warna: WARNA[l] });
      const h = await jalankan(l);
      if (!h.selesai) break;
      const mengulang = sudah().includes(l), barusan = l;
      progres.tandai(hari, l);
      l = berikut();
      if (!l && !(sudahBeres && mengulang) && berikutTambahan()) {      // Hari 1: yang wajib beres, sisanya pilihan
        const awal = barusan === 'kuis';
        l = berikutTambahan();
        if (awal) suara.bunyi('hari'); else suara.bunyi('langkah');
        badan.innerHTML = `${awal ? sakura() : ''}<div class="hasil beres">${ollie(awal ? 'party' : 'happy', awal ? 140 : 120)}<h1>${awal ? 'Hari pertama beres!' : JUDUL[barusan] + ' beres!'}</h1>
            <p class="redup">${awal ? 'Kata-kata pertamamu sudah masuk. Besok lanjut ke Hari 2 dengan materi lengkap. Masih semangat? Ada materi tambahan.' : 'Berikutnya: ' + JUDUL[l]}</p></div>
          <div class="aksi2 kn-tumpuk">${awal ? '<button class="tombol" id="ke-peta" type="button">Ke peta</button><button class="tombol abu" id="lanjut-tambahan" type="button">Lanjut materi tambahan</button>'
            : '<button class="tombol" id="lanjut-hasil" type="button">Lanjut</button><button class="tombol abu" id="ke-peta" type="button">Ke peta</button>'}</div>`;
        persen(1);
        const terus = await tahan(new Promise((r) => { badan.querySelector('#ke-peta').addEventListener('click', () => r(false), { once: true }); badan.querySelector('#lanjut-tambahan, #lanjut-hasil').addEventListener('click', () => r(true), { once: true }); }));
        suara.bunyi('klik');
        if (!terus) return;
        continue;
      }
      if (!l) break;
      badan.innerHTML = `<div class="hasil">${ollie('happy', 120)}<h1>${JUDUL[wajib[wajib.indexOf(l) - 1]] || 'Langkah'} beres!</h1><p class="redup">Berikutnya: ${JUDUL[l]}</p></div>
        <div class="aksi2"><button class="tombol" id="lanjut-hasil" type="button">Lanjut</button></div>`;
      suara.bunyi('langkah');
      await klik('#lanjut-hasil');
    }
    if (sudahBeres && !(adaTambahan && !berikutTambahan())) return;
    // hari beres
    if (saatBeres) saatBeres();
    suara.bunyi('hari');
    badan.innerHTML = `${sakura()}<div class="hasil beres">${ollie('party', 140)}<h1>Hari ${hari} beres!</h1><p class="redup">${hari > jumlahHari ? 'Ulangan hari ini selesai. Jaga ingatanmu sampai hari ujian!' : 'Semua langkah hari ini selesai. Sampai besok!'}</p>${kabarTerbang && kabarTerbang() ? `<p class="kabar-terbang">✈ ${kabarTerbang()}</p>` : ''}</div>
      <div class="aksi2">${kerja ? `<a class="tombol kedua" id="ke-kerja" href="${kerja}">Bonus: kerja sambilan (koin dobel)</a>` : ''}<button class="tombol" id="ke-peta" type="button">Ke peta</button></div>`;
    persen(1);
    await klik('#ke-peta');
  } catch (e) {
    if (e !== TUTUP) throw e;
  } finally {
    el.remove();
  }
}
