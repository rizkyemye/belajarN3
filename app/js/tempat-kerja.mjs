// Isi game kerja: tiga tempat kerja, barangnya, dan semua kalimat. Atasan bicara santai, pemain menjawab sopan.
// Teks memakai tanda 漢字[かんじ]. Suara: a, b, c = tiga atasan; w, l = tamu perempuan, laki-laki; pw, pl = pemain cewek, cowok.
const B = (jp, id, rak, harga, lebih = {}) => ({ jp, id, rak, harga, ...lebih });
/* Nomor rak = letak di toko: r1 kiri belakang, r2 tengah belakang, gudang kanan belakang, r3 kiri depan, r4 kanan depan, kasir. */
export const TEMPAT_KERJA = {
  konbini: {
    nama: 'Konbini', jp: 'コンビニ', pangkat: 0,
    rak: { r1: ['冷蔵庫[れいぞうこ]', 'kulkas'], r2: ['パンの棚[たな]', 'rak roti'], r3: ['お弁当[べんとう]の棚[たな]', 'rak bekal'], r4: ['お菓子[かし]の棚[たな]', 'rak camilan'], gudang: ['倉庫[そうこ]', 'gudang'], kasir: ['レジ', 'kasir'] },
    barang: { susu: B('牛乳[ぎゅうにゅう]', 'susu', 'r1', 200), teh: B('お茶[ちゃ]', 'teh', 'r1', 150), air: B('水[みず]', 'air', 'r1', 100), jus: B('ジュース', 'jus', 'r1', 180), roti: B('パン', 'roti', 'r2', 150), sandwich: B('サンドイッチ', 'sandwich', 'r2', 300), bekal: B('お弁当[べんとう]', 'bekal', 'r3', 500, { hangat: true }), onigiri: B('おにぎり', 'nasi kepal', 'r3', 130), camilan: B('お菓子[かし]', 'camilan', 'r4', 120), kue: B('ケーキ', 'kue', 'r4', 400) },
    pasang: [['roti', 'susu'], ['onigiri', 'teh'], ['bekal', 'air'], ['kue', 'jus'], ['sandwich', 'camilan'], ['camilan', 'onigiri']],
    atasan: { a: ['店長[てんちょう]', 'kepala toko'], b: ['社長[しゃちょう]', 'direktur'], c: ['料理長[りょうりちょう]', 'kepala koki'] },
  },
  ramen: {
    nama: 'Kedai ramen', jp: 'ラーメン屋[や]', pangkat: 1,
    rak: { r1: ['冷蔵庫[れいぞうこ]', 'kulkas'], r2: ['麺[めん]の台[だい]', 'meja mi'], r3: ['焼[や]き物[もの]の台[だい]', 'meja panggangan'], r4: ['ご飯[はん]の台[だい]', 'meja nasi'], gudang: ['倉庫[そうこ]', 'gudang'], kasir: ['カウンター', 'meja layan'] },
    barang: { air: B('水[みず]', 'air', 'r1', 100), teh: B('お茶[ちゃ]', 'teh', 'r1', 150), bir: B('ビール', 'bir', 'r1', 500), ramen: B('ラーメン', 'ramen', 'r2', 800), udon: B('うどん', 'udon', 'r2', 600), soba: B('そば', 'soba', 'r2', 650), gyoza: B('ギョーザ', 'gyoza', 'r3', 300), sate: B('焼[や]き鳥[とり]', 'sate ayam Jepang', 'r3', 200), nasi: B('ご飯[はん]', 'nasi', 'r4', 120), kari: B('カレー', 'kari', 'r4', 700) },
    pasang: [['ramen', 'gyoza'], ['udon', 'teh'], ['nasi', 'sate'], ['kari', 'air'], ['gyoza', 'nasi'], ['soba', 'teh']],
    atasan: { a: ['店長[てんちょう]', 'kepala kedai'], b: ['社長[しゃちょう]', 'direktur'], c: ['料理長[りょうりちょう]', 'kepala koki'] },
  },
  eki: {
    nama: 'Stasiun', jp: '駅[えき]', pangkat: 2,
    rak: { r1: ['忘[わす]れ物[もの]の棚[たな]', 'rak barang hilang'], r2: ['案内[あんない]の棚[たな]', 'rak informasi'], r3: ['売店[ばいてん]', 'kios'], r4: ['貴重品[きちょうひん]の棚[たな]', 'rak barang berharga'], gudang: ['倉庫[そうこ]', 'gudang'], kasir: ['窓口[まどぐち]', 'loket'] },
    barang: { payung: B('傘[かさ]', 'payung', 'r1', 0, { hilang: true }), tas: B('かばん', 'tas', 'r1', 0, { hilang: true }), topi: B('帽子[ぼうし]', 'topi', 'r1', 0, { hilang: true }), peta: B('地図[ちず]', 'peta', 'r2', 200), jadwal: B('時刻表[じこくひょう]', 'jadwal kereta', 'r2', 300), koran: B('新聞[しんぶん]', 'koran', 'r3', 150), air: B('水[みず]', 'air', 'r3', 100), teh: B('お茶[ちゃ]', 'teh', 'r3', 150), dompet: B('財布[さいふ]', 'dompet', 'r4', 0, { hilang: true }), kacamata: B('眼鏡[めがね]', 'kacamata', 'r4', 0, { hilang: true }) },
    pasang: [['peta', 'air'], ['koran', 'jadwal'], ['jadwal', 'teh'], ['teh', 'peta'], ['koran', 'peta'], ['air', 'jadwal']],
    atasan: { a: ['駅長[えきちょう]', 'kepala stasiun'], b: ['部長[ぶちょう]', 'kepala bagian'], c: ['先輩[せんぱい]', 'senior'] },
  },
};
/* {b} {x} {y} = barang, {r} = rak. [suara, kalimat, arti, kata yang dipelajari] */
export const POLA = {
  ambil: [
    ['a', '悪[わる]い、{r}から {b} 取[と]ってきて。', 'Maaf ya, ambilin {b} dari {r}.', [['取[と]ってきて', 'ambilin (santai dari 取ってきてください)']]], ['a', 'ねえ、{b} 持[も]ってきてくれる？', 'Eh, bisa bawain {b}?', [['持[も]ってきてくれる？', 'bisa bawain? (santai)']]],
    ['b', 'おい、{r}の {b} 持[も]ってこい。', 'Hei, bawa sini {b} yang di {r}.', [['持[も]ってこい', 'bawa sini (perintah kasar)']]], ['b', '{b} あるか？ 一[ひと]つ 頼[たの]む。', 'Ada {b}? Tolong satu.', [['頼[たの]む', 'tolong ya (santai, dari atasan)']]],
    ['c', '{b}、急[いそ]いで！ {r}に あるから！', '{b}, cepetan! Ada di {r}!', [['急[いそ]いで', 'cepetan (santai)']]], ['c', 'ごめん、{r}から {b} 出[だ]して！', 'Sori, keluarin {b} dari {r}!', [['出[だ]して', 'keluarin (santai)']]],
  ],
  tata: [
    ['a', '{b}、もうないよ。倉庫[そうこ]から 出[だ]して、{r}に 並[なら]べといて。', '{b} udah habis. Ambil dari gudang, terus susun di {r}, ya.', [['並[なら]べといて', 'susunin, ya (santai dari 並べておいてください)']]],
    ['b', '{b}が 足[た]りないぞ。倉庫[そうこ]から 持[も]ってきて、{r}に 並[なら]べとけ。', '{b} kurang, tuh. Bawa dari gudang, susun di {r}.', [['足[た]りない', 'kurang'], ['並[なら]べとけ', 'susun! (perintah kasar)']]],
    ['c', '倉庫[そうこ]に {b} あるから、{r}に 出[だ]しといて！', 'Di gudang ada {b}, taruh di {r}, ya!', [['出[だ]しといて', 'taruh, ya (santai)']]],
  ],
  dua: [['a', '{x}と {y}、両方[りょうほう] 持[も]ってきて。', 'Bawain {x} sama {y}, dua-duanya.', [['両方[りょうほう]', 'dua-duanya']]]],
  bukan: [['c', '{x}じゃなくて、{y} 持[も]ってきて！', 'Bukan {x}, bawain {y}!', [['じゃなくて', 'bukan ..., tapi ...']]]],
  minta: [['w', '{b}を ください。', 'Minta {b}, ya.', [['ください', 'minta; tolong beri']]], ['w', '{b} ありますか。', 'Ada {b}?', [['ありますか', 'ada ...?']]], ['l', '{b}を ください。', 'Minta {b}, ya.', [['ください', 'minta; tolong beri']]], ['l', '{b} 一[ひと]つ お願[ねが]いします。', 'Tolong {b} satu.', [['一[ひと]つ', 'satu (buah)']]]],
  hilang: [['w', '{b}を 忘[わす]れました。', 'Saya ketinggalan {b}.', [['忘[わす]れる', 'lupa; ketinggalan']]], ['l', '{b}を なくしたんですが…', 'Anu, saya kehilangan {b}...', [['なくす', 'kehilangan']]]],
  mintaDua: [['wl', '{x}と {y}を ください。', 'Minta {x} dan {y}, ya.', [['と', 'dan']]]],
  dimana: [['w', 'すみません、{b}は どこですか。', 'Permisi, {b} di mana?', [['どこ', 'di mana']]], ['l', 'あの、{b} どこに ありますか。', 'Anu, {b} ada di mana?', [['どこに ありますか', 'ada di mana?']]]],
};
/* Kalimat atasan yang tidak memakai barang. */
export const TETAP = {
  tumpuk: { a: ['荷物[にもつ] 来[き]たよ。箱[はこ]、積[つ]んどいて。', 'Kiriman datang. Tumpukin kotaknya, ya.', ['積[つ]んどいて', 'tumpukin, ya (santai)']], b: ['おい、箱[はこ] 積[つ]んどけ。落[お]とすなよ。', 'Hei, tumpuk kotaknya. Jangan sampai jatuh.', ['落[お]とすな', 'jangan dijatuhin! (larangan kasar)']], c: ['荷物[にもつ] 来[き]た！ 箱[はこ]、積[つ]んどいて！', 'Kiriman datang! Tumpukin kotaknya!', ['積[つ]んどいて', 'tumpukin, ya (santai)']] },
  bersih: { a: ['床[ゆか]、汚[よご]れてるよ。ちょっと 拭[ふ]いといて。', 'Lantainya kotor. Pel bentar, ya.', ['汚[よご]れてる', 'kotor (santai dari 汚れている)']], b: ['なんだ、この床[ゆか]は。すぐ 拭[ふ]いとけ。', 'Apa-apaan lantai ini. Cepat pel.', ['すぐ', 'segera']], c: ['うわ、こぼした！ 床[ゆか]、拭[ふ]いて！', 'Aduh, tumpah! Pel lantainya!', ['こぼす', 'menumpahkan']] },
  arti: { a: ['この言葉[ことば]、どういう意味[いみ]だっけ？', 'Kata ini artinya apa, ya?', ['〜だっけ？', '... apa, ya? (santai, lupa)']], b: ['これ、どういう意味[いみ]だ？', 'Ini artinya apa?', ['どういう意味[いみ]', 'artinya apa']], c: ['ねえ、これ どういう意味[いみ]？', 'Eh, ini artinya apa?', ['どういう意味[いみ]', 'artinya apa']] },
  memo: { a: ['メモの 字[じ]が 消[き]えちゃった。何[なに]が 入[はい]る？', 'Tulisan di memo kehapus. Isinya apa?', ['消[き]えちゃった', 'kehapus; hilang (santai dari 消えてしまった)']], b: ['字[じ]が 読[よ]めないぞ。何[なに]が 入[はい]る？', 'Tulisannya nggak kebaca. Isinya apa?', ['読[よ]めない', 'tidak bisa dibaca']], c: ['ここ、何[なに]て 書[か]いてあったっけ？', 'Di sini tadinya ditulis apa, ya?', ['書[か]いてある', 'tertulis']] },
};
/* Obrolan atasan (santai) dan jawaban pemain (sopan). */
export const TANYA = [
  ['a', 'おはよう。今日[きょう]も よろしくね。', 'Pagi. Hari ini mohon bantuannya juga, ya.', 'おはようございます。', 'Selamat pagi.'], ['a', 'もう 終[お]わった？', 'Udah selesai?', 'はい、終[お]わりました。', 'Ya, sudah selesai.'], ['a', '疲[つか]れてない？', 'Nggak capek?', 'はい、大丈夫[だいじょうぶ]です。', 'Ya, tidak apa-apa.'],
  ['b', '調子[ちょうし]は どうだ？', 'Gimana keadaanmu?', 'はい、元気[げんき]です。', 'Ya, saya baik.'], ['b', '今[いま]、忙[いそが]しいか？', 'Sekarang lagi sibuk?', 'はい、とても 忙[いそが]しいです。', 'Ya, sangat sibuk.'], ['b', '明日[あした] 来[こ]られるか？', 'Besok bisa datang?', 'はい、来[こ]られます。', 'Ya, bisa datang.'],
  ['c', 'ちゃんと 手[て] 洗[あら]った？', 'Udah cuci tangan yang bener?', 'はい、洗[あら]いました。', 'Ya, sudah saya cuci.'], ['c', 'お昼[ひる]、もう 食[た]べた？', 'Udah makan siang?', 'いいえ、まだです。', 'Belum.'], ['c', '手[て]、空[あ]いてる？', 'Lagi senggang?', 'はい、空[あ]いています。', 'Ya, saya senggang.'],
];
export const PUJI = { a: ['サンキュー、助[たす]かるよ！', 'おっ、早[はや]いね！'], b: ['よし、よくやった。', 'おう、ありがとな。'], c: ['早[はや]い！ 助[たす]かる！', 'うん、ばっちり！'], w: ['どうも！'], l: ['どうも！'] };
export const BERIKUT = { a: '次[つぎ]、これね。', b: '次[つぎ]は これだ。', c: '次[つぎ]、これ！' };
export const DATANG = [['w', 'すみません。', 'Permisi.'], ['w', 'こんにちは。', 'Halo, selamat siang.'], ['l', 'すみません。', 'Permisi.'], ['l', 'あのう…', 'Anu...']];
export const SERAHKAN = ['これ、お願[ねが]いします。', 'Tolong yang ini.'], HARGA = ['いくらですか。', 'Berapa harganya?'];
export const PAMIT = [['ありがとう。', 'Terima kasih.', 'ありがとうございました。', 'Terima kasih banyak.'], ['また 来[き]ます。', 'Nanti saya datang lagi.', 'また お越[こ]しください。', 'Silakan datang lagi.']];
export const TAWAR = { hangat: ['温[あたた]めますか。', 'Mau dihangatkan?', ['温[あたた]める', 'menghangatkan'], 'Bekalnya dingin. Tawarkan sesuatu.'], kantong: ['袋[ふくろ]は いりますか。', 'Perlu kantong?', ['袋[ふくろ]', 'kantong'], 'Tamunya nggak bawa tas. Tawarkan sesuatu.'] };
export const SAMBUT = ['いらっしゃいませ。', 'Selamat datang.'], KETEMU = ['見[み]つかって よかったです。', 'Syukurlah ketemu.'];
export const SALAH = [['おやすみなさい。', 'Selamat tidur.'], ['いただきます。', 'Selamat makan (sebelum makan).'], ['はじめまして。', 'Salam kenal.'], ['いってきます。', 'Aku berangkat dulu.'], ['ただいま。', 'Aku pulang.'], ['ごちそうさまでした。', 'Terima kasih makanannya.'], ['お大事[だいじ]に。', 'Semoga lekas sembuh.'], ['おめでとうございます。', 'Selamat, ya.']];
