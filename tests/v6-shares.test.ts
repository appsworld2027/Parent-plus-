// The browser tests run in ten shares on GitHub, cut by time and not by number (playwright.v6.config.ts). Whatever the shares are: every test runs in exactly one of them.
import { execFile } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const listed = (...more: string[]) => new Promise<string[]>((done, fail) => execFile(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '-c', 'playwright.v6.config.ts', '--list', ...more], { maxBuffer: 64 * 1024 * 1024, env: { ...process.env, PWTEST_SHARD_WEIGHTS: undefined } },
  (error, out) => (error ? fail(error) : done(out.split('\n').filter(l => l.includes(' › '))))));
describe('the ten shares', () => {
  it('hold every browser test once', async () => {
    const all = await listed(), parts: string[][] = []; expect(all.length).toBeGreaterThan(2_000);
    for (let i = 1; i <= 10; i += 2) parts.push(...await Promise.all([listed(`--shard=${i}/10`), listed(`--shard=${i + 1}/10`)]));
    expect(parts.flat().sort()).toEqual(all.sort()); expect(Math.min(...parts.map(p => p.length))).toBeGreaterThan(0);
  }, 180_000);
  it('another number of shares is cut as Playwright does it: a draft has fewer', async () => { expect((await listed('--shard=1/3')).length).toBeGreaterThan(500); }, 60_000);
});
