// La découpe d'une peinture en plans, calculée dans une page par la carte graphique (plans.mjs l'ouvre). Une image à plat :
// { w, h, d } (rouge, vert, bleu de 0 à 1). Unités du paysage : 86 × 133 (src/cat/views.js), 512 points pour 86.
let ort, dep, lam;
export async function open() {
  ort = await import('/ort/ort.webgpu.bundle.min.mjs'); Object.assign(ort.env.wasm, { wasmPaths: '/ort/', numThreads: 8 }); ort.env.logLevel = 'error';
  const load = async (f) => { for (const ep of ['webgpu', 'wasm']) try { return await ort.InferenceSession.create('/modeles/' + f, { executionProviders: [ep], logSeverityLevel: 3 }); } catch (e) { if (ep === 'wasm') throw e; } };
  dep = await load('depth.onnx'); lam = await load('lama.onnx');
}
const PX = 512 / 86, H = 917, TOP = (94 * H) / 1376, M = 136; // points par unité ; hauteur ; début du cadrage (cut.py) ; marge de chaque côté
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ux = (x) => (x - M) / PX, uy = (y) => (y - TOP) / PX;
const canvasOf = (I) => { const c = new OffscreenCanvas(I.w, I.h), g = c.getContext('2d'), o = g.createImageData(I.w, I.h); for (let i = 0; i < I.w * I.h; i++) { for (let k = 0; k < 3; k++) o.data[i * 4 + k] = I.d[i * 3 + k] * 255 + 0.5; o.data[i * 4 + 3] = 255; } g.putImageData(o, 0, 0); return c; };
const imageOf = (src, w, h) => { const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h); const q = g.getImageData(0, 0, w, h).data, d = new Float32Array(w * h * 3); for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) d[i * 3 + k] = q[i * 4 + k] / 255; return { w, h, d }; };
const b64 = async (c, type, quality) => { const a = new Uint8Array(await (await c.convertToBlob({ type, quality })).arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };

// La distance de chaque point (grande : tout près).
async function depth(I) {
  const W = Math.round(I.w / 14) * 14, h = Math.round(I.h / 14) * 14, J = imageOf(canvasOf(I), W, h), m = [0.485, 0.456, 0.406], s = [0.229, 0.224, 0.225], x = new Float32Array(3 * W * h); for (let i = 0; i < W * h; i++) for (let k = 0; k < 3; k++) x[k * W * h + i] = (J.d[i * 3 + k] - m[k]) / s[k];
  const t = (await dep.run({ [dep.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, h, W]) }))[dep.outputNames[0]], v = t.data, th = t.dims.at(-2), tw = t.dims.at(-1), r = new Float32Array(I.w * I.h);
  for (let y = 0; y < I.h; y++) for (let X = 0; X < I.w; X++) { const fx = clamp(((X + 0.5) * tw) / I.w - 0.5, 0, tw - 1.001), fy = clamp(((y + 0.5) * th) / I.h - 0.5, 0, th - 1.001), a = fx | 0, b = fy | 0, p = fx - a, q = fy - b; r[y * I.w + X] = (v[b * tw + a] * (1 - p) + v[b * tw + a + 1] * p) * (1 - q) + (v[(b + 1) * tw + a] * (1 - p) + v[(b + 1) * tw + a + 1] * p) * q; }
  return r;
}
// Repeindre les trous (hole : 1), par carrés de 512 ; le bord d'un carré manque de contexte : le suivant le refait.
async function fill(I, hole) {
  const N = 512, R = { ...I, d: I.d.slice() }, left = hole.slice(), steps = (n) => { const o = []; for (let v = 0; ; v += N - 160) { if (v + N >= n) { o.push(Math.max(0, n - N)); return o; } o.push(v); } };
  for (const y0 of steps(I.h)) for (const x0 of steps(I.w)) {
    const a = new Float32Array(3 * N * N), m = new Float32Array(N * N); let any = false; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const j = Math.min(I.h - 1, y0 + y) * I.w + Math.min(I.w - 1, x0 + x), i = y * N + x; if (left[j]) { m[i] = 1; any = true; } for (let k = 0; k < 3; k++) a[k * N * N + i] = R.d[j * 3 + k]; } if (!any) continue;
    const v = (await lam.run({ [lam.inputNames[0]]: new ort.Tensor('float32', a, [1, 3, N, N]), [lam.inputNames[1]]: new ort.Tensor('float32', m, [1, 1, N, N]) }))[lam.outputNames[0]].data, ex = x0 + N >= I.w ? N : N - 80, ey = y0 + N >= I.h ? N : N - 80;
    for (let y = 0; y < ey && y0 + y < I.h; y++) for (let x = 0; x < ex && x0 + x < I.w; x++) { const j = (y0 + y) * I.w + x0 + x; if (!left[j]) continue; left[j] = 0; for (let k = 0; k < 3; k++) R.d[j * 3 + k] = clamp(v[k * N * N + y * N + x] / 255, 0, 1); }
  } return R;
}
// Le plus grand (sg 1) ou le plus petit (sg -1) voisin : r0 avant, r1 après, sur chaque ligne puis chaque colonne.
const Q = new Int32Array(4096);
function line(a, o, s, st, n, r0, r1, sg) { let h = 0, t = 0, j = 0; for (let i = 0; i < n; i++) { for (; j <= i + r1 && j < n; j++) { const v = a[s + j * st] * sg; while (t > h && a[s + Q[t - 1] * st] * sg <= v) t--; Q[t++] = j; } while (Q[h] < i - r0) h++; o[s + i * st] = a[s + Q[h] * st]; } }
function near(a, w, h, sg, x0, x1 = x0, y0 = x0, y1 = y0) { const t = new Float32Array(w * h), o = new Float32Array(w * h); for (let y = 0; y < h; y++) line(a, t, y * w, 1, w, x0, x1, sg); for (let x = 0; x < w; x++) line(t, o, x, w, h, y0, y1, sg); return o; }

