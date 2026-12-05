// Register truthfulness gate. Pure functions: no network, no file writes.
// A result only counts when the evidence behind it exists. Unknown words are errors, never passes.

const STATUS = new Map([
  ['pass', 'PASS'], ['passed', 'PASS'],
  ['fail', 'FAIL'], ['failed', 'FAIL'],
  ['blocked', 'BLOCKED'],
  ['not run', 'NOT RUN'], ['notrun', 'NOT RUN'],
  ['n/a', 'NOT APPLICABLE'], ['not applicable', 'NOT APPLICABLE'],
]);

/** @param {any} word @returns {string | null} */
export function normalizeStatus(word) {
  return STATUS.get(String(word ?? '').trim().toLowerCase()) ?? null;
}

/** @param {any} text @returns {any[]} */
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  const s = String(text).replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((x) => x !== ''));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const isUi = (level) => /\bB\b/.test(String(level ?? '')); // level legend: U unit, D database, B browser
const IMAGE = /\.(png|jpe?g|webp)$/i;

/**
 * @param rows parsed REGISTER rows
 * @param opts.listEvidence(path) -> file names found under the evidence path
 * @param opts.targetSha / opts.runShaFor(row): detect results recorded on another commit
 */
/** @param {any[]} rows @param {any} opts @returns {any} */
export function evaluateRegister(rows, opts) {
  const findings = [];
  const counts = { PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT RUN': 0, 'NOT APPLICABLE': 0 };
  const add = (row, code, message, severity = 'error') => findings.push({ id: row.id, code, message, severity });

  for (const row of rows) {
    const status = normalizeStatus(row.result);
    if (!status) { add(row, 'UNKNOWN_STATUS', `result "${row.result}" is not PASS, FAIL, BLOCKED, NOT APPLICABLE or NOT RUN`); continue; }
    counts[status]++;
    if (status === 'BLOCKED' && !String(row.blocked_by || row.notes).trim()) add(row, 'BLOCKED_WITHOUT_REASON', 'BLOCKED needs blocked_by or a note naming the blocker');
    if (status !== 'PASS') continue;

    if (!String(row.last_run_date).trim()) add(row, 'PASS_WITHOUT_RUN_DATE', 'PASS needs the date of a real run');
    if (!String(row.evidence_path).trim()) { add(row, 'PASS_WITHOUT_EVIDENCE', 'PASS needs an evidence_path'); continue; }
    const files = opts.listEvidence(row.evidence_path) ?? [];
    if (files.length === 0) add(row, 'EVIDENCE_PATH_EMPTY', `no evidence files under ${row.evidence_path}`);
    else if (isUi(row.level) && !files.some((f) => IMAGE.test(f))) add(row, 'UI_PASS_WITHOUT_SCREENSHOT', 'browser-level PASS needs a screenshot for this scenario');
    if (opts.targetSha && opts.runShaFor) {
      const ran = opts.runShaFor(row);
      if (ran && ran !== opts.targetSha) add(row, 'STALE_RESULT', `result recorded on ${ran}, target is ${opts.targetSha}`);
    }
  }
  return { ok: findings.every((f) => f.severity !== 'error'), counts, findings, total: rows.length };
}
