// Layer rules for frontend/src (layout learned from the rise-ai frontend). Run: npm run arch:check
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
const errors = [];
const roots = new Set(['app', 'api', 'auth', 'pages', 'components', 'lib', 'styles']);
// Who may import whom. lib and components/ui may use api only through `import type` (checked below).
const allowed = {
  app: ['app', 'api', 'auth', 'pages', 'components/ui', 'lib', 'styles'],
  api: ['api'],
  auth: ['auth', 'api', 'lib'],
  pages: ['pages', 'api', 'auth', 'components/ui', 'lib'],
  'components/ui': ['components/ui', 'lib'],
  lib: ['lib'],
  styles: [],
  main: ['app', 'auth', 'styles'],
};
const typeOnly = { lib: ['api'], 'components/ui': ['api'] };
// Raw colours live in the Tailwind theme (styles/global.css) and the one palette rough.js needs at runtime.
const hexAllowed = new Set(['components/ui/kinetic/palette.ts']);

const walk = dir => readdirSync(dir).flatMap(name => {
  const path = resolve(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
const layer = parts => parts[0] === 'main.tsx' ? 'main' : parts[0] === 'components' ? 'components/' + parts[1] : parts[0];

for (const file of walk(src)) {
  const rel = relative(src, file).split(sep).join('/');
  const parts = rel.split('/');
  const origin = layer(parts);
  if (!roots.has(parts[0]) && rel !== 'main.tsx' && rel !== 'vite-env.d.ts') errors.push(rel + ': unknown layer');
  if (parts[0] === 'components' && parts[1] !== 'ui') errors.push(rel + ': only components/ui exists');
  if (extname(file) === '.css' && rel !== 'styles/global.css') errors.push(rel + ': styling is Tailwind utilities; the only stylesheet is styles/global.css');
  if (!['.ts', '.tsx'].includes(extname(file)) || file.endsWith('.d.ts')) continue;
  const code = readFileSync(file, 'utf8');
  const test = /\.test\.tsx?$/.test(rel);
  if (origin !== 'api' && !test && /\bfetch\s*\(|\baxios\b/.test(code)) errors.push(rel + ': HTTP must stay in api/');
  if (!test && !hexAllowed.has(rel) && /['"`(\s[:,]#[\da-f]{3}(?:[\da-f]{3})?(?:[\da-f]{2})?\b/i.test(code.replace(/\/\/.*$/gm, ''))) errors.push(rel + ': raw hex colour (use a theme colour)');
  for (const [, kind, spec] of code.matchAll(/\bimport\s+(type\s+)?[^'"]*?from\s*['"]([^'"]+)['"]/g)) {
    if (!spec.startsWith('@/') && !spec.startsWith('.')) continue;
    const target = spec.startsWith('@/') ? resolve(src, spec.slice(2)) : resolve(dirname(file), spec);
    if (!target.startsWith(src + sep)) { errors.push(rel + ': import outside src'); continue; }
    const dest = layer(relative(src, target).split(sep));
    if (test || allowed[origin]?.includes(dest)) continue;
    if (kind && typeOnly[origin]?.includes(dest)) continue;
    errors.push(rel + ': forbidden dependency ' + origin + ' -> ' + dest + (typeOnly[origin]?.includes(dest) ? ' (type imports only)' : ''));
  }
}
if (errors.length) {
  errors.forEach(e => console.error(' - ' + e));
  process.exit(1);
}
console.log('Architecture PASS');
