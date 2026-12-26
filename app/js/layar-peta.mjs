// Layar Peta: kartu hitung mundur + jalur node + Ollie + tombol "Lanjut hari ini".
import { hitungPeta, tataLetak, runtun, hariGeser } from './peta.mjs';
import { langkahWajib, urutHari1, WAJIB_HARI_1 } from './progres.mjs';
import { jumlahTersedia } from './bunpou-soal.mjs';
import { maskot } from './maskot.mjs';
import { zonaPeta, svgLatar, gradienPeta } from './latar-peta.mjs';

const BARIS = 84, ATAS = 40, LEBAR_MIN = 300, LEBAR_MAKS = 520;
const CEKLIS = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ULANG = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 10-2.3 5.7"/><path d="M20 5v5h-5"/></svg>';
const BENDERA = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 5c4-2 6 2 10 0 2-1 3-1 4-.5v8c-1-.5-2-.5-4 .5-4 2-6-2-10 0"/></svg>';

/** Semua langkah satu hari, berurutan. Di Hari 1 yang wajib lebih dulu, sisanya tambahan. */
export const semuaLangkah = (data, hari) => {
  if (hari > data.jumlahHari) return ['ulang'];          // fase ulang: satu langkah Ulang cerdas
  const d = data.hari(hari);
  const bp = jumlahTersedia(data.bunpouSoal, hari);
  const semua = langkahWajib(hari, {
    adaBunpou: d.bunpou.length > 0, adaDokkai: d.adaDokkai,
    adaBunpouSoal: bp.lengkapi + bp.bintang > 0, adaChoukai: true,
  });
  return hari === 1 ? urutHari1(semua) : semua;
};
/** Langkah yang harus selesai supaya hari itu dianggap beres. */
export const wajibHari = (data, hari) => (hari === 1 ? WAJIB_HARI_1 : semuaLangkah(data, hari));
/** Langkah tambahan Hari 1 yang belum dikerjakan (hanya setelah yang wajib beres). */
export const sisaTambahan = (data, progres) => (progres.hariBeres(1, WAJIB_HARI_1) ? semuaLangkah(data, 1).filter((l) => !progres.selesaiLangkah(1).includes(l)) : []);

export const tglIndah = (d) => new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(d);

