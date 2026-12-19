// Maskot Ollie: burung putih gemuk bertopi pesta mint. Menghasilkan markup <svg>.

const EKSPRESI = ['happy', 'cheer', 'oops', 'sleepy', 'party'];

function gambar(expr,size){
  const L='#6b4a3a', DK='#4a2f25';
  const bead=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+DK+'"/><circle cx="'+(x+r*.32)+'" cy="'+(y-r*.34)+'" r="'+(r*.36)+'" fill="#fff"/><circle cx="'+(x-r*.3)+'" cy="'+(y+r*.36)+'" r="'+(r*.17)+'" fill="#fff"/>';
  let eyes=bead(41,56,7.2)+bead(81,56,7.2);
  let beakOpen=false, hatTilt=12, wingRot=0, extra='';
  if(expr==='happy'){eyes='<path d="M34 58q7-10 15 0M74 58q7-10 15 0" fill="none" stroke="'+DK+'" stroke-width="4" stroke-linecap="round"/>';}
  if(expr==='cheer'){beakOpen=true;wingRot=-22;}
  if(expr==='oops'){eyes=bead(43,57,6)+bead(79,57,6);extra='<path d="M104 34q5 8 0 12q-5-4 0-12z" fill="#1cb0f6"/><path d="M30 44l8 2M92 46l8-2" stroke="'+DK+'" stroke-width="2.6" stroke-linecap="round"/>';}
  if(expr==='sleepy'){eyes='<path d="M34 57q7 6 15 0M74 57q7 6 15 0" fill="none" stroke="'+DK+'" stroke-width="4" stroke-linecap="round"/>';hatTilt=24;extra='<text x="98" y="22" font-size="17" font-weight="900" fill="#1cb0f6" font-family="sans-serif">Z</text><text x="110" y="8" font-size="11" font-weight="900" fill="#1cb0f6" font-family="sans-serif">z</text>';}
  if(expr==='party'){beakOpen=true;wingRot=-22;extra='<circle cx="8" cy="30" r="3.5" fill="#ffc800"/><circle cx="114" cy="62" r="3.5" fill="#ff86d0"/><circle cx="6" cy="70" r="3" fill="#58cc02"/><circle cx="20" cy="6" r="3" fill="#1cb0f6"/><rect x="104" y="14" width="9" height="4" rx="2" fill="#ff86d0" transform="rotate(30 108 16)"/>';}
  const beak=(beakOpen?'<ellipse cx="61" cy="66" rx="8" ry="5.2" fill="#8a6a58" stroke="#5b3f33" stroke-width="1.6"/><path d="M55 67q6 8 12 0z" fill="#ff8c9a"/>':'<ellipse cx="61" cy="65" rx="8" ry="5.2" fill="#8a6a58" stroke="#5b3f33" stroke-width="1.6"/><path d="M55.5 65q5.5 3 11 0" fill="none" stroke="#5b3f33" stroke-width="1.6" stroke-linecap="round"/>');
  const body='<path d="M60 16C27 16 10 44 12 74C14 100 34 112 60 112C86 112 106 100 108 74C110 44 93 16 60 16Z" fill="#fffdf8" stroke="'+L+'" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="60" cy="101" rx="38" ry="11" fill="#f4ebd3" opacity=".8"/><path d="M26 82q3 2 6 0M88 84q3 2 6 0M52 92q3 2 6 0M64 94q3 2 6 0M20 60q2 2 5 1M97 58q3 1 5-1" fill="none" stroke="#c4a98a" stroke-width="1.6" stroke-linecap="round"/>';
  const wing='<g transform="translate(0 10) rotate('+wingRot+' 24 84)"><path d="M13 66C4 80 9 98 26 102C40 100 46 84 41 68C32 73 22 72 13 66Z" fill="#7a5238" stroke="'+L+'" stroke-width="2" stroke-linejoin="round"/><path d="M14 67C22 73 32 73 41 69C34 66 22 65 14 67Z" fill="#a47551"/></g><path d="M108 80C110 92 104 102 94 106C100 98 102 90 100 82Z" fill="#7a5238"/>';
  const foot=(x,y)=>'<g transform="translate('+x+' '+y+')"><ellipse rx="11" ry="7.5" fill="#7a5238" stroke="'+L+'" stroke-width="1.6"/><path d="M-4 -2v6M3 -2v6" stroke="#fffdf8" stroke-width="1.4" stroke-linecap="round" opacity=".7"/></g>';
  const cheeks='<ellipse cx="29" cy="66" rx="6.5" ry="4.2" fill="#ffb3cf" opacity=".75"/><ellipse cx="93" cy="66" rx="6.5" ry="4.2" fill="#ffb3cf" opacity=".75"/>';
  const hat='<g transform="rotate('+hatTilt+' 62 18)"><path d="M42 27C46 8 56 -4 66 -12C74 -2 82 12 86 28C72 33 56 33 42 27Z" fill="#a8dccb" stroke="'+L+'" stroke-width="2.2" stroke-linejoin="round"/><path d="M42 27C56 33 72 33 86 28L85 22C72 27 56 27 43 21Z" fill="#8cc9b6"/><circle cx="66" cy="-13" r="7.5" fill="#fffdf8" stroke="'+L+'" stroke-width="2"/></g>';
  return '<svg aria-hidden="true" width="'+size+'" height="'+Math.round(size*146/120)+'" viewBox="0 -22 120 146" style="display:block;overflow:visible">'+body+wing+foot(34,110)+foot(88,108)+hat+eyes+cheeks+beak+extra+'</svg>';
}

/** Markup svg Ollie. Ekspresi tak dikenal melempar error. */
export function maskot(ekspresi, ukuran) {
  if (!EKSPRESI.includes(ekspresi)) throw new Error('ekspresi tidak dikenal: ' + ekspresi);
  return gambar(ekspresi, ukuran);
}
