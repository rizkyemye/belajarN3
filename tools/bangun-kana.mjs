// Membangun aset/v2/kana-n5.json: kursus Kana untuk N5 (hiragana 3 hari, katakana 3 hari,
// dakuten & handakuten, gabungan kecil, katakana lanjutan). Jalankan: node tools/bangun-kana.mjs
import fs from 'node:fs';

const contoh = JSON.parse(fs.readFileSync(new URL('../aset/kana-contoh.json', import.meta.url), 'utf8'));

// [kana-hiragana, romaji] per baris
const BARIS = {
  a: [['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o']],
  ka: [['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko']],
  sa: [['さ', 'sa'], ['し', 'shi'], ['す', 'su'], ['せ', 'se'], ['そ', 'so']],
  ta: [['た', 'ta'], ['ち', 'chi'], ['つ', 'tsu'], ['て', 'te'], ['と', 'to']],
  na: [['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no']],
  ha: [['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu'], ['へ', 'he'], ['ほ', 'ho']],
  ma: [['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo']],
  ya: [['や', 'ya'], ['ゆ', 'yu'], ['よ', 'yo']],
  ra: [['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro']],
  wa: [['わ', 'wa'], ['を', 'wo'], ['ん', 'n']],
  ga: [['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go']],
  za: [['ざ', 'za'], ['じ', 'ji'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo']],
  da: [['だ', 'da'], ['ぢ', 'ji'], ['づ', 'zu'], ['で', 'de'], ['ど', 'do']],
  ba: [['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo']],
  pa: [['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']],
};
const YOUON = [['き', 'ky'], ['し', 'sh'], ['ち', 'ch'], ['に', 'ny'], ['ひ', 'hy'], ['み', 'my'], ['り', 'ry'], ['ぎ', 'gy'], ['じ', 'j'], ['び', 'by'], ['ぴ', 'py']];
const KECIL = [['ゃ', 'a'], ['ゅ', 'u'], ['ょ', 'o']];

// katakana = hiragana digeser 0x60
const kata = (s) => [...s].map((c) => (c >= 'ぁ' && c <= 'ゖ' ? String.fromCharCode(c.charCodeAt(0) + 0x60) : c)).join('');

// Contoh hiragana: ambil dari kana-contoh.json, kecuali kata yang memuat huruf kecil / ー yang belum diajarkan.
const GANTI = {
  が: ['がくせい', 'gakusei', 'pelajar'], ざ: ['ざぶとん', 'zabuton', 'bantal duduk'], で: ['でぐち', 'deguchi', 'pintu keluar'],
  び: ['びじん', 'bijin', 'wanita cantik'], べ: ['べんり', 'benri', 'praktis'], ぷ: ['ぷりん', 'purin', 'puding'],
};
const hira = (k, r) => {
  const c = GANTI[k] ? { kata: GANTI[k][0], baca: GANTI[k][1], arti: GANTI[k][2] } : contoh[k];
  return { k, r, ...(c ? { w: c.kata, wr: c.baca, wa: c.arti } : {}) };
};
const baris = (...nama) => nama.flatMap((n) => BARIS[n].map(([k, r]) => hira(k, r)));

// Contoh katakana (kata serapan): [kata, baca, arti]
const KC = {
  ア: ['アイス', 'aisu', 'es krim'], イ: ['インク', 'inku', 'tinta'], ウ: ['ウール', 'ūru', 'wol'], エ: ['エアコン', 'eakon', 'AC'], オ: ['オレンジ', 'orenji', 'jeruk'],
  カ: ['カメラ', 'kamera', 'kamera'], キ: ['キロ', 'kiro', 'kilo'], ク: ['クラス', 'kurasu', 'kelas'], ケ: ['ケーキ', 'kēki', 'kue'], コ: ['コーヒー', 'kōhī', 'kopi'],
  サ: ['サラダ', 'sarada', 'salad'], シ: ['シャツ', 'shatsu', 'kemeja'], ス: ['スープ', 'sūpu', 'sup'], セ: ['セーター', 'sētā', 'sweter'], ソ: ['ソファ', 'sofa', 'sofa'],
  タ: ['タクシー', 'takushī', 'taksi'], チ: ['チーズ', 'chīzu', 'keju'], ツ: ['ツアー', 'tsuā', 'tur wisata'], テ: ['テレビ', 'terebi', 'televisi'], ト: ['トマト', 'tomato', 'tomat'],
  ナ: ['ナイフ', 'naifu', 'pisau'], ニ: ['ニュース', 'nyūsu', 'berita'], ヌ: ['ヌードル', 'nūdoru', 'mi'], ネ: ['ネクタイ', 'nekutai', 'dasi'], ノ: ['ノート', 'nōto', 'buku catatan'],
  ハ: ['ハム', 'hamu', 'ham'], ヒ: ['ヒーター', 'hītā', 'pemanas'], フ: ['フォーク', 'fōku', 'garpu'], ヘ: ['ヘリコプター', 'herikoputā', 'helikopter'], ホ: ['ホテル', 'hoteru', 'hotel'],
  マ: ['マスク', 'masuku', 'masker'], ミ: ['ミルク', 'miruku', 'susu'], ム: ['ゲーム', 'gēmu', 'permainan'], メ: ['メニュー', 'menyū', 'menu'], モ: ['モデル', 'moderu', 'model'],
  ヤ: ['タイヤ', 'taiya', 'ban'], ユ: ['ユーモア', 'yūmoa', 'humor'], ヨ: ['ヨット', 'yotto', 'kapal layar'],
  ラ: ['ラジオ', 'rajio', 'radio'], リ: ['リボン', 'ribon', 'pita'], ル: ['ルール', 'rūru', 'aturan'], レ: ['レモン', 'remon', 'lemon'], ロ: ['ロボット', 'robotto', 'robot'],
  ワ: ['ワイン', 'wain', 'anggur'], ン: ['パン', 'pan', 'roti'],
  ガ: ['ガス', 'gasu', 'gas'], ギ: ['ギター', 'gitā', 'gitar'], グ: ['グラス', 'gurasu', 'gelas'], ゲ: ['ゲーム', 'gēmu', 'permainan'], ゴ: ['ゴルフ', 'gorufu', 'golf'],
  ザ: ['ピザ', 'piza', 'pizza'], ジ: ['ジュース', 'jūsu', 'jus'], ズ: ['ズボン', 'zubon', 'celana'], ゼ: ['ゼロ', 'zero', 'nol'], ゾ: ['ゾーン', 'zōn', 'zona'],
  ダ: ['ダンス', 'dansu', 'dansa'], デ: ['デパート', 'depāto', 'toserba'], ド: ['ドア', 'doa', 'pintu'],
  バ: ['バス', 'basu', 'bus'], ビ: ['ビール', 'bīru', 'bir'], ブ: ['ブーツ', 'būtsu', 'sepatu bot'], ベ: ['ベッド', 'beddo', 'tempat tidur'], ボ: ['ボール', 'bōru', 'bola'],
  パ: ['パスタ', 'pasuta', 'pasta'], ピ: ['ピアノ', 'piano', 'piano'], プ: ['プール', 'pūru', 'kolam renang'], ペ: ['ペン', 'pen', 'pena'], ポ: ['ポスト', 'posuto', 'kotak pos'],
};
const kataBaris = (...nama) => nama.flatMap((n) => BARIS[n].map(([h, r]) => {
  const k = kata(h), c = KC[k];
  return { k, r, ...(c ? { w: c[0], wr: c[1], wa: c[2] } : {}) };
}));

// Gabungan kecil
const gabunganHira = [];
for (const [h, r] of YOUON) for (const [s, v] of KECIL) {
  const rom = r === 'sh' || r === 'ch' ? r + v : r === 'j' ? 'j' + v : r + (v === 'a' ? 'a' : v === 'u' ? 'u' : 'o');
  gabunganHira.push({ k: h + s, r: rom });
}
const CG = { きゃ: ['きゃく', 'kyaku', 'tamu'], きゅ: ['きゅう', 'kyū', 'sembilan'], きょ: ['きょう', 'kyō', 'hari ini'], しゃ: ['しゃしん', 'shashin', 'foto'], しゅ: ['しゅみ', 'shumi', 'hobi'],
  しょ: ['しょくじ', 'shokuji', 'makan'], ちゃ: ['おちゃ', 'ocha', 'teh'], ちゅ: ['ちゅうい', 'chūi', 'perhatian'], ちょ: ['ちょうど', 'chōdo', 'tepat'], にゅ: ['にゅうがく', 'nyūgaku', 'masuk sekolah'],
  ひゃ: ['ひゃく', 'hyaku', 'seratus'], りゅ: ['りゅうがく', 'ryūgaku', 'studi ke luar negeri'], りょ: ['りょこう', 'ryokō', 'perjalanan'], ぎゅ: ['ぎゅうにゅう', 'gyūnyū', 'susu sapi'],
  ぎょ: ['ぎょうざ', 'gyōza', 'gyoza'], じゃ: ['じゃがいも', 'jagaimo', 'kentang'], じゅ: ['じゅぎょう', 'jugyō', 'pelajaran'], じょ: ['じょうず', 'jōzu', 'pandai'], びょ: ['びょういん', 'byōin', 'rumah sakit'] };
const gabunganHiraIsi = [...gabunganHira.map((g) => (CG[g.k] ? { ...g, w: CG[g.k][0], wr: CG[g.k][1], wa: CG[g.k][2] } : g)),
  { k: 'っ', r: '(jeda)', w: 'きって', wr: 'kitte', wa: 'perangko', khusus: true }];

const KL = [ // katakana lanjutan: [kana, romaji, kata, baca, arti] atau tanpa contoh
  ['キャ', 'kya', 'キャベツ', 'kyabetsu', 'kubis'], ['シャ', 'sha', 'シャワー', 'shawā', 'pancuran'], ['シュ', 'shu', 'シュークリーム', 'shūkurīmu', 'kue sus'],
  ['ショ', 'sho', 'ショッピング', 'shoppingu', 'belanja'], ['チャ', 'cha', 'チャンス', 'chansu', 'kesempatan'], ['ジャ', 'ja', 'ジャム', 'jamu', 'selai'],
  ['ジョ', 'jo', 'ジョギング', 'jogingu', 'joging'], ['ギャ', 'gya', 'ギャラリー', 'gyararī', 'galeri'],
  ['ウィ', 'wi', 'ウィンドウ', 'windō', 'jendela'], ['ウェ', 'we', 'ウェブ', 'webu', 'web'], ['ウォ', 'wo', 'ウォーター', 'wōtā', 'air'],
  ['シェ', 'she', 'シェフ', 'shefu', 'koki'], ['ジェ', 'je', 'ジェット', 'jetto', 'jet'], ['チェ', 'che', 'チェック', 'chekku', 'pemeriksaan'],
  ['ティ', 'ti', 'パーティー', 'pātī', 'pesta'], ['ディ', 'di', 'ディスク', 'disuku', 'cakram'], ['ファ', 'fa', 'ファン', 'fan', 'penggemar'],
  ['フィ', 'fi', 'フィルム', 'firumu', 'film'], ['フェ', 'fe', 'カフェ', 'kafe', 'kafe'], ['フォ', 'fo', 'フォーク', 'fōku', 'garpu'],
  ['デュ', 'dyu', 'デュエット', 'dyuetto', 'duet'],
];
const lanjutan = [
  ...KL.map(([k, r, w, wr, wa]) => ({ k, r, w, wr, wa })),
  { k: 'ー', r: '(panjang)', w: 'コーヒー', wr: 'kōhī', wa: 'kopi', khusus: true },
  { k: 'ッ', r: '(jeda)', w: 'ベッド', wr: 'beddo', wa: 'tempat tidur', khusus: true },
];

const CATATAN_KATA = 'Tanda ー memanjangkan bunyi sebelumnya (コーヒー = kōhī). Dibahas penuh di Pelajaran 10.';
export const PELAJARAN = [
  { id: 1, skrip: 'hira', judul: 'Hiragana 1', sub: 'あ行・か行・さ行', item: baris('a', 'ka', 'sa') },
  { id: 2, skrip: 'hira', judul: 'Hiragana 2', sub: 'た行・な行・は行', item: baris('ta', 'na', 'ha') },
  { id: 3, skrip: 'hira', judul: 'Hiragana 3', sub: 'ま行・や行・ら行・わ・を・ん', item: baris('ma', 'ya', 'ra', 'wa') },
  { id: 4, skrip: 'hira', judul: 'Dakuten & handakuten', sub: 'が・ざ・だ・ば (゛) dan ぱ (゜)', catatan: 'Dua titik ゛ (dakuten) membuat bunyi bersuara; lingkaran ゜ (handakuten) khusus baris は menjadi ぱ. じ/ぢ dan ず/づ dibaca sama.', item: baris('ga', 'za', 'da', 'ba', 'pa') },
  { id: 5, skrip: 'hira', judul: 'Gabungan kecil', sub: 'きゃ・しゅ・ちょ… dan っ', catatan: 'ゃ ゅ ょ kecil menyatu dengan huruf sebelumnya (き+ゃ = kya). っ kecil menggandakan konsonan berikutnya (きって = kitte).', item: gabunganHiraIsi },
  { id: 6, skrip: 'kata', judul: 'Katakana 1', sub: 'ア行・カ行・サ行', catatan: CATATAN_KATA, item: kataBaris('a', 'ka', 'sa') },
  { id: 7, skrip: 'kata', judul: 'Katakana 2', sub: 'タ行・ナ行・ハ行', catatan: CATATAN_KATA, item: kataBaris('ta', 'na', 'ha') },
  { id: 8, skrip: 'kata', judul: 'Katakana 3', sub: 'マ行・ヤ行・ラ行・ワ・ヲ・ン', catatan: CATATAN_KATA, item: kataBaris('ma', 'ya', 'ra', 'wa') },
  { id: 9, skrip: 'kata', judul: 'Dakuten & handakuten (katakana)', sub: 'ガ・ザ・ダ・バ (゛) dan パ (゜)', catatan: CATATAN_KATA, item: kataBaris('ga', 'za', 'da', 'ba', 'pa') },
  { id: 10, skrip: 'kata', judul: 'Katakana lanjutan', sub: 'ファ・ティ・ウィ… , キャ・シュ… , ー dan ッ', catatan: 'Bunyi serapan seperti ファ (fa) dan ティ (ti) hanya ada di katakana. ー memanjangkan vokal, ッ menggandakan konsonan.', item: lanjutan },
];

export function bangunKana() { return { pelajaran: PELAJARAN }; }

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  fs.writeFileSync(new URL('../aset/v2/kana-n5.json', import.meta.url), JSON.stringify(bangunKana()) + '\n');
  console.log('aset/v2/kana-n5.json ditulis:', PELAJARAN.map((p) => p.item.length).join(' + '), '=', PELAJARAN.reduce((a, p) => a + p.item.length, 0), 'item');
}
