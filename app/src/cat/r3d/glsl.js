// La lumière et la peinture de la pièce, calculées par la carte graphique. Du texte GLSL, partagé par toutes les
// matières : le chat, les meubles, le sol et les murs reçoivent exactement la même lumière, au même endroit.
//
// Les sources sont vraies : le ciel vu par la fenêtre (une grande surface douce), le soleil ou la lune qui passe par
// le carreau (sa tache suit les croisillons et se brouille en s'éloignant), chaque lampe allumée (sa lumière sort par
// le haut et le bas de l'abat-jour et faiblit avec la distance), et le rebond des murs. Les ombres viennent des
// formes elles-mêmes : nettes au contact, douces au loin. Repère de Three.js : x à droite, y en haut, z vers nous ;
// le mur du fond est en z = -8.

import { WIN } from '../free.js';

export const LAMPS = 4; // les lampes qui éclairent en même temps (les deux premières font des ombres)

export const COMMON = `
precision highp float;
precision highp sampler2D;
uniform vec3 uEye;
uniform vec4 uRes;        // largeur, hauteur (pixels), densité, finesse
uniform float uTime;
`;

// ---------- Ce qui fait de l'ombre (lu une seule fois par image, dans mask.js) ----------
export const SOURCES = `
#define WZ -8.0
#define PZ(P) (P.z < WZ - 0.02 ? WZ - ${WIN.deep.toFixed(2)} : WZ) // d'où vient la lumière du dehors : le trou du mur ; ou, dans l'épaisseur du mur, le châssis, au fond
uniform vec4 uWin;        // le carreau, par où entre le jour : gauche, droite, bas, haut
#define HOLE (uWin + vec4(${(-(WIN.w - WIN.pane[0]) / 2).toFixed(3)}, ${((WIN.w - WIN.pane[0]) / 2).toFixed(3)}, 0.0, ${(WIN.h - WIN.pane[1]).toFixed(3)})) // l'ouverture dans le mur, un peu plus grande
uniform vec3 uSky;        // la lumière du ciel par la fenêtre
uniform vec3 uSun, uSunC; // vers le soleil (ou la lune) ; sa couleur
uniform vec4 uLP[${LAMPS}]; // lampe : place, portée de ses ombres
uniform vec3 uLC[${LAMPS}]; // sa couleur (noir : éteinte)
uniform vec4 uLK[${LAMPS}]; // ouverture du haut, du bas (cosinus), lueur de l'abat-jour, case d'ombre (-1 : aucune)
uniform int uLN;            // combien sont allumées (rangées en premier)
float box1(float x, float a, float b, float w) { float s = clamp((min(x + w, b) - max(x - w, a)) / (2.0 * w), 0.0, 1.0); return s * s * (3.0 - 2.0 * s); }
// Le soleil par le carreau : la tache de la fenêtre et de ses croisillons, de plus en plus floue.
float paneAt(vec3 P) {
  if (uSunC.r + uSunC.b < 0.004 || uSun.z > -0.03) return 0.0;
  float t = (PZ(P) - P.z) / uSun.z; if (t < 0.0) return 0.0;
  vec2 H = P.xy + uSun.xy * t; float w = 0.03 + t * 0.022, cu = 0.5 * (uWin.x + uWin.y), cv = mix(uWin.z, uWin.w, 0.62);
  float m = box1(H.x, uWin.x, uWin.y, w) * box1(H.y, uWin.z, uWin.w, w);
  return m * (1.0 - box1(H.x, cu - 0.055, cu + 0.055, w)) * (1.0 - box1(H.y, cv - 0.055, cv + 0.055, w));
}
`;
// ---------- La lumière reçue ----------
export const lightGLSL = () => `
uniform vec3 uAmb[6];     // le rebond, reçu par une face tournée vers +x, -x, +y, -y, +z, -z
${SOURCES}
uniform sampler2D uAO, uSh; uniform float uAOn, uFar;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// Le ciel par la fenêtre : la part de la fenêtre vue par ce point, dans la direction où il regarde.
vec3 edgeF(vec3 a, vec3 b) {
  float x = dot(a, b), y = abs(x), v = (0.8543985 + (0.4965155 + 0.0145206 * y) * y) / (3.4175940 + (4.1616724 + y) * y);
  return cross(a, b) * (x > 0.0 ? v : 0.5 * inversesqrt(max(1.0 - x * x, 1e-7)) - v);
}
float skyAt(vec3 P, vec3 Nn) {
  float z = PZ(P); vec3 a = normalize(vec3(uWin.x, uWin.z, z) - P), b = normalize(vec3(uWin.y, uWin.z, z) - P), c = normalize(vec3(uWin.y, uWin.w, z) - P), d = normalize(vec3(uWin.x, uWin.w, z) - P);
  vec3 F = edgeF(a, b) + edgeF(b, c) + edgeF(c, d) + edgeF(d, a);
  float l = length(F); F *= dot(F, vec3(0.0, 0.0, -1.0)) < 0.0 ? -1.0 : 1.0;
  return max((l * l + dot(F, Nn)) / (l + 1.0), 0.0);
}
// Ce que mask.js a calculé pour ce point : le creux et le contact (ao), les ombres du soleil, du ciel et de deux lampes.
// Quatre points voisins, en ne gardant que ceux de la même surface.
void maskAt(out float ao, out vec4 sh) {
  ao = 1.0; sh = vec4(1.0); if (uAOn < 0.5) return;
  vec2 sz = vec2(textureSize(uAO, 0)), p = gl_FragCoord.xy / uRes.xy * sz - 0.5, f = fract(p); ivec2 b = ivec2(floor(p)), mx = ivec2(sz) - 1;
  float z = 1.0 / gl_FragCoord.w, k = 1e-5, s = 0.0; vec4 q = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    ivec2 o = ivec2(i & 1, i >> 1), c = clamp(b + o, ivec2(0), mx); vec4 t = texelFetch(uAO, c, 0);
    float zt = (t.g + t.b / 255.0) * uFar, w = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y) + 0.02;
    w /= 0.03 + abs(zt - z); s += t.r * w; q += texelFetch(uSh, c, 0) * w; k += w;
  }
  ao = s / k; sh = q / k;
}
struct Surf { vec3 alb; vec3 N; vec3 Ng; float wrap; float fuzz; float gloss; float metal; vec3 emi; float thin; vec3 thinC; };
vec3 ambOf(vec3 n) { vec3 q = n * n; return q.x * (n.x > 0.0 ? uAmb[0] : uAmb[1]) + q.y * (n.y > 0.0 ? uAmb[2] : uAmb[3]) + q.z * (n.z > 0.0 ? uAmb[4] : uAmb[5]); }

vec3 lit(vec3 P, Surf s) {
  vec3 V = normalize(uEye - P); float ao, wr = s.wrap; vec4 sh; maskAt(ao, sh);
  vec3 aoc = mix(vec3(0.42, 0.24, 0.22), vec3(1.0), ao) * mix(0.55, 1.0, ao); // un creux est chaud, jamais gris
  vec3 E = ambOf(s.N) * aoc, back = vec3(0.0), sp = vec3(0.0);
  // le ciel
  float k = skyAt(P, s.N);
  if (k > 0.002 && uSky.g > 0.002) {
    E += uSky * k * mix(sh.g, 1.0, 0.12) * mix(aoc, vec3(1.0), 0.45);
  }
  if (s.thin > 0.0) back += uSky * skyAt(P, -s.N);
  // le soleil
  float nl = dot(s.N, uSun), pane = paneAt(P), sd = pane * sh.r;
  E += uSunC * sd * max((nl + wr) / (1.0 + wr), 0.0) * smoothstep(-0.25, 0.12, dot(s.Ng, uSun) + wr);
  if (s.thin > 0.0) back += uSunC * sd * max(-nl, 0.0);
  // à contre-jour, le poil et le velours s'allument sur leur bord
  float nv = max(dot(s.N, V), 0.0), rim = pow(1.0 - nv, 2.6) * s.fuzz; vec3 halo = uSunC * sd * rim * (0.15 + 0.85 * max(-dot(V, uSun), 0.0)) * smoothstep(-0.55, 0.1, dot(s.Ng, uSun));
  if (s.gloss > 0.12 && uSky.g > 0.002) { // la fenêtre se reflète sur ce qui brille : nette sur l'émail, floue sur le cuir
    vec3 R = reflect(-V, s.N); if (R.z < -0.05) { float t = (WZ - P.z) / R.z, bl = 0.25 + (1.05 - s.gloss) * (0.7 + t * 0.22); vec2 H = P.xy + R.xy * t; sp += uSky * box1(H.x, uWin.x, uWin.y, bl) * box1(H.y, uWin.z, uWin.w, bl) * s.gloss * s.gloss * (0.26 + 0.9 * pow(1.0 - nv, 3.0)) * mix(sh.g, 1.0, 0.15); } }
  if (s.gloss > 0.0 && nl > 0.0) sp += uSunC * sd * pow(max(dot(s.N, normalize(uSun + V)), 0.0), 8.0 + 90.0 * s.gloss) * s.gloss;
  // les lampes
  for (int i = 0; i < uLN; i++) {
    vec3 d = uLP[i].xyz - P; float r2 = dot(d, d), r = sqrt(r2); vec3 l = d / r; float c = -l.y;
    float prof = uLK[i].z + smoothstep(uLK[i].x - 0.13, uLK[i].x + 0.13, c) + smoothstep(uLK[i].y - 0.13, uLK[i].y + 0.13, -c);
    float w2 = wr + min(0.35, 0.3 / r), dl = dot(s.N, l), e = max((dl + w2) / (1.0 + w2), 0.0) * prof / (r2 + 0.5);
    vec3 fill = uLC[i] * 0.055 / (1.0 + r2 * 0.07) * (0.6 + 0.4 * dl); // ce que les murs proches renvoient
    E += fill * aoc;
    if (e > 0.0008) {
      float vis = i == 0 ? sh.b : i == 1 ? sh.a : 1.0;
      E += uLC[i] * e * vis * mix(aoc, vec3(1.0), 0.6);
      halo += uLC[i] * prof * vis * rim * (0.1 + 0.9 * max(-dot(V, l), 0.0)) * smoothstep(-0.5, 0.2, dot(s.Ng, l)) / (r2 + 0.5);
      if (s.gloss > 0.0) sp += uLC[i] * prof * vis * pow(max(dot(s.N, normalize(l + V)), 0.0), 8.0 + 90.0 * s.gloss) * s.gloss / (r2 + 0.5);
    }
    if (s.thin > 0.0) back += uLC[i] * max(-dl, 0.0) * prof / (r2 + 0.5);
  }
  vec3 col = s.alb * E + mix(s.alb, vec3(1.0), 0.22) * (E * rim * 0.75 + halo * 0.9) + s.thinC * back * s.thin + s.emi;
  if (s.gloss > 0.0) { vec3 R = reflect(-V, s.N); float fr = s.gloss * mix(0.05 + 0.5 * pow(1.0 - nv, 4.0), 1.0, s.metal); col = mix(col, col * 0.35, s.metal * s.gloss) + (ambOf(R) * fr * ao + sp * 0.8) * mix(vec3(1.0), s.alb * 1.6, s.metal); }
  return col;
}
`;

