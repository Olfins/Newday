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

// Où couper (0 : très loin, 1 : tout près), lu sur la distance de chaque peinture ; fix : un objet à garder d'un seul tenant ;
// go, tidy : comment la peinture continue au-delà de ses bords (plans.page.js), quand un simple miroir se verrait.
const CUT = {
  jardin: { cuts: [0.008, 0.062, 0.165, 0.5], fix: [{ box: [-23, 50, 24, 76], min: 0.002, max: 0.05, set: 0.04 }] },
  foret: { cuts: [0.01, 0.06, 0.15, 0.3, 0.62], axis: [3.4, 81.65] },
  ferme: { cuts: [0.004, 0.024, 0.06, 0.22, 0.52], fix: [{ box: [49, 28, 67, 48], min: 0.03, set: 0.045 }, { box: [22, 45, 62, 66], min: 0.055, set: 0.11 }] }, // le moulin, la maison
  montagne: { cuts: [0.006, 0.064, 0.145, 0.3, 0.52], go: [[1, 0], [1.8, 0.5]] }, // la crête de droite
  mer: { cuts: [0.004, 0.028, 0.16, 0.27, 0.52], tidy: [[86.2, 54.2, 60.4], [91, 52.4, 62.6], [96, 50.8, 65], [103, 50, 69.4], [109, 50, 71.4]], fix: [{ box: [43, 41, 63, 64], min: 0.1, set: 0.12 }], wipe: [{ k: 4, at: [4, -4].flatMap((s) => [[s, 42, 4], [2.75 * s, 43.5, 4], [4.5 * s, 46, 4.5], [5.75 * s, 49, 4]]) }] }, // la crique se referme ; le voilier ; les herbes de la falaise
  noel: { cuts: [0.015, 0.06, 0.14, 0.36, 0.62], clean: [[0.5, 92.5, 3.6]], wipe: [{ k: 3, at: [[43.5, 52.5, 7]] }], fix: [{ box: [66, 52, 109, 84], min: 0.2, set: 0.3 }, { box: [-23, 50, 21, 83], min: 0.2, set: 0.3 }] }, // l'étoile du sapin ; les maisons
  paris: { cuts: [0.014, 0.065, 0.145, 0.44], go: [[1.6, 0], [1, 0]], fix: [{ box: [52, 20, 66, 47], min: 0.01, set: 0.03 }] }, // la tour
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
  const o = await p.evaluate(([src, c, k]) => window.P.cut(src, c, k), [`/src/newday-${id}.png`, CUT[id], { far: FAR, close: CLOSE, reach: REACH, scale: 3.2, lights: lightsOf(id) }]), buf = Buffer.from(o.webp, 'base64');
  fs.writeFileSync(path.join(pieces, `plan-${id}.webp`), buf); PLANS[id] = { size: o.size, lit: o.lit, list: o.list.map((q) => q.map(r2)) }; console.log(id.padEnd(9), o.list.length + ' plans,', Math.round(buf.length / 1024) + ' Ko,', o.holes ? 'ATTENTION, ' + o.holes + ' points à nu' : 'aucun trou', o.list.map((q) => r2(q[0])).join(' '));
}
await b.close(); server.close();
fs.writeFileSync(out, '// Les paysages peints, découpés en plans : fichier écrit par scripts/art/plans.mjs, ne pas modifier à la main.\n// size : la taille de l’image (public/pieces/plan-….webp) ; lit : le plan de chaque lumière du soir (views.js) ; list, du ciel au\n// premier plan : [de combien il glisse (depth.js), sa place dans le paysage : x, y, largeur, hauteur, sa place dans l’image].\nexport const PLANS = {\n' + Object.keys(CUT).filter((k) => PLANS[k]).map((k) => `  ${k}: { size: ${JSON.stringify(PLANS[k].size)}, lit: ${JSON.stringify(PLANS[k].lit)}, list: [\n${PLANS[k].list.map((q) => '    ' + JSON.stringify(q)).join(',\n')},\n  ] },\n`).join('') + '};\n');
const list = path.join(pieces, 'liste.json'), all = JSON.parse(fs.readFileSync(list)).filter((f) => !f.startsWith('plan-')); fs.writeFileSync(list, JSON.stringify([...all, ...Object.keys(CUT).filter((k) => PLANS[k]).map((k) => `plan-${k}.webp`)]));
