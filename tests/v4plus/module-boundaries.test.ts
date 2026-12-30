// Architecture guard (MODULE-CONTRACTS.md section 4 import rules 1-3 and 6; BUILD-PLAN W2.13): V4+ modules talk only through
// their public index.ts / types.ts; engines stay pure (no Supabase, React or clock); the curriculum base imports no V4+
// module; V4 files reach V4+ modules only through index.ts / types.ts; V4+ components never import the Supabase client.
// Every src/ folder must be listed as V4 or V4+, so a new module cannot skip these rules. Rules 4 and 5 stay review items.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

// V4+ capability modules (MODULE-CONTRACTS.md section 2). `possibilities` (lane L6) and `faq` (W3) may not exist yet.
const V4PLUS = ['library', 'curriculum', 'persona', 'insights', 'teaching', 'possibilities', 'faq', 'identity', 'experience', 'space', 'analytics',
  // W4 (lane L3, P129): moved from V4 so the new engines (homePractice.ts, weeklySuggestions.ts) get the purity and index
  // rules. No src file imports src/learning; the V4 builder feedbackContext.ts already meets the engine rules.
  'learning',
  // W5 (lane L4, P128): product analytics (16.11).
  'analytics', 'creative'];
V4PLUS.push('sharing'); // lane L10 (W3.7): module 23 Sharing Engine; UI entry src/sharing/ui.ts registered below
// V4 folders (working V4 code; not reshuffled, ARCHITECTURE section 11). Adding a src/ folder means adding it to one list.
const V4 = [
  'account', 'auth', 'checkins', 'class-media', 'classes', 'classshare', 'coachpage', 'contracts', 'fees', 'followups',
  'holidays', 'menu', 'messages', 'observations', 'onboarding', 'outbound', 'parent', 'photos', 'privacy',
  'provider', 'quickstart', 'reports', 'roster', 'safety', 'settings', 'shared', 'spaces', 'staff', 'start', 'earlier', 'support', 'teachingpath', 'today',
  'trials', 'ui', 'v6', 'visitors', 'voice', 'workshops', // v6: the Coach Plus V6 screens and their shell (src/v6/shell/README.md)
];

const SRC = resolve('src');
const files = (dir: string): string[] => existsSync(dir) ? readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; }) : [];
// Static `import … from`, `export … from`, side-effect `import '…'` and dynamic `import(…)`, single or double quotes.
function importSpecs(text: string): string[] {
  return [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\1/g)].map(m => m[2]);
}
// Where a relative import lands: { module, rest } with rest '' for the folder itself, or null for packages / outside src.
function target(fromFile: string, spec: string): { module: string; rest: string } | null {
  if (!spec.startsWith('.')) return null;
  const rel = relative(SRC, resolve(dirname(fromFile), spec)).split(/[\\/]/).join(posix.sep);
  if (rel.startsWith('..')) return null;
  const [module, ...rest] = rel.split('/');
  return { module, rest: rest.join('/').replace(/\.tsx?$/, '') };
}
// UI public entries (React, for screens such as src/today/TodayTop.tsx); index.ts stays React-free (P125, 14 Dec, lane L1).
// Entries are exact files (no extension); importing the folder `../identity/avatars` resolves to its index.
const UI_ENTRIES: Record<string, string[]> = { experience: ['ui'], identity: ['avatars/index'], space: ['PersonaSettings', 'mount/index'], possibilities: ['ui'], faq: ['ui'], creative: ['ui'], sharing: ['ui'], insights: ['ui'], learning: ['ui'], analytics: ['ui'] }; // insights: lane L12 (W4) CoachingOverview screen
// Data entries other modules may import directly (services reached by V4 screens); not UI, so rule 6 does not apply.
const DATA_ENTRIES: Record<string, string[]> = { experience: ['service'], curriculum: ['names', 'lessons'], analytics: ['record'], space: ['flag'], library: ['late', 'guest'] /* subjects without their courses, one counted view without the product events, the switch without the studios, all words or a visitor's as one import of a part: for what opens first (QA-DEF-1101) */ };
// What Home needs from a module whose front door brings much more (PR #965). Only plain data or pure helpers: the test "plain entries" follows everything they bring and refuses network, storage and screens.
const PLAIN_ENTRIES: Record<string, string> = {
  'library/home': 'the lines Home can show, put beside the first ones, as late and guest do; the front door brings none of them',
  'identity/languages': 'a list of two language codes and its type; the front door brings every sentence of the identity screens',
  'sharing/entitlements': 'one pure function from a role to two yes/no answers; the front door brings the sharing studio',
  'persona/declared': 'pure readers and checks of what the coach declared about themselves; the front door brings the rules that work out a persona',
};
for (const e of Object.keys(PLAIN_ENTRIES)) { const [module, ...rest] = e.split('/'); (DATA_ENTRIES[module] ??= []).push(rest.join('/')); }
const publicPath = (rest: string, module = '') => rest === '' || rest === 'index' || rest === 'types' ||
  [...(UI_ENTRIES[module] ?? []), ...(DATA_ENTRIES[module] ?? [])].some(e => e === rest || e === `${rest}/index`);