// ---------- La peinture : des coups de pinceau, les couleurs de l'image ----------
export const PAINT = `
uniform sampler2D uPaint;
uniform float uExpo;
// Trois faces : la touche suit l'objet, pas l'écran. .r : la valeur du coup ; .gb : son inclinaison ; .a : les grandes nuées.
vec4 brush(vec3 p, vec3 n, float s) {
  vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z;
  vec4 a = texture(uPaint, p.yz * s) * w.x + texture(uPaint, p.xz * s) * w.y + texture(uPaint, p.yx * s) * w.z;
  return a - 0.5;
}
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
// De la lumière aux couleurs de l'écran : franches jusqu'aux trois quarts, puis de plus en plus douces.
vec4 toScreen(vec3 c, float a) {
  c *= uExpo; float m = max(c.r, max(c.g, c.b)); if (m > 0.7) c *= (0.7 + 1.1 * (1.0 - exp((0.7 - m) / 1.1))) / m; // en plein soleil, une couleur reste elle-même au lieu de blanchir
  c = vec3(1.0) - exp(-c * (1.0 + 0.32 * c));
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  return vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)) + (g - 0.5) / 255.0, a);
}
`;

// ---------- Les motifs, dessinés dans la matière (geo.js, PATS) ----------
// q : la place dans le motif, en unités de la pièce ; c2 : la seconde couleur. Rend la couleur (alb) et la pente du relief
// le long de u et de v (h). De loin, chaque motif se fond dans sa couleur moyenne au lieu de scintiller.
export const MOTIF = `
uniform sampler2D uPic; uniform vec3 uDuv[2]; uniform int uDuvK; // l’image peinte de l’objet ; la couette : sa couleur, celle de son dessin, lequel
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void motif(int k, vec2 q, vec3 c2, inout vec3 alb, inout vec2 h) {
  vec2 fw = fwidth(q) + 1e-5; h = vec2(0.0);
  if (k == 1) { // le bois : des coups de pinceau dans le fil, quelques cernes
    vec4 g = texture(uPaint, vec2(q.x * 0.10, q.y * 0.85)) - 0.5, f = texture(uPaint, vec2(q.x * 0.30, q.y * 2.5)) - 0.5;
    float r = sin(q.y * 21.0 + 5.0 * g.a + 1.6 * sin(q.x * 0.9 + q.y * 2.0)); alb *= 1.0 + 0.34 * g.r + 0.20 * f.r - 0.13 * smoothstep(0.35, 1.0, r) * (1.0 - smoothstep(0.06, 0.16, fw.y)); h.y = f.g * 0.22;
  } else if (k == 2) { // la corde de sisal : des tours serrés, chacun fait de brins
    float t = q.y / 0.064 + 0.14 * sin(q.x * 2.1), f = fract(t), a = 1.0 - smoothstep(0.30, 0.85, fw.y / 0.064), s = sqrt(max(4.0 * f * (1.0 - f), 0.0)), id = hash(vec2(floor(t), 3.0));
    float b = sin(q.x * 62.0 + f * 5.0 + id * 9.0) * (1.0 - smoothstep(0.02, 0.05, fw.x)); alb *= mix(0.86, (0.42 + 0.66 * s) * (0.94 + 0.10 * id) + 0.07 * b * s, a); h.y = (f - 0.5) * -1.9 * a;
  } else if (k == 3) { // le vichy
    vec2 c = abs(fract(q / 0.19) - 0.5) * 2.0, w = fw / 0.095, s = smoothstep(0.5 - w, 0.5 + w, c); alb = mix(alb, c2, (s.x + s.y) * 0.45);
  } else if (k == 4) { // la couette : unie, à fleurs, à carreaux ou étoilée
    alb *= uDuv[0]; float w = max(fw.x, fw.y);
    if (uDuvK == 1) { vec2 p = q / 0.38; p.x += 0.5 * mod(floor(p.y), 2.0); vec2 i = floor(p), f = fract(p) - 0.5 + 0.10 * (vec2(hash(i), hash(i + 7.0)) - 0.5); float a = atan(f.y, f.x) + 6.28 * hash(i + 3.0), r = length(f), e = 0.205 * (0.70 + 0.30 * cos(5.0 * a)), z = w / 0.38 + 0.012;
      alb = mix(alb, uDuv[1], smoothstep(e + z, e - z, r) * 0.88); alb = mix(alb, vec3(0.80, 0.46, 0.09), smoothstep(0.062 + z, 0.062 - z, r) * 0.9); }
    else if (uDuvK == 2) { vec2 f = abs(fract(q / 0.46) - 0.5), z = fw / 0.46 + 0.008, s = 1.0 - smoothstep(vec2(0.13) - z, vec2(0.13) + z, f), t = 1.0 - smoothstep(vec2(0.018), vec2(0.018) + z, abs(f - 0.33)); alb = mix(alb, uDuv[1], 0.40 * s.x); alb = mix(alb, uDuv[1], 0.40 * s.y); alb = mix(alb, uDuv[1], 0.55 * max(t.x, t.y)); }
    else if (uDuvK == 3) { vec2 p = q / 0.40; p.x += 0.5 * mod(floor(p.y), 2.0); vec2 i = floor(p), f = fract(p) - 0.5 + 0.18 * (vec2(hash(i), hash(i + 7.0)) - 0.5); float k2 = hash(i + 5.0), R = mix(0.30, 0.52, k2), s = sqrt(abs(f.x)) + sqrt(abs(f.y)), z = 0.05 + w / 0.40; alb = mix(alb, uDuv[1], smoothstep(R + z, R - z, s) * 0.95); alb = mix(alb, uDuv[1], smoothstep(0.022 + w / 0.40, 0.012, length(f - vec2(0.31, 0.27))) * 0.7); }
  } else if (k == 5) { // l'osier : des brins qui passent dessus, dessous
    vec2 g = q * vec2(6.4, 15.0); float r = floor(g.y), x = (g.x + 0.5 * mod(r, 2.0)) * 6.2831853, f = fract(g.y) - 0.5, s = sqrt(max(1.0 - 3.6 * f * f, 0.0)), o = cos(x), a = 1.0 - smoothstep(0.35, 0.9, fw.y * 15.0);
    alb *= mix(0.74, (0.30 + 0.74 * s) * (0.84 + 0.20 * o) * (0.90 + 0.2 * hash(vec2(r, 1.0))), a); h = vec2(0.45 * sin(x), -2.0 * f) * a * vec2(-1.0, 1.0);
  } else if (k == 6) { // la paille tressée
    float f = fract(q.y / 0.05), a = 1.0 - smoothstep(0.3, 0.8, fw.y / 0.05), n = fract(q.x / 0.62), b = fract(q.x * 9.0 + 0.5 * floor(q.y / 0.05)); alb *= mix(0.92, 0.78 + 0.30 * sqrt(max(4.0 * f * (1.0 - f), 0.0)) - 0.07 * step(0.86, b), a) * (1.0 - 0.16 * smoothstep(0.03, 0.0, abs(n - 0.5))); h.y = (0.5 - f) * 0.7 * a;
  } else if (k == 7) { float f = abs(fract(q.x) - 0.5) * 2.0, z = fw.x * 2.0; alb = mix(alb, c2, smoothstep(0.5 - z, 0.5 + z, f)); }
  else if (k == 8) { vec4 t = texture(uPic, q); alb = alb * (1.0 - t.a) + pow(t.rgb / max(t.a, 0.002), vec3(2.2)) * t.a; }
  else if (k == 9) { float a = 1.0 - smoothstep(0.4, 1.0, fw.y / 0.016); alb *= 0.92 + a * (0.10 * sin(q.y / 0.016 * 6.2831853) + 0.08 * (hash(vec2(floor(q.y / 0.016), 2.0)) - 0.5)); }
}
`;
// Incliner la face selon le relief, sans tangentes rangées d'avance.
export const TILT = `
vec3 tilt(vec3 n, vec3 p, vec2 q, vec2 h) { if (abs(h.x) + abs(h.y) < 1e-4) return n; vec3 dx = dFdx(p), dy = dFdy(p); vec2 ux = dFdx(q), uy = dFdy(q); vec3 a = cross(dy, n), b = cross(n, dx), T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y; return normalize(n - (T * h.x + B * h.y) * inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-14))); }
`;

