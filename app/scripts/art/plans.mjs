// Découpe les paysages peints en plans, du ciel au premier plan, pour la vue en profondeur (src/cat/depth.js) : écrit
// public/pieces/plan-….webp (toutes les feuilles d'un paysage dans une image) et src/cat/plans.js. À lancer quand une peinture
// est ajoutée ou change, dans app/ : node scripts/art/plans.mjs <dossier des originaux (newday-jardin.png…)> [jardin …]
//
// Deux outils libres trouvent la distance de chaque point et repeignent ce qu'un plan cachait. Ils ne servent qu'ici ; rien
// d'eux n'est dans l'app. À télécharger une fois :
//   npm i --no-save playwright-core onnxruntime-web (Apache 2.0 et MIT) ; TOOLS : leur dossier node_modules, s'il est ailleurs
//   MODELS : un dossier avec depth.onnx (huggingface.co/onnx-community/depth-anything-v2-small, onnx/model.onnx, Apache 2.0)
//   et lama.onnx (huggingface.co/Carve/LaMa-ONNX, lama_fp32.onnx, Apache 2.0)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CLOSE, FAR, REACH } from '../../src/cat/depth.js';
import { lightsOf } from '../../src/cat/views.js';
import { writeList } from '../liste.mjs';

// Où couper (0 : très loin, 1 : tout près), lu sur la distance de chaque peinture ; fix : un objet à garder d'un seul tenant ;
// go, tidy : comment la peinture continue au-delà de ses bords, quand un simple miroir se verrait ; clean : ce qui ne doit pas
// se voir ; then, level, from, wipe : ce qu'on repeint derrière un plan. Le détail de chaque réglage : plans.page.js (cut).
// Pour régler : lancer un paysage, regarder ses plans un par un, puis la fenêtre au milieu, aux deux bouts du mur, en haut et en bas.
const STAR = [79.7, 137.3, 3.6]; // la marque de Gemini, en bas à droite de ses images : effacée partout
// La ville : ses tours (celles du bord, en miroir aussi), et ce qu'il y a derrière elles, des immeubles plus bas.
const TOWERS = [[1.57, 72.5, 16.25, 105], [-16.25, 72.5, -1.57, 105], [17.65, 56, 31.3, 112], [-31.3, 56, -17.65, 112], [51.6, 35.9, 64.75, 112.5], [65.7, 68, 84.25, 104.5], [87.75, 68, 106.3, 104.5], [107.25, 35.9, 120.4, 112.5]], BACK = [[-23, 80.6, 51.5, 134], [51.5, 90, 109, 134]];
const CUT = {
  jardin: { cuts: [0.02, 0.088, 0.262, 0.6], clean: [[0.2, 57, 1.1], [1.5, 57.4, 0.7], [0.3, 59.2, 1.5], [1.5, 59.3, 1.2], [0.4, 63.7, 1.5], [0, 70.6, 1.3]], go: [[1, 0], [1.6, 0.2]], fix: [ // clean : des feuilles de bambou coupées par le bord
    { box: [50, 20, 109, 37.5], max: 0.25, set: 0 }, { box: [-23, 34, 36, 53.6], max: 0.25, set: 0 }, { box: [41, 37, 47, 43], max: 0.25, set: 0 }, // les nuages, la lune du jour
    { box: [13, 62, 43, 81], min: 0.13, max: 0.262, set: 0.2 }, { box: [26.5, 80, 43, 90], min: 0.12, max: 0.262, set: 0.2 }, // le pin
    { box: [84, 38, 109, 57], min: 0.088, set: 0.35 }, { box: [7, 81, 27, 110], min: 0.27, set: 0.4 }], // les feuilles de l'érable ; la lanterne
    then: [{ box: [60, -11, 109, 56], set: 0 }], level: [{ k: 3, box: [56, 38, 109, 57], dir: 'x' }] },
  foret: { cuts: [0.01, 0.062, 0.19, 0.5], from: [{ k: 4, box: [77, 19.5, 95, 41], dx: -21 }], then: [{ k: 4, box: [74, 19, 82, 41], max: 0.19, set: 0.045 }, { k: 4, box: [80.5, -11, 93, 23.2], set: 0 }], level: [{ k: 4, box: [78.5, -11, 93.5, 22.6], dir: 'x' }, { k: 1, box: [70, -11, 109, 40], dir: 'x' }], wipe: [{ k: 4, at: [[86, 22.5, 4.5], [75, 84, 5], [75, 91, 6], [75, 98, 5]] }], fix: [
    { box: [-9, 16, 16.2, 62], min: 0.3, set: 0.6 }, { box: [-9, 62, 21.5, 83], min: 0.33, set: 0.6 }, // le grand sapin de gauche
    { box: [72.8, 18, 81.5, 41], min: 0.012, max: 0.112, set: 0.045 }, { box: [75.5, 18, 79.2, 26], min: 0.012, max: 0.3, set: 0.045 }, // un sapin du fond
    { box: [15.9, 38, 27, 66], min: 0.165, max: 0.5, set: 0.3 }, { box: [21, 66, 27.2, 69.8], min: 0.1, max: 0.5, set: 0.3 }, // l'arbre maigre
    { box: [21.6, 69, 37.5, 120], min: 0.35, max: 0.62, set: 0.42 }, { box: [17, 84, 21.7, 112], min: 0.35, max: 0.62, set: 0.42 }, // le sapin clair
    { box: [56.5, 38, 73.5, 62], min: 0.2, set: 0.6 }, { box: [49.5, 62, 73.5, 75], min: 0.34, set: 0.6 }, { box: [55.5, 75, 73, 83], min: 0.34, set: 0.6 }, { box: [52.6, 83, 73, 89], min: 0.4, set: 0.6 }, // le sapin de droite
    { box: [49, 93.5, 63.4, 104.5], min: 0.36, max: 0.57, set: 0.42 }, { box: [72.5, 16, 109, 57], min: 0.3, set: 0.6 }] }, // les petits sapins ; le grand de droite
  ferme: { cuts: [0.004, 0.04, 0.11, 0.265, 0.52], go: [[1, 0], [1.7, 0]], fix: [
    { box: [48, 28, 67, 47.5], min: 0.02, set: 0.075 }, { box: [69.5, 32, 109, 46], min: 0.025, set: 0.075 }, // le moulin ; les sapins de droite
    { box: [28, 44, 37.5, 50], min: 0.045, set: 0.15 }, { box: [28.5, 45, 37, 62], min: 0.088, set: 0.15 }, { box: [37, 47, 54, 65], min: 0.088, set: 0.15 }, { box: [52, 48, 60, 63], min: 0.088, set: 0.15 }, { box: [23, 53, 29, 61], min: 0.088, set: 0.15 }, // la maison et ses arbres
    { poly: [[50, 60], [109, 60], [109, 79.5], [66, 79.5], [62, 77.8], [57.5, 76], [50, 74.4]], min: 0.16, max: 0.345, set: 0.2 }] }, // les vignes, jusqu'au bord du chemin
  montagne: { cuts: [0.005, 0.064, 0.15, 0.3, 0.52], go: [[1.6, 0.1], [1.8, 0.5]], fix: [
    { poly: [[-23, 17], [24, 17], [30, 27], [33.5, 30], [33.5, 35], [36, 38], [39, 41], [42.5, 44.5], [46, 49], [47.5, 52], [44, 56.5], [-23, 56.5]], min: 0.03, max: 0.15, set: 0.09 }, // la montagne de gauche, jusqu'à la neige
    { box: [26, 19, 44, 34], min: 0.003, max: 0.03, set: 0.03 }, { box: [-23, 22, 12, 40], min: 0.003, max: 0.03, set: 0.03 }, // les sommets lointains
    { box: [51.5, 52, 86, 67], min: 0.105, max: 0.3, set: 0.2 }, { poly: [[64.5, 50], [67, 48], [69.5, 48], [72, 46], [73.2, 46], [75.5, 48.3], [75.5, 53], [64.5, 53]], min: 0.084, max: 0.3, set: 0.2 }, { poly: [[79, 49], [80.5, 46], [82, 46], [83, 48.5], [83.5, 53], [79, 53]], min: 0.115, max: 0.3, set: 0.2 }] },
  mer: { cuts: [0.004, 0.047, 0.17, 0.34, 0.52], clean: [[85.2, 41.6, 2.3]], go: [[1, 0], [1.35, 0]], tidy: [[87.2, 54.4, 58.6], [91, 53, 60.6], [97, 51.2, 63.5], [109, 50.5, 67]], fix: [
    { box: [-23, 41, 24, 77.5], min: 0.3, set: 0.46 }, { box: [7, 77.4, 24, 79.5], min: 0.3, set: 0.46 }, { box: [10.5, 79.4, 24, 82], min: 0.3, set: 0.46 }, { box: [60, 70, 109, 100], min: 0.4, set: 0.6 }, // la falaise ; le buisson de droite
    { box: [57, 24, 109, 52], min: 0.047, set: 0.085 }, { box: [43, 41, 64, 65], min: 0.115, set: 0.125 }] }, // la maison et ses pins ; le voilier
  noel: { cuts: [0.008, 0.042, 0.118, 0.395], clean: [[0.5, 92.5, 3.6]], go: [[1, 0], [1.6, 0.15]], fix: [{ box: [82, 40, 109, 74], min: 0.15, set: 0.3 }, // la grande maison ; l'étoile, sur son sapin
    { poly: [[43.35, 50.6], [43.9, 51.7], [45.1, 51.8], [44.2, 52.7], [44.5, 54], [43.35, 53.4], [42.2, 54], [42.5, 52.7], [41.6, 51.8], [42.8, 51.7]], set: 0.22 }], wipe: [{ k: 3, at: [[43.35, 52.4, 3.4]] }] },
  paris: { cuts: [0.014, 0.065, 0.145, 0.44], go: [[1.6, 0], [1.7, 0]], fix: [{ box: [52, 20, 67, 48], min: 0.004, set: 0.03 }, // la tour Eiffel ; le sapin de droite
    { poly: [[81.8, 69.5], [83.6, 69.5], [85, 76], [87.7, 76], [90, 69.5], [93, 69.5], [97, 83], [80.4, 83], [80.6, 76]], min: 0.165, set: 0.6 }, { box: [74, 82.5, 104, 100], min: 0.365, set: 0.6 }],
    then: [{ box: [80.2, 60, 96, 83.5], set: 0.1 }], level: [{ k: 4, box: [72.5, 85, 109, 97], dir: 'x', soft: 12 }] },
  chine: { cuts: [0.05, 0.14, 0.205, 0.55], go: [[1, 0], [2.6, 0]], wipe: [{ k: 4, at: [[-9, 54, 5.5], [9, 54, 5.5], [14.3, 53.3, 1.1], [0, 62, 11], [0, 72, 12], [0, 82, 12]] }, { k: 3, at: [[44, 98.5, 6.5], [50, 96, 6]] }], then: [{ box: [70, 30, 109, 63.2], set: 0 }, { box: [78, 63.2, 109, 84.4], set: 0.1 }, { k: 4, box: [-23, 43.4, 16.5, 98.3], set: 0.17 }, { k: 3, box: [36, 84.6, 80, 98.3], set: 0.17 }, { k: 2, poly: [[-23, 55.5], [9, 55.5], [14, 58.7], [16, 59.4], [17.7, 59.9], [18.7, 60.25], [20, 61.2], [21.5, 63.5], [22.5, 66], [22.5, 98.3], [-23, 98.3]], set: 0.1 }, ...[[22.5, 78, 57, 98.3], [57, 84.6, 109, 98.3], [72, 82, 109, 84.7]].map((box) => ({ k: 2, box, set: 0.1 }))], level: [{ box: [83, 48, 109, 62.4], dir: 'x' }, { k: 4, box: [22, 116, 109, 134], dir: 'x' }, { k: 3, box: [52, 84.6, 73, 97], dir: 'x' }, { k: 2, box: [78.2, 30, 109, 84.4], dir: 'x' }, { k: 2, box: [22, 81, 82, 90], dir: 'y' }, { k: 1, box: [-23, 38, 109, 100], dir: 'x' }], fix: [
    { box: [-23, 12, 34, 25], max: 0.4, set: 0 }, { box: [39, 27, 65, 39], max: 0.4, set: 0 }, // les nuages
    { box: [64, -11, 109, 23], min: 0.05, set: 0.9 }, { box: [-23, -11, 15, 98], min: 0.3, set: 0.9 }, { box: [-23, 98, 15, 122], min: 0.52, set: 0.9 }, // les bambous
    { box: [-23, 42, 24, 98.3], min: 0.14, max: 0.3, set: 0.17 }, { box: [22.5, 84.3, 57, 98.4], min: 0.14, max: 0.212, set: 0.17 }, { box: [66, 84.2, 80.5, 92], min: 0.09, max: 0.212, set: 0.17 }, { box: [22.5, 40, 55.5, 84.3], min: 0.05, max: 0.21, set: 0.1 }, { box: [79, 60, 109, 91], min: 0.14, max: 0.29, set: 0.18 }, // les pitons
    { poly: [[28.8, 85.4], [29.2, 84.4], [29.8, 83.7], [30.7, 83.35], [31.5, 83.35], [32.1, 83.65], [33, 83.1], [33.7, 82.35], [34.4, 81.9], [35.3, 81.75], [36.1, 81.9], [36.8, 82.4], [37.3, 82.75], [38, 82.65], [38.7, 82.85], [39.2, 83.4], [41, 83.5], [41.8, 83.75], [42.6, 84.3], [42.6, 85.4]], min: 0.05, max: 0.3, set: 0.18 }, { box: [53, 66, 72, 97], min: 0.21, set: 0.4 }] }, // le buisson ; la pagode
  ville: { cuts: [0.05, 0.2, 0.38, 0.495], clean: [[0.9, 84.8, 1.6], [85.8, 95.5, 1.8]], fix: [ // (deux fenêtres coupées par les bords)
    { box: [-23, 12, 34, 26], max: 0.36, set: 0 }, { box: [40, 27, 63, 36], max: 0.36, set: 0 }, { box: [40, 35.9, 57.2, 39], max: 0.36, set: 0 }, { box: [59.2, 35.9, 63, 39], max: 0.36, set: 0 }, // les nuages
    { box: [-23, 40, 109, 112], min: 0.05, max: 0.345, set: 0.15 }, ...TOWERS.map((box) => ({ box, min: 0.1, max: 0.345, set: 0.3 })), // les immeubles du fond, puis les tours
    { box: [32, 86, 44, 102], min: 0.36, set: 0.45 }, { box: [71.9, 98.8, 74.7, 104.5], min: 0.05, max: 0.4, set: 0.45 }, { box: [97.3, 98.8, 100.1, 104.5], min: 0.05, max: 0.4, set: 0.45 }, // la citerne, la cheminée
    { box: [-23, 98, 109, 129], min: 0.44, max: 0.495, set: 0.44 }, { box: [-23, 98, 109, 129], min: 0.495, max: 0.55, set: 0.55 }], // les immeubles de brique ; les buissons
    then: [{ box: [-23, 98, 109, 134], k: 4, set: 0.44 }, ...BACK.map((box) => ({ box, k: 3, set: 0.15 })), ...TOWERS.map(([x0, , x1]) => ({ box: [x0, 90, x1, 134], k: 3, set: 0.3 })), { box: [-23, -11, 109, 90], k: 2, set: 0 }, ...BACK.map((box) => ({ box, k: 2, set: 0.15 }))],
    wipe: [{ k: 2, at: [[50.6, 79.2, 1.9]] }], level: [{ k: 1, box: [-23, 40, 109, 134], dir: 'x' }, ...[[-23, 44, 109, 80.6], [51.5, 80.6, 109, 90], ...BACK].map((box) => ({ k: 2, box, dir: 'x' })),
      ...[[-15, 102, 15, 134], [10, 108, 28.5, 134], [26.3, 99, 32, 134], [43, 99, 50, 134], [46.3, 109, 68.5, 134], [64, 101, 109, 134], [70.7, 96.5, 75.9, 134]].map((box) => ({ k: 3, box, dir: 'y' }))] },
  neige: { cuts: [0.012, 0.115, 0.215, 0.5], clean: [[73.3, 76.2, 3.7], [67, 81, 2.1], [67.2, 84.6, 1.5]], go: [[1, 0], [1.4, 0.1]], fix: [
    { box: [-23, 0, 27, 32], min: 0.1, set: 0.9 }, { box: [63, -11, 109, 16], min: 0.1, set: 0.9 }, // les branches
    { box: [-23, 13, 34, 26], max: 0.1, set: 0 }, { box: [60, 15, 109, 25], max: 0.1, set: 0 }, { box: [39, 27, 65, 39], max: 0.1, set: 0 }, { box: [-12, 41, 12, 50], max: 0.02, set: 0 }, // les nuages
    { box: [-23, 33, 57, 86.5], min: 0.012, max: 0.118, set: 0.07 }, { box: [57, 76, 109, 91], min: 0.08, max: 0.3, set: 0.15 }, { box: [15.5, 88, 25, 95.2], min: 0.16, max: 0.3, set: 0.18 }, { box: [-25, 86, -9, 95.2], min: 0.16, max: 0.3, set: 0.18 }, { box: [32, 91, 39, 96], min: 0.16, max: 0.3, set: 0.18 }, // la montagne et la rangée de sapins
    { box: [38.5, 88, 75.5, 117.5], min: 0.25, max: 0.52, set: 0.35 }, { box: [-3, 87, 3, 92], min: 0.2, set: 0.6 }, { box: [78, 88, 109, 108], min: 0.29, set: 0.6 }] }, // le chalet ; les sapins de devant
};
const here = path.dirname(fileURLToPath(import.meta.url)), app = path.join(here, '../..'), [src, ...only] = process.argv.slice(2), ids = only.length ? only : Object.keys(CUT), models = process.env.MODELS || path.join(src, 'modeles');
const need = createRequire(process.env.TOOLS ? path.join(process.env.TOOLS, 'x.js') : import.meta.url), { chromium } = need('playwright-core'), ort = path.join(path.dirname(need.resolve('onnxruntime-web')));
const TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png' }, ROOT = { ort, modeles: models, art: here, src }, HEAD = { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp', 'cross-origin-resource-policy': 'same-origin' };
const server = http.createServer((q, r) => { const [, dir, f] = q.url.split('/'), file = ROOT[dir] && path.join(ROOT[dir], path.basename(f || '')); if (!file || !fs.existsSync(file)) { r.writeHead(dir ? 404 : 200, { ...HEAD, 'content-type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8">'); } r.writeHead(200, { ...HEAD, 'content-type': TYPE[path.extname(file)] || 'application/octet-stream' }); return fs.createReadStream(file).pipe(r); });
await new Promise((ok) => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/`;
const b = await chromium.launch({ channel: process.env.BROWSER || 'msedge', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('[erreur]', String(e).slice(0, 400)));
await p.goto(url); await p.evaluate(async () => { window.P = await import('/art/plans.page.js'); await window.P.open(); });
const out = path.join(app, 'src/cat/plans.js'), PLANS = fs.existsSync(out) ? { ...(await import(pathToFileURL(out).href)).PLANS } : {}, pieces = path.join(app, 'public/pieces'), r2 = (n) => Math.round(n * 1e4) / 1e4;
for (const id of ids) {
  const o = await p.evaluate(([src, c, k]) => window.P.cut(src, c, k), [`/src/newday-${id}.png`, { ...CUT[id], clean: [STAR, ...(CUT[id].clean || [])] }, { far: FAR, close: CLOSE, reach: REACH, scale: 3.2, lights: lightsOf(id) }]), buf = Buffer.from(o.webp, 'base64');
  fs.writeFileSync(path.join(pieces, `plan-${id}.webp`), buf); PLANS[id] = { size: o.size, lit: o.lit, list: o.list.map((q) => q.map(r2)) }; console.log(id.padEnd(9), o.list.length + ' plans,', Math.round(buf.length / 1024) + ' Ko,', o.holes ? 'ATTENTION, ' + o.holes + ' points à nu' : 'aucun trou', o.list.map((q) => r2(q[0])).join(' '));
}
await b.close(); server.close();
fs.writeFileSync(out, '// Les paysages peints, découpés en plans : fichier écrit par scripts/art/plans.mjs, ne pas modifier à la main.\n// size : la taille de l’image (public/pieces/plan-….webp) ; lit : le plan de chaque lumière du soir (views.js) ; list, du ciel au\n// premier plan : [de combien il glisse (depth.js), sa place dans le paysage : x, y, largeur, hauteur, sa place dans l’image].\nexport const PLANS = {\n' + Object.keys(CUT).filter((k) => PLANS[k]).map((k) => `  ${k}: { size: ${JSON.stringify(PLANS[k].size)}, lit: ${JSON.stringify(PLANS[k].lit)}, list: [\n${PLANS[k].list.map((q) => '    ' + JSON.stringify(q)).join(',\n')},\n  ] },\n`).join('') + '};\n');
writeList(); // (la liste pour hors connexion, et l'empreinte de chaque image)
