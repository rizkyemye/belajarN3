"""Samakan volume rekaman di aset/suara dan kecilkan ukurannya (48 kbps mono). Butuh ffmpeg dan numpy.

    python3 tools/rata-suara.py kt- kl-        # hanya berkas berawalan itu
Berkas yang volumenya sudah pas dan sudah kecil dilewati, jadi aman diulang.
"""
import glob, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np

D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/aset/suara/'
SASARAN, LAJU = -19.0, 48


def keras(f):
    """(dB bagian yang berbunyi, kbps)"""
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
    n = len(x) // 400
    if not n: return None, 0
    w = np.sqrt((x[:n * 400].reshape(n, 400) ** 2).mean(1) + 1e-12)
    w = w[w > w.max() * .1]
    return 20 * np.log10(np.sqrt((w ** 2).mean())), os.path.getsize(f) * 8 / 1000 / (len(x) / 16000)


def rata(f):
    db, kbps = keras(f)
    if db is None: return f, 'rusak'
    if abs(SASARAN - db) < 1.5 and kbps < LAJU * 1.15: return None
    t = tempfile.mktemp(suffix='.mp3')
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-map_metadata', '-1', '-af', f'volume={SASARAN - db:.2f}dB,alimiter=limit=0.89:level=false', '-ac', '1', '-ar', '44100', '-b:a', f'{LAJU}k', '-write_xing', '0', t])
    if r.returncode: return f, 'gagal'
    os.chmod(t, 0o644)
    subprocess.run(['mv', t, f], check=True)
    return None


if __name__ == '__main__':
    berkas = sorted(x for a in sys.argv[1:] for x in glob.glob(D + a + '*.mp3'))
    with ThreadPoolExecutor(os.cpu_count()) as e: masalah = [x for x in e.map(rata, berkas) if x]
    print(len(berkas), 'diperiksa', 'masalah:', masalah)
