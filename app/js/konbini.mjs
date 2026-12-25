// Aturan main "Ollie jaga konbini": menyusun satu shift, memeriksa jawaban, menghitung hasil. Murni, tanpa layar.
// Atasan bicara santai, pemain menjawab sopan. Teks Jepang memakai tanda 漢字[かんじ]; `ruby()` mengubahnya jadi furigana dan `polos()` jadi teks untuk suara.

export const RAK = {
  kulkas: { jp: '冷蔵庫[れいぞうこ]', id: 'kulkas' }, roti: { jp: 'パンの棚[たな]', id: 'rak roti' }, bekal: { jp: 'お弁当[べんとう]の棚[たな]', id: 'rak bekal' },
  camilan: { jp: 'お菓子[かし]の棚[たな]', id: 'rak camilan' }, gudang: { jp: '倉庫[そうこ]', id: 'gudang' }, kasir: { jp: 'レジ', id: 'kasir' },
};
export const BARANG = {
  susu: { jp: '牛乳[ぎゅうにゅう]', kana: 'ぎゅうにゅう', id: 'susu', rak: 'kulkas', harga: 200 }, teh: { jp: 'お茶[ちゃ]', kana: 'おちゃ', id: 'teh', rak: 'kulkas', harga: 150 },
  air: { jp: '水[みず]', kana: 'みず', id: 'air', rak: 'kulkas', harga: 100 }, jus: { jp: 'ジュース', kana: 'ジュース', id: 'jus', rak: 'kulkas', harga: 180 },
  roti: { jp: 'パン', kana: 'パン', id: 'roti', rak: 'roti', harga: 150 }, sandwich: { jp: 'サンドイッチ', kana: 'サンドイッチ', id: 'sandwich', rak: 'roti', harga: 300 },
  bekal: { jp: 'お弁当[べんとう]', kana: 'おべんとう', id: 'bekal', rak: 'bekal', harga: 500 }, onigiri: { jp: 'おにぎり', kana: 'おにぎり', id: 'nasi kepal', rak: 'bekal', harga: 130 },
  camilan: { jp: 'お菓子[かし]', kana: 'おかし', id: 'camilan', rak: 'camilan', harga: 120 }, kue: { jp: 'ケーキ', kana: 'ケーキ', id: 'kue', rak: 'camilan', harga: 400 },
};
const TANDA = /([\u3400-\u9fff々]+)\[([^\]]+)\]/g;
export const ruby = (t) => t.replace(TANDA, '<ruby>$1<rt>$2</rt></ruby>');
export const polos = (t) => t.replace(TANDA, '$1');
export const bacaan = (t) => t.replace(TANDA, '$2');

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const ambil = (a, n, acak) => kocok(a, acak).slice(0, n);
const TIGA = { 1: 'ひゃく', 2: 'にひゃく', 3: 'さんびゃく', 4: 'よんひゃく', 5: 'ごひゃく', 6: 'ろっぴゃく', 7: 'ななひゃく', 8: 'はっぴゃく', 9: 'きゅうひゃく' };
const PULUH = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
/** Bacaan harga 100-990 yen, kelipatan sepuluh. */
export const bacaHarga = (n) => TIGA[Math.floor(n / 100)] + PULUH[Math.floor(n / 10) % 10] + 'えん';

