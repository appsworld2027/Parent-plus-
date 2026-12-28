import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

// The V6 drift check (scripts/check-v6.mjs) must fail when the prototype, the list or the proof is wrong.
const DIR = 'docs/product/coach-v6', LIST = 'testing/v6/not-yet-v66.json';
const made: string[] = [];
afterEach(() => { for (const d of made.splice(0)) rmSync(d, { recursive: true, force: true }); });
function copy() { const root = mkdtempSync(join(tmpdir(), 'v6-')); made.push(root); cpSync(DIR, join(root, DIR), { recursive: true, filter: f => !/\.(webp|png)$/.test(f) }); cpSync(LIST, join(root, LIST)); return root; }
const run = (root: string) => { const r = spawnSync('node', ['scripts/check-v6.mjs', '--root', root], { encoding: 'utf8' }); return { status: r.status, out: r.stdout + r.stderr }; };
const edit = (root: string, change: (t: string) => string) => { const p = join(root, DIR, 'TRACE.csv'); writeFileSync(p, change(readFileSync(p, 'utf8'))); };

describe('V6 drift check', () => {
  it('passes on the repository as committed', () => { const r = run('.'); expect(r.out).toContain('0 problems'); expect(r.status).toBe(0); });
  it('fails when the prototype is edited', () => { const root = copy(); appendFileSync(join(root, DIR, 'prototype/coach-plus-v6.html'), ' '); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('the prototype changed'); });
  it('fails when a screen loses its row', () => { const root = copy(); edit(root, (t) => t.split('\n').filter((l) => !l.includes(',screen,today: ')).join('\n')); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('screen "today" is in the prototype but has 0 rows'); });
  it('fails when a row is Done without code, test and evidence', () => { const root = copy(); edit(root, (t) => t.replace(/^(V6-SCR-01,.*?,W2,).*$/m, '$1Done,,App.tsx,,,,')); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('V6-SCR-01: Done without test_paths'); });
  it('fails when a list of other coach screens loses a row in a merge', () => { const root = copy(); edit(root, (t) => t.split('\n').filter((l) => !l.startsWith('V6-XSC-07,')).join('\n')); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('extra screen'); });
  // V6.6 writes most of its actions as `if(k==='x')` inside functions named ...Act, not as `case 'x'`; the check saw only the second form and missed 48 (10-V6.6-CHANGES.md section 11.2).
  const addToPrototype = (root: string, code: string) => {
    const file = join(root, DIR, 'prototype/coach-plus-v6.html'), lock = join(root, DIR, 'prototype/LOCK.json'), html = readFileSync(file, 'utf8').replace('</body>', `<script>\n${code}\n</script></body>`);
    writeFileSync(file, html); writeFileSync(lock, JSON.stringify({ ...JSON.parse(readFileSync(lock, 'utf8')), sha256: createHash('sha256').update(html).digest('hex'), bytes: Buffer.byteLength(html) }));
  };
  it('finds an action written as k===, over several lines, and one after another "or"', () => {
    const root = copy(); addToPrototype(root, "function zzAct(a,l){const k=a;\n if(k==='zzone'||k==='zztwo'){return true}\n return false}\nconst other=k=>k==='zznot';");
    const r = run(root); expect(r.status).toBe(1);
    expect(r.out).toContain('action "zzone" is in the prototype but has 0 rows'); expect(r.out).toContain('action "zztwo" is in the prototype but has 0 rows'); expect(r.out).not.toContain('zznot');
  });
  it('fails when a button sends something the check cannot find handled, so no third form goes unseen', () => {
    const root = copy(); addToPrototype(root, "const zz='<button data-a=\"zzlost:1\">x</button>';");
    const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('button "zzlost" is in the prototype, but the check does not find what handles it');
  });
});

