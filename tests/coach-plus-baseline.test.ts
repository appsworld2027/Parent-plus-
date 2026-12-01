// BL: the Coach Plus product baseline (docs/product/coach-plus/BASELINE.json) stays true.
import { describe, expect, it, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const script = resolve('scripts/check-coach-baseline.mjs');
const run = (root: string) => spawnSync(process.execPath, [script, root], { encoding: 'utf8' });
let tmp = '';
// A throwaway copy of only the files the check reads, so a test can break one.
function copy(): string {
  const m = JSON.parse(readFileSync('docs/product/coach-plus/BASELINE.json', 'utf8'));
  tmp = mkdtempSync(join(tmpdir(), 'baseline-'));
  const files = ['docs/product/coach-plus/BASELINE.json', m.prototype.path, m.trace, ...m.readInOrder, ...m.evidence, ...m.agentEntryPoints, ...m.historyForCoach, ...(m.authorityDocs ?? [])];
  for (const f of new Set<string>(files)) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); cpSync(f, join(tmp, f)); }
  return tmp;
}
afterEach(() => { if (tmp) rmSync(tmp, { recursive: true, force: true }); tmp = ''; });

describe('Coach Plus product baseline', () => {
  it('BL-01 the repository matches its manifest', () => { const r = run('.'); expect(r.stdout).toContain('coach baseline problems: 0'); expect(r.status).toBe(0); });
  it('BL-02 an unrecorded prototype change fails', () => {
    const root = copy(); appendFileSync(join(root, 'docs/product/coach-plus/prototype/coach-plus-prototype.html'), ' ');
    const r = run(root); expect(r.status).toBe(1); expect(r.stdout).toContain('prototype changed');
  });
  it('BL-03 wrong trace totals fail', () => {
    const root = copy(); const p = join(root, 'docs/product/coach-plus/PROTOTYPE_TRACE.md');
    writeFileSync(p, readFileSync(p, 'utf8').replace(/Built \d+, Partly built/, 'Built 99, Partly built'));
    const r = run(root); expect(r.status).toBe(1); expect(r.stdout).toContain('trace totals');
  });
  it('BL-04 an agent entry point that stops pointing to the baseline fails', () => {
    const root = copy(); writeFileSync(join(root, 'AGENTS.md'), '# nothing here\n');
    const r = run(root); expect(r.status).toBe(1); expect(r.stdout).toContain('AGENTS.md does not point to BASELINE.json');
  });
  it('BL-05 the approved prototype and founder decisions share the top of the authority order', () => {
    const root = copy(); const p = join(root, 'docs/product/coach-plus/BASELINE.json');
    const m = JSON.parse(readFileSync(p, 'utf8')); [m.precedence[0], m.precedence[1]] = [m.precedence[1], m.precedence[0]];
    writeFileSync(p, JSON.stringify(m));
    const r = run(root); expect(r.status).toBe(1); expect(r.stdout).toContain('authority order');
  });
  it('BL-06 a document that drops the shared authority statement fails', () => {
    const root = copy(); const p = join(root, 'docs/product/coach-plus/START_HERE.md');
    writeFileSync(p, readFileSync(p, 'utf8').replace(/\*\*Order of authority:\*\*.*\n/, ''));
    const r = run(root); expect(r.status).toBe(1); expect(r.stdout).toContain('START_HERE.md does not state the authority order');
  });
});
