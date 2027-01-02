// Les tableaux de tâches, dessinés à plat : la vue en grand (BoardView.js) et les post-it de la pièce en images (roomArt.js). Module pur.
import { MODELS, PAPERS, SIDE, spotOf } from './board.js';

const f1 = (n) => Math.round(n * 10) / 10, r3 = (n) => Math.round(n * 1000) / 1000;
const rand = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// Comment il se lit en grand : la place du cadre (haut, côtés, bas), et l'encre de ce qui est écrit à même le tableau (null : celle de l'app, on voit au travers).
export const LOOKS = {
  liege: { pad: [30, 24, 30], ink: '#43260F' },
  blanc: { pad: [30, 26, 66], ink: '#33485F' },
  ardoise: { pad: [82, 28, 50], ink: '#EFEDE2' },
  or: { pad: [40, 22, 84], ink: null },
  atelier: { pad: [38, 20, 118], ink: '#5A3A1C' },
  nuage: { pad: [44, 32, 52], ink: '#4A5F6E' },
};
const PAD = [[0, 10, 17, 13, 0], [-20, -6, 6, 8.5, -22], [-7.5, -15, 6.2, 9, -6], [7.5, -15, 6.2, 9, 6], [20, -6, 6, 8.5, 22]];
const ell = (x, y, rx, ry, a, o) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"${o}/>`;
// Une petite patte, son milieu en (x, y).
export const paw = (x, y, k, c) => `<g fill="${c}">${PAD.map(([u, v, rx, ry, a]) => ell(x + u * k, y + v * k, rx * k, ry * k, a, '')).join('')}</g>`;
const svg = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${f1(w)} ${f1(h)}">${inner}</svg>`;
export const pawSvg = (k) => svg(64, 56, paw(32, 30, 1.15, MODELS[k].ink));

