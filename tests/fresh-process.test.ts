// Test files share a worker process (vitest.config.mts, pool vmForks) but nothing of it: each has a context of its own, and starts with the environment and folder the worker began with.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import unit, { CALCULATING } from '../vitest.config.mts';
import component from '../vitest.component.config.mts';
import { freshProcess } from './support/freshProcess';
it('a file that sets, changes or removes a variable, or changes the folder, leaves nothing behind', () => {
  const home = process.cwd(), path = process.env.PATH; process.env.LEFT_BEHIND = '1'; process.env.PATH = '/nowhere'; delete process.env.HOME; process.chdir('/');
  freshProcess(); expect([process.env.LEFT_BEHIND, process.env.PATH, process.cwd()]).toEqual([undefined, path, home]); expect(process.env.HOME).toBeTruthy();
});
it('what a file left waiting ends with it: no timer, interval or time limit of one file goes off in the next (LATE_TIMERS_RED=1 shows it without the setup)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'late-')), out = join(dir, 'out');
  try {
    const run = spawnSync('npx', ['vitest', 'run', '-c', 'tests/fixtures/late-timers/vitest.config.mts'], { encoding: 'utf8', env: { ...process.env, LATE_TIMERS_OUT: out } });
    expect(existsSync(out) ? readFileSync(out, 'utf8') : '').toBe(''); expect(run.stdout).toMatch(/2 passed/); expect(run.status, run.stdout + run.stderr).toBe(0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
it('while its own file runs, a time limit still ends as always, with the same error', async () => {
  const s = AbortSignal.timeout(20); await new Promise(done => s.addEventListener('abort', done)); expect(s.aborted).toBe(true); expect([s.reason.name, s.reason instanceof DOMException]).toEqual(['TimeoutError', true]); expect(() => s.throwIfAborted()).toThrow(/timeout/);
  const seen: unknown[] = []; const i = setInterval((x: string) => seen.push(x), 5, 'a'); await new Promise(done => setTimeout(done, 40)); clearInterval(i); const n = seen.length; await new Promise(done => setTimeout(done, 20)); expect(n).toBeGreaterThan(1); expect(seen).toHaveLength(n);
});
it('both suites use it for every file, and no file shares its context', () => {
  for (const { test } of [unit, component] as any[]) { expect(test.setupFiles).toContain('tests/support/freshProcess.ts'); for (const p of [test, ...(test.projects ?? []).map((x: any) => x.test)]) { expect(p.isolate ?? true).toBe(true); expect(['forks', 'vmForks', undefined]).toContain(p.pool); } }
});
it('the parts of the unit suite are every file, once', () => {
  for (const f of CALCULATING) expect(existsSync(f), f).toBe(true);
  const listed = execFileSync('npx', ['vitest', 'list', '--filesOnly'], { encoding: 'utf8' }).split('\n').map(l => /(tests|testing)\/\S+\.test\.ts/.exec(l)?.[0]).filter(Boolean).sort();
  const there = ['tests', 'testing/v4'].flatMap(d => (readdirSync(d, { recursive: true }) as string[]).filter(f => f.endsWith('.test.ts')).map(f => `${d}/${f}`)).filter(f => !f.startsWith('testing/v4/launch/')).sort();
  expect(listed).toEqual(there);
  // A file that measures our own code (not a query: the database engine is as fast in a context) must run in a process of its own.
  const measures = (f: string) => { const text = readFileSync(f, 'utf8'); return /performance\.now\(\) - |Date\.now\(\) - (at|t0|from|t)\b/.test(text) && !/supabaseDatabase|namesDatabase|PGlite/.test(text); };
  expect(there.filter(f => measures(f) && !CALCULATING.includes(f) && f !== 'tests/fresh-process.test.ts')).toEqual([]);
});