// ---------- Les passes communes : l'ombre d'une lampe, celle du soleil, la profondeur, le trait ----------
// deform : deux fonctions GLSL. void deform(inout vec3 p, inout vec3 n), la même pour toutes les passes, sinon l'ombre
// et le trait ne suivraient pas le chat ou le coussin ; float lineK(), l'épaisseur du trait à cet endroit (0 : aucun).
// back : de combien le trait recule à cet endroit (en GLSL) : là où il frôle la surface, il en resterait des tirets.
export const HALO = 10; // combien de copies de la silhouette font le tour d'un objet choisi
// À sa table, une étoffe qui pend à son cou s'arrête en la touchant. uRest : l'os de l'étoffe, le dessus de la table, où elle commence devant lui.
export const REST = 'if (abs(aI.x * 255.0 - uRest.x) < 0.5 && p.z > uRest.z) p.y = max(p.y, uRest.y);';
export const passes = (deform, back = '0.0') => ({
  // autour d'une source (lampe : axe vers le bas ; fenêtre : axe vers la pièce)
  round: {
    v: `${COMMON}${deform}
uniform vec3 uL; uniform mat3 uLB; uniform vec2 uLR; varying float vY; // uLR : la portée, le champ
void main() { vec3 p = position, n = normal; deform(p, n); vec3 d = ((modelMatrix * vec4(p, 1.0)).xyz - uL) * uLB; float l = length(d); vec3 w = d / l; vY = w.y;
  gl_Position = vec4(w.xz / (1.0 + max(w.y, -0.9)) / uLR.y, l / uLR.x * 2.0 - 1.0, 1.0); }`,
    f: `precision highp float; varying float vY; void main() { if (vY < -0.7) discard; gl_FragColor = vec4(1.0); }`,
  },
  flat: {
    v: `${COMMON}${deform}
void main() { vec3 p = position, n = normal; deform(p, n); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    f: `precision highp float; void main() { gl_FragColor = vec4(1.0); }`,
  },
  depth: {
    v: `${COMMON}${deform}
varying vec3 vNv; void main() { vec3 p = position, n = normal; deform(p, n); vNv = normalMatrix * n; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    f: `precision highp float; varying vec3 vNv; void main() { gl_FragColor = vec4(normalize(vNv) * 0.5 + 0.5, 1.0); }`,
  },
  // le trait au pinceau : la forme, un peu gonflée, vue par derrière
  line: {
    v: `${COMMON}${deform}
uniform float uLine, uLift; uniform vec3 uLineF; varying vec3 vPw; varying vec3 vPo; // uLine : l’épaisseur ; elle varie, comme à la main
void main() { vec3 p = position, n = normal; deform(p, n); vec4 w = modelMatrix * vec4(p, 1.0); vPw = w.xyz; vPo = position; vec3 nw = normalize(mat3(modelMatrix) * n);
  w.xyz += normalize(uEye - w.xyz) * (uLift * clamp(-nw.y * 1.5, 0.0, 1.0) * (1.0 - smoothstep(0.03, 0.14, w.y)) - ${back}); // sous un pied posé, le trait passe devant le sol au lieu de s'y enfoncer
  vec4 q = projectionMatrix * viewMatrix * w; vec2 d = (projectionMatrix * vec4(mat3(viewMatrix) * nw, 0.0)).xy; float l = length(d * uRes.xy);
  float lk = lineK(); if (lk <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = lk * (0.8 + 0.35 * sin(position.x * uLineF.x + position.y * uLineF.y + position.z * uLineF.z)); k *= 0.75 + 0.4 * clamp(0.5 - nw.y, 0.0, 1.0);
  if (l > 1e-4) q.xy += d * uRes.xy / l * uLine * uRes.z * k * 2.0 / uRes.xy * q.w; gl_Position = q; }`,
    f: null,
  },
  // le trait clair autour d'un objet choisi : sa silhouette, recopiée tout autour (HALO copies ; stage.js, choose, ne la montre
  // que hors de lui). Vers le bas, la copie avance juste ce qu'il faut pour passer devant ce sur quoi il est posé.
  halo: {
    v: `${COMMON}${deform}
uniform vec3 uLineF;
void main() { vec3 p = position, n = normal; deform(p, n); vec4 w = modelMatrix * vec4(p, 1.0); float a = 6.2831853 * (float(gl_InstanceID) + 0.5) / ${HALO.toFixed(1)}, r = uRes.z * (2.05 + 0.4 * sin(dot(position, uLineF))); vec2 s = vec2(cos(a), sin(a));
  vec3 e = uEye - w.xyz; float d = length(e); w.xyz += e / d * (0.01 + max(-s.y, 0.0) * 1.2 * r * d * d / (0.5 * projectionMatrix[1][1] * uRes.y * max(e.y, 1.0)));
  vec4 q = projectionMatrix * viewMatrix * w; q.xy += s * r * 2.0 / uRes.xy * q.w; gl_Position = q; }`,
    f: 'precision highp float; void main() { gl_FragColor = vec4(0.98, 0.94, 0.85, 1.0); }',
  },
});
