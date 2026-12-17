// Pencocok kalimat mode Bicara + pengurai kartu data. Murni: tanpa DOM/window, bisa dites di Node.
export const AMBANG = 0.6;

// ー sengaja dipertahankan: bagian kata kana (コーヒー), bukan tanda baca.
export function normalisasi(teks) {
  if (typeof teks !== 'string') return '';
  return teks.normalize('NFKC').toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '')
    .replace(/[\u30A1-\u30F6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

export function kemiripan(a, b) {
  const x = Array.from(normalisasi(a)), y = Array.from(normalisasi(b));
  const maks = Math.max(x.length, y.length);
  if (!maks) return 0;
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return 1 - prev[y.length] / maks;
}

// shortcut: batang = buang ekor kana, bukan analisis morfologi (bentuk tak beraturan seperti 来る/くる -> 来/く
// atau 行く/いった tidak tertangani); upgrade ke tabel konjugasi bila banyak salah tolak di pemakaian nyata.
export function batangKata(kanji, yomi) {
  const ekor = /[\u3041-\u309F\u30A0-\u30FF]+$/.exec(kanji)?.[0];
  if (!ekor) return { kanji, yomi };
  const k = kanji.slice(0, -ekor.length);
  const y = yomi.endsWith(ekor) ? yomi.slice(0, -ekor.length) : '';
  return k && y ? { kanji: k, yomi: y } : { kanji, yomi };
}

// Batang bacaan 1 kana (手/て, 住む/す, 気になる/き) hampir selalu ada di kalimat mana pun, jadi tidak boleh jadi bukti.
// Aturan: bukti = batang kanji ada; ATAU transkrip semua kana (tanpa kanji; mic sering begitu) dan mirip furi >= max(ambang, 0.9).
// 0.9 (bukan 0.85): 開ける tanpa 開 jadi "どあをけます" (kana semua) dan masih 0.875 terhadap furinya.
// Batang bacaan >= 2 kana: batang kanji atau batang bacaan ada.
// shortcut: bukti kata utuh tanpa analisis morfologi; transkrip campur kanji/kana tanpa kanji target ditolak
// untuk kata ber-batang 1 kana, upgrade ke pencocokan bacaan per bagian bila itu sering salah tolak.
function kataAda(u, entri, ambang) {
  const b = batangKata(entri.kanji, entri.yomi);
  const bk = normalisasi(b.kanji), by = normalisasi(b.yomi);
  if (Array.from(by).length >= 2) return u.includes(bk) || u.includes(by);
  if (u.includes(bk)) return true;
  return !/\p{Script=Han}/u.test(u) && !!entri.furi && u.includes(by) && kemiripan(u, entri.furi) >= Math.max(ambang, 0.9);
}

// skor = max(kemiripan(ucapan, jp), kemiripan(ucapan, furi)). `furi` (bacaan hiragana jp) opsional; dipakai
// karena mic sering mengembalikan transkrip hiragana semua, yang jauh dari jp berkanji.
export function cocokKalimat(ucapan, entri, ambang = AMBANG) {
  const skor = Math.max(kemiripan(ucapan, entri.jp), entri.furi ? kemiripan(ucapan, entri.furi) : 0);
  const ada = kataAda(normalisasi(ucapan), entri, ambang);
  return { lolos: skor >= ambang && ada, skor, kataAda: ada };
}

export function terbaik(kandidat, entri, ambang = AMBANG) {
  let hasil = { ucapan: '', lolos: false, skor: 0, kataAda: false };
  let pertama = true;
  for (const ucapan of kandidat) {
    const r = { ucapan, ...cocokKalimat(ucapan, entri, ambang) };
    // lolos mengalahkan tidak lolos; sama-sama sama status, skor tertinggi
    if (pertama || (r.lolos && !hasil.lolos) || (r.lolos === hasil.lolos && r.skor > hasil.skor)) hasil = r;
    pertama = false;
  }
  return hasil;
}

// ---- Data kartu belajarN3 ----

const PENANDA = '【Contoh Kalimat】';
const ENTITAS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

// Bacaan kana seluruh kalimat dari `furi` HTML: <ruby>X<rt>Y</rt></ruby> -> Y, tag lain dibuang, entitas dasar didekode.
// shortcut: hanya entitas dasar (data nyata tidak punya yang lain); upgrade ke DOMParser bila data berubah.
function bacaanDariFuri(html) {
  return String(html || '')
    .replace(/<ruby>[\s\S]*?<rt>([\s\S]*?)<\/rt>[\s\S]*?<\/ruby>/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e) => {
      if (e[0] !== '#') return ENTITAS[e.toLowerCase()] ?? m;
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : m;
    });
}

// Pecah satu kartu data jadi bahan latihan Bicara; null bila tidak bisa dipakai. Tidak pernah melempar.
// Logika `back` sama dengan pisahContoh di fitur/review.html: baris terakhir = terjemahan, sisanya = kalimat Jepang.
// Keputusan dari data nyata:
// - Hanya jenis 'kotoba' (bunpou berupa pola).
// - Kartu OpenJLPT punya kata_kana dan kata_kanji kosong (N3 197 kartu, N4 14, N5 13) dan front-nya selalu kana murni:
//   kanji = front yang dibersihkan dari 〜 dan (kurung); yomi = front bila front tanpa kanji. Front berkanji tanpa
//   bacaan -> null (tanpa bacaan, bukti kata tidak bisa dinilai).
// - Tanpa furi: kartu tetap dipakai dengan bacaan '' (jp masih bisa dicocokkan; hanya jalur hiragana yang hilang).
// - `arti`: bagian sebelum penanda; awalan "<kana> - " dibuang hanya bila berupa kana murni (data N3 sebagian memakainya).
export function pecahKartu(kartu) {
  if (!kartu || typeof kartu !== 'object' || kartu.jenis !== 'kotoba') return null;
  const front = String(kartu.front ?? '').trim();
  const back = typeof kartu.back === 'string' ? kartu.back : '';
  const potong = back.indexOf(PENANDA);
  if (potong === -1) return null;
  const baris = back.slice(potong + PENANDA.length).trim().split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (baris.length < 2) return null;
  const jp = baris.slice(0, -1).join(' ');
  const id = baris[baris.length - 1].replace(/^[(（]\s*/, '').replace(/\s*[)）]$/, '');
  if (!jp || !id) return null;
  const bersih = front.replace(/[（(][^）)]*[）)]/g, '').replace(/[〜～~]/g, '').trim();
  const kanji = String(kartu.kata_kanji || '').trim() || bersih;
  const yomi = String(kartu.kata_kana || '').trim() || (/\p{Script=Han}/u.test(bersih) ? '' : bersih);
  if (!kanji || !yomi) return null;
  const furiHtml = typeof kartu.furi === 'string' ? kartu.furi : '';
  return {
    kata: front, kanji, yomi,
    arti: back.slice(0, potong).trim().replace(/^[\p{Script=Hiragana}\p{Script=Katakana}ー]+ - /u, ''),
    jp, id, furiHtml, bacaan: bacaanDariFuri(furiHtml), day: Number(kartu.day),
  };
}

