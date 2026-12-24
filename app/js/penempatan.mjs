// Tes penempatan: maksimal 16 soal (8 setara N5, lalu 8 setara N4) untuk menyarankan tingkat. Tidak memengaruhi progres atau statistik.
import { buatSoal, tipeTersedia, uraiKata } from './soal.mjs';
import { paketBunpou } from './bunpou-soal.mjs';
import { maskot } from './maskot.mjs';

/** Kata inti tiap tingkat, dipilih tangan: kata yang lazim di tingkat itu dan artinya tidak saling mirip (jadi aman sebagai pengecoh). */
export const KATA_INTI = {
  N5: ['学校', '水', '先生', '新しい', '電車', '昨日', '高い', '買う', '友達', '天気', '起きる', '小さい', '駅', '食べる', '飲む', '読む', '病院', '猫', '雨', '朝', '書く', '古い', '花', '車', '休む'],
  N4: ['準備', '予約', '経験', '必要', '急ぐ', '届ける', '優しい', '説明', '約束', '壊れる', '決める', '会議', '習慣', '安全', '調べる', '引っ越す', '台風', '空港', '将来', '捨てる', '比べる', '地震', '運転', '趣味', '増える', '迎える', '遠慮'],
};
export const SOAL_KATA = 5, SOAL_BUNPOU = 3, LULUS = 6;
const JUMLAH = SOAL_KATA + SOAL_BUNPOU, JENIS = ['jp-id', 'kanji-kana', 'arti-kanji', 'id-jp', 'kanji-arti'];
const kocok = (a, acak) => a.map((x) => [acak(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

/** 8 soal satu tingkat. `kartu` = isi data-nX.json, `bank` = bunpou-soal tingkat itu. Murni. */
export function paketPenempatan(level, kartu, bank, acak = Math.random) {
  const inti = KATA_INTI[level].map((f) => kartu.find((k) => k.jenis !== 'bunpou' && uraiKata(k).front === f)).filter(Boolean);
  const kata = [];
  for (const k of kocok(inti, acak)) {
    if (kata.length === SOAL_KATA) break;
    const t = JENIS[kata.length], s = buatSoal(k, tipeTersedia(k).includes(t) ? t : 'jp-id', inti, acak);
    if (s) kata.push(s);
  }
  return [...kata, ...paketBunpou(bank, 999, { lengkapi: SOAL_BUNPOU, bintang: 0 }, acak)];
}

/** Jalannya tes: berhenti begitu satu tingkat pasti lulus atau pasti tidak. Lulus N5 -> soal N4; lulus N4 -> N3. Murni. */
export function jalannyaTes(paket) {
  const urut = ['N5', 'N4'];
  let i = 0, no = 0, benar = 0, salah = 0, total = 0, hasil = null;
  return {
    kini: () => (hasil ? null : paket[urut[i]][no]),
    hasil: () => hasil,
    maju: () => Math.min(1, (i * JUMLAH + no) / (urut.length * JUMLAH)),
    jawab(betul) {
      if (hasil) return;
      no++; total++; if (betul) benar++; else salah++;
      if (benar >= LULUS) { if (++i === urut.length) hasil = { level: 'N3', total }; no = 0; benar = 0; salah = 0; }
      else if (salah > JUMLAH - LULUS) hasil = { level: urut[i], total };
    },
  };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ALASAN = {
  N5: 'Mulai dari dasar dulu biar pondasinya kuat. Belum bisa baca kana juga tidak apa-apa.',
  N4: 'Dasar N5-mu sudah kuat. Lanjut dari N4.',
  N3: 'Dasar N5 dan N4-mu sudah kuat. Kamu siap mulai N3.',
};

/** Bahan tes dari aset/v2/penempatan.json (dibuat tools/bangun-ringkas.mjs): kecil, supaya cepat terbuka di halaman depan. */
export const muatBahan = (dasar) => fetch(dasar + 'aset/v2/penempatan.json').then((r) => { if (!r.ok) throw new Error('gagal'); return r.json(); })
  .then((j) => ({ N5: paketPenempatan('N5', j.N5.kartu, j.N5), N4: paketPenempatan('N4', j.N4.kartu, j.N4) }));

/** Tampilkan tes di atas `root`. Hasil: tingkat yang diterima ('N5'|'N4'|'N3') atau null bila ditutup / memilih sendiri. `muat()` memberi { N5, N4 }.
 * `judul`, `selesaiTes(level)`, dan `tombol(level)` ([teks utama, teks kedua, aksi tombol kedua]) dipakai halaman tes publik (tes/). */
export function mulaiPenempatan(root, { suara, muat, judul = 'Tes penempatan', selesaiTes = null, tombol = null }) {
  return new Promise((selesai) => {
    const el = document.createElement('div');
    el.className = 'alur'; el.id = 'penempatan'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Tes penempatan');
    el.innerHTML = '<div class="alur-atas"><button class="tutup" id="pn-tutup" type="button" aria-label="Tutup">×</button><div class="bar"><i style="width:0%"></i></div></div><div class="alur-badan"></div>';
    root.appendChild(el);
    const badan = el.querySelector('.alur-badan'), bar = el.querySelector('.bar i');
    let buka = true;
    const tutup = (h) => { if (!buka) return; buka = false; suara.bunyi('klik'); el.remove(); selesai(h); };
    el.querySelector('#pn-tutup').addEventListener('click', () => tutup(null));
    const layar = (ekspresi, judul, teks, tombol) => {
      badan.innerHTML = `<div class="hasil">${maskot(ekspresi, 120)}<h1>${judul}</h1><p>${teks}</p></div><div class="aksi2 kn-tumpuk">${tombol.map(([id, n, k = '']) => `<button class="tombol ${k}" id="${id}" type="button">${n}</button>`).join('')}</div>`;
      return tombol.map(([id]) => badan.querySelector('#' + id));
    };
    const soal = (tes) => {
      const s = tes.kini();
      if (!s) return akhir(tes.hasil());
      bar.style.width = Math.round(tes.maju() * 100) + '%';
      badan.innerHTML = `<div class="soal" data-benar="${s.benar}"><div class="kecil">${esc(s.label)}</div><div class="tanya">${esc(s.tanya)}</div>
          <div class="opsi-daftar">${s.pilihan.map((p, i) => `<button class="opsi" type="button" data-i="${i}">${esc(p)}</button>`).join('')}</div></div>
        <div class="aksi2"><button class="tombol abu" id="pn-tidak" type="button">Tidak tahu</button></div>`;
      const jawab = (betul) => { suara.bunyi('pop'); tes.jawab(betul); badan.scrollTop = 0; soal(tes); };
      badan.querySelectorAll('.opsi').forEach((b) => b.addEventListener('click', () => jawab(Number(b.dataset.i) === s.benar), { once: true }));
      badan.querySelector('#pn-tidak').addEventListener('click', () => jawab(false), { once: true });
    };
    const akhir = (h) => {
      const khusus = tombol && tombol(h.level);
      bar.style.width = '100%'; suara.bunyi('langkah');
      const [ya, tidak] = layar('party', `Kamu cocok mulai di ${h.level}`, ALASAN[h.level], [['pn-pakai', khusus ? khusus[0] : `Mulai di ${h.level}`], ['pn-sendiri', khusus ? khusus[1] : 'Pilih tingkat sendiri', 'abu']]);
      if (selesaiTes) selesaiTes(h.level);
      ya.addEventListener('click', () => tutup(h.level)); tidak.addEventListener('click', () => (khusus ? khusus[2](tidak) : tutup(null)));
    };
    const mulai = async () => {
      badan.innerHTML = '<p class="memuat">Menyiapkan soal…</p>';
      let bahan = null;
      try { bahan = await muat(); } catch (e) { /* ditangani di bawah */ }
      if (!buka) return;
      if (!bahan || !['N5', 'N4'].every((lv) => bahan[lv].length === JUMLAH)) {
        const [lagi] = layar('oops', 'Soalnya gagal dimuat', 'Cek koneksi internet, lalu coba lagi.', [['pn-lagi', 'Coba lagi']]);
        return lagi.addEventListener('click', mulai);
      }
      soal(jalannyaTes(bahan));
    };
    const [awal] = layar('cheer', judul, 'Maksimal 16 soal, tanpa nilai. Kalau tidak tahu, pilih <b>Tidak tahu</b> saja supaya sarannya pas.', [['pn-mulai', 'Mulai']]);
    awal.addEventListener('click', () => { suara.bunyi('klik'); mulai(); });
  });
}