export const ATASAN = {
  tencho: { jp: '店長[てんちょう]', id: 'kepala toko', puji: ['サンキュー、助[たす]かるよ！', 'おっ、早[はや]いね！'] },
  shacho: { jp: '社長[しゃちょう]', id: 'direktur', puji: ['よし、よくやった。', 'おう、ありがとな。'] },
  ryouri: { jp: '料理長[りょうりちょう]', id: 'kepala koki', puji: ['早[はや]い！ 助[たす]かる！', 'うん、ばっちり！'] },
};
/* Perintah santai atasan. {b} = barang, {r} = rak. [kalimat, arti, kata yang dipelajari] */
const AMBIL = {
  tencho: [['悪[わる]い、{r}から {b} 取[と]ってきて。', 'Maaf ya, ambilin {b} dari {r}.', [['取[と]ってきて', 'ambilin (santai dari 取ってきてください)']]], ['ねえ、{b} 持[も]ってきてくれる？', 'Eh, bisa bawain {b}?', [['持[も]ってきてくれる？', 'bisa bawain? (santai)']]], ['{b} 飲[の]み食[く]いしたいなあ。{r}にあるよ。', 'Pengin {b} nih. Ada di {r}, lho.', [['〜たいなあ', 'pengin ... nih (santai)']]]],
  shacho: [['おい、{r}の {b} 持[も]ってこい。', 'Hei, bawa sini {b} yang di {r}.', [['持[も]ってこい', 'bawa sini (perintah kasar)']]], ['{b} あるか？ 一[ひと]つ 頼[たの]む。', 'Ada {b}? Tolong satu.', [['頼[たの]む', 'tolong ya (santai, dari atasan)']]]],
  ryouri: [['{b}、急[いそ]いで！ {r}に あるから！', '{b}, cepetan! Ada di {r}!', [['急[いそ]いで', 'cepetan (santai)']]], ['ごめん、{r}から {b} 出[だ]して！', 'Sori, keluarin {b} dari {r}!', [['出[だ]して', 'keluarin (santai)']]]],
};
const TATA = {
  tencho: [['{b}、もうないよ。倉庫[そうこ]から 出[だ]して、{r}に 並[なら]べといて。', '{b} udah habis. Ambil dari gudang, terus susun di {r}, ya.', [['並[なら]べといて', 'susunin, ya (santai dari 並べておいてください)']]]],
  shacho: [['{b}が 足[た]りないぞ。倉庫[そうこ]から 持[も]ってきて、{r}に 並[なら]べとけ。', '{b} kurang, tuh. Bawa dari gudang, susun di {r}.', [['足[た]りない', 'kurang'], ['並[なら]べとけ', 'susun! (perintah kasar)']]]],
  ryouri: [['倉庫[そうこ]に {b} あるから、{r}に 出[だ]しといて！', 'Di gudang ada {b}, taruh di {r}, ya!', [['出[だ]しといて', 'taruh, ya (santai)']]]],
};
const TUMPUK = { tencho: ['荷物[にもつ] 来[き]たよ。箱[はこ]、積[つ]んどいて。', 'Kiriman datang. Tumpukin kotaknya, ya.'], shacho: ['おい、箱[はこ] 積[つ]んどけ。落[お]とすなよ。', 'Hei, tumpuk kotaknya. Jangan sampai jatuh.'], ryouri: ['食材[しょくざい] 来[き]たよ！ 箱[はこ]、積[つ]んどいて！', 'Bahan makanan datang! Tumpukin kotaknya!'] };
const BERSIH = { tencho: ['床[ゆか]、汚[よご]れてるよ。ちょっと 拭[ふ]いといて。', 'Lantainya kotor. Pel bentar, ya.'], shacho: ['なんだ、この床[ゆか]は。すぐ 拭[ふ]いとけ。', 'Apa-apaan lantai ini. Cepat pel.'], ryouri: ['うわ、こぼした！ 床[ゆか]、拭[ふ]いて！', 'Aduh, tumpah! Pel lantainya!'] };
/* Pertanyaan santai atasan, dijawab sopan. */
const TANYA = {
  tencho: [['おはよう。今日[きょう]も よろしくね。', 'Pagi. Hari ini mohon bantuannya juga, ya.', 'おはようございます。', 'Selamat pagi.'], ['もう 終[お]わった？', 'Udah selesai?', 'はい、終[お]わりました。', 'Ya, sudah selesai.'], ['疲[つか]れてない？', 'Nggak capek?', 'はい、大丈夫[だいじょうぶ]です。', 'Ya, tidak apa-apa.']],
  shacho: [['調子[ちょうし]は どうだ？', 'Gimana keadaanmu?', 'はい、元気[げんき]です。', 'Ya, saya baik.'], ['店[みせ]、忙[いそが]しいか？', 'Tokonya ramai?', 'はい、とても 忙[いそが]しいです。', 'Ya, sangat sibuk.']],
  ryouri: [['ちゃんと 手[て] 洗[あら]った？', 'Udah cuci tangan yang bener?', 'はい、洗[あら]いました。', 'Ya, sudah saya cuci.'], ['これ、味[あじ] どう？', 'Ini, rasanya gimana?', 'とても おいしいです。', 'Enak sekali.']],
};
const SALAH = [['おやすみなさい。', 'Selamat tidur.'], ['いただきます。', 'Selamat makan (sebelum makan).'], ['はじめまして。', 'Salam kenal.'], ['いってきます。', 'Aku berangkat dulu.'], ['ただいま。', 'Aku pulang.'], ['ごちそうさまでした。', 'Terima kasih makanannya.'], ['お大事[だいじ]に。', 'Semoga lekas sembuh.'], ['おめでとうございます。', 'Selamat, ya.']];
const DATANG = [['すみません。', 'Permisi.'], ['こんにちは。', 'Halo, selamat siang.'], ['あのう…', 'Anu...']];
const MINTA = [['{b}を ください。', 'Minta {b}, ya.', [['ください', 'minta; tolong beri']]], ['{b} ありますか。', 'Ada {b}?', [['ありますか', 'ada ...?']]], ['{b} 一[ひと]つ お願[ねが]いします。', 'Tolong {b} satu.', [['一[ひと]つ', 'satu (buah)']]]];
const DIMANA = [['すみません、{b}は どこですか。', 'Permisi, {b} di mana?', [['どこ', 'di mana']]], ['あの、{b} どこに ありますか。', 'Anu, {b} ada di mana?', [['どこに ありますか', 'ada di mana?']]]];
const PAMIT = [['ありがとう。', 'Terima kasih.', 'ありがとうございました。', 'Terima kasih banyak.'], ['じゃあ、また 来[き]ます。', 'Kalau begitu, nanti saya datang lagi.', 'また お越[こ]しください。', 'Silakan datang lagi.']];
const satu = (a, acak) => a[Math.floor(acak() * a.length)], isi = (t, b, r) => t.replace('{b}', b).replace('{r}', r);