const isUiEntry = (file: string) => { const [module, ...rest] = relative(SRC, file).split(/[\\/]/); return (UI_ENTRIES[module] ?? []).includes(rest.join('/').replace(/\.tsx?$/, '')); };
// Rule 6: presentation files (*.tsx and UI entries of any extension) never import the Supabase client.
const rule6Applies = (file: string) => file.endsWith('.tsx') || isUiEntry(file);
const rule6Violations = (file: string, text: string) => importSpecs(text).filter(spec => { const t = target(file, spec); return /supabase/i.test(spec) || (t?.module === 'auth' && t.rest === 'client'); });
const moduleOf = (file: string) => { const parts = relative(SRC, file).split(/[\\/]/); return parts.length > 1 ? parts[0] : ''; };
const imports = (file: string) => importSpecs(readFileSync(file, 'utf8'));

/** What a file brings with it, at once or later, that is not plain: a package, a screen, or code that reaches the network or a store. Types and comments are gone before it looks. */
function notPlain(start: string): string[] {
  const seen = new Set([start]), bad: string[] = [];
  for (const f of seen) {
    if (f.endsWith('.json')) continue; if (f.endsWith('.tsx')) { bad.push(`${relative('.', f)} is a screen`); continue; }
    const js = ts.transpileModule(readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, removeComments: true } }).outputText;
    const reach = js.match(/\b(supabase|fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|deviceStorage|AsyncStorage|SecureStore|document\.|window\.|navigator\.)/); if (reach) bad.push(`${relative('.', f)} uses ${reach[1]}`);
    ts.forEachChild(ts.createSourceFile('x.js', js, ts.ScriptTarget.Latest, true), function visit(n: ts.Node): void {
      const from = (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) ? n.moduleSpecifier : ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || n.expression.getText() === 'require') ? n.arguments[0] : undefined;
      if (from && ts.isStringLiteralLike(from)) {
        const at = resolve(dirname(f), from.text), file = !from.text.startsWith('.') ? undefined : ['', '.ts', '.tsx', '.web.ts', '/index.ts', '/index.tsx'].map(e => at + e).find(x => existsSync(x) && statSync(x).isFile());
        if (file) seen.add(file); else bad.push(`${relative('.', f)} brings ${from.text}`);
      }
      ts.forEachChild(n, visit);
    });
  }
  return bad;
}

