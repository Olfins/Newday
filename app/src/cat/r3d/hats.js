// Les chapeaux, les capuches et les lunettes du chat, en volume. Ils suivent la forme de son crâne (et ses joues quand il
// grossit). Ses oreilles comptent : cachées dessous, pliées sur le côté, passées par deux trous, ou libres (EARS, draw.js).
// Module pur ; mesures : catBody.js (le crâne est un œuf de 73 × 60 × 61 autour de (0, 119,5, -1)).
import { bossGlasses, bossHats } from './bossHats.js';
import { eyeOf } from './catBody.js';
import { ball, rbox, ss, tube, turned } from './geo.js';
import { field, hitZ, slope } from './sdf.js';
import { builder, carve, cone, curve, dark, GOLD, light, plate, RAINBOW, ribbon, ring, ringTube, skull } from './sew.js';
import { skaterHats } from './skaterBits.js';

const { abs, cos, sin, sqrt, max, min, PI } = Math, RAD = 180 / PI;
export const HOODS = new Set(['grenouille', 'dino', 'licorne', 'heaume']);
const FOLD = { pointues: 60, lynx: 60, grandes: 56, rondes: 40, pliees: 22 }; // de combien l'oreille se couche sur le côté
const LEAN = { canotier: { pointues: 5, lynx: 6, grandes: 15, rondes: 5 }, capitaine: { grandes: 10 }, casque: { pointues: 6, lynx: 6, grandes: 10 } }; // un chapeau à fond plat les écarte un peu : sinon elles en perceraient le dessus

