// Les tableaux de tâches, dessinés à plat : la vue en grand (BoardView.js) et les post-it de la pièce en images (roomArt.js). Module pur.
import { PAPERS, SIDE, spotOf } from './board.js';

const f1 = (n) => Math.round(n * 10) / 10, r3 = (n) => Math.round(n * 1000) / 1000;
const rand = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const PINS = { liege: ['#D9452F', '#35597C', '#EFC75A', '#4F7D5B'], blanc: ['#35597C', '#D9452F', '#2E2927', '#EFC75A'] };
// Comment il se lit en grand : la place du cadre (haut, côtés, bas), l'encre de ce qui est écrit à même le tableau, sa patte.
export const LOOKS = {
  liege: { pad: [30, 24, 30], ink: '#43260F', paw: '#7A4A28' },
  blanc: { pad: [30, 26, 66], ink: '#33485F', paw: '#8FAAC9' },
};
const PAD = [[0, 10, 17, 13, 0], [-20, -6, 6, 8.5, -22], [-7.5, -15, 6.2, 9, -6], [7.5, -15, 6.2, 9, 6], [20, -6, 6, 8.5, 22]];
const ell = (x, y, rx, ry, a, o) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"${o}/>`;
// Une petite patte, son milieu en (x, y).
export const paw = (x, y, k, c) => `<g fill="${c}">${PAD.map(([u, v, rx, ry, a]) => ell(x + u * k, y + v * k, rx * k, ry * k, a, '')).join('')}</g>`;
const svg = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${f1(w)} ${f1(h)}">${inner}</svg>`;
export const pawSvg = (k) => svg(64, 56, paw(32, 30, 1.15, LOOKS[k].paw));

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
};
// Le tableau entier, vu de face, pour une place de w × h points.
export const boardSvg = (k, w, h) => svg(w, h, ART[k](w, h));
export const pinSvg = (k, pen) => svg(26, 26, pin(12.5, 12, k === 'liege' ? 7.5 : 9.5, PINS[k][pen]));

// ---------- Dans la pièce en images ----------
// Les post-it, en unités de la pièce, comptées depuis le milieu du tableau (y vers le bas). t : la lumière du moment (roomArt.js).
export function notesSvg(k, list, t = (c) => c) {
  const s = SIDE, h = s / 2; if (!list.length) return `<g transform="scale(.0115)">${paw(0, 0, 1, t(LOOKS[k].paw))}</g>`;
  return list.map((n) => {
    const [x, y] = spotOf(k, n), sheet = (c, a) => `<rect x="${-h}" y="${-h}" width="${s}" height="${s}" fill="${c}"${a ? ` transform="rotate(${a})"` : ''}/>`, ink = t('#4A4038');
    const words = n.more ? `<text x="0" y="0.14" font-size="0.27" font-weight="700" font-family="Georgia, serif" text-anchor="middle" fill="${ink}">+${Math.min(99, n.more)}</text>` : Array.from({ length: 2 + (n.pen % 2) }, (_, i) => `<path d="M-0.17 ${r3(-0.05 + i * 0.1)}h${i === 1 + (n.pen % 2) ? 0.18 : 0.33}" stroke="${ink}" stroke-opacity=".72" stroke-width="0.032" stroke-linecap="round"/>`).join('');
    return `<g transform="translate(${r3(x)} ${r3(-y)}) rotate(${-n.tilt})"><rect x="${-h + 0.015}" y="${-h + 0.03}" width="${s}" height="${s}" fill="#1E1008" opacity=".22"/>${n.more ? sheet(t('#D9CDB8'), 8) + sheet(t('#E8DECB'), -6) : ''}${sheet(t(PAPERS[n.paper]))}${words}<circle cx="0" cy="-0.19" r="${k === 'liege' ? 0.042 : 0.055}" fill="${t(PINS[k][n.pen])}"/></g>`;
  }).join('');
}
