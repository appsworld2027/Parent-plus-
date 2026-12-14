// Architecture guard (docs/engineering/coach-v4plus/MODULE-MAP.md, boundary rules 1-3): V4+ modules talk only through
// their public index.ts / types.ts; engines stay pure (no Supabase, React or clock); the curriculum base imports no V4+ module.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const V4PLUS = ['curriculum', 'persona', 'insights', 'teaching', 'possibilities', 'faq', 'identity', 'experience', 'space',
  'learning', // W4 (lane L3, P129): V4+ engines homePractice.ts and weeklySuggestions.ts live beside the V4 feedbackContext.ts
];
const files = (dir: string): string[] => existsSync(dir) ? readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; }) : [];
const imports = (file: string) => [...readFileSync(file, 'utf8').matchAll(/from\s+'([^']+)'/g)].map(m => m[1]);

describe('V4+ module boundaries', () => {
  const present = V4PLUS.filter(m => existsSync(`src/${m}`));
  it('the W0 modules exist and each has a public index.ts', () => {
    for (const m of ['curriculum', 'persona', 'insights', 'teaching']) expect(present).toContain(m);
    for (const m of present) expect(existsSync(`src/${m}/index.ts`)).toBe(true);
  });
  it('cross-module imports go through index.ts or types.ts only', () => {
    const bad: string[] = [];
    for (const m of present) for (const f of files(`src/${m}`)) for (const i of imports(f)) {
      const hit = i.match(/^\.\.\/(?:\.\.\/)*([a-z]+)(\/.*)?$/);
      if (!hit || !V4PLUS.includes(hit[1]) || hit[1] === m) continue;
      if (hit[2] && !/^\/(index|types)$/.test(hit[2])) bad.push(`${f} → ${i}`);
    }
    expect(bad).toEqual([]);
  });
  it('engines (non-UI, non-service files) import no Supabase or React and read no clock or randomness', () => {
    const bad: string[] = [];
    for (const m of present) for (const f of files(`src/${m}`)) {
      if (f.endsWith('.tsx') || /service\.ts$/.test(f)) continue;
      const text = readFileSync(f, 'utf8');
      if (/supabase|from 'react'|Date\.now\(|new Date\(\)|Math\.random\(/.test(text)) bad.push(f);
    }
    expect(bad).toEqual([]);
  });
  it('curriculum imports no other V4+ module', () => {
    const bad = files('src/curriculum').flatMap(f => imports(f).filter(i => V4PLUS.filter(x => x !== 'curriculum').some(x => new RegExp(`/${x}(/|$)`).test(i))));
    expect(bad).toEqual([]);
  });
});
