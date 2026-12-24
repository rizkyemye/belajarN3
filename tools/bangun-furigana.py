"""Bangun aset/v2/furigana-n{5,4,3}.json: cara baca kanji untuk teks Dokkai dan Choukai.

Tiap berkas = daftar kalimat bertanda "漢字[かんじ]"; aplikasi mencocokkannya dengan teks asli (tanda dibuang).
Jalankan ulang setiap teks dokkai/choukai berubah:
    pip install sudachipy sudachidict_core && python3 tools/bangun-furigana.py
Bacaan yang salah dibetulkan di tools/sumber/furigana-koreksi.txt (satu frasa bertanda per baris), jangan di hasilnya.
"""
import json, re, os
from sudachipy import Dictionary,SplitMode
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = AKAR + '/aset/v2/'
sd = Dictionary().create(mode=SplitMode.C)
J=lambda f:json.load(open(R+f,encoding='utf8'))
K='[一-鿿㐀-䶿々ヶ〆]'
hira=lambda s:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in s)
OV=[]
for b in open(AKAR + '/tools/sumber/furigana-koreksi.txt', encoding='utf8'):
    if b.strip(): OV.append(b.strip())
OVS=[(re.sub(r'\[[^\]]*\]','',o),o) for o in OV]; OVS.sort(key=lambda x:-len(x[0]))
def ruby(s,y):
    y=hira(y)
    if not re.search(K,s): return s
    if hira(s)==y: return s
    ps=re.findall(K+'+|[^一-鿿㐀-䶿々ヶ〆]+',s)
    rx='^'+''.join('(.+?)' if re.match(K,p) else re.escape(hira(p)) for p in ps)+'$'
    m=re.match(rx,y)
    if not m: return s+'['+y+']'
    g=iter(m.groups());return ''.join(p+'['+next(g)+']' if re.match(K,p) else p for p in ps)
def tok(t):
    return [(m.surface(), m.reading_form()) for m in sd.tokenize(t)]

D1=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう']
KN='一二三四五六七八九'
def nil(k):
    n=0;c=0
    for ch in k:
        if ch in KN:c=KN.index(ch)+1
        elif ch=='十':n+=(c or 1)*10;c=0
        elif ch=='百':n+=(c or 1)*100;c=0
        elif ch=='千':n+=(c or 1)*1000;c=0
    return n+c