// Ce qu'il a sur la tête et le nez. w : weave ; mount : ce qui se balance ; cover : la peau couverte ; dom : la partie du corps.
// G : ses proportions (grow.js).
export function headgear({ body, look, o, W, w, mount, cover, dom, G }) {
  const ck = W * 2.3, sh = body.shapes, on = skull(sh), kx = (36.5 + ck * 0.8) / 36.5, kz = 0.845, h = o.hat, C = o.hatC, hid = body.bones.findIndex((b) => b[0] === 'head');
  const B = builder(), E = builder(); // E : ce qui se balance (pompon, plumet, gland, antennes)
  // tout se pose autour du centre du crâne : hat(pencher, fn) ; cap(profil, …) : une pièce tournée, à la forme du crâne
  const hat = (rot, fn, to = B) => to.group({ at: [0, 119.5, -1], rot }, fn), cap = (prof, q = {}, to = B, seg = 40) => to.add(turned(prof, seg), { scale: [kx, 1, kz], ...q });
  const wool = { fuzz: 0.9 }, felt = { fuzz: 0.8 }, cotton = { fuzz: 0.35 };
  const sway = (x, y, z, k = 90, c = 5, gain = 1) => { mount.x2 = { at: [x, 119.5 + y, z - 1], to: 'head', k, c, gain }; };

  bossHats({ o, B, E, kx, kz, on, cap, sway, room: earsAt(body, G) - 6.5 }); skaterHats({ o, B, W, kx, kz, on, body, dom, G });
  if (h === 'bonnet') {
    const c = C || '#A8433A', e = '#EADBC0';
    hat([-12, 0, 0], () => {
      cap([[33, 14], [35.4, 15], [35.8, 19], [34.4, 26], [30.2, 33.5], [23, 39.8], [13, 44], [0, 45.6]], { col: c, pat: 'maille2', m: wool, def: [(p) => { p[2] -= 6 * ss(18, 45, p[1]); }] });
      cap([[34.6, 4.2], [37.6, 3.6], [39.8, 5.4], [40.4, 9.6], [39.8, 13.6], [37.4, 15.8], [34, 15.4]], { col: e, pat: 'cotes', m: wool });
    });
    hat([-12, 0, 0], () => { E.add(ball(7.6, 18), { at: [0, 48.5, -6], col: e, m: { fuzz: 1 }, def: [(p) => { const k = 1 + 0.07 * sin(p[0] * 2.1 + 1) * sin(p[1] * 2.3) + 0.06 * sin(p[2] * 2.7 + p[0]); p[0] *= k; p[1] *= k; p[2] *= k; }] }); }, E); sway(0, 45, -16, 110, 6, -1.3);
  }
  const strap = (r0, y0, h2, col, k = 0) => { cap([[r0 - 0.4, y0], [r0 + 0.7, y0 + 0.4], [r0 + 0.5 - k, y0 + h2 - 0.4], [r0 - 0.7 - k, y0 + h2]], { col, m: cotton }); }, bow = (x, y, z, yaw, col) => B.group({ at: [x * kx, y, z], rot: [0, yaw, 0] }, () => { for (const s of [-1, 1]) B.add(rbox(6, 5, 1.8, 0.9), { at: [s * 3.4, 0, 0], rot: [0, 0, s * 9], col, m: cotton }); B.add(rbox(3, 5.6, 2.6, 1), { col: dark(col, 0.12), m: cotton }); });
  if (h === 'paille') {
    const c = C || '#DDB970', r = o.hatC2 || '#8E3434', st = { col: c, pat: 'paille', uv: (p, s) => [s[0] * 0.02, s[1] * 0.02], m: { fuzz: 0.3 } };
    hat([-8, 0, 0], () => {
      cap([[27, 16.6], [31, 16.3], [38, 16], [45, 15], [46.6, 15.6], [45, 16.6], [38, 17.6], [31, 18], [27, 18.2]], { ...st, def: [(p) => { p[1] += 1.8 * (p[0] / 46) ** 2 - 2.2 * (p[2] / 46) ** 2; }] }, B, 48);
      cap([[31.8, 16.4], [31.4, 23], [30, 30], [27.4, 36.4], [23, 40.6], [14, 42.4], [6, 42], [0, 41.8]], { ...st, def: [(p) => { p[1] -= 3.6 * Math.exp(-((p[0] / 7) ** 2)) * ss(33, 41, p[1]); p[0] *= 1 - 0.13 * ss(24, 40, p[1]) * ss(0, 26, p[2]); }] });
      strap(32.3, 17.4, 7, r, 0.6); bow(31.6, 21, 6, 78, r);
    });
  }
  if (h === 'beret') {
    const c = C || '#3B5079'; hat([-10, 0, 8], () => {
      cap([[31, 13], [32.6, 14.6], [36.4, 18], [40.2, 23], [40.4, 27.6], [36.6, 31.6], [28, 34.4], [15, 36], [0, 36.4]], { col: c, m: { fuzz: 1 }, def: [(p) => { p[0] -= 5 * ss(15, 30, p[1]); p[1] -= 2.5 * ss(10, -34, p[0]) * ss(18, 30, p[1]); }] });
      cap([[31.6, 10.6], [33.4, 11], [33.8, 13.6], [32.4, 15.2]], { col: dark(c, 0.3), m: felt }); B.add(tube([[-5, 35.8, 0], [-4.6, 38.4, 0.3], [-3.2, 40.4, 0.6]], (t) => 1.25 - 0.3 * t, 8), { col: dark(c, 0.12), m: felt });
    });
  }
  if (h === 'casquette') {
    const c = C || '#A8433A', prof = [[35.4, 9.6], [36.5, 13], [35.4, 20.6], [31.6, 29], [25.2, 36], [15.6, 41.2], [6, 43.4], [0, 43.7]];
    hat([-9, 0, 0], () => {
      cap(prof, { col: c, m: cotton }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + PI / 6; B.add(tube(prof.slice(0, 7).map(([r, y]) => [r * 1.004 * kx * sin(a), y, r * 1.004 * kz * cos(a)]), 0.5, 5), { col: dark(c, 0.35), m: { glow: 0.3 } }); }
      B.add(ball(2.3, 10, 0.7), { at: [0, 43.8, 0], col: dark(c, 0.25), m: cotton });
      B.add(plate(26, 7, (u, v) => { const a = (u - 0.5) * 2.1, L = 24 * sqrt(max(0, 1 - (a / 1.07) ** 2)); return { p: [(35 * sin(a) + 4 * v * sin(a)) * kx, 10.6 - ((2.2 * v + 4.4 * v * v) * L) / 24 - (3.6 * (abs(u - 0.5) * 2) ** 2 * v * L) / 14, 35 * kz * cos(a) + L * v], n: [0, 0.95, 0.3] }; }, 2), { col: dark(c, 0.18), m: cotton });
    });
  }
  if (h === 'bob') {
    const c = C || '#E3BE86', dk = dark(c, 0.22); hat([-11, 0, 0], () => {
      cap([[32.6, 12], [33.2, 20], [32, 30], [30, 36.6], [26.6, 39.4], [16, 40.4], [0, 40.6]], { col: c, m: cotton }); cap([[30.6, 14], [33.6, 13.6], [41, 9.2], [47.4, 3.6], [48.8, 4], [47.8, 5.6], [41.4, 11], [33.8, 15.8], [30.6, 16.4]], { col: c, m: cotton }, B, 48);
      for (const [r, y] of [[37.6, 13.4], [41.6, 10.6], [45, 7.9]]) B.add(ringTube(ring(48, (a) => [r * kx * sin(a), y, r * kz * cos(a)]), 0.42, 5), { col: dk, m: { glow: 0.3 } }); strap(33.4, 14.6, 5, dk, 0.2);
    });
  }
  if (h === 'melon') {
    const c = C || '#2E2A2A', r = '#6E2E2A'; hat([-7, 0, 0], () => {
      cap([[31, 16.4], [32, 20], [31.6, 28], [28.6, 36.4], [22, 43.2], [12, 47.6], [0, 49]], { col: c, m: { fuzz: 0.55, gloss: 0.1 } });
      cap([[28.6, 16], [33.4, 15.2], [39.4, 15.8], [42.2, 18], [42.8, 19.2], [41.6, 19.8], [38.6, 18], [33.4, 17.2], [28.6, 17.8]], { col: c, m: { fuzz: 0.5, gloss: 0.1 }, def: [(p) => { p[1] += 3.4 * ss(0.55, 1, abs(p[0]) / 42) - 0.8 * ss(0.5, 1, abs(p[2]) / 42); }] }, B, 48); strap(32.5, 17.6, 6.6, r, 0.2); bow(32.2, 21, 3, 84, r);
    });
  }
  if (h === 'hautforme') {
    const c = C || '#2B2F3E', silk = { fuzz: 0.3, gloss: 0.3 }, k = { scale: [1, 1, 0.94] }; hat([-5, 0, 7], () => {
      cap([[14.6, 27.4], [14, 34], [13.8, 43], [14.8, 53], [16.6, 61], [16.4, 62.4], [14.8, 63], [0, 63]], { col: c, m: silk, ...k }, B, 32); cap([[9, 26], [15, 25.8], [22, 26.4], [26, 28.8], [26.6, 30], [25.4, 30.4], [21.6, 28.2], [15, 27.6], [9, 27.8]], { col: c, m: silk, ...k, def: [(p) => { p[1] += 2.4 * ss(0.5, 1, abs(p[0]) / 26) - 1.2 * ss(0.5, 1, abs(p[2]) / 26); }] }, B, 40);
      cap([[14.8, 27.8], [15.6, 28.2], [15, 35.6], [14.2, 36]], { col: '#A8433A', m: { fuzz: 0.3, gloss: 0.15 }, ...k }, B, 32);
    });
  }
  if (h === 'couronne') {
    const gold = { col: '#E0B23E', m: { gloss: 0.72 } }, N = 6, r = (v) => 17.4 + 4.6 * v, k = 0.9; hat([-8, 0, -5], () => {
      B.add(plate(N * 12, 5, (u, v) => { const a = u * 2 * PI + PI / N, z = abs(((u * N) % 1) - 0.5) * 2, y = 24 + (10 + 12.5 * z ** 1.15) * v; return { p: [r(v) * sin(a), y, r(v) * k * cos(a)], n: [sin(a), 0, cos(a)] }; }, 1.9), gold);
      B.add(ringTube(ring(48, (a) => [18.5 * sin(a), 26, 18.5 * k * cos(a)]), 1.5, 7), gold); for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI + PI / N, b = a + PI / N; B.add(ball(2.2, 12), { at: [22.2 * sin(a), 47.2, 22.2 * k * cos(a)], ...gold }); B.add(ball(2.7, 14), { at: [20.7 * sin(b), 30.8, 20.7 * k * cos(b)], rot: [0, b * RAD, 0], scale: [1, 1.2, 0.55], col: i % 2 ? '#A8433A' : '#2F8A86', m: { gloss: 0.55, glow: 0.3 } }); }
    });
  }
  if (h === 'diplome') {
    const c = '#2B2F3E'; hat([-9, 0, 0], () => {
      cap([[32.6, 11], [34, 12.4], [33.6, 20], [31, 28], [25.4, 33.4], [12, 35], [0, 35]], { col: c, m: cotton }); B.add(rbox(47, 2.2, 47, 0.9, [4, 1, 4]), { at: [0, 36.6, 0], rot: [0, 45, 0], col: light(c, 0.09), m: cotton }); B.add(ball(2.1, 10, 0.7), { at: [0, 38.2, 0], col: GOLD, m: { fuzz: 0.4 } });
      B.add(tube([[0, 38.3, 0], [9, 38.6, 5], [18, 38.4, 9.4], [24.4, 37.8, 11]], 0.75, 6), { col: GOLD, m: { fuzz: 0.4 } });
    });
    hat([-9, 0, 0], () => { E.add(tube([[24.4, 37.8, 11], [25.8, 35, 11.8], [25.9, 27, 12]], 0.75, 6), { col: GOLD, m: { fuzz: 0.4 } }); E.add(ball(1.9, 10), { at: [25.9, 26.4, 12], col: '#B98A38', m: { fuzz: 0.4 } }); E.add(turned([[0, 16], [2.9, 16.2], [2.5, 21], [1.5, 25.6], [0, 26]], 12), { at: [25.9, 0, 12], col: GOLD, m: { fuzz: 0.7 } }); }, E); sway(24.6, 39.4, 4.6, 60, 4, 1.4);
  }
  if (h === 'fleurs') {
    const y = (a) => 119.5 + 10.5 + 11.5 * max(0, cos(a)) ** 1.5 + 2 * max(0, -cos(a)), COL = ['#EFC4CB', '#F6EAD2', '#E0905F', '#F6EAD2', '#EFC4CB', '#E8B8C8']; B.add(ringTube(ring(54, (a) => { const q = on(a, y(a), 1 + 0.5 * sin(a * 9)); return q.p; }), 1.5, 7), { col: '#5F8C60', m: { fuzz: 0.4 } });
    [-64, -40, -14, 13, 39, 63, 122, 152, 180, -152, -122].forEach((deg, i) => {
      const a = deg / RAD, q = on(a, y(a), 2.2), rot = [-Math.asin(q.n[1]) * RAD, Math.atan2(q.n[0], q.n[2]) * RAD, i * 31]; B.group({ at: q.p, rot }, () => { for (let k = 0; k < 5; k++) { const b = (k / 5) * 2 * PI; B.add(ball(3.3, 8), { at: [3.5 * cos(b), 3.5 * sin(b), 0.3], rot: [0, 0, b * RAD], scale: [1.05, 0.86, 0.42], col: COL[i % 6], m: { fuzz: 0.55 } }); } B.add(ball(2.1, 8), { at: [0, 0, 1.4], scale: [1, 1, 0.7], col: '#D9A233', m: { fuzz: 0.5, glow: 0.3 } }); });
      const b = a + 0.2, l = on(b, y(b) + (i % 2 ? 2.4 : -2.2), 1.6); B.group({ at: l.p, rot: [-Math.asin(l.n[1]) * RAD, Math.atan2(l.n[0], l.n[2]) * RAD, i % 2 ? 40 : 140] }, () => { B.add(ball(1, 8), { scale: [4.6, 2, 0.7], col: i % 3 ? '#6F9A63' : '#577F55', m: { fuzz: 0.4 } }); });
    });
  }
  if (h === 'antennes') {
    const c = C || '#2A2622'; hat([0, 0, 0], () => { B.add(tube(Array.from({ length: 23 }, (_, i) => { const a = (i / 22 - 0.5) * 2.7; return [37.7 * kx * sin(a), 31 * cos(a), 4]; }), 2.1, 8), { col: c, m: felt }); });
    hat([0, 0, 0], () => { for (const s of [-1, 1]) { E.add(tube(curve([[s * 10, 29.5, 4], [s * 13.4, 38, 4.6], [s * 18.6, 46.4, 6], [s * 24.6, 52, 8]], 10), 1.25, 8), { col: c, m: felt }); E.add(ball(5.2, 14), { at: [s * 25.4, 54.4, 8.6], col: '#F2C230', m: { fuzz: 0.8 } }); } }, E); sway(0, 30, 4, 60, 3.4, -1.5);
  }
  // ---- Un tissu tendu sur le crâne : un bandeau, une capuche ----
  const tight = (D, T, s) => { const S = shell(sh, hid), d = new Float32Array(S.pos.length / 3); for (let i = 0; i < d.length; i++) d[i] = D(S.pos[i * 3], S.pos[i * 3 + 1], S.pos[i * 3 + 2]); w.skin(carve(S, d, T, { more: s.pat === 'eponge' ? [1.7, 2.9] : [] }), s); for (let i = 0; i < dom.length; i++) if (dom[i] < 2) cover[i] = max(cover[i], D(body.pos[i * 3], body.pos[i * 3 + 1], body.pos[i * 3 + 2])); };
  if (h === 'bandeau') { const band = (x, y, z) => 5.4 - abs(y - (126.5 + (z > 3 ? (z - 3) * 0.62 : (z - 3) * 0.2))) * (z > 3 ? 0.86 : 0.98); tight(band, () => 2.3, { col: C || '#A8433A', c2: '#F3E6C8', pat: 'eponge', m: { fuzz: 1 } }); }
  const rx = 29.5 + ck * 0.6, ry = 25.4, cy = 112.4, hf = o.hood ? field(sh.filter((s) => s.g === 'head' && !s.lock && !s.cut)) : null, HT = h === 'heaume' ? 3.4 : 4.2;
  const face = (a, off) => { const x = rx * cos(a), y = cy + ry * sin(a), z = hitZ(hf, x, y, 60, -40) ?? 0, g = slope(hf, x, y, z, 1), l = sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2) || 1; return { p: [x + (g[0] / l) * off, y + (g[1] / l) * off, z + (g[2] / l) * off], n: [g[0] / l, g[1] / l, g[2] / l] }; };
  if (o.hood) {
    const mail = h === 'heaume'; tight((x, y, z) => (z > 0 ? min(40, (sqrt((x / rx) ** 2 + ((y - cy) / ry) ** 2) - 1) * 26) : 40), () => HT, { col: C, c2: dark(C, 0.3), pat: 'tissu', m: mail ? { fuzz: 0, gloss: 0.7 } : { fuzz: 0.85 } });
    B.add(ringTube(ring(56, (a) => face(a, HT * 0.62).p), 1.7, 8), { col: mail ? light(C, 0.35) : dark(C, 0.12), m: mail ? { gloss: 0.72, glow: 0.3 } : { fuzz: 0.8, glow: 0.3 } });
  }
  if (h === 'grenouille') {
    for (const s of [-1, 1]) B.group({ at: [s * 17.5 * kx, 154, 7], rot: [-6, s * 9, 0] }, () => { B.add(ball(11, 20), { col: C, m: { fuzz: 0.8 } }); B.add(ball(8.3, 18), { at: [0, 0.6, 4.4], col: '#F7F5EE', m: { fuzz: 0.3, gloss: 0.12 } }); B.add(ball(4.7, 14), { at: [s * -0.6, 0.6, 10.2], scale: [1, 1.12, 0.62], col: '#1E1A18', m: { gloss: 0.4, glow: 0.3 } }); B.add(ball(1.5, 8), { at: [-2, 2.9, 12.4], col: '#FFFFFF', m: { glow: 0.3 } }); });
    const p = []; for (let i = 0; i <= 14; i++) { const x = -15 + (30 * i) / 14, y = 84.6 - 3.4 * (1 - (x / 15) ** 2), z = hitZ(hf, x, y, 60, -40); p.push([x, y - 1.8, (z ?? 18) + HT * 0.86]); } B.add(tube(p, 0.75, 6), { col: dark(C, 0.55), m: { glow: 0.3 } });
  }
  if (h === 'dino') {
    const top = field(sh.filter((s) => s.g === 'head' && !s.lock && !s.cut)); for (let i = 0; i < 8; i++) { const a = -0.5 + i * 0.37, s = i % 2 ? 1 : -1, x = s * 5.4, dy = cos(a), dz = -sin(a); let r = 60; for (let q = 0; q < 50; q++) { const v = top(x, 112 + r * dy, r * dz); if (v < 0.05) break; r -= max(0.1, v * 0.9); } const sz = 17 - abs(i - 2) * 1.25; B.add(cone(sz + 2, 7.4 - abs(i - 2) * 0.35, 12), { at: [x, 112 + (r + HT - 1.6) * dy, (r + HT - 1.6) * dz], rot: [(-a * RAD) || 0, 0, -s * 13], scale: [0.7, 1, 1], col: '#E8964A', m: { fuzz: 0.6 } }); }
    for (let i = 0; i < 9; i++) { const a = PI / 2 + (i - 4) * 0.262, q = face(a, HT * 0.55); B.add(cone(7.4 - abs(i - 4) * 0.35, 3.1, 8), { at: [q.p[0], q.p[1] + 0.6, q.p[2] + 0.6], rot: [180 + 10, 0, (a - PI / 2) * RAD * 0.8], col: '#F7F5EE', m: { fuzz: 0.35 } }); }
  }
  if (h === 'licorne') {
    for (const s of [-1, 1]) B.group({ at: [s * 24.5 * kx, 146, -3], rot: [-6, s * 12, s * -19] }, () => { B.add(cone(24, 8.6, 14), { scale: [1, 1, 0.62], col: C, m: { fuzz: 0.85 } }); B.add(cone(17, 5.2, 12), { at: [0, 2.4, 3.3], scale: [1, 1, 0.5], col: '#F2C6CC', m: { fuzz: 0.7, glow: 0.3 } }); });
    B.group({ at: [0, 147.5, 13], rot: [15, 0, 0] }, () => { const H = 33, r = (t) => 5.6 * (1 - t) + 0.7; B.add(tube(Array.from({ length: 9 }, (_, i) => [0, (H * i) / 8 - 1, 0]), r, 14), { col: '#E8C25A', m: { gloss: 0.62 } }); B.add(tube(Array.from({ length: 46 }, (_, i) => { const t = i / 45, a = t * 2 * PI * 4.2; return [r(t) * 0.98 * sin(a), H * t * 0.97, r(t) * 0.98 * cos(a)]; }), (t) => 0.85 * (1 - 0.5 * t), 5), { col: '#C7982F', m: { gloss: 0.5, glow: 0.3 } }); });
    // la crinière : du front à la nuque, en passant par la droite
    [[4, 156, 4, 7.6], [14, 155, -1, 8], [25, 149, -6, 8.2], [35, 140, -9, 8.2], [42, 128, -10, 8], [44, 115, -10, 7.8], [42, 102, -11, 7.2], [6, 154, -12, 8], [8, 147, -25, 8.2], [8, 134, -34, 8.2], [7, 119, -38, 8], [6, 105, -37, 7.4]].forEach(([x, y, z, r], i) => B.add(ball(r + 0.4, 22), { at: [x * (x > 20 ? kx : 1), y, z], col: RAINBOW[i % 4], m: { fuzz: 0.95 }, def: [(p) => { const k = 1 + 0.05 * sin(p[1] * 0.7 + i) + 0.045 * sin(p[0] * 0.8 + p[2] * 0.6 + i * 2); p[0] *= k; p[1] *= k; p[2] *= k; }] }));
  }
  if (h === 'heaume') {
    const st = { col: light(C, 0.22), m: { gloss: 0.72 } }, top = field(sh.filter((s) => s.g === 'head' && !s.lock && !s.cut)), crest = []; for (let i = 0; i <= 16; i++) { const a = -0.62 + i * 0.165, dy = cos(a), dz = -sin(a); let r = 60; for (let q = 0; q < 50; q++) { const v = top(0, 112 + r * dy, r * dz); if (v < 0.05) break; r -= max(0.1, v * 0.9); } crest.push({ p: [0, 112 + (r + HT - 0.4) * dy, (r + HT - 0.4) * dz], n: [0, dy, dz] }); } B.add(ribbon(crest, 5.4, 2.4), st);
    for (const s of [-1, 1]) for (const [a, y] of [[1.32, 118], [1.5, 104], [1.9, 126], [2.3, 112]]) { const q = on(s * a, y, HT + 0.2); B.add(ball(1.5, 8), { at: q.p, col: dark(C, 0.25), m: { gloss: 0.7, glow: 0.3 } }); }
    B.add(ribbon(Array.from({ length: 21 }, (_, i) => { const a = PI * (0.13 + (0.74 * i) / 20), q = face(a, HT + 0.4); return { p: [q.p[0] * 1.05, q.p[1] + 3.4, q.p[2] - 1.2], n: q.n }; }), 5.2, 1.7), st);
    // le plumet
    const red = '#A8433A'; [[0, 0, 1], [-5, 7, 0.8], [5, 7, 0.8], [-2.6, 14, 0.62], [2.8, 15, 0.6]].forEach(([yaw, back, k], i) => E.add(tube(curve([[0, 154, -8], [yaw * 0.5, 154 + 13 * k, -11 - back * 0.3], [yaw * 0.9, 154 + 22 * k, -20 - back * 0.7], [yaw * 1.1, 154 + 21 * k, -32 - back], [yaw * 1.2, 154 + 10 * k, -41 - back]], 14), (t) => 1.2 + 5.4 * sin(PI * min(1, t * 0.86 + 0.08)) ** 0.8, 12), { col: i % 2 ? light(red, 0.1) : red, m: { fuzz: 1 } })); sway(0, 34, -7, 70, 5, -1.2);
  }
  // ---- La bulle de l'astronaute (il l'ôte pour s'installer : elle est attachée à x2, qui se range) ----
  if (h === 'bulle') {
    const tip = body.pos.reduce((m, v, i) => (i % 3 === 1 && v > m ? v : m), 0), RX = 62 + max(0, tip - 160) * 0.7, up = max(50, (tip - 121) * 1.33), prof = Array.from({ length: 27 }, (_, i) => { const a = -1.13 + ((PI / 2 + 1.13) * i) / 26; return [i === 26 ? 0 : RX * cos(a), 121 + sin(a) * (a < 0 ? 42 : up)]; });
    E.add(turned(prof, 64), { col: '#CFE8F2', m: { fuzz: 0.05 }, glass: true }); E.add(turned([[24, 80.6], [29, 80], [31.2, 82], [30.8, 85], [28, 86.4], [25, 86]], 40), { col: '#F4F6F8', m: { gloss: 0.4 } }); for (const s of [-1, 1]) E.add(rbox(5, 5, 5, 1.6), { at: [s * 30, 83.4, 0], col: '#A8433A', m: { gloss: 0.3 } });
    mount.x2 = { at: [0, 84, 0], to: 'chest', like: 'head', k: 140, c: 14, gain: 0, stow: 'seat' };
  }
  if (o.glasses) { const S = builder(), Z = builder(); glasses(S, Z); w.piece(S, 'head', 'glasses'); w.piece(Z, (x, y) => { const k = ss(100, 86, y); return [['head', 1 - k], ['chest', k]]; }, 'glasses'); }

  // Les verres entourent ses yeux, plus grands quand il est petit.
  function glasses(B, Z) { // Z : la chaînette d'un monocle, de la tête au col
    const e = eyeOf(look, G), r = max(12.4, max(e.rx, e.ry) + 1.7), cx = max(e.x + 0.1, r + 3.5), dy = e.y - 114.5;
    const g = o.glasses, thick = g === '#3A3A40', m = { gloss: thick ? 0.35 : 0.72 }, q = (s) => { const z = hitZ(field(sh.filter((x) => x.g === 'head' && !x.lock && !x.cut)), s * e.x, e.y, 60, -40); return [s * cx, 114.3 + dy, (z ?? 27) + 4.6]; }, L = q(-1), R = q(1), t = thick ? 1.5 : 1.1;
    if (bossGlasses(B, o.frame, { col: g, L, R, r, cx, dy, on, chain: (a) => { Z.add(tube(curve([a, [a[0] + 0.6, a[1] - 5, a[2] - 0.6], [20.4, 91, 27 + W * 2.4], [16.4, 84.6, 23 + W * 2.4], [10, 83, 18.6 + W * 2.2]], 40), (v) => 0.42 + 0.3 * abs(sin(v * 40 * PI * 0.5)), 6), { col: g, m: { gloss: 0.74, glow: 0.3 } }); } })) return;
    for (const [p, s] of [[L, -1], [R, 1]]) B.group({ at: p, rot: [-5, s * 15, 0] }, () => { B.add(ringTube(ring(34, (a) => [r * cos(a), r * sin(a), 0]), t, 7), { col: g, m }); B.add(ball(1, 16), { scale: [r - 0.4, r - 0.4, 0.5], col: '#EAF2F4', m: { fuzz: 0.03, gloss: 0.8 }, glass: true }); });
    const z = L[2]; B.add(tube([[-4.4, 116.4 + dy, z + 1.6], [-2.2, 118 + dy, z + 2.6], [2.2, 118 + dy, z + 2.6], [4.4, 116.4 + dy, z + 1.6]], t, 7), { col: g, m });
    for (const s of [-1, 1]) B.add(tube([[s * (cx + r - 0.9), 116.4 + dy, z - 3.4], ...[0.98, 1.16, 1.36, 1.58, 1.8].map((a) => on(s * a, 116.6 + dy + 1.4 * a, 1.1).p)], t * 0.92, 6), { col: g, m });
  }
  w.piece(B, 'head'); w.piece(E, mount.x2 ? 'x2' : 'head');
  const f = o.ears === 'fold' ? FOLD[look.ears] || 50 : LEAN[h]?.[look.ears] || 0; return h === 'bob' && look.ears !== 'pliees' ? { fold: 118, twist: 74 } : { fold: f, twist: 0 }; // sous le bord d'un bob, elles tombent, à plat
}
// Jusqu'où vont ses oreilles sur le côté, à cet âge (dans le repère de sa tête) : un petit les a plus près du crâne.
function earsAt(body, G) {
  const id = body.bones.findIndex((b) => b[0] === 'earR'), x0 = abs(body.bones[id][2][0]); let x = 0;
  for (let i = 0; i < body.pos.length / 3; i++) if (body.skI[i * 4] === id && body.skW[i * 4] > 200) x = max(x, abs(body.pos[i * 3]));
  return x0 + ((x - x0) * (G.ear[0] + G.ear[1])) / 2 / G.head[0];
}
// La peau de la tête seule, sans oreilles ni museau creusé : une boule qui en suit la forme (pour tendre un tissu dessus).
function shell(shapes, bone, nu = 60, nv = 36) {
  const f = field(shapes.filter((s) => s.g === 'head' && !s.lock && !s.cut)), pos = [], nor = [], idx = [], n = nu * (nv + 1), skI = new Uint8Array(n * 4), skW = new Uint8Array(n * 4), C = [0, 112, 0];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) {
    const b = (j / nv - 0.5) * PI, a = (i / nu) * 2 * PI, d = [cos(b) * sin(a), sin(b), cos(b) * cos(a)]; let r = 64; for (let q = 0; q < 60; q++) { const v = f(d[0] * r, C[1] + d[1] * r, d[2] * r); if (v < 0.02) break; r -= max(0.05, v * 0.9); }
    const p = [d[0] * r, C[1] + d[1] * r, d[2] * r], g = slope(f, ...p, 0.8), l = sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2) || 1; pos.push(...p); nor.push(g[0] / l, g[1] / l, g[2] / l); const k = j * nu + i; skI[k * 4] = bone; skW[k * 4] = 255;
    if (j < nv) { const e = j * nu + ((i + 1) % nu); idx.push(k, e, k + nu, e, e + nu, k + nu); }
  }
  return { pos, nor, idx, skI, skW };
}
