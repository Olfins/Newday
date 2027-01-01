// Refait les dessins plats de la petite déco (src/cat/plats.js) et des tableaux de tâches à partir des formes en volume (src/cat/r3d/deco.js, boards.js) : c'est ce qu'on
// voit quand l'appareil n'a pas la 3D. À lancer quand une de ces formes change. Mêmes outils que vignettes.mjs.
//   node scripts/plats.mjs [un ou plusieurs articles, par exemple board:liege ; sinon tous]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), app = path.join(here, '..');
const need = createRequire(process.env.TOOLS ? path.join(process.env.TOOLS, 'x.js') : import.meta.url), { build } = need('esbuild'), { chromium } = need('playwright-core');
const { MUR, OBJETS, SOL } = await import('../src/cat/r3d/deco.js'), { BOARDS } = await import('../src/cat/r3d/boards.js'), { PLAT } = await import('../src/cat/plats.js'), only = process.argv.slice(2);
const ids = [...Object.keys(BOARDS).map((k) => 'board:' + k), ...Object.keys(MUR).map((k) => 'mur:' + k), ...Object.keys(OBJETS).map((k) => 'obj:' + k), ...Object.keys(SOL).map((k) => 'sol:' + k)];
const LONG = ['obj:plateau', 'obj:serrelivres', 'sol:arc', 'sol:paravent']; // ceux qui se voient aussi de côté

const js = (await build({ entryPoints: [path.join(here, 'vignettes.page.js')], bundle: true, write: false, format: 'iife', target: 'es2020', nodePaths: [path.join(app, 'node_modules')], define: { 'process.env.EXPO_BASE_URL': '""' }, logLevel: 'error' })).outputFiles[0].text;
const b = await chromium.launch({ channel: process.env.BROWSER || 'msedge', args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('[erreur]', String(e.stack || e).slice(0, 600)));
await p.setContent('<!doctype html><meta charset="utf-8"><body></body>'); await p.addScriptTag({ content: js }); await p.waitForFunction(() => window.ready);
const n = (v) => Math.round(v * 1000) / 1000, out = [];
for (const id of ids) for (const side of LONG.includes(id) ? [false, true] : [false]) { const key = id + (side ? '/cote' : ''); if (only.length && !only.includes(id) && PLAT[key]) { const [src, ...q] = PLAT[key]; out.push(` '${key}': ['${src}', ${q.join(', ')}],`); continue; } const f = await p.evaluate(([i, a, px]) => window.flat(i, a, px), [id, side ? Math.PI / 2 : 0, id.startsWith('obj:') ? 230 : id.startsWith('board:') ? 110 : 150]); out.push(` '${key}': ['${f.src}', ${n(f.w)}, ${n(f.h)}, ${n(f.x)}, ${n(f.y)}],`); }
await b.close();
fs.writeFileSync(path.join(app, 'src', 'cat', 'plats.js'), `// Les dessins plats de la petite déco : fichier écrit par scripts/plats.mjs, ne pas modifier à la main.
// PLAT[article] : [image, largeur, hauteur, x, y] ; x, y : le coin en haut à gauche, depuis son pied (au mur : depuis son milieu), en unités
// de la pièce. « /cote » : le même, tourné d'un quart de tour.
export const PLAT = {
${out.join('\n')}
};
`);
console.log(out.length + ' dessins, ' + Math.round(out.join('').length / 1024) + ' Ko');
