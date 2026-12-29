import { describe, expect, it } from 'vitest';
import { unproved } from '../scripts/rules-proved.mjs';

// QR: every rule V6-R-* has a row that was run, a named test, or a plain word why not (P314, 28 Dec 2026, after QA-DEF-15048: a rule stood as Done and nobody had looked at one of its places).
const pack = new Map([['Q1-77-1', 'PASS'], ['Q1-77-8', 'FAIL']]), files = new Map([['testing/v6/a.spec.ts', "test('the sound never leaves', async () => {})"]]);
const ask = (evidence: string, id = 'V6-R-77') => unproved([{ id, evidence }], ['V6-R-77'], (r: string) => pack.get(r), (f: string) => files.get(f));
describe('rules and their proof', () => {
  it('QR-01 a row that passed, a named test, a FAIL with its defect and a NOT RUN with its reason are answers', () => {
    for (const e of ['row:Q1-77-1', 'testing/v6/evidence/x.webp;test:testing/v6/a.spec.ts#sound never leaves', 'FAIL:QA-DEF-15048', 'NOT RUN:needs a real phone']) expect(ask(e), e).toEqual([]);
  });
  it('QR-02 a rule without any answer is named, a picture or a results file alone is none', () => {
    for (const e of ['', 'testing/v6/evidence/x.webp', 'testing/results/2026-12-28/Q1/RESULTS.csv']) expect(ask(e).join(), e).toMatch(/V6-R-77.*neither/);
  });
  it('QR-03 a row that is not in the pack or did not pass, a missing file, other words and an empty reason are named', () => {
    expect(ask('row:Q9-1').join()).toMatch(/Q9-1 is not in the pack/); expect(ask('row:Q1-77-8').join()).toMatch(/Q1-77-8 is FAIL/);
    expect(ask('test:testing/v6/b.spec.ts#x').join()).toMatch(/b\.spec\.ts is not there/); expect(ask('test:testing/v6/a.spec.ts#the video').join()).toMatch(/does not say/); expect(ask('test:testing/v6/a.spec.ts').join()).toMatch(/names no test/); expect(ask('NOT RUN:').join()).toMatch(/without a reason/);
  });
  it('QR-04 a rule of the specification without a row in TRACE.csv is named', () => expect(unproved([], ['V6-R-77'], () => undefined, () => undefined).join()).toMatch(/V6-R-77.*TRACE/));
});
