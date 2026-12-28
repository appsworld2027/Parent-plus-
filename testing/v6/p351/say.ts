import { appendFileSync } from 'node:fs';
/** One line for each check: PASS or FAIL, the row of EXPECTED.md, what was seen. A failed check does not stop the others: it is a finding. */
export const sayer = (probe: string) => (row: string, what: string, ok: boolean, seen: unknown = '') => {
  const s = typeof seen === 'string' ? seen : JSON.stringify(seen); appendFileSync(`${process.env.P351_OUT}/${probe}.txt`, `${ok ? 'PASS' : 'FAIL'}  ${row}  ${what}${s ? `  ->  ${s.slice(0, 900)}` : ''}\n`);
};
