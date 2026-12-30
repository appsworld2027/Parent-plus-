// Documentation governance check (AGENTS.md A12). Fails (exit 1) on: missing mandatory files, a thin-entry-point violation,
// broken relative links in any Markdown file, index paths that do not exist, undocumented top-level docs, retired paths still referenced
// from active documents, duplicate governance files, and a bloated single-record rule. Usage: node scripts/check-docs.mjs
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { execSync } from 'node:child_process';

const problems = [];
const fail = m => problems.push(m);
const tracked = execSync('git ls-files', { encoding: 'utf8', maxBuffer: 1 << 27 }).split('\n').filter(Boolean).filter(f => existsSync(f));
const md = tracked.filter(f => f.endsWith('.md'));
const read = f => readFileSync(f, 'utf8');
const stripCode = t => t.replace(/```[\s\S]*?```/g, '');

// 1. Mandatory files
for (const f of ['AGENTS.md', 'CLAUDE.md', 'BRANCH_MANAGEMENT.md', 'START-HERE.md', 'docs/README.md', 'docs/product/SESSION_STATE.md',
  'governance/DECISIONS.md', 'docs/session-handover/HANDOVER_TEMPLATE.md', 'docs/session-handover/PROMPTS.md', 'docs/quality/test-plans/README.md',
  '.claude/hooks/superpowers-session-start.sh', '.claude/hooks/quality-gate.sh', '.claude/skills/using-superpowers/SKILL.md',
  'docs/MASTER_INDEX.md', 'docs/product/PRODUCT_MASTER.md', 'docs/quality/QA_MASTER.md', 'qa/ai-qa/README.md', 'docs/records/scenario-ids-baseline.txt'])
  if (!existsSync(f)) fail(`MISSING mandatory file ${f}`);

// 2. Entry points stay thin and point to the framework
if (existsSync('CLAUDE.md')) {
  const c = read('CLAUDE.md');
  if (!/^@AGENTS\.md\s*$/m.test(c)) fail('CLAUDE.md must import @AGENTS.md');
  if (c.split('\n').length > 30) fail('CLAUDE.md is more than 30 lines: move framework text to AGENTS.md');
}
if (existsSync('AGENTS.md') && !read('AGENTS.md').includes('docs/README.md')) fail('AGENTS.md must point to docs/README.md (the index)');
if (existsSync('AGENTS.md') && !read('AGENTS.md').includes('MASTER_INDEX.md')) fail('AGENTS.md must point to docs/MASTER_INDEX.md (the document register)');

