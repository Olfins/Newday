// Petite géométrie du sol : polygones convexes (x, z). Module pur.

// Les deux polygones convexes se chevauchent-ils (de plus de e) ?
export function overlaps(a, b, e = 0) {
  return !axisApart(a, b, e) && !axisApart(b, a, e);
}
function axisApart(a, b, e) {
  for (let i = 0; i < a.length; i++) {
    const [x0, z0] = a[i], [x1, z1] = a[(i + 1) % a.length], nx = z1 - z0, nz = x0 - x1, L = Math.hypot(nx, nz) || 1;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, z] of a) { const p = (x * nx + z * nz) / L; if (p < a0) a0 = p; if (p > a1) a1 = p; }
    for (const [x, z] of b) { const p = (x * nx + z * nz) / L; if (p < b0) b0 = p; if (p > b1) b1 = p; }
    if (a1 <= b0 + e || b1 <= a0 + e) return true;
  }
  return false;
}
// Une droite qui sépare deux polygones convexes disjoints : { nx, nz, c } avec a du côté négatif
// (n·p ≤ c pour a, ≥ c pour b), ou null s'ils se chevauchent.
export function separator(a, b) {
  for (const [P, Q, s] of [[a, b, 1], [b, a, -1]]) {
    for (let i = 0; i < P.length; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length];
      let nx = z1 - z0, nz = x0 - x1;
      const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
      let p1 = -Infinity, q0 = Infinity, p0 = Infinity, q1 = -Infinity;
      for (const [x, z] of P) { const v = x * nx + z * nz; if (v > p1) p1 = v; if (v < p0) p0 = v; }
      for (const [x, z] of Q) { const v = x * nx + z * nz; if (v < q0) q0 = v; if (v > q1) q1 = v; }
      if (p1 <= q0) return s > 0 ? { nx, nz, c: (p1 + q0) / 2 } : { nx: -nx, nz: -nz, c: -(p1 + q0) / 2 };
      if (q1 <= p0) return s > 0 ? { nx: -nx, nz: -nz, c: -(q1 + p0) / 2 } : { nx, nz, c: (q1 + p0) / 2 };
    }
  }
  return null;
}
// Le plus court déplacement qui sépare a de b (à appliquer à a) : [dx, dz], ou null s'ils sont déjà séparés.
export function pushOut(a, b) {
  let best = null;
  for (const P of [a, b]) {
    for (let i = 0; i < P.length; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length];
      let nx = z1 - z0, nz = x0 - x1;
      const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const [x, z] of a) { const v = x * nx + z * nz; if (v < a0) a0 = v; if (v > a1) a1 = v; }
      for (const [x, z] of b) { const v = x * nx + z * nz; if (v < b0) b0 = v; if (v > b1) b1 = v; }
      if (a1 <= b0 || b1 <= a0) return null;
      const up = b1 - a0, down = a1 - b0; // pousser a vers +n de up, ou vers −n de down
      const d = up < down ? up : -down;
      if (!best || Math.abs(d) < Math.abs(best[2])) best = [nx, nz, d];
    }
  }
  return best ? [best[0] * best[2], best[1] * best[2]] : null;
}
export const centroid = (p) => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
export const bbox = (p) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0, x1, z0, z1]; };
