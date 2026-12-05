// PRD trace: which PRD sub-features (PRD_STATUS_MAP.md ids, titles and requirement bullets from PRD.md) have no scenario in the existing
// per-feature folders under docs/product/. Untraced features get DRAFT scenarios in that same format; the existing pack builder picks them up.
// Drafts are NOT RUN, never PASS.

/** @param {string} md PRD_STATUS_MAP.md @returns {{id:string,status:string,title:string,side:string}[]} */
export function parseFeatures(md) {
  const out = [];
  for (const line of md.split('\n')) {
    const m = /^\|\s*([PCS]\d+\.\d+[a-z]?)\s*\|\s*([^|]+?)\s*\|\s*([^|]*?)\s*\|/.exec(line);
    if (m) out.push({ id: m[1], status: m[2], title: m[3], side: m[1][0] === 'P' ? 'Parent' : m[1][0] === 'C' ? 'Coach' : 'Shared' });
  }
  const seen = new Set();
  return out.filter((f) => (seen.has(f.id) ? false : seen.add(f.id)));
}

/** Feature titles from PRD.md headings like "#### P1.1 Welcome and account entry". */
export function prdTitles(prd) {
  const t = new Map();
  for (const m of prd.matchAll(/^#{2,5}\s+([PCS]\d+\.\d+[a-z]?)\s+(.+)$/gm)) t.set(m[1], m[2].trim());
  return t;
}

/** PRD ids mentioned in a feature folder's contract text -> that folder is a trace to those PRD features. */
export function prdIdsIn(text) { return new Set(String(text).match(/\b[PCS]\d+\.\d+[a-z]?\b/g) || []); }

const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
export function toCsv(rows, cols) {
  return [cols.join(','), ...rows.map((r) => cols.map((c) => q(r[c] ?? '')).join(','))].join('\n') + '\n';
}


/** PRD requirement bullets per feature id: the oracle for drafted scenarios. */
export function prdBullets(prd, ids) {
  const out = new Map();
  const parts = prd.split(/^#{2,5}\s+(?=[PCS]\d+\.\d+[a-z]?\s)/m).slice(1);
  for (const part of parts) {
    const id = /^([PCS]\d+\.\d+[a-z]?)/.exec(part)?.[1];
    if (!id || !ids.includes(id)) continue;
    const body = part.split(/^#{1,5}\s/m)[0];
    out.set(id, [...body.matchAll(/^\s*[-*]\s+(.+)$/gm)].map((m) => m[1].trim()));
  }
  return out;
}

const KIND = [
  [/reject|expire|limit|cooldown|invalid|unsupported|duplicate|enforce|validate/i, 'Validation'],
  [/permission|consent|guardian|privacy|isolat|private|only (?:the|their)|revoke|delete|access/i, 'Authorization/Security'],
  [/offline|retry|fail|recover|error|fallback|safe/i, 'Failure/Recovery'],
];
const CROSS = [
  ['Authorization/Security', 'a different family, a signed-out visitor and a coach of another academy cannot reach or change this feature data', 'Access is refused and fails closed with no internal detail'],
  ['Failure/Recovery', 'the network drops or the server errors at the last step', 'The draft is kept, a safe message with a reference and next action appears, and retry succeeds'],
  ['Accessibility', 'the screen is used with keyboard only and a screen reader at 412x915 and 1280x800', 'Every control is labelled and reachable, focus order is logical and axe reports no violations'],
  ['Boundary', 'the smallest, largest and just-over input values are entered', 'Each value is accepted or refused exactly as the requirement states'],
  ['Performance', 'the screen is opened cold and warm and the load time is recorded', 'Load time and request count are recorded as evidence; any budget comes from the founder, never assumed'],
];

/** Draft scenarios in the existing per-feature format (docs/product/<slug>/SCENARIOS.csv + TEST_DATA.csv). */
export function draftPrdScenarios({ slug, features, titles, bullets }) {
  const scen = [], data = [];
  let n = 0;
  for (const f of features) {
    const title = titles.get(f.id) || f.id;
    const hier = `Master QA>Parent>${f.id} ${title}`;
    const mk = (type, steps, expected, basis, input) => {
      n += 1;
      const id = `${slug}-X-${String(n).padStart(3, '0')}`;
      scen.push({ test_id: id, feature_hierarchy: hier, test_type: type,
        preconditions: `[P${type === 'Functional' ? 0 : 1}] [Basis: ${basis}] Test environment only; fictional data from TEST_DATA. Signed in as Parent. Start: ${f.id} ${title}.`,
        steps, input, expected_result: expected, actual_result: '', evidence: '', status: 'NOT RUN', issue_id: '', environment: '', commit_sha: '', date: '' });
      data.push({ data_id: `${slug}-D-${String(n).padStart(3, '0')}`, feature: slug, category: type === 'Functional' ? 'Valid' : 'Edge', field: `${f.id} ${title}`,
        input_value: input, how_to_build_value: 'Create with the run; remove after', expected_handling: expected.slice(0, 160), persona: 'Parent',
        setup: "Academy 'TEST Studio 1'; coach coach01@example.test; parent parent02@example.test; child 'Test Anaya'" });
    };
    for (const b of bullets.get(f.id) || []) {
      const type = (KIND.find(([re]) => re.test(b)) || [null, 'Functional'])[1];
      mk(type, `${f.id} ${title}: exercise this requirement and observe the result`, b.replace(/\.$/, ''), `PRD ${f.id}`, `Requirement: ${b.slice(0, 90)}`);
    }
    for (const [type, input, expected] of CROSS) mk(type, `${f.id} ${title}: when ${input}`, expected, 'PRD section 9 quality bar', input);
  }
  return { scen, data };
}
