// Furigana untuk teks Dokkai dan Choukai. Sumber: aset/v2/furigana-<level>.json, daftar kalimat bertanda "漢字[かんじ]"
// (dibuat dengan tools/bangun-furigana.py), ditambah kalimat contoh kosakata yang sudah punya <ruby>. Murni.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const polos = (t) => t.replace(/\[[^\]]*\]/g, '');
const SEGMEN = /([\u3400-\u9fff々ヶ〆]+)\[([^\]]*)\]/g;
const RUBY = /<ruby>([^<]*)<rt>([^<]*)<\/rt><\/ruby>/g;

/** Peta teks polos -> html ber-ruby. `kartu` = entri kosakata (memakai `furi`-nya). */
export function petaFurigana(daftar, kartu = []) {
  const peta = new Map();
  for (const k of kartu) { const f = String(k.furi || '').replace(/<\/?b>/g, ''); if (f.includes('<rt>')) peta.set(f.replace(RUBY, '$1'), f.replace(RUBY, (_, a, b) => `<ruby>${esc(a)}<rt>${esc(b)}</rt></ruby>`)); }
  for (const t of daftar || []) peta.set(polos(t), esc(t).replace(SEGMEN, '<ruby>$1<rt>$2</rt></ruby>'));
  return peta;
}

/** Html untuk `teks` (boleh beberapa baris). Kalimat yang tidak ada di peta tampil polos. */
export const htmlFurigana = (teks, peta) => String(teks).split('\n').map((t) => (peta && peta.get(t)) || esc(t)).join('<br>');

/** Naskah percakapan [{p, t, a}] jadi baris Jepang + terjemahan. */
export const htmlNaskah = (naskah, peta) => `<div class="naskah${naskah.some((b) => b.p.length > 1) ? ' bernama' : ''}">${naskah.map((b) => `<p><b>${esc(b.p)}</b><span lang="ja">${htmlFurigana(b.t, peta)}</span>${b.a ? `<small>${esc(b.a)}</small>` : ''}</p>`).join('')}</div>`;
