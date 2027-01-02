// La liste des images que l'app garde pour s'ouvrir sans internet (public/pieces/liste.json, lue par public/sw.js), et
// l'empreinte de chaque paysage (src/cat/prints.js), qui est dans son adresse (src/cat/lands.web.js) : une image repeinte a une
// autre adresse, et l'ancienne copie ne sert plus nulle part. Refaites par vignettes.mjs et art/plans.mjs ; seules, si une image
// a changé autrement : node scripts/liste.mjs
// Les images et les polices du design « Univers » (public/univers) suivent la même règle : leur liste, et leurs empreintes (src/univers/prints.js).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileOf, SHEET_IDS } from '../src/cat/sheets.js';

const printOf = (f) => createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8), rare = (f) => /-ext-/.test(f); // (les lettres rares ne sont chargées, puis gardées, que si elles servent)
export function writeUnivers() {
  const app = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(app, 'public', 'univers'), files = fs.readdirSync(dir).filter((f) => /\.(webp|woff2)$/.test(f)).sort(), print = Object.fromEntries(files.map((f) => [f, printOf(path.join(dir, f))]));
  fs.writeFileSync(path.join(dir, 'liste.json'), JSON.stringify(files.filter((f) => !rare(f)).map((f) => f + '?v=' + print[f])));
  fs.writeFileSync(path.join(app, 'src', 'univers', 'prints.js'), '// L’empreinte de chaque image et de chaque police (public/univers) : fichier écrit par scripts/liste.mjs, ne pas modifier à la main.\nexport const PRINTS = {\n' + files.map((f) => `  '${f}': '${print[f]}',\n`).join('') + '};\n');
}
export function writeList() {
  const app = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(app, 'public', 'pieces'), lands = fs.readdirSync(dir).filter((f) => /^(land|plan)-.+\.webp$/.test(f)).sort();
  const print = Object.fromEntries(lands.map((f) => [f, printOf(path.join(dir, f))]));
  fs.writeFileSync(path.join(dir, 'liste.json'), JSON.stringify([...SHEET_IDS.map(fileOf), ...lands.map((f) => f + '?v=' + print[f])]));
  fs.writeFileSync(path.join(app, 'src', 'cat', 'prints.js'), '// L’empreinte de chaque paysage (public/pieces) : fichier écrit par scripts/liste.mjs, ne pas modifier à la main.\nexport const PRINTS = {\n' + lands.map((f) => `  '${f.replace('.webp', '')}': '${print[f]}',\n`).join('') + '};\n');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeList(); writeUnivers(); }