// La peinture, prolongée des deux côtés en miroir. axis : où se fait le miroir (le bord, ou l'axe d'un tronc) ; clean : ce
// qu'il faut d'abord effacer, [x, y, rayon]. go, à gauche et à droite : [de combien le miroir s'étire, de combien il monte
// en s'éloignant] (une crête qui continue, au lieu d'une pointe symétrique) ; tidy : ce que le miroir ne doit pas répéter, repeint
// avec ce qui l'entoure : [x, haut, bas] de proche en proche.
async function wide(src, axis, clean, go, tidy) {
  const im = new Image(); im.src = src; await im.decode(); const W = 512; let J = imageOf(im, W, H);
  if (clean.length) { const hole = new Uint8Array(W * H); for (const [cx, cy, r] of clean) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x / PX - cx, uy(y) - cy) < r) hole[y * W + x] = 1; J = await fill(J, hole); }
  const w = W + 2 * M, I = { w, h: H, d: new Float32Array(w * H * 3) }, a0 = Math.round(axis[0] * PX), a1 = Math.min(W - 1, Math.round(axis[1] * PX));
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    let q = x - M, v = y; const [grow, rise] = q < a0 ? go[0] : go[1], far = q < a0 ? a0 - q : q > a1 ? q - a1 : 0; if (far) { q = q < a0 ? a0 + far / grow : a1 - far / grow; v = Math.min(H - 1, y + rise * far); }
    const l = Math.floor(q), t = Math.floor(v), p = q - l, s = v - t, r = Math.min(W - 1, l + 1), b = Math.min(H - 1, t + 1); for (let k = 0; k < 3; k++) { const g = (Y, X) => J.d[(Y * W + X) * 3 + k]; I.d[(y * w + x) * 3 + k] = (g(t, l) * (1 - p) + g(t, r) * p) * (1 - s) + (g(b, l) * (1 - p) + g(b, r) * p) * s; }
  }
  if (!tidy.length) return I; const hole = new Uint8Array(w * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const X = ux(x), i = tidy.findIndex((q, j) => j && X >= tidy[j - 1][0] && X <= q[0]); if (i < 0) continue; const [a, b] = [tidy[i - 1], tidy[i]], f = (X - a[0]) / (b[0] - a[0]); if (uy(y) > a[1] + (b[1] - a[1]) * f && uy(y) < a[2] + (b[2] - a[2]) * f) hole[y * w + x] = 1; }
  return fill(I, hole);
}
// Un fond tout simple (ciel uni, mur) : dans la boîte, ce qu'on vient de repeindre reprend les couleurs du bord du trou, d'un bout à
// l'autre de la ligne (dir 'x' ; une ligne sans bord reprend la précédente) ou de la colonne (dir 'y'). soft : ces couleurs se
// mêlent à celles d'autant de lignes de chaque côté (un mur sans rayures).
function flat(I, hole, { box, dir, soft = 0 }) {
  const { w, h, d } = I, across = dir === 'x', n = across ? w : h, lines = across ? h : w, at = (l, i) => (across ? l * w + i : i * w + l), runs = []; let last = null;
  for (let l = 0; l < lines; l++) for (let i = 0; i < n; ) {
    const ok = (j) => hole[at(l, j)] && inside({ box }, ux(across ? j : l), uy(across ? l : j)); if (!ok(i)) { i++; continue; } let e = i; while (e < n && ok(e)) e++;
    const side = (from, step) => { const c = [0, 0, 0]; let m = 0; for (let j = from; j >= 0 && j < n && m < 4 && !hole[at(l, j)]; j += step) { for (let k = 0; k < 3; k++) c[k] += d[at(l, j) * 3 + k]; m++; } return m ? c.map((v) => v / m) : null; }, a = side(i - 1, -1), b = side(e, 1), A = a || b || (across && last), B = b || A; if (A) { last = A; runs.push({ l, i, e, A, B }); } i = e;
  }
  const mix = (r, s) => { if (!soft) return r[s]; const L = runs.filter((q) => Math.abs(q.l - r.l) <= soft && q.i < r.e && q.e > r.i); return [0, 1, 2].map((k) => L.reduce((n, q) => n + q[s][k], 0) / L.length); };
  for (const r of runs) { const A = mix(r, 'A'), B = mix(r, 'B'), { l, i, e } = r; for (let j = i; j < e; j++) for (let k = 0; k < 3; k++) d[at(l, j) * 3 + k] = A[k] + ((B[k] - A[k]) * (j - i + 1)) / (e - i + 1); }
}
// Ce qui était caché derrière un grand arbre : dans la boîte, le repeint prend la peinture d'à côté (à dx de là), en fondu sur les bords.
function graft(I, hole, { box: [x0, y0, x1, y1], dx }) {
  const { w, h, d } = I, D = d.slice(), s = Math.round(dx * PX);
  for (let y = 0; y < h; y++) for (let x = Math.max(0, -s); x < Math.min(w, w - s); x++) { const i = y * w + x, j = i + s, t = hole[i] && !hole[j] ? ss(0, 3, Math.min(ux(x) - x0, x1 - ux(x), uy(y) - y0, y1 - uy(y))) : 0; if (t) for (let k = 0; k < 3; k++) d[i * 3 + k] += (D[j * 3 + k] - D[i * 3 + k]) * t; }
}
// Dans la boîte [gauche, haut, droite, bas], ou dans le contour poly [[x, y]…] ?
const inside = ({ box, poly }, X, Y) => (poly ? poly.reduce((o, [x, y], i) => { const [u, v] = poly.at(i - 1); return y > Y !== v > Y && X < ((u - x) * (Y - y)) / (v - y) + x ? !o : o; }, false) : X > box[0] && X < box[2] && Y > box[1] && Y < box[3]);
// Un paysage → { size, list: [[far, x, y, w, h, ax, ay, aw, ah]…], lit, webp, holes }. Ses réglages (CUT, dans plans.mjs), en
// unités du paysage ; k : derrière la coupe k, comptée de 1, en partant du ciel :
// - cuts : les distances où couper (0 : très loin, 1 : tout près) ;
// - fix : ce qui reste d'un seul tenant. Dans cette boîte ou ce contour, les distances de min à max deviennent set (set 0 : un
//   nuage, qui reste dans le ciel même après un repeint) ; then : pareil, mais seulement pour ce qu'on vient de repeindre ;
// - wipe : une lueur, ou un reste, qui ne doit pas rester sur le plan de derrière : repeint aussi ;
// - level : un fond uni à refaire tout droit (flat) ; sans k, sur la peinture, avant de la couper ;
// - from : ce qu'il y a derrière se copie à côté, à dx de là (graft) ;
// - clean, axis, go, tidy : la peinture elle-même, et ce qui la prolonge (wide).
// reach : de combien le ciel peut glisser (de chaque côté, vers le haut, vers le bas) pour far = 1 ; lights : les lumières du
// soir [x, y] (lit : le plan de chacune).
export async function cut(src, { cuts, fix = [], then = [], axis = [0, 86], clean = [], go = [[1, 0], [1, 0]], tidy = [], wipe = [], level = [], from = [] }, { far, close, reach, scale, lights }) {
  let I = await wide(src, axis, clean, go, tidy); const { w, h } = I, N = w * h, L = []; let ref = null;
  for (const q of level) if (!q.k) flat(I, Uint8Array.from({ length: N }, (_, i) => (inside(q, ux(i % w), uy((i / w) | 0)) ? 1 : 0)), q);
  const bind = (d, list, hole) => { for (const f of list) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if ((!hole || hole[i]) && d[i] > (f.min ?? -9) && d[i] < (f.max || 9) && inside(f, ux(x), uy(y))) d[i] = f.set; } return d; };
  const dist = async (hole, k) => { // (toujours à la même échelle : celle de la peinture entière)
    const d = await depth(I); if (!ref) { let lo = 1e9, hi = 0; for (const v of d) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return d.map((v) => (v - lo) / (hi - lo)); }
    let sx = 0, sy = 0, xx = 0, xy = 0, n = 0; for (let i = 0; i < N; i += 3) if (!hole[i]) { sx += d[i]; sy += ref[i]; xx += d[i] * d[i]; xy += d[i] * ref[i]; n++; } const g = (n * xy - sx * sy) / Math.max(1e-9, n * xx - sx * sx), b = (sy - g * sx) / n; return bind(d.map((v, i) => (hole[i] ? g * v + b : ref[i])), [...fix.filter((f) => !f.set), ...then.filter((f) => !f.k || f.k === k)], hole); };
  let d = bind(await dist(), fix); ref = d;
  // du plus proche au plus lointain : on détache ce qui est devant la coupe, puis on repeint ce que ça cachait
  for (let k = cuts.length; k >= 0; k--) {
    const a = new Float32Array(N).fill(1); if (k) { const c = cuts[k - 1], s = clamp(0.12 * c, 0.0015, 0.04); for (let i = 0; i < N; i++) a[i] = ss(c - s, c + s, d[i]); }
    let n = 0, m = 0; for (let i = 0; i < N; i += 5) if (a[i] > 0.9 && L.every((q) => q.a[i] < 0.5) && uy((i / w) | 0) < 133) { m += d[i]; n++; } L.push({ a, rgb: I.d, at: n ? Math.max(0, m / n) : 0 }); if (!k) break;
    const hi = near(a, w, h, 1, 3), lo = near(a, w, h, -1, 3), edge = new Float32Array(N); for (let i = 0; i < N; i++) edge[i] = a[i] > 0.03 && hi[i] - lo[i] > 0.8 ? 1 : 0; const fat = near(edge, w, h, 1, 5), hole = new Uint8Array(N); for (let i = 0; i < N; i++) hole[i] = a[i] >= 0.97 || fat[i] ? 1 : 0;
    for (const q of wipe) if (q.k === k) for (const [cx, cy, r] of q.at) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.hypot(ux(x) - cx, uy(y) - cy) < r) hole[y * w + x] = 1;
    I = await fill(I, hole); for (const q of level) if (q.k === k) flat(I, hole, q); for (const q of from) if (q.k === k) graft(I, hole, q); d = await dist(hole, k); ref = d;
  } L.reverse();
  // sa place : le ciel glisse le plus (far), le premier plan tient presque à la fenêtre (close)
  const raw = L.map((q) => 1 - Math.pow(q.at, 0.6)), last = raw.at(-1), C = raw.map((c, i) => (i ? close + ((far - close) * (c - last)) / (1 - last) : far)), list = [], sheets = [];
  for (const [k, q] of L.entries()) {
    // ce qu'un plan plus proche cache toujours, où que soit la fenêtre, ne sert à rien : on l'efface
    const seen = new Float32Array(N).fill(1); for (let j = k + 1; j < L.length; j++) { const e = C[k] - C[j], r = (v) => Math.ceil((e * v + 1) * PX), full = Float32Array.from(L[j].a, (v) => (v > 0.985 ? 1 : 0)), er = near(full, w, h, -1, r(reach.x), r(reach.x), r(reach.up), r(reach.down)); for (let i = 0; i < N; i++) if (er[i] > 0.5) seen[i] = 0; }
    const mx = C[k] * reach.x + 1.5, top = -C[k] * reach.down - 1, low = 133 + (k === L.length - 1 ? 1.1 : C[k] * reach.up + 1), c = new OffscreenCanvas(w, h), g = c.getContext('2d'), o = g.createImageData(w, h); let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, X = ux(x), Y = uy(y), al = X < -mx || X > 86 + mx || Y < top || Y > low ? 0 : q.a[i] * seen[i]; if (al < 0.004) continue; for (let n = 0; n < 3; n++) o.data[i * 4 + n] = q.rgb[i * 3 + n] * 255 + 0.5; o.data[i * 4 + 3] = al * 255 + 0.5; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    g.putImageData(o, 0, 0); const aw = Math.round(((x1 - x0) / PX) * scale), ah = Math.round(((y1 - y0) / PX) * scale), e = new OffscreenCanvas(aw, ah), eg = e.getContext('2d'); eg.imageSmoothingQuality = 'high'; eg.drawImage(c, x0, y0, x1 - x0, y1 - y0, 0, 0, aw, ah);
    sheets.push(e); list.push([C[k], ux(x0), uy(y0), (x1 - x0) / PX, (y1 - y0) / PX, 0, 0, aw, ah]);
  }
  // toutes les feuilles dans une seule image, l'une sous l'autre
  const size = [Math.max(...sheets.map((s) => s.width)), sheets.reduce((n, s) => n + s.height + 4, -4)], A = new OffscreenCanvas(...size), g = A.getContext('2d'); let y = 0; sheets.forEach((s, i) => { g.drawImage(s, 0, y); list[i][6] = y; y += s.height + 4; });
  // la vue réassemblée ne doit avoir aucun trou, où que soit la fenêtre
  let holes = 0; const T = new OffscreenCanvas(172, 266), t = T.getContext('2d', { willReadFrequently: true });
  for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-reach.up, -reach.up / 2, 0, reach.down]) { t.clearRect(0, 0, 172, 266); list.forEach(([f, px, py, pw, ph], i) => t.drawImage(sheets[i], (px - f * u * reach.x) * 2, (py + f * v) * 2, pw * 2, ph * 2)); const q = t.getImageData(0, 0, 172, 266).data; for (let i = 3; i < q.length; i += 4) if (q[i] < 250) holes++; }
  const lit = lights.map(([x, y]) => { const i = Math.round(y * PX + TOP) * w + Math.round(x * PX + M); return L.findLastIndex((q) => q.a[i] > 0.5); });
  return { size, list, lit, holes, webp: await b64(A, 'image/webp', 0.8) };
}
