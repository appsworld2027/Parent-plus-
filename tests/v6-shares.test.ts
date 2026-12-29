// The browser tests run in shares on GitHub, cut by time and not by number (playwright.v6.config.ts). Whatever the shares are: every test runs in exactly one of them.
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const listed = (...more: string[]) => new Promise<string[]>((done, fail) => execFile(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '-c', 'playwright.v6.config.ts', '--list', ...more], { maxBuffer: 64 * 1024 * 1024, env: { ...process.env, PWTEST_SHARD_WEIGHTS: undefined } },
  (error, out) => (error ? fail(error) : done(out.split('\n').filter(l => l.includes(' › '))))));
// The number of shares is what GitHub really runs, read from the workflow, so that the two cannot drift apart.
const shares = Number(/run test:v6 -- --shard=.+matrix\.part.+\/(\d+) /.exec(readFileSync('.github/workflows/checks.yml', 'utf8'))![1]);
const weights = /PWTEST_SHARD_WEIGHTS \?\?= .([\d:]+)/.exec(readFileSync('playwright.v6.config.ts', 'utf8'))![1]!.split(':').map(Number);
describe('the shares on GitHub', () => {
  it('are thirteen, each with a time weight: with ten, one was stopped at the limit of 25 minutes (29 Dec 2026)', () => {
    expect(shares).toBe(13);
    expect(weights).toHaveLength(shares);
  });
  it('hold every browser test once, and are cut by the weights', async () => {
    const all = await listed(), parts: string[][] = []; expect(all.length).toBeGreaterThan(2_000);
    const files = readdirSync('testing/v6', { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.spec.ts')).sort();
    const inList = [...new Set(all.map(l => l.trim().split(':')[0]!))].sort();
    expect(inList).toEqual(files); // no spec file is left out of the list itself
    for (let i = 1; i <= shares; i += 3) parts.push(...await Promise.all([i, i + 1, i + 2].filter(n => n <= shares).map(n => listed(`--shard=${n}/${shares}`))));
    expect(parts).toHaveLength(shares); expect(parts.flat().sort()).toEqual(all.sort()); expect(Math.min(...parts.map(p => p.length))).toBeGreaterThan(0);
    // Without its weights a share would hold as many tests as every other one, and the slow ones would pass the limit again.
    const total = weights.reduce((a, b) => a + b, 0);
    const off = parts.map((p, i) => Math.round(Math.abs(p.length - all.length * weights[i]! / total)));
    expect(Math.max(...off), 'tests a share is away from its weight').toBeLessThan(10);
  }, 180_000);
  it('another number of shares is cut as Playwright does it: a draft has fewer', async () => { expect((await listed('--shard=1/3')).length).toBeGreaterThan(500); }, 60_000);
});