// 2b. The short rules (founder's Job 3, 29 Dec 2026): every core rule and every number is there, and the file stays short because every session loads it.
if (existsSync('AGENTS.md')) {
  const a = read('AGENTS.md'), DETAIL = 'docs/session-handover/RULES-DETAIL.md', d = existsSync(DETAIL) ? read(DETAIL) : '', words = a.split(/\s+/).filter(Boolean).length;
  for (const core of ['Build only what V6.6 and the approved documents describe', 'Never pay for anything, delete a branch or data, or close a pull request without the founder', 'No passwords, keys or model names', 'No scheduled tasks', 'Never give the founder a prompt to paste', 'Merged into its parent by a pull request is done; anything else is IN PROGRESS or BLOCKED',
    'child content only inside the app, never in WhatsApp or a push text; coach approval, guardian identity and academy separation stay and fail closed', "Release to `main` only on the founder's explicit `/approve`", 'Never force-push a shared branch or bypass a required check', 'No real child or family data', 'Never skip, delete or weaken a test', 'after 150,000 measured tokens', 'none passes 350,000',
    'The builder never reviews its own work', 'Never guess', 'Raw test results and daily reports are not committed', 'robot-tested, phone-tested and coach-tested separately', 'says `success`: skipped, cancelled or missing is not a pass', 'Quality wins over saving tokens'])
    if (!a.includes(core)) fail(`CORE RULE MISSING in AGENTS.md: ${core}`);
  for (const id of [...Array.from({ length: 16 }, (_, i) => `A${i + 1}`), ...Array.from({ length: 12 }, (_, i) => `C${i + 1}`)])
    for (const [file, text] of [['AGENTS.md', a], [DETAIL, d]]) if (!text.includes(`| ${id} |`)) fail(`RULE ${id} is not in ${file}`);
  // The founder's efficiency rules (30 Dec 2026), E1 to E12: each stands at the start of its own line, in their section, with its words.
  const own = a.split(/^## Efficiency rules .*$/m)[1]?.split(/^## /m)[0] ?? '';
  for (let n = 1; n <= 12; n++) if (!new RegExp(`^E${n}\\. \\S+(?:\\s+\\S+){5}`, 'm').test(own)) fail(`EFFICIENCY RULE E${n} is not in AGENTS.md`);
  if (words > 1600) fail(`AGENTS.md has ${words} words (at most 1600): move detail to ${DETAIL}`);
}

// 2c. Raw test results and daily reports are not committed after 29 Dec 2026, only a summary page
for (const f of tracked) { const day = /^testing\/results\/(?:reports\/)?(\d{4}-\d{2}-\d{2})\//.exec(f)?.[1]; if (day > '2026-12-29' && !f.endsWith('.md')) fail(`RAW REPORT ${f} (commit only the one-page summary, a .md file)`); }

// 3. Broken relative links in every Markdown file
let links = 0;
for (const f of md) {
  for (const m of stripCode(read(f)).matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    let t = m[1]; if (/^(https?:|mailto:|#|tel:)/.test(t)) continue; t = t.split('#')[0].split('?')[0]; if (!t) continue; links++;
    const abs = t.startsWith('/') ? resolve('.' + t) : resolve(dirname(f), decodeURIComponent(t));
    if (!existsSync(abs)) fail(`BROKEN LINK ${f} -> ${m[1]}`);
  }
}

// 4. Index: backticked repo paths and links in docs/README.md exist; top-level docs are listed
const master = existsSync('docs/MASTER_INDEX.md') ? read('docs/MASTER_INDEX.md') : '';
const index = (existsSync('docs/README.md') ? read('docs/README.md') : '') + '\n' + master;
for (const m of index.matchAll(/`((?:docs|src|scripts|supabase|testing|qa|tests|e2e)\/[^`\s*<>]+)`/g)) {
  const p = m[1].replace(/\/$/, ''); if (/[<>(]|\.\.\./.test(p)) continue; if (!existsSync(p)) fail(`INDEX path does not exist: ${p}`);
}
const listed = f => index.includes(f.replace(/^docs\//, '')) || index.includes(f.split('/').pop());
for (const f of md.filter(f => /^docs\/product\/[^/]+\.md$/.test(f) || /^docs\/(engineering|quality)\/[^/]+\.md$/.test(f) || /^docs\/[^/]+\.md$/.test(f)))
  if (!listed(f)) fail(`NOT IN INDEX ${f} (add a row to docs/README.md or archive it)`);
for (const d of (existsSync('docs') ? readdirSync('docs') : []).filter(d => statSync(join('docs', d)).isDirectory()))
  if (!index.includes(`${d}/`)) fail(`docs/${d}/ is not mentioned in docs/README.md`);


// 4b. MASTER_INDEX: allowed statuses, rows point at real paths, every docs/product folder is registered
const STATUS = ['DRAFT', 'IN REVIEW', 'APPROVED', 'SUPERSEDED', 'ARCHIVED'];
{
  let col = -1, section = '';
  for (const line of master.split('\n')) {
    if (line.startsWith('### ')) section = line.slice(4);
    if (!line.startsWith('|')) { col = -1; continue; }
    const cells = line.split('|').slice(1, -1).map(c => c.trim());
    if (cells.includes('Status')) { col = cells.indexOf('Status'); continue; }
    if (col < 0 || /^-+$/.test(cells[0].replace(/\|/g, '').replace(/:/g, '')) || cells[0].startsWith('---')) continue;
    const st = cells[col] || '';
    if (!STATUS.some(x => st.startsWith(x))) fail(`MASTER_INDEX status "${st}" is not one of ${STATUS.join(', ')} (row: ${cells[0].slice(0, 60)})`);
    const m = cells[0].match(/^`([^`\s]+)/);
    if (m && /^[\w.\-\/]+$/.test(m[1])) {
      const base = section.startsWith('F.') ? 'docs/product/' : '';
      if (!existsSync(base + m[1])) fail(`MASTER_INDEX row points at a missing path: ${base}${m[1]}`);
    }
  }
  for (const d of (existsSync('docs/product') ? readdirSync('docs/product') : []).filter(d => statSync(join('docs/product', d)).isDirectory()))
    if (!master.includes(`${d}/`)) fail(`docs/product/${d}/ is not registered in docs/MASTER_INDEX.md`);
}

// 4c. No ambiguous version names in active folders (use Git history; product names such as v3, v4, V4+ are fine)
const skipNames = /^(docs\/archive|docs\/records|testing\/(results|archive)|\.claude|\.agents|node_modules|supabase\/|src\/|tests\/|e2e\/|assets\/|public\/)/;
for (const f of tracked.filter(f => /\.(md|csv|xlsx|docx|pdf|html)$/.test(f) && !skipNames.test(f))) {
  const n = f.split('/').pop();
  if (/(^|[-_. ])(final|new|copy|backup|old)([-_. ]|\.[a-z]+$)|\(\d\)\./i.test(n)) fail(`AMBIGUOUS NAME ${f} (no Final/New/Copy/Old file names: update the one document, Git keeps versions)`);
}

// 5. Retired paths must not be referenced from active documents
const retired = ['DOCUMENTATION_OPERATING_SYSTEM', 'DOCUMENTATION_STATUS_MAP', 'ACCOUNT_WIDE_BRANCH_POLICY', 'docs/prototypes/', 'docs/consolidation/',
  'ai-workspace/organization', 'ai-workspace/instructions/superpowers.md', 'ai-workspace/agent-instructions', 'docs/DOC'];
const historyPath = f => /^(docs\/archive|docs\/records|testing\/(20|archive|results)|PROGRESS\.md|founders\/product\/(COACH_FEEDBACK_RESET|CONSOLIDATED_PRODUCT_ROADMAP|PRODUCT_DECISIONS))/.test(f)
  || f === 'scripts/check-docs.mjs' || /^docs\/product\/(checkpoints|coach-plus\/(reconciliation|ui-parity|qa-assessment))\//.test(f);
for (const f of md.filter(f => !historyPath(f))) { const t = read(f); for (const r of retired) if (new RegExp('(?<!archive/)' + r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(t)) fail(`STALE REFERENCE to retired "${r}" in ${f}`); }

// 6. One framework: no duplicate governance files
const governance = tracked.filter(f => /(^|\/)(AGENTS|CLAUDE|BRANCH_MANAGEMENT)\.md$/.test(f) && !f.startsWith('docs/archive/') && !f.startsWith('node_modules/'));
const allowed = new Set(['AGENTS.md', 'CLAUDE.md', 'BRANCH_MANAGEMENT.md', 'ai-workspace/pilots/parentplus-ai-pilot/AGENTS.md']);
for (const f of governance) if (!allowed.has(f)) fail(`DUPLICATE governance file ${f}`);

// 7. Single live record: SESSION_STATE stays short; checkpoints folder does not become a per-session log
if (existsSync('docs/product/SESSION_STATE.md') && read('docs/product/SESSION_STATE.md').split('\n').length > 260) fail('SESSION_STATE.md exceeds 260 lines: fold older content, archive history');
const cps = tracked.filter(f => f.startsWith('docs/product/checkpoints/'));
if (cps.length > 12) fail(`docs/product/checkpoints has ${cps.length} files (max 12): archive finished ones to docs/archive/checkpoints`);

console.log(`${md.length} markdown files, ${links} relative links, ${problems.length} problems`);
for (const p of problems) console.log(p);
process.exit(problems.length ? 1 : 0);