describe('V4+ module boundaries', () => {
  const present = V4PLUS.filter(m => existsSync(`src/${m}`));
  it('every src/ folder is listed as V4 or V4+ (a new module cannot skip the rules)', () => {
    const folders = readdirSync('src').filter(f => statSync(join('src', f)).isDirectory());
    expect(folders.filter(f => !V4.includes(f) && !V4PLUS.includes(f))).toEqual([]);
    expect(V4.filter(f => V4PLUS.includes(f))).toEqual([]);
  });
  it('the W0 modules exist and each has a public index.ts', () => {
    for (const m of ['curriculum', 'persona', 'insights', 'teaching']) expect(present).toContain(m);
    for (const m of present) expect(existsSync(`src/${m}/index.ts`)).toBe(true);
  });
  it('cross-module imports into a V4+ module go through index.ts or types.ts only (from V4+ and from V4 files)', () => {
    const bad: string[] = [];
    for (const f of files('src')) for (const spec of imports(f)) {
      const t = target(f, spec);
      if (!t || !V4PLUS.includes(t.module) || t.module === moduleOf(f)) continue;
      if (!publicPath(t.rest, t.module)) bad.push(`${relative('.', f)} → ${spec}`);
    }
    expect(bad).toEqual([]);
  });
  it('plain entries bring no network, no storage and no screen, whatever they import (PR #965)', () => {
    for (const e of Object.keys(PLAIN_ENTRIES)) expect(notPlain(join(SRC, `${e}.ts`)), e).toEqual([]);
  });
  it('engines (non-UI, non-service files) import no Supabase or React and read no clock or randomness', () => {
    const bad: string[] = [];
    for (const m of present) for (const f of files(`src/${m}`)) {
      if (f.endsWith('.tsx') || /service\.ts$/.test(f) || isUiEntry(f)) continue;
      const text = readFileSync(f, 'utf8');
      if (/supabase|from ['"]react['"]|Date\.now\(|new Date\(\)|Math\.random\(/.test(text)) bad.push(f);
    }
    expect(bad).toEqual([]);
  });
  it('V4+ components (*.tsx) and UI entries (any extension) import no Supabase client; they call a service through a hook (rule 6)', () => {
    const bad: string[] = [];
    for (const m of present) for (const f of files(`src/${m}`).filter(rule6Applies)) for (const spec of rule6Violations(f, readFileSync(f, 'utf8'))) bad.push(`${relative('.', f)} → ${spec}`);
    expect(bad).toEqual([]);
  });
  it('curriculum imports no other V4+ module', () => {
    const bad = files('src/curriculum').flatMap(f => imports(f).filter(spec => { const t = target(f, spec); return !!t && V4PLUS.includes(t.module) && t.module !== 'curriculum'; }));
    expect(bad).toEqual([]);
  });
});

describe('boundary scanner self-check (the rules catch what they claim)', () => {
  it('rule 6 covers UI entries of any extension: experience/ui.ts importing the Supabase client is caught', () => {
    const ui = join(SRC, 'experience', 'ui.ts');
    expect(rule6Applies(ui)).toBe(true);
    expect(rule6Applies(join(SRC, 'experience', 'TodayFeed.tsx'))).toBe(true);
    expect(rule6Applies(join(SRC, 'experience', 'compose.ts'))).toBe(false);   // engines: the purity scan covers them
    expect(rule6Violations(ui, `import { createClient } from '@supabase/supabase-js';`)).toEqual(['@supabase/supabase-js']);
    expect(rule6Violations(ui, `export { supabase } from "../auth/client";`)).toEqual(['../auth/client']);
    expect(rule6Violations(ui, `export { TodayFeed } from './TodayFeed';`)).toEqual([]);
  });
  it('a file that reaches the server, a store or a screen is not plain, also through another file', () => {
    expect(notPlain(join(SRC, 'start', 'kept.ts')).join()).toContain('sessionStorage');
    expect(notPlain(join(SRC, 'v6', 'today', 'ahead.ts')).join()).toContain('supabase');
    expect(notPlain(join(SRC, 'sharing', 'index.ts')).concat(notPlain(join(SRC, 'sharing', 'ui.ts'))).join()).toContain('is a screen');
  });
  it('parses single and double quotes, export-from, side-effect and dynamic imports', () => {
    const text = `import a from '../a';\nimport { b } from "../b/x";\nexport * from '../c';\nimport '../d';\nconst e = await import("../e/private");\nconst f = import( '../f' );`;
    expect(importSpecs(text)).toEqual(['../a', '../b/x', '../c', '../d', '../e/private', '../f']);
  });
  it('resolves a V4 file importing a V4+ private file, and allows index/types/folder', () => {
    const from = join(SRC, 'today', 'TodayTop.tsx');
    expect(target(from, '../experience/compose')).toEqual({ module: 'experience', rest: 'compose' });
    for (const ok of ['../experience', '../experience/index', '../experience/types']) expect(publicPath(target(from, ok)!.rest, 'experience')).toBe(true);
    expect(publicPath(target(from, '../experience/compose')!.rest, 'experience')).toBe(false);
    expect(target(from, 'react')).toBeNull();
    expect(target(join(SRC, 'App.tsx'), './experience/decide')).toEqual({ module: 'experience', rest: 'decide' });
  });
  it('UI public entries (React) are allowed for their own module only: experience/ui.ts, identity/avatars/index.tsx', () => {
    const from = join(SRC, 'today', 'TodayTop.tsx');
    const ok = (spec: string) => { const t = target(from, spec)!; return publicPath(t.rest, t.module); };
    expect(ok('../experience/ui')).toBe(true);
    expect(ok('../identity/avatars')).toBe(true);
    expect(ok('../identity/avatars/index')).toBe(true);
    expect(ok('../identity/avatars/Fox')).toBe(false);
    expect(ok('../teaching/ui')).toBe(false);
    // L1 (#454): TodayTop reads Today data through experience/service; App.tsx mounts space/PersonaSettings (a UI entry).
    expect(ok('../experience/service')).toBe(true);
    expect(ok('../space/PersonaSettings')).toBe(true);
    expect(ok('../space/studio')).toBe(false);
    expect(isUiEntry(join(SRC, 'experience', 'service.ts'))).toBe(false);    // a data entry: rule 6 does not apply, it may use Supabase
    expect(isUiEntry(join(SRC, 'space', 'PersonaSettings.tsx'))).toBe(true);
    expect(isUiEntry(join(SRC, 'experience', 'ui.ts'))).toBe(true);
    expect(isUiEntry(join(SRC, 'identity', 'avatars', 'index.tsx'))).toBe(true);
    expect(isUiEntry(join(SRC, 'identity', 'avatars.ts'))).toBe(false);      // a sibling file is not the entry (QA #3 re-review)
    expect(isUiEntry(join(SRC, 'experience', 'compose.ts'))).toBe(false);
  });
});