def dasar(n,akhir=None):
    o=''
    if n>=1000:o+={1:'せん',3:'さんぜん',8:'はっせん'}.get(n//1000,D1[n//1000]+'せん');n%=1000
    if n>=100:o+={1:'ひゃく',3:'さんびゃく',6:'ろっぴゃく',8:'はっぴゃく'}.get(n//100,D1[n//100]+'ひゃく');n%=100
    if n>=10:o+=(D1[n//10] if n>=20 else '')+'じゅう';n%=10
    return o,(n)
def bil(k,u):
    n=nil(k);p,s=dasar(n)
    def g(tab,uk,nol=None):   # tab: satuan->bacaan lengkap satuan+unit
        if s: return p+tab.get(s,D1[s]+uk)
        return (p[:-3]+nol) if (nol and p.endswith('じゅう')) else p+uk
    if u in('時','時間','時半'):
        x=p+{4:'よ',7:'しち',9:'く'}.get(s,D1[s]);return x+{'時':'じ','時間':'じかん','時半':'じはん'}[u]
    if u=='分': return g({1:'いっぷん',3:'さんぷん',4:'よんぷん',6:'ろっぷん',8:'はっぷん'},'ふん','じゅっぷん')
    if u=='日':
        x={1:'いちにち',2:'ふつか',3:'みっか',4:'よっか',5:'いつか',6:'むいか',7:'なのか',8:'ようか',9:'ここのか',10:'とおか',20:'はつか',14:'じゅうよっか',24:'にじゅうよっか'}
        return x.get(n,p+D1[s]+'にち')
    if u=='日間':
        return {1:'いちにちかん',2:'ふつかかん',3:'みっかかん',4:'よっかかん',10:'とおかかん'}.get(n,p+D1[s]+'にちかん')
    if u=='月': return p+{4:'し',7:'しち',9:'く'}.get(s,D1[s])+'がつ'
    if u=='人': return {1:'ひとり',2:'ふたり'}.get(n,p+{4:'よ'}.get(s,D1[s])+'にん')
    if u=='本': return 'ひゃっぽん' if n==100 else g({1:'いっぽん',3:'さんぼん',6:'ろっぽん',8:'はっぽん'},'ほん','じゅっぽん')
    if u=='冊': return g({1:'いっさつ',8:'はっさつ'},'さつ','じゅっさつ')
    if u=='回': return g({1:'いっかい',6:'ろっかい',8:'はっかい'},'かい','じゅっかい')
    if u=='階': return g({1:'いっかい',3:'さんがい',6:'ろっかい',8:'はっかい'},'かい','じゅっかい')
    if u=='歳': return 'はたち' if n==20 else g({1:'いっさい',8:'はっさい'},'さい','じゅっさい')
    if u=='個': return g({1:'いっこ',6:'ろっこ',8:'はっこ'},'こ','じゅっこ')
    if u=='点': return g({1:'いってん',8:'はってん'},'てん','じゅってん')
    if u=='週間': return g({1:'いっしゅうかん',8:'はっしゅうかん'},'しゅうかん','じゅっしゅうかん')
    if u=='年': return p+{4:'よ'}.get(s,D1[s])+'ねん'
    if u=='年目': return p+{4:'よ'}.get(s,D1[s])+'ねんめ'
RX=re.compile('([一二三四五六七八九十百千]+)(時間|時半|時(?!的)|分(?!割)|日間|日|月|人|本|冊|回|階|歳|個|点|週間|年目|年(?!中))')
TS={'一':'ひと','二':'ふた','三':'みっ','四':'よっ','五':'いつ','六':'むっ','七':'なな','八':'やっ','九':'ここの'}
def paksa(t):
    """[(a,b,markup)] rentang yang bacaannya dipastikan."""
    o=[]
    for a,m in OVS:
        i=t.find(a)
        while i>=0:o.append((i,i+len(a),m));i=t.find(a,i+len(a))
    for m in RX.finditer(t):
        k,u=m[1],m[2]
        if u=='分' and k=='十' and re.match('な|にあ|です(よ)',t[m.end():]) : o.append((m.start(),m.end(),'十分[じゅうぶん]'));continue
        if u=='日' and t[m.end():m.end()+1]=='中': o.append((m.start(),m.end()+1,k+'日中['+bil(k,u)+'じゅう]'));continue
        o.append((m.start(),m.end(),k+u+'['+bil(k,u)+']'))
    for m in re.finditer('([一二三四五六七八九])つ',t):o.append((m.start(),m.end(),m[1]+'['+TS[m[1]]+']つ'))
    for m in re.finditer('何',t):
        r=t[m.end():]
        if re.match('時|分|番|部|色|度|回|人|日|月|曜|か月',r):continue
        nani=re.match('[をがもに、？]|か(?!月)|で(?!す|し)|$',r)
        o.append((m.start(),m.end(),'何['+('なに' if nani else 'なん')+']'))
    o.sort(key=lambda x:(x[0],-(x[1]-x[0])));h=[];e=0
    for x in o:
        if x[0]>=e:h.append(x);e=x[1]
    return h
TOK={'私':'わたし','私たち':'わたしたち','明日':'あした','言う':'いう','町':'まち','箱':'はこ','家':'いえ','米':'こめ','日本':'にほん','声':'こえ','下':'した','開い':'あい','開き':'あき','深い':'ふかい'}
def baca(s,y,sesudah,t):
    if s=='開い' and '設定を開い' in t:return 'ひらい'
    if s=='下' and '日光の下' in t:return 'もと'
    if s in('行っ',):return 'いっ'
    return TOK.get(s,y)
def furi(t):
    P=paksa(t);o='';i=0;T=[];q=0
    for s,y in tok(t):T.append((q,q+len(s),s,y));q+=len(s)
    def bagian(a,b):
        # token yang pas di dalam [a,b); bila batas memotong token, potong ulang
        x=[z for z in T if z[0]>=a and z[1]<=b]
        if x and x[0][0]==a and x[-1][1]==b or a==b:pass
        else:
            x=[];q=a
            for s,y in tok(t[a:b]):x.append((q,q+len(s),s,y));q+=len(s)
        return ''.join(ruby(z[2],baca(z[2],z[3],t[z[1]:],t)) for z in x)
    for a,b,m in P:o+=bagian(i,a)+m;i=b
    return o+bagian(i,len(t))
def kumpul(l):
    L=l.upper();o=[]
    for e in J(f'dokkai-{l}.json'):
        o+=[e['judul'],*e['teks'].split('\n')]
        for s in e['soal']:o+=[s['tanya'],*s['pilihan'],s['jelas']]
    h=J('choukai-harian.json')
    for d in h['dialog'][L]+J('choukai-panjang.json')[L]+J('dengar-dialog.json')[L]:o+=[b['t'] for b in d['baris']]+[d['tanya']]+d['pilihan']
    for x in J('choukai-jenis.json')[L].values():o+=[b['t'] for b in x.get('baris',[])]+[x[k] for k in('t','tanya') if k in x]+[p['t'] for p in x['p']]
    for c in h['cepat'][L]+J('tanggap-cepat.json')[L]:o+=[c['u'],c['b'],*c['s']]
    return [x for x in dict.fromkeys(o) if re.search(K,x)]
if __name__ == '__main__':
    for l in ['n5', 'n4', 'n3']:
        T = kumpul(l); H = [furi(t) for t in T]
        for t, a in zip(T, H):
            assert re.sub(r'\[[^\]]*\]', '', a) == t, (t, a)
            assert not re.search(K + r'(?!\[|' + K + ')', a), a
        with open(f'{R}furigana-{l}.json', 'w', encoding='utf8') as f:
            f.write('[\n' + ',\n'.join(json.dumps(a, ensure_ascii=False) for a in H) + '\n]\n')
        print(l, len(H), 'kalimat')
