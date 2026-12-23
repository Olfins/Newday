// Peindre le pelage : les marques (rayures, taches, ventre clair, coussinets : catBody.js) posées une fois pour toutes
// dans un petit volume de couleurs autour de la peau. Une rayure peinte ainsi tourne vraiment autour du corps, et
// suit la peau quand il bouge. Module pur, testé dans scripts/r3d.test.mjs.
const { sqrt, abs, min, max, floor: fl, round, acos, atan2, cos, sin } = Math;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ss = (a, b, v) => { const t = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a); return t * t * (3 - 2 * t); };
const unit = (v) => { const l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Une marque prête à peindre : f(x, y, z), son opacité de 0 à 1 ; box : hors de cette boîte, elle n'y est pas.
function ready(m) {
  const col = hex(m.col), reach = (r) => r * 1.2 + 0.4; let f, box;
  if (m.k === 'soft') {
    const [cx, cy, cz] = m.c, a = 1 / m.r[0], b = 1 / m.r[1], c = 1 / m.r[2], h = m.hold;
    f = (x, y, z) => { x = (x - cx) * a; y = (y - cy) * b; z = (z - cz) * c; const q = x * x + y * y + z * z; return q >= 1 ? 0 : 1 - ss(h, 1, sqrt(q)); };
    box = [cx - m.r[0], cy - m.r[1], cz - m.r[2], cx + m.r[0], cy + m.r[1], cz + m.r[2]];
  } else if (m.k === 'line') {
    const { a: A, b: B, ra, rb } = m, R = reach(max(ra, rb));
    box = [0, 1, 2].map((i) => min(A[i], B[i]) - R).concat([0, 1, 2].map((i) => max(A[i], B[i]) + R));
    if (m.arc) { // le long du crâne : on compare des directions, pas des cordes
      const O = m.arc, sub = (p) => [p[0] - O[0], p[1] - O[1], p[2] - O[2]], P = unit(sub(A)), Q = unit(sub(B)), q = unit(cross(P, Q)), t0 = cross(q, P), all = acos(max(-1, min(1, dot(P, Q))));
      // (l'arc sort de la boîte de ses deux bouts : on l'agrandit de sa flèche)
      const sag = max(sqrt(dot(sub(A), sub(A))), sqrt(dot(sub(B), sub(B)))) * (1 - cos(all / 2)) + 6; for (let i = 0; i < 3; i++) { box[i] -= sag; box[i + 3] += sag; }
      f = (x, y, z) => {
        x -= O[0]; y -= O[1]; z -= O[2]; const l = sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
        const t = max(0, min(1, atan2(x * t0[0] + y * t0[1] + z * t0[2], x * P[0] + y * P[1] + z * P[2]) / all)), c = cos(t * all), s = sin(t * all), r = ra + (rb - ra) * t;
        return 1 - ss(r * 0.72, r * 1.2 + 0.35, acos(max(-1, min(1, x * (P[0] * c + t0[0] * s) + y * (P[1] * c + t0[1] * s) + z * (P[2] * c + t0[2] * s)))) * l);
      };
    } else {
      const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l2 = dx * dx + dy * dy + dz * dz || 1;
      f = (x, y, z) => { x -= A[0]; y -= A[1]; z -= A[2]; const t = max(0, min(1, (x * dx + y * dy + z * dz) / l2)), r = ra + (rb - ra) * t; x -= dx * t; y -= dy * t; z -= dz * t; return 1 - ss(r * 0.72, r * 1.2 + 0.35, sqrt(x * x + y * y + z * z)); };
    }
  } else { // une rayure qui tourne autour d'un axe, large derrière et fine au bout
    const n = unit(m.n), C = m.c, d = dot(m.ref, n), u = unit([m.ref[0] - n[0] * d, m.ref[1] - n[1] * d, m.ref[2] - n[2] * d]), { max: far, end, w, slope } = m, hi = w * 1.2 + 0.6 + abs(slope) * end * end * 0.6, X = [0, 1, 2].map((i) => abs(n[i]) * hi + sqrt(max(0, 1 - n[i] * n[i])) * far);
    f = (x, y, z) => {
      x -= C[0]; y -= C[1]; z -= C[2]; const h = x * n[0] + y * n[1] + z * n[2]; if (h > hi || h < -hi) return 0;
      x -= n[0] * h; y -= n[1] * h; z -= n[2] * h; const l = sqrt(x * x + y * y + z * z); if (l > far || l < 1e-3) return 0;
      const a = acos(max(-1, min(1, (x * u[0] + y * u[1] + z * u[2]) / l))); if (a > end) return 0;
      const q = w * (1 - (a / end) * (a / end)) + 0.12; return 1 - ss(q * 0.72, q * 1.2 + 0.35, abs(h - slope * a * a * 0.6));
    };
    box = [C[0] - X[0], C[1] - X[1], C[2] - X[2], C[0] + X[0], C[1] + X[1], C[2] + X[2]];
  }
  return { f, col, op: m.op, reg: m.reg, side: m.side === 'front' ? 1 : m.side === 'down' ? 2 : 0, box, sym: !!m.sym };
}
// Les deux côtés d'une marque : la même, vue dans un miroir.
const flip = (m) => ({ ...m, f: (x, y, z) => m.f(-x, y, z), box: [-m.box[3], m.box[1], m.box[2], -m.box[0], m.box[4], m.box[5]] });

// body : { pos, nor, reg } (catBody.js) ; coat : { base, marks } ; g : la finesse. Rend { data, dim, o (son coin), g }.
export function paintCoat({ pos, nor, reg }, coat, g = 1.5) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], n = pos.length / 3;
  for (let i = 0; i < pos.length; i++) { const k = i % 3; if (pos[i] < lo[k]) lo[k] = pos[i]; if (pos[i] > hi[k]) hi[k] = pos[i]; }
  const o = lo.map((v) => v - 3 * g), dim = hi.map((v, k) => Math.ceil((v - o[k]) / g) + 4), [nx, ny, nz] = dim, nxy = nx * ny, near = new Int32Array(nxy * nz).fill(-1);
  // les cases autour de la peau, chacune avec son point de peau le plus proche
  const all = new Int32Array(nxy * nz); let e0 = 0, e1 = 0;
  for (let v = 0; v < n; v++) { const c = round((pos[v * 3] - o[0]) / g) + nx * round((pos[v * 3 + 1] - o[1]) / g) + nxy * round((pos[v * 3 + 2] - o[2]) / g); if (near[c] < 0) { near[c] = v; all[e1++] = c; } }
  for (let pass = 0; pass < 3; pass++) { const end = e1; for (; e0 < end; e0++) { const c = all[e0], v = near[c]; for (const d of [1, -1, nx, -nx, nxy, -nxy]) { const e = c + d; if (e >= 0 && e < near.length && near[e] < 0) { near[e] = v; all[e1++] = e; } } } }
  // par paquets de 8 : les seules marques qui y passent
  const M = coat.marks.flatMap((m) => { const r = ready(m); return r.sym ? [r, flip(r)] : [r]; }), pair = M.map((m, i) => (i && m.sym && M[i - 1].sym && M[i - 1].col === m.col && !m.twin ? 1 : 0)), bx = (nx >> 3) + 1, by = (ny >> 3) + 1, bins = new Array(bx * by * ((nz >> 3) + 1)), S = 8 * g + 1.4;
  const binOf = (i, j, k) => { const a = (i >> 3) + bx * ((j >> 3) + by * (k >> 3)); if (bins[a]) return bins[a]; const x = o[0] + (i >> 3) * 8 * g - 0.7, y = o[1] + (j >> 3) * 8 * g - 0.7, z = o[2] + (k >> 3) * 8 * g - 0.7, L = []; for (let m = 0; m < M.length; m++) { const b = M[m].box; if (b[0] < x + S && b[3] > x && b[1] < y + S && b[4] > y && b[2] < z + S && b[5] > z) L.push(m); } return (bins[a] = L); };
  const data = new Uint8Array(nxy * nz * 4), B = hex(coat.base), R = [0, 0, 0, 0, 0];
  for (let q = 0; q < e1; q++) {
    const c = all[q], i = c % nx, j = fl(c / nx) % ny, k = fl(c / nxy), v = near[c], L = binOf(i, j, k); let r = B[0], gg = B[1], b = B[2];
    if (L.length) {
      const x = o[0] + i * g, y = o[1] + j * g, z = o[2] + k * g, X = x + 0.55 * sin(y * 0.41 + z * 0.23), Y = y + 0.6 * sin(x * 0.37 + z * 0.31 + 1.3); // la main tremble un peu : aucun bord n'est tout droit
      for (let t = 0; t < 4; t++) R[t] = reg[v * 4 + t] / 255; R[4] = max(0, 1 - R[0] - R[1] - R[2] - R[3]);
      let was = -1, wa = 0; // les deux côtés d'une même marque ne se peignent pas deux fois
      for (let t = 0; t < L.length; t++) {
        const id = L[t], m = M[id], w = m.reg == null ? 1 : ss(0.25, 0.7, R[m.reg]); if (w <= 0) continue;
        let a = m.f(X, Y, z); if (a <= 0) continue;
        if (m.side === 1) a *= ss(-0.05, 0.35, nor[v * 3 + 2]); else if (m.side === 2) a *= ss(0.25, 0.7, -nor[v * 3 + 1]);
        a *= w * m.op; if (a <= 0) continue;
        if (pair[id] && was === id - 1) { if (a <= wa) continue; a = (a - wa) / max(1e-6, 1 - wa); }
        was = id; wa = a; r += (m.col[0] - r) * a; gg += (m.col[1] - gg) * a; b += (m.col[2] - b) * a;
      }
    }
    const p = c * 4; data[p] = r; data[p + 1] = gg; data[p + 2] = b; data[p + 3] = 255;
  }
  return { data, dim, o, g };
}
