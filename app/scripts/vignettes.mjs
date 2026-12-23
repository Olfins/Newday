// Refait les vignettes de la boutique et de l'inventaire (public/pieces/*.webp) à partir des meubles en volume, et sort les
// paysages peints de pics.js : à lancer quand un article ou un paysage est ajouté, ou qu'une forme change. Il faut un navigateur avec carte graphique et deux outils, qui ne
// servent qu'ici (et ne sont donc pas dans package.json) :
//   npm i --no-save esbuild playwright-core
//   node scripts/vignettes.mjs [un ou plusieurs articles, par exemple sofa:velours ; sinon tous]
// TOOLS (variable d'environnement) : le dossier node_modules où trouver ces deux outils, s'ils sont ailleurs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), app = path.join(here, '..'), out = path.join(app, 'public', 'pieces');
const need = createRequire(process.env.TOOLS ? path.join(process.env.TOOLS, 'x.js') : import.meta.url), { build } = need('esbuild'), { chromium } = need('playwright-core');
const { SHEET_IDS, fileOf } = await import('../src/cat/sheets.js');

const js = (await build({ entryPoints: [path.join(here, 'vignettes.page.js')], bundle: true, write: false, format: 'iife', target: 'es2020', nodePaths: [path.join(app, 'node_modules')], define: { 'process.env.EXPO_BASE_URL': '""' }, logLevel: 'error' })).outputFiles[0].text;
const ids = process.argv.slice(2).length ? process.argv.slice(2) : SHEET_IDS, b = await chromium.launch({ channel: process.env.BROWSER || 'msedge', args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
fs.mkdirSync(out, { recursive: true });
// deux pages de front : la carte graphique suffit, et la moitié du temps
let sum = 0; const list = [...ids];
await Promise.all([0, 1].map(async () => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('[erreur]', String(e.stack || e).slice(0, 600)));
  await p.setContent('<!doctype html><meta charset="utf-8"><body></body>'); await p.addScriptTag({ content: js }); await p.waitForFunction(() => window.ready);
  for (let id = list.shift(); id; id = list.shift()) { const u = await p.evaluate((x) => window.sheet(x), id), buf = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(out, fileOf(id)), buf); sum += buf.length; }
}));
await b.close();
const { LAND } = await import('../src/cat/pics.js'), lands = Object.keys(LAND).map((k) => { const f = 'land-' + k + '.webp'; fs.writeFileSync(path.join(out, f), Buffer.from(LAND[k].split(',')[1], 'base64')); return f; });
// la liste, pour que l'app les garde toutes sans internet (public/sw.js) ; les paysages en plans : art/plans.mjs
fs.writeFileSync(path.join(out, 'liste.json'), JSON.stringify([...SHEET_IDS.map(fileOf), ...lands, ...Object.keys((await import('../src/cat/plans.js')).PLANS).map((k) => 'plan-' + k + '.webp')]));
console.log(ids.length + ' feuilles, ' + Math.round(sum / 1024) + ' Ko');
