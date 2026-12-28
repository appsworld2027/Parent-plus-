#!/usr/bin/env node
// Guards the content library (docs/product/coach-v6/06-CONTENT-LIBRARY.md). Usage: node scripts/check-library.mjs [--root <dir>]
// Every theme has every slot in every tone; lengths fit the screen; only known placeholders; no promises or phone numbers;
// the Admin page's list of lines matches the shipped wording; no V6 screen holds words of its own (V6-R-41); every picture file exists and carries its own fingerprint in the name.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { LANE_FILES, LIMITS, buildSeed } from './build-copy-seed.mjs';
import { oldCopies } from './first-words.mjs';

const args = process.argv.slice(2);
const root = resolve(args.includes('--root') ? args[args.indexOf('--root') + 1] : '.');
const dir = join(root, 'src/library/data');
const problems = []; const bad = (m) => problems.push(m);
const json = (p) => JSON.parse(readFileSync(join(dir, p), 'utf8'));
const TONES = ['playful', 'friendly', 'professional'];
const { tone: TONE_MAX, ...MAX } = LIMITS;
const PROMISE = /\b(guarantee|best|no\.? ?1|number one|100 ?%|certified|award|proven|fastest|cure|expert)\b|₹|\d{6,}|https?:|@/i;

const look = json('look.json'); const tones = json('copy/tones.en.json'); const app = json('copy/app.en.json');
const laneCopy = Object.fromEntries(LANE_FILES.map((l) => [l, json(`copy/lanes/${l}.en.json`)]));
let lines = 0;
function check(where, text, max, vars) {
  lines++;
  if (!text || text !== text.trim()) bad(`${where}: empty or has stray spaces`);
  const shown = text.replace(/\{subject\}/g, 'Gymnastics').replace(/\{\w+\}/g, 'Ananya');
  if (max && shown.length > max) bad(`${where}: ${shown.length} characters, at most ${max}: "${text}"`);
  if (PROMISE.test(text)) bad(`${where}: makes a promise or carries contact details: "${text}"`);
  for (const m of text.matchAll(/\{(\w+)\}/g)) if (!vars.includes(m[1])) bad(`${where}: unknown placeholder {${m[1]}}`);
}
const files = readdirSync(join(dir, 'copy/themes')).sort(); const themed = new Set(); const heads = new Map();
for (const f of files) for (const [theme, byTone] of Object.entries(json(`copy/themes/${f}`))) {
  themed.add(theme);
  if (Object.keys(byTone).sort().join() !== [...TONES].sort().join()) bad(`${theme}: must have exactly the three tones`);
  for (const tone of TONES) for (const slot of Object.keys(MAX)) {
    const opts = byTone[tone]?.[slot] ?? [];
    if (opts.length < 2) bad(`${theme} ${tone} ${slot}: founders need at least two options`);
    if (new Set(opts).size !== opts.length) bad(`${theme} ${tone} ${slot}: the same option twice`);
    opts.forEach((o, i) => { check(`${theme} ${tone} ${slot} option ${i + 1}`, o, MAX[slot], ['subject', 'name']);
      if (slot === 'page.headline') { if (heads.has(o)) bad(`headline used twice: "${o}" (${heads.get(o)}, ${theme})`); heads.set(o, theme); } });
  }
}
for (const t of look.themes) if (!themed.has(t.id)) bad(`theme ${t.id} has no words`);
for (const t of themed) if (t !== 'any' && !look.themes.some((x) => x.id === t)) bad(`words for unknown theme ${t}`);
if (!themed.has('any')) bad('the "any" set is missing');
for (const [slot, byTone] of Object.entries(tones)) for (const tone of TONES) {
  const opts = byTone[tone] ?? []; if (!opts.length) bad(`${slot} ${tone}: no option`);
  opts.forEach((o, i) => check(`${slot} ${tone} option ${i + 1}`, o, TONE_MAX, ['name', 'weeks', 'count', 'subject']));
}
const owner = new Map(Object.keys(app).map((k) => [k, 'app']));
for (const [l, set] of Object.entries(laneCopy)) for (const [k, v] of Object.entries(set)) { if (owner.has(k)) bad(`app copy ${k}: in both ${owner.get(k)} and ${l}`); owner.set(k, l); app[k] = v; }
// One exception: the Google button really is simulated and says so with V6's own tag (founder, 24 Dec 2026, docs/engineering/AUTH_GOOGLE.md).
for (const [k, v] of Object.entries(app)) { lines++; if (!v || typeof v !== 'string') bad(`app copy ${k}: empty`); if (k !== 'auth.simulated' && /SIMULATED|SAMPLE|demo/.test(v)) bad(`app copy ${k}: prototype-only words`); }
const seedFile = join(root, 'public/admin/copy-seed.json');
if (!existsSync(seedFile) || readFileSync(seedFile, 'utf8') !== buildSeed(dir, readFileSync(seedFile, 'utf8'))) bad('public/admin/copy-seed.json is out of date: run node scripts/build-copy-seed.mjs');
if (existsSync(join(root, 'App.tsx'))) for (const f of oldCopies(root)) bad(`${f} is not what the first screens show now: run node scripts/first-words.mjs`);

