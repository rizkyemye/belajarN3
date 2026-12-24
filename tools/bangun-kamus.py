"""Bangun aset/v2/kamus-n{5,4,3}.json: kata yang bisa diketuk di Dokkai harian.

Isi: {"kata": [[tulisan, kana, arti], ...], "baris": {"<kalimat polos>": [[mulai, panjang, nomor kata], ...]}}
Artinya hanya dari kosakata N5/N4/N3 milik situs ini; kata yang tidak ada di sana tidak bisa diketuk.
Jalankan ulang setiap teks dokkai atau kosakata berubah:
    pip install sudachipy sudachidict_core && python3 tools/bangun-kamus.py
"""
import json, os, re, subprocess, sys
from sudachipy import Dictionary, SplitMode
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = AKAR + '/aset/v2/'
sd = Dictionary().tokenizer(mode=SplitMode.C)
hira = lambda s: ''.join(chr(ord(c) - 96) if 'ァ' <= c <= 'ヶ' else c for c in s)
KANJI = re.compile('[一-鿿㐀-䶿々]')
JS = '''import{readFileSync}from"node:fs";import{uraiKata}from"%s/app/js/soal.mjs";
console.log(JSON.stringify(["n5","n4","n3"].map(l=>JSON.parse(readFileSync("%saset/v2/data-"+l+".json")).filter(k=>k.jenis!=="bunpou").map(k=>{const u=uraiKata(k);return[u.kanji||u.front,u.kana||"",u.arti,k.day]}))))''' % (AKAR, AKAR + '/')
semua = json.loads(subprocess.run(['node', '--input-type=module', '-e', JS], capture_output=True, text=True, check=True).stdout)
TINGKAT = ['n5', 'n4', 'n3']
ISI = {'名詞', '動詞', '形容詞', '形状詞', '副詞', '代名詞', '連体詞', '接続詞', '感動詞'}
# Kata kerja bantu dan kata kana yang artinya di teks sering lain dari artinya di daftar kosakata.
LEWATI = {'する', 'なさる', 'いただく', 'くださる', 'くれる', 'もらう', 'しまう', 'おく', 'みる', 'かく', 'つく', 'つける', 'かける', 'とる', 'ひく', 'よる', 'なす',
    'ほう', 'そう', 'こう', 'かぶる', 'いずれ', 'うち', 'まるで', 'ところ', 'わたる', 'かかる', 'いう', 'それ', 'これ', 'そこ', 'ほとんど', 'なぜ', 'よく', 'よい'}
bersih = lambda t: re.sub(r'[（(].*?[)）]|[〜～\s　]', '', t)

def indeks(level):
    """tulisan/kana -> kata; tingkat sendiri didahulukan, lalu yang lebih mudah."""
    i = TINGKAT.index(level); tulis, kana = {}, {}
    for l in [i] + [x for x in range(3) if x != i]:
        for w, k, a, _ in semua[l]:
            e = (w, k, a)
            for v in re.split('[・/／、]', bersih(w)):
                if v and KANJI.search(v): tulis.setdefault(v, []).append(e)
            for v in re.split('[・/／、]', bersih(k)):
                if v: kana.setdefault(hira(v), []).append(e)
    return tulis, kana

def cari(m, tulis, kana):
    for bentuk in dict.fromkeys([m.dictionary_form(), m.surface(), m.normalized_form(), m.dictionary_form() + 'する']):
        if KANJI.search(bentuk) and bentuk in tulis:
            baca = hira(m.reading_form()); c = tulis[bentuk]
            return next((e for e in c if hira(e[1])[:1] == baca[:1]), c[0])
    d = hira(m.dictionary_form())
    if not KANJI.search(m.surface()) and len(d) >= 2 and d in kana:
        c = kana[d]; n = m.normalized_form()
        cocok = [e for e in c if e[0] == n or not KANJI.search(e[0])]
        if cocok: return cocok[0]
        if len({e[0] for e in c}) == 1 and not KANJI.search(n): return c[0]
    return None

def bangun(level, lapor=False):
    tulis, kana = indeks(level); kata, nomor, baris = [], {}, {}; isi = kena = 0; hilang = {}
    for e in json.load(open(R + f'dokkai-{level}.json', encoding='utf8')):
        for t in e['teks'].split('\n'):
            if not t or t in baris: continue        # judul tidak ikut: hiragana semua, sering salah potong
            tok, daftar = list(sd.tokenize(t)), []
            for i, m in enumerate(tok):
                pos = m.part_of_speech()
                if pos[0] not in ISI or pos[1] in ('数詞', '固有名詞', '非自立可能') and pos[0] == '名詞': continue
                d = m.dictionary_form(); sebelum = tok[i - 1] if i else None
                if d in LEWATI or m.surface() == 'ある' and pos[0] == '連体詞': continue
                if d in ('いる', 'ある', 'くる', 'いく', '来る', '行く', 'なる') and sebelum and sebelum.surface() in ('て', 'で', 'ちゃ') and pos[1] == '非自立可能': continue   # 〜ている, 〜てくる
                isi += 1; k = cari(m, tulis, kana)
                if not k: hilang[m.dictionary_form()] = hilang.get(m.dictionary_form(), 0) + 1; continue
                kena += 1; akhir = m.end()
                lanjut = i + 1
                if pos[0] == '名詞' and lanjut < len(tok) and tok[lanjut].dictionary_form() == 'する':        # 勉強し(ました)
                    akhir = tok[lanjut].end(); lanjut += 1
                if pos[0] in ('動詞', '形容詞') or lanjut > i + 1:
                    for n in tok[lanjut:]:
                        if n.part_of_speech()[0] != '助動詞': break
                        akhir = n.end()
                if k not in nomor: nomor[k] = len(kata); kata.append(list(k))
                daftar.append([m.begin(), akhir - m.begin(), nomor[k]])
            baris[t] = daftar
    if lapor: print(level, f'{kena}/{isi} = {kena * 100 // isi}%', len(kata), 'kata;', sorted(hilang.items(), key=lambda x: -x[1])[:45])
    return {'kata': kata, 'baris': baris}

if __name__ == '__main__':
    for l in TINGKAT:
        h = bangun(l, True); json.dump(h, open(R + f'kamus-{l}.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
