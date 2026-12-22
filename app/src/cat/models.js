// Les meubles en volumes, décrits avec B dans leur propre repère. Module pur, sans dessin :
// roomArt.js les dessine (B y trace des faces en perspective), shapes.js en tire les formes de collision
// (B y relève chaque boîte). u : le long du meuble (0 à w), v : vers le haut, t : depuis le dos (0) vers l'avant (d).
// B.part('chair') : ce qui suit est une partie à part (la chaise derrière un bureau), dessinée et triée à part.
export const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); return 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]; };
// Chaque modèle dessine avec B (voir piece) dans son repère : u le long du mur, v vers le haut, t depuis le mur.
// L'ordre compte : du mur vers nous, puis de u = 0 vers u = w.
// Les surfaces : où le chat dort, s'assoit, où se posent les objets (hauteur du dessus, unités de la pièce).
// surf : la hauteur de la surface ; seat : où s'asseoir (u, t en fractions de w, d) ; sit : derrière une table.
export const SURF = {
  bed: { bois: 1.82, futon: 0.8, barreaux: 1.86, cabane: 1.3, baldaquin: 1.95, nuage: 1.55 },
  sofa: { velours: 1.15, pouf: 0.78, banane: 1.02, angle: 1.12, griffe: 1.12, club: 1.06, chesterfield: 1.15 },
  table: { basse: 1.08, bureau: 1.75, ronde: 1.6, verre: 1.3 },
  store: { classique: 2.68, buffet: 1.62, haute: 3.92 },
};
export const WD = '#8F613D';
export const BRASS = '#C9A66B';
export const MODELS = {
  bed: {
    bois: (B, w, d) => {
      B.box(0, 0.32, 0, 3, 0, d, WD, 3);
      B.box(0.32, w - 0.28, 0.12, 0.9, 0.05, d - 0.05, WD);
      B.box(0.34, w - 0.3, 0.9, 1.42, 0.1, d - 0.1, '#EFE6D2', 3);
      B.pil(0.85, 1.78, d * 0.28, 0.55, 0.42, '#EDE2C8'); B.pil(0.85, 1.78, d * 0.7, 0.55, 0.42, '#D9A441', '#EFE0B8');
      B.duvet(1.3, w - 0.22, 1.38, 1.82, 0, d + 0.06);
      B.box(w - 0.28, w, 0, 1.6, 0, d, WD, 3);
    },
    futon: (B, w, d) => {
      // Un futon japonais, tout en volumes (juste sous tous les angles) : un tatami de paille tressée bordé de galons
      // sombres sur ses longs côtés, un matelas épais et moelleux, un petit oreiller de sarrasin, et la couette qui
      // retombe sur les côtés du matelas, repliée à la tête.
      const straw = '#CDBF89', heri = '#3D5244';
      B.box(0, w, 0, 0.12, 0, 0.13, heri, 1.2);
      B.box(0, w, 0, 0.12, 0.13, d - 0.13, straw, 1.2);
      for (const tt of [0.18, 0.235, d - 0.235, d - 0.18]) B.line([[0.05, 0.12, tt], [w - 0.05, 0.12, tt]], B.dk(straw, 0.2), 0.8, false);
      B.box(0, w, 0, 0.12, d - 0.13, d, heri, 1.2);
      B.box(0.22, w - 0.22, 0.13, 0.47, 0.29, d - 0.29, '#F4EDE0', 6);
      B.box(0.42, 1.06, 0.47, 0.68, d / 2 - 0.46, d / 2 + 0.46, '#C4776E', 10);
      B.duvet(1.28, w - 0.3, 0.3, 0.8, 0.21, d - 0.21, 7);
    },
    barreaux: (B, w, d) => {
      const ir = '#2E2E34', bars = (u, v0, v1) => { for (let i = 1; i < 7; i++) B.line([[u, v0, (d * i) / 7], [u, v1, (d * i) / 7]], ir, 1.3); B.line([[u, v1, 0.07], [u, v1, d - 0.07]], ir, 2.4); B.line([[u, v0, 0.07], [u, v0, d - 0.07]], ir, 2.4); };
      B.box(0, 0.14, 0, 2.9, 0, 0.14, ir, 1.4); bars(0.07, 1, 2.75); B.box(0, 0.14, 0, 2.9, d - 0.14, d, ir, 1.4);
      B.ball(0.07, 2.98, 0.07, 0.13, BRASS); B.ball(0.07, 2.98, d - 0.07, 0.13, BRASS);
      B.box(0.14, w - 0.14, 0.72, 0.95, 0.04, d - 0.04, ir, 1);
      B.box(0.16, w - 0.16, 0.95, 1.45, 0.08, d - 0.08, '#F2EEE4', 3);
      B.pil(0.75, 1.8, d * 0.3, 0.5, 0.4, '#F2EEE4'); B.pil(0.75, 1.8, d * 0.7, 0.5, 0.4, '#C4776E');
      B.duvet(1.15, w - 0.2, 1.4, 1.86, 0, d + 0.05);
      B.box(w - 0.14, w, 0, 1.95, 0, 0.14, ir, 1.4); bars(w - 0.07, 1.05, 1.8); B.box(w - 0.14, w, 0, 1.95, d - 0.14, d, ir, 1.4);
      B.ball(w - 0.07, 2.03, 0.07, 0.12, BRASS); B.ball(w - 0.07, 2.03, d - 0.07, 0.12, BRASS);
    },
    cabane: (B, w, d) => {
      const wd = '#D7B88A', E = 3.6, R = 5.2;
      B.box(0, 0.18, 0, E, 0, 0.18, wd); B.box(w - 0.18, w, 0, E, 0, 0.18, wd);
      B.line([[0.09, E, 0.09], [w - 0.09, E, 0.09]], wd, 3);
      B.box(0.1, w - 0.1, 0, 0.42, 0.1, d - 0.1, '#BF9862', 2);
      B.box(0.14, w - 0.14, 0.42, 0.92, 0.14, d - 0.12, '#F1E8D6', 4);
      B.pil(0.75, 1.22, d * 0.32, 0.5, 0.38, '#EDE2C8'); B.pil(0.75, 1.22, d * 0.7, 0.5, 0.38, '#7FA08C');
      B.duvet(1.15, w - 0.2, 0.88, 1.3, 0.05, d - 0.02);
      B.box(0, 0.18, 0, E, d - 0.18, d, wd); B.box(w - 0.18, w, 0, E, d - 0.18, d, wd);
      for (const u of [0.09, w - 0.09]) B.line([[u, E, 0.09], [u, R, d / 2], [u, E, d - 0.09]], wd, 3);
      B.line([[0.09, R, d / 2], [w - 0.09, R, d / 2]], wd, 3.4); B.line([[0.09, E, d - 0.09], [w - 0.09, E, d - 0.09]], wd, 3);
      // une guirlande de fanions sous le toit
      const cs = ['#C4776E', '#E3BE86', '#7FA08C', '#6E7FA8'];
      for (let i = 0; i < 9; i++) { const u0 = 0.3 + (i * (w - 0.6)) / 9, u1 = u0 + (w - 0.6) / 9; B.tri([[u0, E - 0.05, d - 0.1], [u1, E - 0.05, d - 0.1], [(u0 + u1) / 2, E - 0.5, d - 0.1]], cs[i % 4]); }
    },
    baldaquin: (B, w, d) => {
      const wd = '#5A3A28', vo = '#EFE5D2';
      B.box(0, 0.16, 0, 5.9, 0, 0.16, wd); B.box(w - 0.16, w, 0, 5.9, 0, 0.16, wd);
      B.drape([[0.2, 5.75, 0.05], [w - 0.2, 5.75, 0.05], [w - 0.2, 1.1, 0.05], [0.2, 1.1, 0.05]], vo, 9, true, true); // la toile du fond : droite, entre les montants
      B.box(0.08, w - 0.08, 0.15, 1.02, 0.04, d - 0.04, wd, 2);
      B.box(0.12, w - 0.12, 1.02, 1.55, 0.1, d - 0.1, '#F4EEE2', 3);
      B.pil(0.7, 1.9, d * 0.24, 0.45, 0.4, '#F4EEE2'); B.pil(0.7, 1.9, d * 0.56, 0.45, 0.4, BRASS); B.pil(0.75, 1.85, d * 0.82, 0.42, 0.36, '#F4EEE2');
      B.duvet(1.2, w - 0.18, 1.5, 1.96, 0, d + 0.06);
      B.box(0, 0.16, 0, 5.9, d - 0.16, d, wd); B.box(w - 0.16, w, 0, 5.9, d - 0.16, d, wd);
      for (const [u0, u1] of [[0.08, 0.75], [w - 0.75, w - 0.08]]) B.drape([[u0, 5.75, d], [u1, 5.75, d], [(u0 + u1) / 2 + 0.12, 3, d], [u1 - 0.05, 0.9, d], [u0 + 0.05, 0.9, d], [(u0 + u1) / 2 - 0.12, 3, d]], vo, 5);
      B.drape([[0, 5.95, d + 0.02], [w, 5.95, d + 0.02], ...Array.from({ length: 9 }, (_, i) => [w - (i * w) / 8, i % 2 ? 5.35 : 5.6, d + 0.02])], BRASS, 6);
    },
    nuage: (B, w, d) => {
      const cl = '#F4F1EA', puffs = [];
      for (let i = 0; i < 6; i++) { const u = 0.4 + (i * (w - 0.8)) / 5; puffs.push([u, 0.85, 0.5, 0.62], [u + 0.2, 0.7, d - 0.5, 0.7]); }
      puffs.push([0.45, 1.5, d / 2, 0.62]);
      B.puffs(puffs, cl);
      B.pil(0.8, 1.62, d / 2, 0.55, 0.36, '#DCE7F0');
      B.duvet(1.25, w - 0.3, 1.18, 1.55, 0.25, d - 0.15, 10);
    },
  },
  sofa: {
    velours: (B, w, d, c) => {
      B.feet([[0.3, d - 0.25], [w - 0.3, d - 0.25]], 0.36, WD);
      B.box(0.1, w - 0.1, 0.36, 2.05, 0, 0.62, c, 10);
      B.box(0.45, w - 0.45, 0.36, 1.15, 0.5, d - 0.04, c, 7);
      B.line([[w / 2, 1.15, 0.62], [w / 2, 1.15, d - 0.05], [w / 2, 0.45, d - 0.05]], B.dk(c, 0.45), 1.2, false);
      B.pil(w * 0.72, 1.55, 0.8, 0.42, 0.42, lum(c) > 0.55 ? '#C9A23A' : '#E0B257');
      B.box(0, 0.52, 0.36, 1.55, 0.12, d, c, 9); B.box(w - 0.52, w, 0.36, 1.55, 0.12, d, c, 9);
    },
    pouf: (B, w, d, c) => {
      B.box(0.12, w - 0.12, 0.65, 1.1, 0, 0.6, c, 14);
      B.box(0.05, w - 0.05, 0, 0.72, 0.12, d - 0.05, c, 16);
      for (const tt of [0.85, d - 0.35]) for (let i = 0; i < 4; i++) B.ball(0.5 + (i * (w - 1)) / 3 + (tt > 1 ? 0.2 : 0), 0.73, tt, 0.04, B.dk(c, 0.4));
    },
    banane: (B, w, d, c) => {
      // Le canapé banane des années 70 : un long croissant de velours. Le dossier recule au milieu et revient vers nous
      // aux deux bouts, en s'abaissant ; il porte des côtes verticales. L'assise suit la même courbe, sur un socle en
      // retrait et des pieds dorés. Chaque tranche est un prisme : la courbe reste juste sous tous les angles, et sa
      // forme de collision la suit (le chat s'assoit dans le creux).
      const N = 8, U = Array.from({ length: N + 1 }, (_, i) => 0.04 + (i * (w - 0.08)) / N), x = (u) => (2 * u) / w - 1;
      const tb = (u) => 0.06 + 0.56 * x(u) ** 2, th = 0.36, hb = (u) => 1.92 - 0.55 * Math.abs(x(u)) ** 2.2;
      const tf = (u) => tb(u) + th + 1.02 - 0.48 * x(u) ** 2;
      const side = (i) => [i < N - 1 ? 1 : -1, i > 0 ? 3 : -1]; // les côtés collés à la tranche voisine
      B.feet([[w * 0.24, tf(w * 0.24) - 0.3], [w / 2, tf(w / 2) - 0.3], [w * 0.76, tf(w * 0.76) - 0.3], [w * 0.3, tb(w * 0.3) + 0.3], [w * 0.7, tb(w * 0.7) + 0.3]], 0.3, BRASS);
      for (let i = 0; i < N; i++) { const a = U[i], b = U[i + 1]; B.prism([[a, tb(a)], [b, tb(b)], [b, tb(b) + th], [a, tb(a) + th]], 0.3, [hb(a), hb(b), hb(b), hb(a)], c, 1.2, { skip: side(i), seams: i < N - 1 ? [2] : [] }); }
      for (let i = 0; i < N; i++) { const a = U[i], b = U[i + 1]; B.prism([[a, tb(a) + th], [b, tb(b) + th], [b, tf(b) - 0.08], [a, tf(a) - 0.08]], 0.3, 0.68, B.dk(c, 0.1), 1.2, { skip: [0, ...side(i)] }); }
      for (let i = 0; i < N; i++) { const a = U[i], b = U[i + 1]; B.prism([[a, tb(a) + th - 0.02], [b, tb(b) + th - 0.02], [b, tf(b)], [a, tf(a)]], 0.68, 1.02, B.lt(c, 0.05), 1.2, { skip: [0, ...side(i)] }); }
    },
    angle: (B, w, d, c) => {
      B.feet([[0.3, 1.5], [w - 0.3, d - 0.2]], 0.3, WD);
      B.box(0, w, 0.32, 2, 0, 0.55, c, 9);
      B.box(0.4, w - 0.05, 0.32, 1.12, 0.45, 1.65, c, 6);
      B.box(w - 1.55, w - 0.05, 0.32, 1.12, 1.6, d, c, 6);
      B.line([[w / 3, 1.12, 0.55], [w / 3, 1.12, 1.6]], B.dk(c, 0.45), 1.1, false); B.line([[(2 * w) / 3 - 0.2, 1.12, 0.55], [(2 * w) / 3 - 0.2, 1.12, 1.6]], B.dk(c, 0.45), 1.1, false);
      for (const [u, col] of [[w * 0.2, '#E3BE86'], [w * 0.45, B.lt(c, 0.35)], [w * 0.7, '#E3BE86']]) B.pil(u, 1.5, 0.75, 0.36, 0.36, col);
      B.box(0, 0.45, 0.32, 1.45, 0.1, 1.65, c, 8);
    },
    griffe: (B, w, d, c) => {
      // Un canapé pour chat : ses accoudoirs sont deux poteaux ronds entourés de corde de sisal. Celui de gauche porte un
      // coussin rond ; celui de droite monte plus haut que le dossier jusqu'à un perchoir rond, d'où pend une balle.
      // Entre les deux, un vrai canapé : un socle, une assise rembourrée, un dossier et ses deux coussins.
      const sisal = '#CDB58C', r0 = 0.3, uL = r0 + 0.02, uR = w - r0 - 0.02, tm = d / 2;
      B.feet([[0.85, 0.3], [w - 0.85, 0.3], [0.85, d - 0.3], [w - 0.85, d - 0.3]], 0.28, WD);
      B.box(0.6, w - 0.6, 0.28, 2.0, 0.04, 0.5, c, 9);
      B.box(0.74, w / 2 - 0.03, 1.12, 1.84, 0.45, 0.72, B.lt(c, 0.07), 10); B.box(w / 2 + 0.03, w - 0.74, 1.12, 1.84, 0.45, 0.72, B.lt(c, 0.07), 10);
      B.box(0.6, w - 0.6, 0.28, 0.72, 0.45, d - 0.1, B.dk(c, 0.08), 4);
      B.box(0.62, w - 0.62, 0.72, 1.12, 0.62, d - 0.04, B.lt(c, 0.04), 8);
      B.cyl(uL, tm, r0, 0, 1.5, sisal); B.rings(uL, tm, r0, 0.04, 1.48, sisal);
      B.cyl(uL, tm, r0 + 0.05, 1.5, 1.66, c);
      B.cyl(uR, tm, r0, 0, 2.5, sisal); B.rings(uR, tm, r0, 0.04, 2.48, sisal);
      B.cyl(w - 0.62, tm, 0.6, 2.5, 2.66, c);
      B.line([[w - 1.04, 2.5, tm + 0.32], [w - 1.04, 1.98, tm + 0.32]], BRASS, 1, false); B.ball(w - 1.04, 1.88, tm + 0.32, 0.11, '#C4776E');
    },
    club: (B, w, d) => {
      // Un fauteuil club : un dossier en tonneau (un demi-cercle, vu de dessus) dont le haut descend en courbe jusqu'aux
      // accoudoirs ; les accoudoirs avancent tout droit et finissent en rond ; une assise épaisse et rebondie entre eux,
      // une rangée de clous dorés, de petits pieds. Cuir fauve, avec ses reflets. Tranches en prismes : juste sous tous
      // les angles, et une forme de collision qui épouse le tonneau.
      const c = '#9A5B33', N = 16, cx = w / 2, R = w / 2 - 0.02, th = 0.36, tc = R + 0.02, ha = 1.4, hm = 2.02, fr = d - 0.06;
      const at = (r, f) => [cx + r * Math.cos(f), tc + r * Math.sin(f)], F = (i) => Math.PI * (1 + i / N - (0.4 * Math.sin((2 * Math.PI * i) / N)) / (2 * Math.PI)), hf = (f) => ha + (hm - ha) * Math.sin(f - Math.PI);
      B.feet([[0.32, 0.4], [w - 0.32, 0.4], [0.32, d - 0.28], [w - 0.32, d - 0.28]], 0.26, '#3E2618');
      // le tonneau : de l'accoudoir gauche, par le dos, à l'accoudoir droit
      // (les côtés de toutes les tranches d'abord, puis tous les dessus : le haut du dossier reste une seule bande lisse)
      const slice = (i) => [at(R, F(i)), at(R, F(i + 1)), at(R - th, F(i + 1)), at(R - th, F(i))], hs = (i) => [hf(F(i)), hf(F(i + 1)), hf(F(i + 1)), hf(F(i))];
      for (let i = 0; i < N; i++) B.prism(slice(i), 0.26, hs(i), c, 1.2, { skip: [1, 3], top: false });
      for (let i = 0; i < N; i++) B.prism(slice(i), Math.min(...hs(i)), hs(i), c, 1.2, { walls: false });
      // les accoudoirs, au bout arrondi
      const nose = (u0) => Array.from({ length: 7 }, (_, j) => [u0 + th / 2 + (th / 2) * Math.cos((j * Math.PI) / 6), fr - th / 2 + (th / 2) * Math.sin((j * Math.PI) / 6)]);
      for (const u0 of [cx - R, cx + R - th]) B.prism([[u0, tc], [u0 + th, tc], ...nose(u0)], 0.26, ha, c, 3, { skip: [0] });
      // l'assise : un socle, puis un gros coussin qui déborde un peu devant ; son dos suit le tonneau
      const seat = (f) => [...Array.from({ length: N + 1 }, (_, i) => at(R - th, F(i))), [cx + R - th, f], [cx - R + th, f]];
      B.prism(seat(fr - 0.1), 0.26, 0.7, B.dk(c, 0.08), 3);
      B.prism(seat(fr - 0.02), 0.7, 1.06, B.lt(c, 0.04), 9);
      for (let i = 0; i <= 6; i++) B.ball(cx - R + th + 0.08 + ((2 * (R - th) - 0.16) * i) / 6, 0.62, fr - 0.09, 0.03, BRASS);
      B.shine(cx - 0.25, 1.75, tc - R + th + 0.02, c); B.shine(cx - 0.2, 1.06, fr - 0.3, c);
    },
    chesterfield: (B, w, d) => {
      const c = '#5E1F1D';
      B.feet([[0.3, d - 0.25], [w - 0.3, d - 0.25], [w / 2, d - 0.25]], 0.3, '#3A2218');
      B.box(0.15, w - 0.15, 0.3, 2.05, 0, 0.62, c, 9);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) if ((i + r) % 2 === 0) B.ball(0.45 + (i * (w - 0.9)) / 8, 1.3 + r * 0.25, 0.64, 0.035, B.dk(c, 0.5));
      for (let i = 0; i < 3; i++) B.box(0.6 + (i * (w - 1.2)) / 3 + 0.02, 0.6 + ((i + 1) * (w - 1.2)) / 3 - 0.02, 0.3, 1.15, 0.55, d - 0.05, c, 6);
      for (const [u0, u1] of [[0, 0.62], [w - 0.62, w]]) {
        B.box(u0, u1, 0.3, 1.95, 0.1, d, c, 12);
        for (let r = 0; r < 4; r++) B.ball((u0 + u1) / 2 + (r % 2 ? 0.1 : -0.1), 0.6 + r * 0.32, d + 0.01, 0.035, B.dk(c, 0.5));
      }
    },
  },
  table: {
    basse: (B, w, d) => {
      const c = '#CFA273', leg = B.dk(WD, 0.15);
      for (const [u, t] of [[0.2, 0.15], [w - 0.2, 0.15], [0.2, d - 0.15], [w - 0.2, d - 0.15]]) B.box(u - 0.07, u + 0.07, 0, 0.9, t - 0.07, t + 0.07, leg, 2);
      B.box(0, w, 0.9, 1.08, 0, d, c, 4);
    },
    bureau: (B, w, d, c) => {
      const ch = '#6E4A33';
      B.part('chair');
      B.box(w / 2 - 0.42, w / 2 + 0.42, 0.95, 2.25, -0.98, -0.86, ch, 2); // la chaise, derrière
      B.box(w / 2 - 0.42, w / 2 + 0.42, 0.82, 0.95, -0.98, -0.2, ch, 2);
      B.part('main');
      B.box(0, 0.85, 0, 1.6, 0.03, d - 0.03, c, 2);
      B.box(w - 0.14, w, 0, 1.6, 0.05, 0.19, c, 1.4); B.box(w - 0.14, w, 0, 1.6, d - 0.19, d - 0.05, c, 1.4);
      B.box(-0.05, w + 0.05, 1.6, 1.75, -0.02, d + 0.02, c, 2);
      B.drawer(0.08, 0.77, 0.88, 1.5, d - 0.03, c); B.drawer(0.08, 0.77, 0.12, 0.8, d - 0.03, c);
    },
    ronde: (B, w, d) => {
      const c = '#B98450';
      // un tabouret, derrière : trois pieds fins et une assise ronde
      B.part('chair');
      for (const [du, dt] of [[-0.28, -0.12], [0.28, -0.12], [0, 0.2]]) B.box(w / 2 + du - 0.04, w / 2 + du + 0.04, 0, 0.86, -0.55 + dt - 0.04, -0.55 + dt + 0.04, '#7A5236', 1.2);
      B.cyl(w / 2, -0.55, 0.4, 0.86, 0.95, '#7A5236');
      B.part('main');
      B.cyl(w / 2, d / 2, 0.55, 0, 0.12, c);
      B.box(w / 2 - 0.1, w / 2 + 0.1, 0.12, 1.48, d / 2 - 0.1, d / 2 + 0.1, c, 3);
      B.cyl(w / 2, d / 2, 0.9, 1.46, 1.6, c);
    },
    verre: (B, w, d) => {
      for (const [u, t] of [[0.1, 0.1], [w - 0.1, 0.1], [0.1, d - 0.1], [w - 0.1, d - 0.1]]) B.box(u - 0.04, u + 0.04, 0, 1.2, t - 0.04, t + 0.04, BRASS, 1.4);
      B.box(0.05, w - 0.05, 1.12, 1.2, 0.05, d - 0.05, BRASS, 1);
      B.glass(-0.06, w + 0.06, 1.2, 1.3, -0.06, d + 0.06);
    },
  },
  store: {
    classique: (B, w, d, c) => {
      B.feet([[0.15, d - 0.1], [w - 0.15, d - 0.1]], 0.15, B.dk(c, 0.4));
      B.box(0, w, 0.15, 2.55, 0, d, c, 2);
      B.box(-0.05, w + 0.05, 2.55, 2.68, -0.03, d + 0.05, B.dk(c, 0.12), 2);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) B.drawer(0.1 + i * (w / 2 - 0.05), w / 2 - 0.05 + i * (w / 2 - 0.05), 0.3 + r * 0.75, 0.95 + r * 0.75, d, c);
    },
    buffet: (B, w, d, c) => {
      for (const [u, t] of [[0.2, 0.15], [w - 0.2, 0.15], [0.2, d - 0.15], [w - 0.2, d - 0.15]]) B.box(u - 0.05, u + 0.05, 0, 0.5, t - 0.05, t + 0.05, B.dk(c, 0.4), 1.4);
      B.box(0, w, 0.5, 1.62, 0, d, c, 2);
      const q = w / 4;
      B.slats(0.08, q - 0.04, 0.6, 1.5, d, c); B.slats(3 * q + 0.04, w - 0.08, 0.6, 1.5, d, c);
      B.drawer(q + 0.04, 3 * q - 0.04, 1.08, 1.5, d, c); B.drawer(q + 0.04, 3 * q - 0.04, 0.6, 1.02, d, c);
    },
    haute: (B, w, d, c) => {
      B.feet([[0.12, d - 0.1], [w - 0.12, d - 0.1]], 0.12, B.dk(c, 0.4));
      B.box(0, w, 0.12, 3.78, 0, d, c, 2);
      B.box(-0.07, w + 0.07, 3.78, 3.92, -0.04, d + 0.07, B.dk(c, 0.12), 2);
      for (let r = 0; r < 5; r++) B.drawer(0.1, w - 0.1, 0.25 + r * 0.7, 0.85 + r * 0.7, d, c, 2);
    },
  },
};