// V6-R-41: a V6 screen (any .tsx that uses the V6 parts, and the parts themselves) takes every word a person sees or hears from the library.
const V6_KIT = 'src/ui/v6/kit.tsx', BRAND = new Set(['Coach Plus', 'coach', 'plus.']); // the logo is a drawing
const WORDY = /^(title|label|name|placeholder|hint|message|text|alt|accessibilityLabel|accessibilityHint|accessibilityValue|aria-label|aria-description|aria-valuetext)$/;
const srcFiles = readdirSync(join(root, 'src'), { recursive: true }).map((f) => `src/${String(f).replaceAll('\\', '/')}`).filter((f) => f.endsWith('.tsx'));
let screens = 0;
for (const file of srcFiles) {
  const code = readFileSync(join(root, file), 'utf8'); if (file !== V6_KIT && !/from '[^']*\/v6\/kit'/.test(code)) continue;
  screens++; const tree = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const say = (node, words) => { const w = words.replace(/\s+/g, ' ').trim(); if (/\p{L}{2}/u.test(w) && !BRAND.has(w)) bad(`${file}:${tree.getLineAndCharacterOfPosition(node.getStart()).line + 1}: "${w}" is written in the screen; put it in src/library/data/copy`); };
  // The words an expression can turn into: both sides of a choice, but not what is compared or passed to a function.
  const values = (e) => {
    if (!e) return;
    if (ts.isStringLiteralLike(e)) say(e, e.text);
    else if (ts.isTemplateExpression(e)) { say(e, [e.head, ...e.templateSpans.map((s) => s.literal)].map((x) => x.text).join(' ')); e.templateSpans.forEach((s) => values(s.expression)); }
    else if (ts.isConditionalExpression(e)) { values(e.whenTrue); values(e.whenFalse); }
    else if (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isNonNullExpression(e)) values(e.expression);
    else if (ts.isBinaryExpression(e)) { const k = e.operatorToken.kind; if (k === ts.SyntaxKind.AmpersandAmpersandToken) values(e.right); else if ([ts.SyntaxKind.PlusToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(k)) { values(e.left); values(e.right); } }
    else if (ts.isArrayLiteralExpression(e)) e.elements.forEach(values);
    else if (ts.isObjectLiteralExpression(e)) e.properties.forEach((p) => { if (ts.isPropertyAssignment(p)) values(p.initializer); });
  };
  const visit = (n) => {
    if (ts.isJsxText(n)) say(n, n.text);
    else if (ts.isJsxExpression(n) && !ts.isJsxAttribute(n.parent)) values(n.expression);
    else if (ts.isJsxAttribute(n) && WORDY.test(n.name.getText()) && !/^name="[a-z][\w-]*"$/.test(n.getText())) values(n.initializer && ts.isJsxExpression(n.initializer) ? n.initializer.expression : n.initializer);
    // A whole sentence kept in a variable first is caught too: starts with a capital and has a space.
    else if (ts.isStringLiteralLike(n) && ts.isVariableDeclaration(n.parent) && /^\p{Lu}.*\s\S/u.test(n.text)) say(n, n.text);
    ts.forEachChild(n, visit);
  };
  visit(tree);
}

const HEX = /^#[0-9a-f]{6}$/i; const subjects = [...new Set(look.themes.map((t) => t.subject))];
const lum = (h) => { const n = parseInt(h.slice(1), 16); return [16, 8, 0].map((s) => ((n >> s) & 255) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const s of subjects) for (const kind of ['themes', 'palettes']) { const own = look[kind].filter((x) => x.subject === s); if (own.filter((x) => x.default).length !== 1) bad(`${s}: ${kind} need exactly one default`); }
for (const t of look.themes) for (const [k, c] of Object.entries(t.colors)) if (!HEX.test(c)) bad(`${t.id}.${k}: not a colour`);
for (const p of look.palettes) { for (const c of [p.main, p.accent]) if (!HEX.test(c)) bad(`${p.id}: not a colour`);
  if (ratio(p.accent, '#10202b') < 4.5) bad(`${p.id}: text on the accent is hard to read`);
  if (Math.max(ratio(p.main, '#04202e'), ratio(p.main, '#ffffff')) < 4.5) bad(`${p.id}: no readable text colour for the main button (${ratio(p.main, '#04202e').toFixed(2)})`); }

const media = json('media.json'); const used = new Set(); const ids = new Set();
for (const m of [...media, ...(existsSync(join(dir, 'link-pictures.json')) ? json('link-pictures.json') : [])]) { if (ids.has(m.id)) bad(`picture ${m.id}: listed twice`); ids.add(m.id); if (!m.alt) bad(`picture ${m.id}: no description for screen readers`);
  for (const f of m.files) { const full = join(root, 'public', f.path); if (used.has(f.path)) bad(`${f.path}: used for two pictures`); used.add(f.path);
    if (!existsSync(full)) { bad(`${f.path}: file missing`); continue; }
    if (!f.path.includes(createHash('sha256').update(readFileSync(full)).digest('hex').slice(0, 10))) bad(`${f.path}: content changed without a new name`); } }
const waiting = media.filter((m) => m.status === 'needs-original').length;
console.log(`Library: ${lines} lines of copy · ${screens - 1} V6 screens · ${look.themes.length} themes · ${look.palettes.length} palettes · ${media.length} pictures (${waiting} waiting for originals) · ${problems.length} problems`);
for (const p of problems) console.error(`- ${p}`);
process.exit(problems.length ? 1 : 0);