// Un carreau de liège, qui se répète sans couture : un grain coupé par un bord se retrouve de l'autre côté.
const TILE = 180;
function cork(id, base, dark, light, seed) {
  const r = rand(seed), g = [];
  for (let i = 0; i < 150; i++) {
    const q = 2 + r() * 5.5, x = r() * TILE, y = r() * TILE, b = q * (0.45 + r() * 0.4), a = r() * 180, o = ` fill="${r() < 0.5 ? dark : light}" opacity="${f1(0.16 + r() * 0.34)}"`;
    const over = (v) => [0, ...(v < 8 ? [TILE] : v > TILE - 8 ? [-TILE] : [])]; for (const dx of over(x)) for (const dy of over(y)) g.push(ell(x + dx, y + dy, q, b, a, o));
  }
  return `<pattern id="${id}" width="${TILE}" height="${TILE}" patternUnits="userSpaceOnUse"><rect width="${TILE}" height="${TILE}" fill="${base}"/>${g.join('')}</pattern>`;
}
const box = (x, y, w, h, r, o) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" ${o}/>`;
// La baguette d'un cadre de bois, large de e : ses veines en font le tour.
function wood(w, h, e, r, c, dark, light) {
  const k = rand(9), veins = Array.from({ length: 5 }, (_, i) => { const q = e * (0.16 + i * 0.17) + k() * 1.5; return box(q, q, w - 2 * q, h - 2 * q, f1(Math.max(2, r - q * 0.8)), `fill="none" stroke="${i % 2 ? light : dark}" stroke-opacity="${f1(0.2 + k() * 0.25)}" stroke-width="${f1(0.8 + k())}"`); }).join('');
  return box(0, 0, w, h, r, `fill="${c}"`) + veins + box(0.75, 0.75, w - 1.5, h - 1.5, r, `fill="none" stroke="#3A2415" stroke-opacity=".55" stroke-width="1.5"`);
}
const shade = (x, y, w, h, r) => [[7, 0.07], [4, 0.1], [1.6, 0.2]].map(([l, a]) => box(x + l / 2, y + l / 2, w - l, h - l, r, `fill="none" stroke="#2E1A0A" stroke-opacity="${a}" stroke-width="${l}"`)).join(''); // l'ombre du cadre, tout autour
const pin = (x, y, r, c) => `<circle cx="${f1(x + 1)}" cy="${f1(y + 2)}" r="${r}" fill="#1E1008" opacity=".28"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c}"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.34)}" r="${f1(r * 0.3)}" fill="#FFF" opacity=".55"/>`;
const ART = {
  liege(w, h) {
    const e = 15, W = w - 2 * e, H = h - 2 * e, cx = e + W * 0.66, cy = e + H, R = Math.min(H * 0.74, W * 0.56);
    return `<defs>${cork('lg1', '#D6A464', '#A06F38', '#EBC78C', 23)}${cork('lg2', '#C48A4C', '#8E5B2B', '#DDAE6E', 41)}${cork('lg3', '#A96C38', '#744420', '#C78D55', 57)}${cork('lg4', '#80502C', '#54301A', '#A06A40', 73)}<clipPath id="lgc">${box(e, e, W, H, 9, '')}</clipPath></defs>`
      + wood(w, h, e, 20, '#D3AC76', '#9C7443', '#EBCF9F') + `<g clip-path="url(#lgc)">${box(e, e, W, H, 9, 'fill="url(#lg1)"')}${[[1, 2], [0.7, 3], [0.4, 4]].map(([k, n]) => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * k)}" fill="url(#lg${n})" stroke="#4A2C14" stroke-opacity=".5" stroke-width="1.5"/>`).join('')}</g>` + shade(e, e, W, H, 9)
      + [['#EFC75A', 62], ['#D9452F', 46], ['#35597C', 30]].map(([c, x], i) => pin(w - x, h - e / 2 + (i % 2), 4.6, c)).join('');
  },
  blanc(w, h) {
    const e = 11, x0 = 18, y0 = 18, W = w - 36, H = h - 18 - 50, yb = h - 26, k = rand(5), pen = (x, c, a) => `<g transform="translate(${f1(x)} ${f1(yb - 5)}) rotate(${a})">${box(-30, -5, 60, 10, 4, 'fill="#F3F0E8" stroke="#3A2415" stroke-opacity=".35"')}${box(12, -6, 20, 12, 4, `fill="${c}"`)}${box(-32, -5, 6, 10, 3, `fill="${c}"`)}</g>`;
    const ghost = [[0.12, 0.3], [0.5, 0.56], [0.16, 0.8]].map(([a, b]) => { let d = `M${f1(x0 + W * a)} ${f1(y0 + H * b)}`; for (let i = 0; i < 6; i++) d += `q5 ${f1(-9 - k() * 7)} 9 ${f1(2 * k())}t8 ${f1(3 - 6 * k())}`; return `<path d="${d}" fill="none" stroke="#4A70A0" stroke-opacity=".13" stroke-width="3" stroke-linecap="round"/>`; }).join('');
    return `<defs><linearGradient id="bl1" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stop-color="#FFF" stop-opacity="0"/><stop offset=".42" stop-color="#FFF" stop-opacity=".8"/><stop offset=".52" stop-color="#FFF" stop-opacity="0"/></linearGradient></defs>`
      + wood(w, h - 6, e, 24, '#D9B98C', '#A98653', '#F0DCBA') + box(e, e, w - 2 * e, h - 6 - 2 * e, 16, 'fill="#B7996D"') + box(x0 + 1, y0 + 3, W, H, 20, 'fill="#5B431F" opacity=".35"') + box(x0, y0, W, H, 20, 'fill="#F4F3EE" stroke="#8D8A80" stroke-opacity=".5"')
      + `<ellipse cx="${f1(x0 + W * 0.3)}" cy="${f1(y0 + H * 0.3)}" rx="${f1(W * 0.2)}" ry="14" fill="#5C80AC" opacity=".05" transform="rotate(-10 ${f1(x0 + W * 0.3)} ${f1(y0 + H * 0.3)})"/>${ghost}<circle cx="${f1(x0 + W * 0.8)}" cy="${f1(y0 + H * 0.66)}" r="24" fill="none" stroke="#4A70A0" stroke-opacity=".14" stroke-width="3"/>` + box(x0, y0, W, H, 20, 'fill="url(#bl1)"')
      + pen(w * 0.17, '#35597C', 1) + pen(w * 0.17 + 76, '#D9452F', -2) + (w > 440 ? pen(w * 0.17 + 152, '#4F7D5B', 1) : '')
      + box(w - 112, yb - 20, 70, 13, 6, 'fill="#D9B98C" stroke="#3A2415" stroke-opacity=".4"') + box(w - 109, yb - 8, 64, 9, 2, 'fill="#4A4F58"')
      + box(0, yb, w, 25, 8, 'fill="#DDBE92" stroke="#3A2415" stroke-opacity=".55" stroke-width="1.5"') + `<path d="M8 ${f1(yb + 8)}H${f1(w - 8)}M14 ${f1(yb + 16)}H${f1(w - 20)}" stroke="#A98653" stroke-opacity=".35" stroke-width="1.2" fill="none"/>`;
  },
  ardoise(w, h) { // le fronton, le cadre vert et son jonc doré, l'ardoise, la tablette et ses craies
    const e = 17, y0 = 42, H = h - y0 - 12, W = w - 2 * e, top = y0 + e, hi = H - 2 * e, cx = w / 2, r = rand(61), smear = Array.from({ length: 9 }, () => { const x = e + r() * W * 0.8, y = top + r() * hi; return `<path d="M${f1(x)} ${f1(y)}q${f1(40 + r() * 40)} ${f1(r() * 40 - 30)} ${f1(90 + r() * 70)} ${f1(r() * 20 - 10)}" stroke-width="${f1(14 + r() * 18)}"/>`; }).join('');
    const bell = `M14 ${y0 + 6}C${f1(w * 0.3)} ${y0 + 4} ${f1(w * 0.3)} 5 ${f1(cx)} 5S${f1(w * 0.7)} ${y0 + 4} ${f1(w - 14)} ${y0 + 6}`, chalk = (x, c, l, a) => `<g transform="translate(${f1(x)} ${f1(h - 24)}) rotate(${a})">${box(-l / 2, -4, l, 8, 3, `fill="${c}" stroke="#1B2A23" stroke-opacity=".4"`)}</g>`;
    return `<path d="${bell}V${y0 + 16}H14Z" fill="#2F5345" stroke="#14251E" stroke-width="1.5"/><path d="${bell}" fill="none" stroke="#C79A52" stroke-width="4" stroke-linecap="round"/><g transform="translate(${f1(cx)} 27)" fill="#D0A45C"><ellipse cx="3" cy="0" rx="19" ry="7.4"/><path d="M-13 0L-25 -7.5L-21.5 0L-25 7.5Z"/><circle cx="14" cy="-1.8" r="1.4" fill="#22302A"/></g><g transform="translate(0 ${y0})">${wood(w, H, e, 15, '#2F5345', '#1E382E', '#5E8570')}</g>` + box(e - 2, top - 2, W + 4, hi + 4, 5, 'fill="#C79A52"') + box(e, top, W, hi, 4, 'fill="#343B38"')
      + `<defs><clipPath id="arc">${box(e, top, W, hi, 4, '')}</clipPath></defs><g clip-path="url(#arc)" fill="none" stroke="#E6ECE2" stroke-linecap="round"><g opacity=".045">${smear}</g><g opacity=".03" transform="translate(7 5)">${smear}</g><g opacity=".03" transform="translate(-6 -6)">${smear}</g></g>` + box(e + 8, top + 8, W - 16, hi - 16, 12, 'fill="none" stroke="#EEECE0" stroke-opacity=".42" stroke-width="1.6"') + box(e + 13, top + 13, W - 26, hi - 26, 8, 'fill="none" stroke="#EEECE0" stroke-opacity=".24" stroke-width="1"') + shade(e, top, W, hi, 4)
      + box(6, h - 20, w - 12, 18, 6, 'fill="#386052" stroke="#14251E" stroke-opacity=".8" stroke-width="1.5"') + chalk(w * 0.2, '#F4F1E8', 40, -1) + chalk(w * 0.2 + 46, '#E7A79B', 28, 2) + chalk(w - 78, '#F4F1E8', 34, 1)
      + `<path d="M${f1(w - 9)} ${f1(y0 + H * 0.34)}C${f1(w - 4)} ${f1(h * 0.7)} ${f1(w - 12)} ${f1(h - 24)} ${f1(w - 62)} ${f1(h - 24)}" fill="none" stroke="#D8C39A" stroke-width="2.4"/>` + pin(w - 9, y0 + H * 0.34, 4, '#C79A52');
  },
  or(w, h) { // l'arche, ses fils, l'étagère : derrière, rien
    const R = Math.min(w * 0.2, 92), e = 5, arch = `M${e} ${f1(e + R)}A${f1(R)} ${f1(R)} 0 0 1 ${f1(e + R)} ${e}H${f1(w - e - R)}A${f1(R)} ${f1(R)} 0 0 1 ${f1(w - e)} ${f1(e + R)}V${f1(h - e - 12)}a12 12 0 0 1 -12 12H${e + 12}a12 12 0 0 1 -12 -12Z`, nx = Math.max(6, Math.round(w / 46)), ny = Math.max(6, Math.round(h / 46)), wires = (c, l, q) => `<path d="${Array.from({ length: nx - 1 }, (_, i) => `M${f1((w * (i + 1)) / nx + q)} 0V${f1(h)}`).join('')}${Array.from({ length: ny - 1 }, (_, i) => `M0 ${f1((h * (i + 1)) / ny + q)}H${f1(w)}`).join('')}" stroke="${c}" stroke-width="${l}" fill="none"/>`;
    const S = Math.min(w * 0.66, 380), x = (w - S) / 2, y = h - 16;
    return `<defs><clipPath id="orc"><path d="${arch}"/></clipPath></defs><g clip-path="url(#orc)">${wires('#8A6224', 3, 0)}${wires('#D9B064', 1.4, -0.5)}</g><path d="${arch}" fill="none" stroke="#7A551E" stroke-width="9"/><path d="${arch}" fill="none" stroke="#C2964A" stroke-width="6.6"/><path d="${arch}" fill="none" stroke="#F0D08C" stroke-width="1.6" transform="translate(-1.2 -1.2)"/>`
      + `<g transform="translate(${f1(x + S * 0.2)} ${f1(y - 23)}) rotate(-3)">${box(-26, -19, 52, 39, 2, 'fill="#F4EAD6" stroke="#3A2415" stroke-opacity=".4"')}${box(-22, -15, 44, 31, 1, 'fill="#F0B79A"')}<circle cx="8" cy="-4" r="6.5" fill="#F7E3BE"/><path d="M-22 8q13 -11 24 1q10 -8 20 -2v9h-44z" fill="#4F6F7C"/></g>` + box(x + S * 0.5 - 20, y - 12, 40, 12, 1.5, 'fill="#F0ABB6" stroke="#3A2415" stroke-opacity=".3"') + box(x + S * 0.5 - 17, y - 21, 38, 9, 1.5, 'fill="#F7DF83" stroke="#3A2415" stroke-opacity=".3"') + box(x + S * 0.8 - 16, y - 30, 32, 30, 4, 'fill="#3A2F2C"') + box(x + S * 0.8 - 11, y - 20, 22, 12, 2, 'fill="#F3E8D2" opacity=".85"') + `<path d="M${f1(x + S * 0.8)} ${f1(y - 30)}v-6" stroke="#3A2A22" stroke-width="2"/>`
      + `<path d="M${f1(x)} ${f1(y - 17)}H${f1(x + S)}${[0, 0.25, 0.5, 0.75, 1].map((q) => `M${f1(x + S * q)} ${f1(y - 17)}V${f1(y)}`).join('')}" stroke="#C2964A" stroke-width="3" stroke-linecap="round" fill="none"/>` + box(x - 3, y - 1, S + 6, 6, 3, 'fill="#D4A95C" stroke="#7A551E" stroke-width="1"');
  },
  atelier(w, h) { // le contreplaqué et ses trous, la tablette, le pothos et le gobelet
    const P = 34, r = rand(47), veins = Array.from({ length: Math.round(h / 15) }, () => { const y = r() * h, a = 3 + r() * 9; return `<path d="M0 ${f1(y)}C${f1(w * 0.3)} ${f1(y - a)} ${f1(w * 0.6)} ${f1(y + a)} ${f1(w)} ${f1(y - a * 0.4)}" stroke="${r() < 0.6 ? '#B98A52' : '#F7E6C2'}" stroke-opacity="${f1(0.15 + r() * 0.25)}" stroke-width="${f1(0.8 + r() * 2)}" fill="none"/>`; }).join('');
    const S = Math.min(w * 0.56, 300), x = w - S - 20, y = h - 48, px = x + S * 0.28, leafy = [[-26, -44, -50], [-12, -56, -18], [6, -58, 12], [22, -46, 46], [-32, -26, -78], [30, -28, 76], [-4, -42, 0], [-36, 0, -160], [-30, 22, 170], [32, -4, 150], [38, 16, 185]].map(([a, b, t], i) => `<path transform="translate(${f1(px + a)} ${f1(y + b)}) rotate(${t})" d="M0 9C-11 2 -8 -9 0 -13C8 -9 11 2 0 9Z" fill="${['#5E8F55', '#7BA565', '#4F7F4E'][i % 3]}" stroke="#2F4F30" stroke-opacity=".5"/>`).join('');
    return `<defs><pattern id="atp" width="${P}" height="${P}" patternUnits="userSpaceOnUse" x="${f1((w % P) / 2)}" y="${f1((h % P) / 2)}"><circle cx="17" cy="18.2" r="5.2" fill="#FFF6DE" opacity=".8"/><circle cx="17" cy="17" r="4.5" fill="#5A3A1E"/><circle cx="17" cy="19" r="2.7" fill="#A06C3A"/></pattern><clipPath id="atc">${box(0, 0, w, h - 4, 22, '')}</clipPath></defs>` + box(0, 4, w, h - 4, 22, 'fill="#B98C54"') + `<g clip-path="url(#atc)">${box(0, 0, w, h, 22, 'fill="#E6C998"')}${veins}${box(10, 10, w - 20, h - 24, 0, 'fill="url(#atp)"')}</g>` + box(0.75, 0.75, w - 1.5, h - 5, 22, 'fill="none" stroke="#3A2415" stroke-opacity=".5" stroke-width="1.5"')
      + [0.16, 0.84].map((q) => box(x + S * q - 7, y + 6, 14, 14, 6, 'fill="#C99F66" stroke="#3A2415" stroke-opacity=".4"')).join('') + box(x + 3, y + 5, S, 11, 4, 'fill="#3A2415" opacity=".22"') + box(x, y, S, 11, 4, 'fill="#EBD0A0" stroke="#3A2415" stroke-opacity=".55" stroke-width="1.4"')
      + `<path d="M${f1(px - 14)} ${f1(y - 34)}C${f1(px - 40)} ${f1(y - 34)} ${f1(px - 34)} ${f1(y)} ${f1(px - 30)} ${f1(y + 20)}M${f1(px + 14)} ${f1(y - 34)}C${f1(px + 36)} ${f1(y - 32)} ${f1(px + 32)} ${f1(y - 6)} ${f1(px + 38)} ${f1(y + 14)}" stroke="#5E8F55" stroke-width="2.2" fill="none"/><path d="M${f1(px - 17)} ${f1(y - 28)}h34l-5 28h-24z" fill="#C9744F" stroke="#3A2415" stroke-opacity=".45"/>` + box(px - 20, y - 35, 40, 9, 2, 'fill="#D58560" stroke="#3A2415" stroke-opacity=".45"') + leafy
      + [['#D9452F', -7, -9], ['#EFC75A', 1, 2], ['#35597C', 8, 10]].map(([c, a, t]) => `<g transform="translate(${f1(x + S * 0.78 + a)} ${f1(y - 18)}) rotate(${t})">${box(-2.6, -30, 5.2, 32, 1, `fill="${c}"`)}<path d="M-2.6 -30L0 -37L2.6 -30Z" fill="#E9CFA0"/></g>`).join('') + box(x + S * 0.78 - 14, y - 28, 28, 28, 4, 'fill="#F1ECE0" stroke="#3A2415" stroke-opacity=".45"');
  },
  nuage(w, h) { // deux feutres cousus : des bosses tout autour, autant qu'il en faut pour sa taille
    const ring = (i, nx, ny) => { const c = 54, x1 = w - i, y1 = h - i, q = [[i, i + c]]; const side = (a, b, n) => { for (let k = 1; k <= n; k++) q.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 0.7]); }; q.push([i + c, i, 0.56]); side([i + c, i], [x1 - c, i], nx); q.push([x1, i + c, 0.56]); side([x1, i + c], [x1, y1 - c], ny); q.push([x1 - c, y1, 0.56]); side([x1 - c, y1], [i + c, y1], nx); q.push([i, y1 - c, 0.56]); side([i, y1 - c], [i, i + c], ny); return q.map(([x, y, k], j) => { if (!j) return `M${f1(x)} ${f1(y)}`; const r = Math.hypot(x - q[j - 1][0], y - q[j - 1][1]) * k; return `A${f1(r)} ${f1(r)} 0 0 1 ${f1(x)} ${f1(y)}`; }).join('') + 'Z'; };
    const nx = Math.max(2, Math.round((w - 156) / 118)), ny = Math.max(2, Math.round((h - 156) / 118)), r = rand(83), hair = Array.from({ length: 90 }, (_, i) => { const a = r() * 7, l = 5 + r() * 12; return `<path d="M${f1(r() * 150)} ${f1(r() * 150)}q${f1(l * Math.cos(a))} ${f1(l * Math.sin(a))} ${f1(l * Math.cos(a + 1) * 1.7)} ${f1(l * Math.sin(a + 1) * 1.7)}" stroke="${i % 15 ? (r() < 0.5 ? '#CBB998' : '#FFF') : '#7FA6C2'}" opacity="${f1(0.25 + r() * 0.3)}"/>`; }).join('');
    return `<defs><pattern id="nup" width="160" height="160" patternUnits="userSpaceOnUse"><rect width="160" height="160" fill="#F2EADB"/><g fill="none" stroke-width="1.1">${hair}</g></pattern></defs><path d="${ring(25, nx, ny)}" fill="#8DAEC5" stroke="#4A6A80" stroke-opacity=".6" stroke-width="1.5"/><path d="${ring(32, nx, ny)}" fill="url(#nup)" stroke="#6E8596" stroke-opacity=".55" stroke-width="1.5"/><path d="${ring(42, nx, ny)}" fill="none" stroke="#7FA6C2" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="11 9"/>`;
  },
};
// Le tableau entier, vu de face, pour une place de w × h points.
export const boardSvg = (k, w, h) => svg(w, h, ART[k](w, h));
// Ce qui tient un post-it : sa taille, et de combien il dépasse du papier.
export const PINS = { punaise: [26, 26, 7], aimant: [26, 26, 7], ruban: [58, 24, 11], pince: [34, 36, 17], bois: [18, 40, 20], coussinet: [34, 32, 8] };
const PIN = {
  punaise: (c) => pin(12.5, 12, 7.5, c), aimant: (c) => pin(12.5, 12, 9.5, c),
  ruban: (c) => `<g transform="rotate(-4 29 12)"><path d="M3 3.5l2 2.1-2 2.1 2 2.1-2 2.1 2 2.1-2 2.1 2 2.1-2 2.1H55l-2-2.1 2-2.1-2-2.1 2-2.1-2-2.1 2-2.1-2-2.1 2-2.1Z" fill="${c}" stroke="#3A2415" stroke-opacity=".18"/><path d="M6 8H52M6 15H52" stroke="#FFF" stroke-opacity=".35"/></g>`,
  pince: (c) => `<path d="M11 19V9q0-6 6-6t6 6v10" fill="none" stroke="#8A6224" stroke-width="3.4"/><path d="M11 19V9q0-6 6-6t6 6v10" fill="none" stroke="#D9B064" stroke-width="1.8"/><path d="M8 16H26L31 31H3Z" fill="${c}" stroke="#2E1A0A" stroke-opacity=".55"/><path d="M10 19H24" stroke="#FFF" stroke-opacity=".4" stroke-width="1.6"/>`,
  bois: (c) => `<circle cx="9" cy="7" r="6" fill="#C99F66" stroke="#3A2415" stroke-opacity=".5"/>${box(4.5, 9, 9, 30, 2, `fill="${c}" stroke="#3A2415" stroke-opacity=".5"`)}<path d="M4 19H14M4 22H14" stroke="#8E8A82" stroke-width="1.8"/><path d="M9 25V38" stroke="#3A2415" stroke-opacity=".3"/>`,
  coussinet: (c) => `<g opacity=".25" transform="translate(1 2)">${paw(17, 18, 0.58, '#1E1008')}</g>${paw(17, 18, 0.58, c)}<ellipse cx="14.5" cy="21.5" rx="3" ry="1.8" fill="#FFF" opacity=".5"/>`,
};
export const pinSvg = (k, pen) => { const { hold, pins } = MODELS[k], [w, h] = PINS[hold]; return svg(w, h, PIN[hold](pins[pen])); };
// Les mêmes, tout petits, dans la pièce en images (un post-it, son milieu en 0).
const DOT = {
  punaise: (c) => `<circle cx="0" cy="-0.19" r="0.042" fill="${c}"/>`, aimant: (c) => `<circle cx="0" cy="-0.19" r="0.055" fill="${c}"/>`, ruban: (c) => `<rect x="-0.12" y="-0.285" width="0.24" height="0.075" fill="${c}" transform="rotate(-5)"/>`,
  pince: (c) => `<path d="M-0.035 -0.28V-0.34Q0 -0.38 0.035 -0.34V-0.28" fill="none" stroke="#A97C36" stroke-width="0.022"/><path d="M-0.06 -0.3H0.06L0.085 -0.21H-0.085Z" fill="${c}"/>`, bois: (c, t) => `<circle cx="0" cy="-0.315" r="0.032" fill="${t('#C99F66')}"/><rect x="-0.026" y="-0.305" width="0.052" height="0.19" rx="0.01" fill="${c}"/>`,
  coussinet: (c) => `<g transform="translate(0 -0.165) scale(.0028)">${paw(0, 0, 1, c)}</g>`,
};

// ---------- Dans la pièce en images ----------
// Les post-it, en unités de la pièce, comptées depuis le milieu du tableau (y vers le bas). t : la lumière du moment (roomArt.js).
export function notesSvg(k, list, t = (c) => c) {
  const s = SIDE, h = s / 2; if (!list.length) return `<g transform="scale(.0115)">${paw(0, 0, 1, t(MODELS[k].ink))}</g>`;
  return list.map((n) => {
    const [x, y] = spotOf(k, n), sheet = (c, a) => `<rect x="${-h}" y="${-h}" width="${s}" height="${s}" fill="${c}"${a ? ` transform="rotate(${a})"` : ''}/>`, ink = t('#4A4038');
    const words = n.more ? `<text x="0" y="0.14" font-size="0.27" font-weight="700" font-family="Georgia, serif" text-anchor="middle" fill="${ink}">+${Math.min(99, n.more)}</text>` : Array.from({ length: 2 + (n.pen % 2) }, (_, i) => `<path d="M-0.17 ${r3(-0.05 + i * 0.1)}h${i === 1 + (n.pen % 2) ? 0.18 : 0.33}" stroke="${ink}" stroke-opacity=".72" stroke-width="0.032" stroke-linecap="round"/>`).join('');
    return `<g transform="translate(${r3(x)} ${r3(-y)}) rotate(${-n.tilt})"><rect x="${-h + 0.015}" y="${-h + 0.03}" width="${s}" height="${s}" fill="#1E1008" opacity=".22"/>${n.more ? sheet(t('#D9CDB8'), 8) + sheet(t('#E8DECB'), -6) : ''}${sheet(t(PAPERS[n.paper]))}${words}${DOT[MODELS[k].hold](t(MODELS[k].pins[n.pen]), t)}</g>`;
  }).join('');
}
