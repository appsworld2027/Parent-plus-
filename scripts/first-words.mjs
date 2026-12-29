#!/usr/bin/env node
// Which words come with the first download (QA-DEF-1101). All words together weigh some 55 KB compressed; the sign-in shows a tenth of the lines. So the first file holds only the words that the code before the app can show, a visitor's page adds its own,
// Home adds what it can show itself (src/library/home.ts), and all of them arrive with every other screen (src/library/late.ts). The words stay in their lanes' files; this writes copies of the few: src/library/data/copy/first.en.json, home.en.json and guest.en.json.
//   node scripts/first-words.mjs          (scripts/build-copy-seed.mjs runs it too; `npm run check:library` and tests/first-words.test.ts fail when the copies are old)
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

export const LATE = 'src/library/late.ts', HOME_WORDS = 'src/library/home.ts', HOME = ['src/auth/inside.ts', 'src/v6/shell/V6Shell.tsx'], GUEST = ['src/v6/parent/PublicPage.tsx', 'src/coachpage/PublicCoachPage.tsx'];
const COPY = 'src/library/data/copy', ENDS = ['.web.tsx', '.web.ts', '.tsx', '.ts', '/index.ts', '/index.tsx', ''];

export function firstWords(root = '.', guests = GUEST, homes = HOME) {
  const json = f => JSON.parse(readFileSync(join(root, COPY, f), 'utf8')), all = Object.assign({}, json('app.en.json'), ...readdirSync(join(root, COPY, 'lanes')).sort().map(f => json(`lanes/${f}`))), keys = Object.keys(all);
  const there = f => existsSync(join(root, f)) && statSync(join(root, f)).isFile();
  /** The file behind a name, and the one a phone takes in its place. */
  const find = (from, name) => { const at = normalize(join(dirname(from), name)), file = ENDS.map(e => at + e).find(there); return file ? [file, ...['.native.ts', '.native.tsx'].map(e => at + e).filter(there)] : []; };
  const seen = new Map();
  /** What a file asks for at once and later, and the words it names: written out, or put together in a template with a piece of the name in it. */
  const read = file => {
    if (seen.has(file)) return seen.get(file); const it = { now: [], later: [], words: new Set() }; seen.set(file, it); if (!/\.tsx?$/.test(file)) return it;
    const js = ts.transpileModule(readFileSync(join(root, file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    const visit = n => {
      if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) { const from = n.moduleSpecifier?.text; if (from?.startsWith('.')) it.now.push(...find(file, from)); if (from) return; }
      if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteralLike(n.arguments[0]) && n.arguments[0].text.startsWith('.')) it.later.push(...find(file, n.arguments[0].text));
      if (ts.isStringLiteralLike(n) && Object.hasOwn(all, n.text)) it.words.add(n.text);
      if (ts.isTemplateExpression(n)) { const said = [n.head.text, ...n.templateSpans.map(s => s.literal.text)]; if (said.some(s => s.includes('.')) && said.some(s => /[a-z]/.test(s))) { const like = new RegExp(`^${said.map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`); keys.filter(k => like.test(k)).forEach(k => it.words.add(k)); } }
      ts.forEachChild(n, visit);
    };
    visit(ts.createSourceFile('x.js', js, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)); return it;
  };
  const together = start => { const files = new Set([start]); for (const f of files) read(f).now.forEach(x => files.add(x)); return files; };
  /** Everything that can run before the words of the app are there: a part that brings them itself (`words`) is not looked into. */
  const before = (starts, not = [], words = [LATE, HOME_WORDS]) => {
    const parts = new Set(starts), files = new Set();
    for (const p of parts) { const with_ = together(p); if (words.some(w => with_.has(w))) continue; for (const f of with_) { files.add(f); read(f).later.filter(x => !not.includes(x)).forEach(x => parts.add(x)); } }
    return new Set([...files].flatMap(f => [...read(f).words]));
  };
  const first = before(['App.tsx'], guests), guest = before(guests.filter(there)), home = before(homes.filter(there), guests, [LATE]), pick = wanted => Object.fromEntries(keys.filter(wanted).map(k => [k, all[k]]));
  return { first: pick(k => first.has(k)), guest: pick(k => guest.has(k) && !first.has(k)), home: pick(k => home.has(k) && !first.has(k)) };
}
const text = words => `{\n${Object.entries(words).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`;
const files = root => Object.entries(firstWords(root)).map(([name, words]) => [join(root, COPY, `${name}.en.json`), text(words)]);
/** The copies that are not what the code needs now. */
export const oldCopies = root => files(root).filter(([f, now]) => !existsSync(f) || readFileSync(f, 'utf8') !== now).map(([f]) => f);
export const writeFirstWords = root => files(root).forEach(([f, now]) => writeFileSync(f, now));
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { writeFirstWords('.'); const count = name => Object.keys(JSON.parse(readFileSync(join(COPY, `${name}.en.json`), 'utf8'))).length; console.log(`${count('first')} words with the first download, ${count('home')} more with Home, ${count('guest')} more for a visitor`); }