// While the app moves to V6.6 screen by screen: what is not built yet stands on one list, tied to its row, and is compared with V6.5 (testing/v6/notYet.ts).
describe('the list of what is not V6.6 yet', () => {
  type Line = { trace: string; route?: string; part?: string; changes: string[]; not_yet: string };
  const list = (root: string, change: (l: Line[]) => Line[]) => { const p = join(root, LIST); writeFileSync(p, JSON.stringify(change(JSON.parse(readFileSync(p, 'utf8'))))); };
  const status = (root: string, id: string, to: string) => edit(root, t => t.split('\n').map(l => l.startsWith(`${id},`) ? l.replace(/,(To do|In progress|Done),/, `,${to},`) : l).join('\n'));
  const plan = { trace: 'V6-SCR-16', route: 'plan', changes: ['V6.6-CHG-47'], not_yet: 'Remember for this class' };
  /** A version before of our own, so these tests also hold when the last screen of V6.6 is built and the real one is gone. */
  const OLD = 'coach-plus-old.html', old = (root: string) => join(root, DIR, 'prototype', OLD), lockOf = (root: string) => join(root, DIR, 'prototype/LOCK.json');
  const only = (root: string, ...lines: Line[]) => {
    list(root, () => lines); status(root, plan.trace, 'In progress'); status(root, 'V6.6-CHG-47', 'To do'); /* also once Plan is built */ writeFileSync(old(root), 'V6.5');
    writeFileSync(lockOf(root), JSON.stringify({ ...JSON.parse(readFileSync(lockOf(root), 'utf8')), before: { version: 'V6.5', file: OLD, sha256: createHash('sha256').update('V6.5').digest('hex'), listAtTheLock: ['plan', 'today'] } }));
  };
  it('one screen being built, with the old prototype beside the new one, is no problem', () => { const root = copy(); only(root, plan); expect(run(root).out).not.toMatch(/coach-plus-old|not-yet-v66/); });
  it('fails when a line names a row that is Done', () => { const root = copy(); only(root, plan); status(root, plan.trace, 'Done'); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('V6-SCR-16 is Done, but "plan" is still on the list'); });
  it('fails when the change itself says Done while its screen is still on the list', () => {
    const root = copy(); only(root, plan); status(root, 'V6.6-CHG-47', 'Done'); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain('V6.6-CHG-47 is Done, but "plan" is still on the list');
    const other = copy(); only(other, { ...plan, changes: [] }); expect(run(other).out).toContain('"plan" names no change');
  });
  it('fails when a line names no row, or the row of another screen', () => {
    const root = copy(); only(root, { ...plan, trace: 'V6-SCR-999' }, { ...plan, trace: 'V6-SCR-17' }); const r = run(root);
    expect(r.status).toBe(1); expect(r.out).toContain('V6-SCR-999 is not in TRACE.csv'); expect(r.out).toContain('V6-SCR-17 is not the row of the screen "plan"');
  });
  it('fails when a screen stands on it twice', () => { const root = copy(); only(root, plan, plan); expect(run(root).out).toContain('"plan" stands on it twice'); });
  it('only gets shorter: a screen that was not on it when the lock moved cannot be added', () => {
    const root = copy(); only(root, plan, { trace: 'V6-SCR-21', route: 'classes', changes: ['V6.6-CHG-51'], not_yet: 'later' }); const r = run(root);
    expect(r.status).toBe(1); expect(r.out).toContain('"classes" was not on it when the lock moved: the list only gets shorter'); expect(r.out).not.toContain('"plan" was not on it');
  });
  it('fails when the old prototype is edited', () => { const root = copy(); only(root, plan); appendFileSync(old(root), ' '); expect(run(root).out).toContain(`${OLD} changed`); });
  it('empty: the old prototype has to go, and then all is well', () => {
    const root = copy(); only(root); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain(`the list is empty: take ${OLD} and "before" in LOCK.json away`);
    rmSync(old(root)); const { before, ...rest } = JSON.parse(readFileSync(lockOf(root), 'utf8')); expect(before).toBeTruthy(); writeFileSync(lockOf(root), JSON.stringify(rest));
    expect(run(root).out).not.toContain('the list');
  });
  it('not empty without the old prototype', () => { const root = copy(); only(root, plan); rmSync(old(root)); const r = run(root); expect(r.status).toBe(1); expect(r.out).toContain(`${OLD} is missing, and 1 line on the list needs it`); });
});
