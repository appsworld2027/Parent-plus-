// The V6 browser tests run side by side, one test at a time per worker, so each of the three GitHub parts gets the same number of tests and none waits for one long file.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Read, not imported: Playwright refuses to be loaded twice in one process, and test files share processes.
const config = readFileSync('playwright.v6.config.ts', 'utf8');
const specs = readdirSync('testing/v6').filter((name) => name.endsWith('.spec.ts'));
describe('the V6 browser tests share the computer well', () => {
  it('SBS-01 tests of one file run side by side, on more than one worker', () => {
    expect(config).toMatch(/^\s*fullyParallel: true, workers: Math\.max\(2, availableParallelism\(\) - 1\),$/m);
  });
  it('SBS-02 no test depends on another one of its file, which running side by side would break', () => {
    expect(specs.length).toBeGreaterThan(50);
    const tied = specs.filter((name) => /\b(beforeAll|afterAll)\s*\(|describe\.serial|mode:\s*['"](serial|default)['"]/.test(readFileSync(`testing/v6/${name}`, 'utf8')));
    expect(tied).toEqual([]);
  });
});
