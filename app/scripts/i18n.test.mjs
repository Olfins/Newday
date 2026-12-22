// Chaque texte de l'interface existe dans toutes les langues de l'app : t('…') et tn(n, '…', '…') des fichiers qui
// traduisent (ceux qui importent t de i18n) ont leur entrée en anglais et en russe (tn : sous la forme plurielle).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import en from '../src/lang/en.js';
import ru from '../src/lang/ru.js';

const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const SAME = new Set(['Newday']); // le nom de l'app ne se traduit pas
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) { if (f !== 'lang') walk(p); } else if (p.endsWith('.js') && f !== 'i18n.js') files.push(p);
  }
})(src);
const lit = String.raw`'((?:[^'\\]|\\.)*)'`;
const keysOf = (s) => [
  ...[...s.matchAll(new RegExp(String.raw`\bt\(\s*` + lit, 'g'))].map((m) => m[1]),
  ...[...s.matchAll(new RegExp(String.raw`\btn\([^,()]+(?:\([^()]*\))?[^,()]*,\s*` + lit + String.raw`\s*,\s*` + lit, 'g'))].map((m) => m[2]),
].map((k) => k.replace(/\\'/g, "'"));

test('tous les textes de l’interface existent en anglais et en russe', () => {
  const miss = [];
  let n = 0;
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    if (!/import\s*\{[^}]*\bt\b[^}]*\}\s*from\s*'(\.\.?\/)+i18n'/.test(s)) continue;
    for (const k of keysOf(s)) {
      n++;
      if (SAME.has(k)) continue;
      for (const [name, d] of [['en', en], ['ru', ru]]) if (!Object.hasOwn(d, k)) miss.push(name + ' : « ' + k + ' » (' + path.basename(f) + ')');
    }
  }
  assert.ok(n > 500, 'les textes sont bien trouvés (' + n + ')');
  assert.deepEqual([...new Set(miss)], []);
});

test('les pluriels russes ont leurs trois formes', () => {
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(new RegExp(String.raw`\btn\([^,()]+(?:\([^()]*\))?[^,()]*,\s*` + lit + String.raw`\s*,\s*` + lit, 'g'))) {
      const k = m[2].replace(/\\'/g, "'"), v = ru[k];
      if (Array.isArray(v)) assert.equal(v.length, 3, k);
    }
  }
});
