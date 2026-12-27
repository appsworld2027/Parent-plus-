import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

// The V6 drift check (scripts/check-v6.mjs) must fail when the prototype, the list or the proof is wrong.
const DIR = 'docs/product/coach-v6';
const made: string[] = [];
afterEach(() => { for (const d of made.splice(0)) rmSync(d, { recursive: true, force: true }); });
function copy() { const root = mkdtempSync(join(tmpdir(), 'v6-')); made.push(root); cpSync(DIR, join(root, DIR), { recursive: true }); return root; }
const run = (root: string) => { const r = spawnSync('node', ['scripts/check-v6.mjs', '--root', root], { encoding: 'utf8' }); return { status: r.status, out: r.stdout + r.stderr }; };
const edit = (root: string, change: (t: string) => string) => { const p = join(root, DIR, 'TRACE.csv'); writeFileSync(p, change(readFileSync(p, 'utf8'))); };

describe('V6 drift check', () => {
  it('passes on the repository as committed', () => { const r = run('.'); expect(r.out).toContain('0 problems'); expect(r.status).toBe(0); });
  it('fails when the prototype is edited', () => { const root = copy(); appendFileSync(join(root, DIR, 'prototype/coach-plus-v6.html'), ' '); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('the prototype changed'); });
  it('fails when a screen loses its row', () => { const root = copy(); edit(root, (t) => t.split('\n').filter((l) => !l.includes(',screen,today: ')).join('\n')); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('screen "today" is in the prototype but has 0 rows'); });
  it('fails when a row is Done without code, test and evidence', () => { const root = copy(); edit(root, (t) => t.replace(/^(V6-SCR-01,.*?,W2,).*$/m, '$1Done,,App.tsx,,,,')); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('V6-SCR-01: Done without test_paths'); });
  it('fails when a list of other coach screens loses a row in a merge', () => { const root = copy(); edit(root, (t) => t.split('\n').filter((l) => !l.startsWith('V6-XSC-07,')).join('\n')); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('extra screen'); });
});