/** Pasang layar Peta ke `el`. `k` = konteks dari main.mjs. */
export function renderPeta(el, k) {
  const { data, progres, hariIni, hariUjianKe, level, ujian } = k;
  const selesai = [];
  for (let h = 1; h <= Math.max(data.jumlahHari, hariUjianKe - 1); h++) if (progres.hariBeres(h, wajibHari(data, h))) selesai.push(h);
  const rt = runtun(selesai, hariIni);
  const p = hitungPeta({ jumlahHari: data.jumlahHari, hariIni, hariUjianKe, selesai });
  const urut = [...p.node].reverse();                       // masa depan di atas
  const tinggi = ATAS * 2 + (urut.length - 1) * BARIS + 60;
  const fMateri = Math.min(1, (data.jumlahHari + 0.5) / urut.length);   // bagian tinggi untuk materi; di atasnya (ulang + ujian) angkasa
  const tampil = (n) => (n.fase === 'ulang' && n.status === 'tertinggal' ? 'ulang' : n.status);

  const langkahHariIni = wajibHari(data, hariIni);
  const sisaLangkah = langkahHariIni.filter((l) => !progres.selesaiLangkah(hariIni).includes(l)).length;
  const tambahan = hariIni <= 7 ? sisaTambahan(data, progres).length : 0;   // ditawarkan selama minggu pertama
  const tertinggal = p.node.filter((n) => n.status === 'tertinggal' && n.fase === 'materi');
  const geser = k.geserJadwal && hariIni <= data.jumlahHari ? hariGeser(hariIni, tertinggal.length ? tertinggal[0].hari : null) : 0;
  let ekspresi = 'cheer', ucapan = `Ayo, tinggal ${sisaLangkah} langkah lagi!`;
  if (k.sibuk && k.sibuk.hariIni) { ekspresi = 'happy'; ucapan = 'Istirahat dulu, besok lanjut lagi!'; }
  else if (hariIni > data.jumlahHari) { ekspresi = 'happy'; ucapan = 'Fase ulang: jaga ingatanmu!'; }
  else if (sisaLangkah === 0) { ekspresi = 'party'; ucapan = 'Hari ini beres!'; }
  else if (hariIni === 1 && sisaLangkah === wajibHari(data, 1).length) ucapan = 'Hari pertama ringan: 2 langkah saja!';
  else if (tertinggal.length) { ekspresi = 'sleepy'; ucapan = `Hari ${tertinggal[0].hari} masih tertinggal…`; }

  /** Gambar garis dan node untuk lebar `LEBAR` (px). */
  const bangunPeta = (LEBAR) => {
    const posisi = tataLetak(urut.length, LEBAR, { baris: BARIS, atas: ATAS }).map((q, i) => ({ n: urut[i], ...q }));
    let garis = '';
    for (let i = 0; i < posisi.length - 1; i++) {
      const a = posisi[i], b = posisi[i + 1], st = tampil(b.n);
      const gaya = st === 'selesai' ? 'stroke="#58cc02" stroke-width="7"'
        : st === 'tertinggal' ? 'stroke="#ff9600" stroke-width="6" stroke-dasharray="1 12"'
        : st === 'ulang' ? 'stroke="#1cb0f6" stroke-width="6" stroke-dasharray="1 12"'
        : 'stroke="#d9d9d9" stroke-width="6" stroke-dasharray="1 13"';
      garis += `<path d="M${a.cx} ${a.cy} C${a.cx} ${a.cy + 42} ${b.cx} ${b.cy - 42} ${b.cx} ${b.cy}" fill="none" stroke-linecap="round" ${gaya}/>`;
    }
    let nodes = '';
    for (const { n, cx, cy } of posisi) {
      const st = tampil(n), besar = n.status === 'hari-ini' || n.status === 'ujian';
      const s = n.status === 'ujian' ? 84 : besar ? 64 : 46;
      const isi = st === 'selesai' ? CEKLIS : st === 'ujian' ? BENDERA : st === 'ulang' ? ULANG : n.hari;
      const kiri = cx > LEBAR / 2;
      const sub = st === 'selesai' ? 'Selesai' : st === 'tertinggal' ? 'Tertinggal' : st === 'hari-ini' ? 'Hari ini' : st === 'ujian' ? 'Hari ujian' : st === 'ulang' ? 'Ulang' : 'Terkunci';
      const judul = st === 'ujian' ? 'Hari ujian' : `Hari ${n.hari}`;
      const ruang = Math.max(48, Math.min(96, kiri ? cx - s / 2 - 14 : LEBAR - (cx + s / 2) - 14));
      nodes += `<button class="node${n.status === 'hari-ini' ? ' goyang' : ''}" type="button" data-hari="${n.hari}" data-status="${st}" data-fase="${n.fase}" aria-label="${judul}, ${sub}" style="left:${cx - s / 2}px;top:${cy - s / 2}px;width:${s}px;height:${s}px;font-size:${s > 50 ? 22 : 15}px">${isi}</button>`;
      nodes += `<div class="label" style="width:${ruang}px;top:${cy - 16}px;${kiri ? `right:${LEBAR - (cx - s / 2) + 10}px;text-align:right` : `left:${cx + s / 2 + 10}px`}"><b>${judul}</b>${sub}</div>`;
    }
    return { posisi, html: `<svg width="${LEBAR}" height="${tinggi}" viewBox="0 0 ${LEBAR} ${tinggi}" aria-hidden="true">${garis}</svg>${nodes}` };
  };

  const ujianTeks = tglIndah(ujian);
  el.innerHTML = `
    <div class="kepala">
      <div class="baris"><h1>🗺️ Peta <span class="pil biru">${level}</span></h1><span class="runtun" id="runtun" title="Rekor ${rt.terbaik} hari">🔥 ${rt.sekarang} hari beruntun</span></div>
      <div class="kartu">
        <div class="hitung">
          <div><span class="angka">${p.sisaHari}</span> <span class="redup">hari lagi</span></div>
          <div class="redup" style="text-align:right">JLPT ${level}<br><b style="color:var(--teks)">${ujianTeks}</b></div>
        </div>
        <div class="bar"><i style="width:${p.persen}%"></i></div>
        <div class="baris redup"><span>Hari ${Math.min(hariIni, data.jumlahHari)} dari ${data.jumlahHari} materi</span><span>${p.persen}%</span></div>
      </div>
      ${k.terbang ? `<button class="strip-terbang" id="terbang" type="button"><i aria-hidden="true">✈</i><span><b>${k.terbang.teks}</b><small>${k.terbang.sub}</small></span>${k.terbang.persen === null ? '' : `<em class="bar"><i style="width:${k.terbang.persen}%"></i></em>`}</button>` : ''}
    </div>
    <div class="petawrap"><div class="peta" id="peta"><div class="peta-latar" id="peta-latar"><div class="peta-isi" id="peta-isi" style="height:${tinggi}px"></div></div></div>
      <div class="ollie"><div class="gelembung">${ucapan}</div>${maskot(ekspresi, 64)}</div>
    </div>
    <div class="aksi"><button class="tombol" id="lanjut" type="button">${hariIni === 1 && tambahan ? 'Lanjut materi tambahan' : 'Lanjut hari ini'}</button>
      ${tambahan && !(hariIni === 1) ? `<button class="tombol abu" id="tambahan" type="button">Materi tambahan Hari 1 (${tambahan} langkah)</button>` : ''}
      ${geser ? `<button class="tombol abu" id="geser" type="button">Tertinggal ${geser} hari? Mulai lagi dari Hari ${hariIni - geser}</button>` : ''}
      ${k.sibuk && k.sibuk.boleh && !geser ? '<button class="sibuk" id="sibuk" type="button">Lagi sibuk? 5 menit aja</button>' : ''}
      <div class="redup" style="text-align:center">${k.sibuk && k.sibuk.hariIni ? `Mode sibuk dipakai hari ini. Besok Hari ${hariIni + 1}.` : hariIni === 1 && tambahan ? 'Sampai besok! Materi tambahan boleh dilewati.' : `Hari ${hariIni} · ${sisaLangkah} langkah tersisa`}</div></div>
    <aside class="panel" id="panel" aria-live="polite"></aside>`;
  el.classList.add('peta-layar');

  if (k.terbang) el.querySelector('#terbang').addEventListener('click', () => { k.suara.bunyi('klik'); k.terbang.buka(); });
  const gulir = el.querySelector('#peta');
  const lebar = Math.max(LEBAR_MIN, Math.min(LEBAR_MAKS, gulir.clientWidth || 390));
  const { posisi, html } = bangunPeta(lebar);
  const isiPeta = el.querySelector('#peta-isi');
  isiPeta.style.width = lebar + 'px';
  isiPeta.innerHTML = html;

  // Latar penuh layar (ponsel): peta menempati seluruh layar, kepala dan tombol jadi bilah kaca di atasnya.
  const penuh = !!(window.matchMedia && matchMedia('(max-width:899px) and (min-height:521px)').matches);
  const kepalaEl = el.querySelector('.kepala'), aksiEl = el.querySelector('.aksi');
  const kotakEl = el.getBoundingClientRect();
  const pt = penuh ? Math.round(kepalaEl.getBoundingClientRect().bottom - kotakEl.top) + 12 : 0;
  const pb = penuh ? Math.round(kotakEl.bottom - aksiEl.getBoundingClientRect().top) + 12 : 0;
  const total = tinggi + pt + pb;
  const f = Math.min(1, (pb + fMateri * tinggi) / total);              // bagian tinggi untuk perjalanan materi; di atasnya angkasa
  const latar = el.querySelector('#peta-latar');
  latar.style.height = total + 'px';
  latar.style.paddingTop = pt + 'px';
  latar.style.background = gradienPeta(f);
  if (penuh) { el.querySelector('.ollie').style.bottom = (pb - 2) + 'px'; }
  latar.insertAdjacentHTML('afterbegin', svgLatar(Math.max(lebar, gulir.clientWidth || lebar), total, { diam: !k.gerak, f }));
  el.querySelectorAll('.label').forEach((lb) => { lb.dataset.zona = zonaPeta((total - (pt + parseFloat(lb.style.top) + 16)) / (total * f)); });

  const sekarang = posisi.find((x) => x.n.status === 'hari-ini') || posisi[posisi.length - 1];
  gulir.scrollTop = Math.max(0, sekarang.cy + pt - gulir.clientHeight / 2);

  if (k.gerak && typeof IntersectionObserver === 'function') ungkapSaatGulir(el, gulir, { atas: pt, bawah: pb });

  const klik = (hari, node) => { k.suara.bunyi('pop'); if (k.gerak) efek(node); k.bukaLembar(hari); };
  el.querySelectorAll('.node').forEach((b) => b.addEventListener('click', () => {
    const st = b.dataset.status;
    if (st === 'terkunci' || st === 'ujian') return;
    klik(Number(b.dataset.hari), b);
  }));
  el.querySelector('#lanjut').addEventListener('click', () => { k.suara.bunyi('klik'); k.mulai(hariIni); });
  const tombolTambahan = el.querySelector('#tambahan');
  if (tombolTambahan) tombolTambahan.addEventListener('click', () => { k.suara.bunyi('klik'); k.mulai(1); });
  const tombolSibuk = el.querySelector('#sibuk');
  if (tombolSibuk) tombolSibuk.addEventListener('click', () => { if (window.confirm(`Hari ini cukup 10 soal ulang. Materi Hari ${hariIni} pindah ke besok dan runtunmu tetap aman. Jatah minggu ini: ${k.sibuk.sisa} kali lagi.`)) { k.suara.bunyi('klik'); k.sibuk.mulai(); } });
  const tombolGeser = el.querySelector('#geser');
  if (tombolGeser) tombolGeser.addEventListener('click', () => { if (window.confirm(`Geser jadwal ${geser} hari? Hari ini jadi Hari ${hariIni - geser}. Progres tidak hilang.`)) k.geserJadwal(geser); });
}

function efek(node) {
  node.animate([{ transform: 'scale(1)' }, { transform: 'scale(.82)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
  const r = document.createElement('span');
  r.className = 'ring';
  node.appendChild(r);
  setTimeout(() => r.remove(), 800);
}

/** Efek scroll reveal: node dan labelnya muncul (membesar + memudar masuk) saat masuk layar waktu peta digulir. */
function ungkapSaatGulir(el, gulir, { atas, bawah }) {
  // Area pandang = di antara bilah kaca atas dan bawah, supaya efek tidak terjadi di balik bilah.
  const io = new IntersectionObserver((daftar) => {
    for (const e of daftar) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('tampil');
      io.unobserve(e.target);
    }
  }, { root: gulir, rootMargin: `-${atas + 24}px 0px -${bawah + 24}px 0px`, threshold: 0.6 });
  el.querySelectorAll('.node, .label').forEach((x) => { x.classList.add('rv'); io.observe(x); });
  // Layar pertama juga ikut muncul bertahap, dari bawah ke atas.
  requestAnimationFrame(() => el.querySelectorAll('.rv.tampil').forEach((x, i) => { x.style.transitionDelay = `${Math.min(i, 12) * 45}ms`; }));
}
