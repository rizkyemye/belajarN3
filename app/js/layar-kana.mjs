// Daftar pelajaran kursus Kana (N5). Pelajaran terbuka berurutan; ketuk membuka kartu huruf lalu kuis.
import { selesaiPelajaran, terbuka } from './kana.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GRUP = { hira: 'ひらがな Hiragana', kata: 'カタカナ Katakana' };

/** `selesaiIds(pelajaran, progres)` = id pelajaran yang sudah lulus kuis. */
export const idSelesai = (pelajaran, progres) => pelajaran.filter((p) => selesaiPelajaran(progres.selesaiLangkah(p.id))).map((p) => p.id);

export function renderKana(el, { pelajaran, progres, mulai, tulis, bisaTulis = () => true }) {
  const sudah = idSelesai(pelajaran, progres);
  const baris = (p) => {
    const buka = terbuka(p.id, sudah), beres = sudah.includes(p.id);
    const tanda = beres ? '✓' : buka ? p.id : '🔒';
    const tulisan = progres.selesaiLangkah(p.id).includes('tulis');
    return `<div class="baris-pel"><button type="button" class="pelajaran ${beres ? 'beres' : ''} ${buka ? '' : 'terkunci'}" data-id="${p.id}" ${buka ? '' : 'disabled aria-disabled="true"'}>
      <span class="no">${tanda}</span><span class="isi-pel"><b>${esc(p.judul)}</b><small>${esc(p.sub)}</small></span></button>
      ${buka && tulis && bisaTulis(p) ? `<button type="button" class="tulis-pel ${tulisan ? 'beres' : ''}" data-id="${p.id}" aria-label="Latihan tulis ${esc(p.judul)}">✎<small>${tulisan ? 'sudah' : 'tulis'}</small></button>` : ''}</div>`;
  };
  let h = `<div class="kepala"><a class="kembali" href="#belajar">‹ Pembelajaran</a><h1>Kana</h1><div class="redup">${sudah.length} dari ${pelajaran.length} pelajaran selesai</div></div><div class="daftar">`;
  for (const skrip of ['hira', 'kata']) {
    h += `<div class="redup judul-grup">${GRUP[skrip]}</div>` + pelajaran.filter((p) => p.skrip === skrip).map(baris).join('');
  }
  h += '</div>';
  el.innerHTML = h;
  el.querySelectorAll('.pelajaran:not(.terkunci)').forEach((b) => b.addEventListener('click', () => mulai(Number(b.dataset.id))));
  el.querySelectorAll('.tulis-pel').forEach((b) => b.addEventListener('click', () => tulis(Number(b.dataset.id))));
}
