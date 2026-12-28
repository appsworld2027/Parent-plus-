// Which rules of 01-PRODUCT-SPEC.md nobody has proved. The answer stands in `evidence` of the rule's row in docs/product/coach-v6/TRACE.csv, parts separated by ";":
//   row:<test_id>  an executed row of testing/test-pack/scenarios.csv that is PASS      test:<path>#<words of the test>  a named test
//   FAIL:QA-DEF-<n>      NOT RUN:<reason>
// It cannot see whether a row covers every place a "never" or "every" speaks of: whoever writes the answer asks that (QA-DEF-15048).
/** @param {{id: string, evidence: string}[]} trace @param {string[]} rules @param {(id: string) => string | undefined} status @param {(path: string) => string | undefined} read @returns {string[]} */
export function unproved(trace, rules, status, read) {
  const out = [];
  for (const rule of rules) {
    const row = trace.find((r) => r.id === rule); if (!row) { out.push(`${rule} has no row in TRACE.csv`); continue; }
    let answers = 0;
    for (const part of (row.evidence ?? '').split(';').map((p) => p.trim())) {
      const m = /^(row|test|FAIL|NOT RUN):(.*)$/.exec(part); if (!m) continue; answers++; const said = m[2].trim();
      if (m[1] === 'row') { const s = status(said); if (!s) out.push(`${rule}: row ${said} is not in the pack`); else if (s !== 'PASS') out.push(`${rule}: row ${said} is ${s}`); }
      else if (m[1] === 'test') { const [path, words] = said.split('#'); const body = read(path); if (!words) out.push(`${rule}: ${path} names no test`); else if (body === undefined) out.push(`${rule}: ${path} is not there`); else if (!body.includes(words)) out.push(`${rule}: ${path} does not say "${words}"`); }
      else if (m[1] === 'FAIL' ? !/^QA-DEF-\d+/.test(said) : !said) out.push(`${rule}: ${m[1]} without a ${m[1] === 'FAIL' ? 'defect' : 'reason'}`);
    }
    if (!answers) out.push(`${rule} has neither a row, a test, nor a reason`);
  }
  return out;
}