/** Satu shift yang susunannya berbeda-beda: 2 tamu dan 3 urusan atasan, diacak. `siapa` = 'tamu' atau kunci ATASAN. Tugas tamu pertama bertanda `masuk`, terakhir `pulang`. */
export function susunShift(acak = Math.random) {
  const antre = kocok(Object.keys(BARANG), acak), barang = () => antre.shift() || satu(Object.keys(BARANG), acak), bos = kocok(Object.keys(ATASAN), acak), rakLain = Object.keys(RAK).filter((r) => r !== 'gudang' && r !== 'kasir');
  const isiRak = (x) => { const teman = Object.keys(BARANG).filter((y) => BARANG[y].rak === BARANG[x].rak); return kocok([...teman, ...ambil(Object.keys(BARANG).filter((y) => !teman.includes(y)), 4 - teman.length, acak)], acak); };
  const kataBarang = (x) => [BARANG[x].jp, BARANG[x].id], kataRak = (r) => [RAK[r].jp, RAK[r].id];
  const pilih = (siapa, jp, arti, benar, artiBenar, salah, kata, lebih = {}) => ({ jenis: 'pilih', siapa, jp, arti, benar, artiBenar, opsi: kocok([{ jp: benar, arti: artiBenar }, ...salah.map(([a, b]) => ({ jp: a, arti: b }))], acak), kata, ...lebih });
  const keliru = () => ambil(SALAH, 2, acak);
  const tamuBeli = () => {
    const x = barang(), h = BARANG[x].harga, [djp, dar] = satu(DATANG, acak), hasil = [pilih('tamu', djp, dar, 'いらっしゃいませ。', 'Selamat datang.', keliru(), [['いらっしゃいませ', 'selamat datang (ke tamu)']])]; let y = null;
    if (acak() < 0.45) { y = antre.find((k) => BARANG[k].rak !== BARANG[x].rak) || null; if (y) antre.splice(antre.indexOf(y), 1); }
    if (y) hasil.push({ jenis: 'ambil', siapa: 'tamu', daftar: [x, y].map((k) => ({ barang: k, dari: BARANG[k].rak, isi: isiRak(k) })), ke: 'kasir', jp: `${BARANG[x].jp}と ${BARANG[y].jp}を ください。`, arti: `Minta ${BARANG[x].id} dan ${BARANG[y].id}, ya.`, kata: [kataBarang(x), kataBarang(y), ['と', 'dan']] });
    else { const [jp, ar, k] = satu(MINTA, acak); hasil.push({ jenis: 'ambil', siapa: 'tamu', daftar: [{ barang: x, dari: BARANG[x].rak, isi: isiRak(x) }], ke: 'kasir', jp: isi(jp, BARANG[x].jp), arti: isi(ar, BARANG[x].id), kata: [kataBarang(x), ...k] }); }
    const total = h + (y ? BARANG[y].harga : 0);
    if ([x, y].includes('bekal') || acak() < 0.4) { const hangat = [x, y].includes('bekal'), [b, a, k] = hangat ? ['温[あたた]めますか。', 'Mau dihangatkan?', ['温[あたた]める', 'menghangatkan']] : ['袋[ふくろ]は いりますか。', 'Perlu kantong?', ['袋[ふくろ]', 'kantong']]; hasil.push(pilih('tamu', 'これ、お願[ねが]いします。', 'Tolong yang ini.', b, a, keliru(), [k, ['お願[ねが]いします', 'tolong']], { petunjuk: hangat ? 'Bekalnya dingin. Tawarkan sesuatu.' : 'Tamunya nggak bawa tas. Tawarkan sesuatu.' })); }
    const sl = ambil([total + 100, total + 50, total > 200 ? total - 100 : total + 200].filter((n) => n < 1000), 2, acak);
    hasil.push(pilih('tamu', satu(['いくらですか。', '全部[ぜんぶ]で いくらですか。'], acak), 'Berapa harganya?', bacaHarga(total) + 'です。', `${total} yen.`, sl.map((n) => [bacaHarga(n) + 'です。', `${n} yen.`]), [['いくら', 'berapa (harga)'], [bacaHarga(total), `${total} yen`]], { harga: total }));
    if (acak() < 0.7) { const [a, b, c, d] = satu(PAMIT, acak); hasil.push(pilih('tamu', a, b, c, d, keliru(), [[c.replace('。', ''), d.replace('.', '').toLowerCase()]])); } return hasil;
  };
  const tamuTanya = () => { const x = barang(), [jp, ar, k] = satu(DIMANA, acak), [a, b, c, d] = satu(PAMIT, acak); return [{ jenis: 'tunjuk', siapa: 'tamu', rak: BARANG[x].rak, jp: isi(jp, BARANG[x].jp), arti: isi(ar, BARANG[x].id), pilihan: rakLain, kata: [kataBarang(x), kataRak(BARANG[x].rak), ...k] }, pilih('tamu', a, b, c, d, keliru(), [[c.replace('。', ''), d.replace('.', '').toLowerCase()]])]; };
  const urusan = {
    ambil: (w) => { const [jp, ar, k] = satu(AMBIL[w], acak), x = barang(), r = BARANG[x].rak, makan = jp.includes('飲[の]み食[く]い'); return { jenis: 'ambil', siapa: w, daftar: [{ barang: x, dari: r, isi: isiRak(x) }], ke: 'kasir', jp: isi(jp, BARANG[x].jp, RAK[r].jp).replace('飲[の]み食[く]いしたいなあ', r === 'kulkas' ? '飲[の]みたいなあ' : '食[た]べたいなあ'), arti: isi(ar, BARANG[x].id, RAK[r].id), kata: [kataBarang(x), kataRak(r), ...(makan ? [r === 'kulkas' ? ['飲[の]みたいなあ', 'pengin minum nih (santai)'] : ['食[た]べたいなあ', 'pengin makan nih (santai)']] : k)] }; },
    tata: (w) => { const [jp, ar, k] = satu(TATA[w], acak), x = barang(), r = BARANG[x].rak; return { jenis: 'ambil', siapa: w, daftar: [{ barang: x, dari: 'gudang', isi: kocok([x, ...ambil(Object.keys(BARANG).filter((y) => y !== x), 3, acak)], acak) }], ke: r, jp: isi(jp, BARANG[x].jp, RAK[r].jp), arti: isi(ar, BARANG[x].id, RAK[r].id), kata: [['倉庫[そうこ]', 'gudang'], kataBarang(x), ...k] }; },
    tumpuk: (w) => ({ jenis: 'tumpuk', siapa: w, urutan: ambil(Object.keys(BARANG), 3 + Math.floor(acak() * 2), acak), jp: TUMPUK[w][0], arti: TUMPUK[w][1], kata: [['箱[はこ]', 'kotak'], w === 'shacho' ? ['積[つ]んどけ', 'tumpuk! (perintah kasar)'] : ['積[つ]んどいて', 'tumpukin, ya (santai)']] }),
    bersih: (w) => ({ jenis: 'bersih', siapa: w, noda: 3 + Math.floor(acak() * 2), jp: BERSIH[w][0], arti: BERSIH[w][1], kata: [['床[ゆか]', 'lantai'], ['拭[ふ]く', 'mengepel; mengelap']] }),
    tanya: (w) => { const [a, b, c, d] = satu(TANYA[w], acak); return pilih(w, a, b, c, d, keliru(), [[a.replace(/[。？]$/, ''), b.replace(/[.?]$/, '') + ' (santai)'], [c.replace('。', ''), d.replace('.', '')]]); },
  };
  const jenis = [satu(['ambil', 'tata'], acak), ...ambil(['tumpuk', 'bersih', 'tanya', 'tata'].filter(Boolean), 2, acak)], blokBos = jenis.map((j, i) => [urusan[j](bos[i % 3])]), tamu = kocok([tamuBeli, acak() < 0.5 ? tamuTanya : tamuBeli], acak).map((f) => { const b = f(); b[0].masuk = true; b[b.length - 1].pulang = true; return b; });
  return kocok([...blokBos, ...tamu], acak).flat();
}

export const NYAWA = 3;
/** Bintang 0-3 dan gaji dari hasil satu shift. */
export function hitungHasil({ tugas, salah, bantuan, nyawa }) {
  const lulus = nyawa > 0, bintang = !lulus ? 0 : salah === 0 && bantuan <= 1 ? 3 : salah <= 2 ? 2 : 1;
  return { lulus, bintang, gaji: lulus ? tugas * 10 + bintang * 20 : tugas * 5 };
}
/** Tumpuk: kotak mendarat bila pusatnya tidak bergeser lebih dari 60% lebar kotak di bawahnya. */
export const mendarat = (x, dasar, lebar) => Math.abs(x - dasar) <= lebar * 0.6;
