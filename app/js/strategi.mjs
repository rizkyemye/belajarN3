// Latihan > Strategi ujian: batas lulus, waktu, dan urutan mengerjakan JLPT per tingkat.
// Batas lulus dan waktu dari jlpt.jp (guideline/testsections, guideline/results); target aman dan pembagian menit adalah saran kami.

const MINI = { bahasa: ['Pengetahuan bahasa', '文字・語彙・文法'], baca: ['Membaca', '読解'], gabung: ['Bahasa + membaca', '文字・語彙・文法・読解'], dengar: ['Mendengar', '聴解'] };
export const UJIAN = {
  N5: { lulus: 80, minimum: [['gabung', 38, 120], ['dengar', 19, 60]], waktu: [20, 40, 30], bagi: [14, 22, 4] },
  N4: { lulus: 90, minimum: [['gabung', 38, 120], ['dengar', 19, 60]], waktu: [25, 55, 35], bagi: [18, 32, 5] },
  N3: { lulus: 95, minimum: [['bahasa', 19, 60], ['baca', 19, 60], ['dengar', 19, 60]], waktu: [30, 70, 40], bagi: [22, 43, 5] },
};
export const TOTAL = 180, CADANGAN = 15;

const LATIH = {
  kosakata: ['kosakata', '#latihan'], kanji: ['kanji', '#kanji'], bunpou: ['tata bahasa', '#pustaka'], bacaan: ['bacaan', '#pustaka'], mendengar: ['mendengar', '#latihan'], menulis: ['menulis kalimat', '#latihan'],
};

/** `lemah` = kunci kemampuan terlemah (lihat ringkasStat) atau null. */
export function renderStrategi(el, { level, lemah = null }) {
  const u = UJIAN[level], [mk, mb, md] = u.waktu, [bp, dk, cek] = u.bagi, semua = mk + mb + md, target = u.lulus + CADANGAN, f = lemah && LATIH[lemah];
  const p = (x, dari) => ((x / dari) * 100).toFixed(1) + '%';
  el.innerHTML = `<div class="kepala"><a class="kembali" href="#latihan">‹ Latihan</a><h1>Strategi ujian ${level}</h1><div class="redup">Yang perlu kamu tahu sebelum masuk ruang ujian.</div></div>
    <div class="daftar strategi">
      <div class="kartu" id="st-nilai"><div class="redup">Nilai</div><h2>Lulus ${u.lulus}, incar ${target}</h2>
        <div class="st-skor" role="img" aria-label="Batas lulus ${u.lulus} dan target aman ${target} dari ${TOTAL}"><i style="width:${p(target, TOTAL)}"></i><b style="left:${p(u.lulus, TOTAL)}"></b></div>
        <div class="baris redup"><span>0</span><span>${TOTAL}</span></div>
        <p>Selisih ${CADANGAN} poin itu bantalan kalau ada soal yang meleset.</p>
        <div class="st-min">${u.minimum.map(([k, n, dari]) => `<div><span><b>${MINI[k][0]}</b><small lang="ja">${MINI[k][1]}</small></span><em>minimal ${n} / ${dari}</em></div>`).join('')}</div>
        <p class="st-awas"><b>Hati-hati:</b> satu bagian di bawah minimal berarti tidak lulus, walau totalnya cukup. Jangan tinggalkan bagian yang paling kamu hindari.</p></div>
      <div class="kartu" id="st-waktu"><div class="redup">Waktu</div><h2>${semua} menit, tiga sesi</h2>
        <div class="st-pita" aria-hidden="true"><i style="flex:${mk}">${mk}</i><i style="flex:${mb}">${mb}</i><i style="flex:${md}">${md}</i></div>
        <ol class="st-sesi"><li><b>Kosakata · ${mk} menit</b>Kerjakan cepat. Tidak yakin setelah 30 detik? Pilih satu, tandai, lanjut.</li>
          <li><b>Tata bahasa + bacaan · ${mb} menit</b>Saran pembagian: tata bahasa ${bp} menit, bacaan ${dk} menit, cek ulang ${cek} menit.</li>
          <li><b>Mendengar · ${md} menit</b>Audio diputar sekali saja dan tidak bisa kembali ke soal sebelumnya.</li></ol></div>
      <div class="kartu" id="st-urutan"><div class="redup">Cara mengerjakan</div><h2>Biar nilainya tidak bocor</h2>
        <ul class="st-tips"><li><b>Bacaan: baca soalnya dulu</b>Baru cari jawabannya di teks. Bacaan pendek didahulukan, yang panjang belakangan.</li>
          <li><b>Soal bintang ★: susun semuanya</b>Tulis urutan keempat potongan, baru lihat mana yang jatuh di ★.</li>
          <li><b>Mendengar: pakai jeda</b>Baca pilihan sebelum audio mulai. ${level === 'N3' ? 'Di soal inti pembicaraan (概要理解) dan tanggapan cepat (即時応答)' : 'Di soal tanggapan cepat (即時応答)'} pilihannya hanya terdengar, jadi catat nomor yang kamu curigai benar.</li>
          <li><b>Ketinggalan satu soal? Lepaskan</b>Memikirkan soal yang lewat bikin soal berikutnya ikut hilang.</li>
          <li><b>Jangan ada yang kosong</b>Menebak masih punya peluang benar, mengosongkan tidak.</li>
          <li><b>Cocokkan nomor tiap ganti halaman</b>Bulatan yang geser satu baris bisa merusak satu bagian.</li></ul></div>
      ${f ? `<div class="kartu" id="st-fokus"><div class="redup">Buat kamu</div><p><b>Bagian terlemahmu sekarang: ${f[0]}.</b> Dahulukan ini, supaya nilai minimalnya aman.</p><a class="tombol" href="${f[1]}">Latih ${f[0]}</a></div>` : ''}
      <p class="redup st-sumber">Batas lulus dan waktu: <a href="https://www.jlpt.jp/e/guideline/testsections.html" target="_blank" rel="noopener noreferrer">jlpt.jp</a>, dicek Desember 2026. Target aman dan pembagian menit adalah saran kami. Ikuti petunjuk pengawas kalau berbeda.</p></div>`;
}
