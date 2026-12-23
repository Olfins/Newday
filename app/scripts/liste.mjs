// La liste des images que l'app garde pour s'ouvrir sans internet (public/pieces/liste.json, lue par public/sw.js), et
// l'empreinte de chaque paysage (src/cat/prints.js), qui est dans son adresse (src/cat/lands.web.js) : une image repeinte a une
// autre adresse, et l'ancienne copie ne sert plus nulle part. Refaites par vignettes.mjs et art/plans.mjs ; seules, si une image
// a changé autrement : node scripts/liste.mjs
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileOf, SHEET_IDS } from '../src/cat/sheets.js';

export function writeList() {
  const app = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(app, 'public', 'pieces'), lands = fs.readdirSync(dir).filter((f) => /^(land|plan)-.+\.webp$/.test(f)).sort();
  const print = Object.fromEntries(lands.map((f) => [f, createHash('sha1').update(fs.readFileSync(path.join(dir, f))).digest('hex').slice(0, 8)]));
  fs.writeFileSync(path.join(dir, 'liste.json'), JSON.stringify([...SHEET_IDS.map(fileOf), ...lands.map((f) => f + '?v=' + print[f])]));
  fs.writeFileSync(path.join(app, 'src', 'cat', 'prints.js'), '// L’empreinte de chaque paysage (public/pieces) : fichier écrit par scripts/liste.mjs, ne pas modifier à la main.\nexport const PRINTS = {\n' + lands.map((f) => `  '${f.replace('.webp', '')}': '${print[f]}',\n`).join('') + '};\n');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeList();
