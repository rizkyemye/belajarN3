# Samakan arti dan bacaan kata di halaman kanji (aset/kanji.json, aset/kanji-contoh.json) dengan kartu kosakata di aset/v2.
# Jalankan setelah pasang-contoh dan cetak-ulang: python3 tools/selaras-kanji.py
import json, pathlib
A = pathlib.Path(__file__).resolve().parent.parent / 'aset'
kartu = {}
for lv in ('n5', 'n4', 'n3'):
    for k in json.loads((A / f'v2/data-{lv}.json').read_text()):
        if k['jenis'] != 'bunpou': kartu.setdefault(k['front'], k['back'].split('\n')[0])
nama_baru = {lama: v['front'] for lv in json.loads((A.parent / 'tools/sumber/koreksi-kotoba.json').read_text()).values() for lama, v in lv.items() if 'front' in v}
for nama, kata, arti in (('kanji.json', 'kata', 'arti'), ('kanji-contoh.json', 'w', 'a')):
    asli = (A / nama).read_text(); d = json.loads(asli); n = 0
    rapat = json.dumps(d, ensure_ascii=False, separators=(',', ':')) == asli.rstrip('\n')
    for v in d.values():
        for x in v.get('kata', []):
            x[kata] = nama_baru.get(x[kata], x[kata])
            if x[kata] in kartu and x[arti] != kartu[x[kata]]: x[arti] = kartu[x[kata]]; n += 1
    (A / nama).write_text(json.dumps(d, ensure_ascii=False, **({'separators': (',', ':')} if rapat else {})) + ('\n' if asli.endswith('\n') else ''))
    print(nama, n, 'diperbarui')