// Bentuk yang selalu diteruskan ke terbaik/cocokKalimat: `furi` = bacaan kana seluruh kalimat.
export function entriCocok(k) {
  return { kanji: k.kanji, yomi: k.yomi, jp: k.jp, furi: k.bacaan };
}

// Kartu yang dipakai halaman Bicara: pecahKartu, tapi null bila kalimat contoh yang diucapkan persis (tulisan asli
// ATAU bacaan kana) tidak lolos terhadap dirinya sendiri. Kartu begitu tidak bisa dinilai adil dan tidak muncul di Bicara.
// Penyebab di data nyata: kata berkanji tunggal yang dipakai dalam kata majemuk dengan bacaan lain (位 -> 王位),
// kata kana murni yang di kalimat ditulis kanji atau dikonjugasi (ぶつかった, 眩しい), dan variasi tulisan/salah ketik
// di data (焼き餅 vs 焼きもち, 楽む).
// kata_kanji nyata bisa berisi beberapa bentuk dipisah "/" atau spasi (堅/硬/固い/かたい, 見る 観る; bentuk kana
// terakhir ikut): coba satu per satu, pakai yang pertama yang lolos dua jalur; `kanji` hasil = bentuk terpilih.
// Catatan: cabang `jp` multi-baris di pecahKartu tidak punya data nyata (semua kartu persis 2 baris); hanya dites sintetis.
export function kartuBicara(kartu) {
  const k = pecahKartu(kartu);
  if (!k) return null;
  for (const kanji of k.kanji.split(/[\/／\s]+/).filter(Boolean)) {
    const cocok = { ...k, kanji };
    const e = entriCocok(cocok);
    if (cocokKalimat(k.jp, e).lolos && cocokKalimat(k.bacaan, e).lolos) return cocok;
  }
  return null;
}
