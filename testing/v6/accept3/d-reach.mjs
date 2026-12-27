// P303, rule 41: which component files outside src/v6 can a V6 screen draw, and which visible sentences do they hold? Follows imports from src/v6 and src/ui/v6; prints sentences in JSX text and in visible attributes.
import ts from 'typescript'; import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'; import { dirname, join, normalize } from 'node:path';
const all = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? all(p) : /\.tsx?$/.test(f) ? [p] : []; });
const find = (from, spec) => { if (!spec.startsWith('.')) return null; const b = normalize(join(dirname(from), spec)); return [b, b + '.tsx', b + '.ts', b + '/index.ts', b + '/index.tsx'].find(x => existsSync(x) && statSync(x).isFile()) ?? null; };
const todo = [...all('src/v6'), ...all('src/ui/v6')], via = new Map(todo.map(f => [f, '']));
while (todo.length) { const f = todo.pop(), s = readFileSync(f, 'utf8'); for (const m of s.matchAll(/^\s*(?:import|export)(?! type)[^'";]*?from\s*'([^']+)'|import\('([^']+)'\)/gm)) { const t = find(f, m[1] ?? m[2]); if (t && !via.has(t)) { via.set(t, f); todo.push(t); } } }
const attrs = new Set(['title', 'label', 'accessibilityLabel', 'placeholder', 'message', 'hint', 'sub', 'text', 'children']);
for (const [f, by] of via) { if (!f.endsWith('.tsx') || f.startsWith('src/v6') || f.startsWith('src/ui/v6')) continue; const s = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX), hits = [];
  const w = n => { if (ts.isJsxText(n) && /\p{L}{2}/u.test(n.text)) hits.push(n.text.replace(/\s+/g, ' ').trim()); if (ts.isJsxAttribute(n) && attrs.has(n.name.getText()) && n.initializer && ts.isStringLiteral(n.initializer) && /\p{L}{2}/u.test(n.initializer.text)) hits.push(`${n.name.getText()}=${n.initializer.text}`); ts.forEachChild(n, w); }; w(s);
  if (hits.length) console.log(`${f} (from ${by}): ${hits.length}: ${hits.slice(0, 4).join(' / ').slice(0, 200)}`); }
