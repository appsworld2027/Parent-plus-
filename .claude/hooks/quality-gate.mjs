// The end gate: the checks of `npm run check` before a turn may end (AGENTS.md A9). Called by quality-gate.sh, or by hand: npm run check:gate.
// Quicker, never weaker (founder's Job 3, 29 Dec 2026). It ran everything, one after the other, at every end of a turn; that took longer than its own 15 minutes, and Claude Code lets a turn end when a hook is cut off.
//   1. Content that passed is not checked twice. Content = every file git knows or would add, the installed packages, the local settings (.env*) and the Node version.
//   2. Since content that passed only what changed is tested, and what depends on it (founder's efficiency rules E5 and E11, 30 Dec 2026): the types, the check:* scripts and the tests that
//      .github/workflows/affected.mjs chooses, the same as on GitHub. It says "everything" for privacy, sign-in, database and children's data and wherever it cannot tell; so does this gate when no content is known to have passed.
//   3. "Passed" is: this gate saw it pass here in the last 24 hours, or it is the tip of the integration branch or of main, or the place where this branch left one of them.
// Not finished in time, content changed meanwhile, packages missing, a fault in the gate: all refusals. After five rounds it lets the turn end, as before (ai:blocked), and remembers nothing.
// From 330,000 tokens the token hook refuses repairs, so there it says once that nothing passed and what the handover must say.
// Settings: QUALITY_GATE_MAX_ROUNDS (5), QUALITY_GATE_MINUTES (45).
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { affected, onlyText, readCode, textsAt, unproven } from '../../.github/workflows/affected.mjs';
import { CLOSE, measure } from './token-guard.mjs';

const BASES = ['origin/pilot/development', 'origin/main'], DAY = 24 * 3600_000;
const PARTS = { 'npm test': 6, 'npm run test:component': 2 };

/** The commands of `npm run check`, read from package.json so that none can be forgotten here; the two long ones in parts. */
export const jobs = check => check.split('&&').map(c => c.trim()).filter(Boolean)
  .flatMap(c => PARTS[c] ? Array.from({ length: PARTS[c] }, (_, i) => `${c} -- --shard=${i + 1}/${PARTS[c]}`) : [c]);

const deal = (command, files, n) => Array.from({ length: Math.min(n, files.length) }, (_, i) => `${command} -- ${files.filter((_, at) => at % n === i).join(' ')}`);
/** The commands for the files changed since content that passed: the affected tests, or everything. */
export function jobsFor(check, changed, code, before) {
  const all = jobs(check), a = affected(changed, code, before), chosen = [...a.unit, ...a.component];
  // A test that no command of `npm run check` would run is no proof, so a check without the two suites means everything too.
  if (a.all || unproven(changed, chosen) || !Object.keys(PARTS).every(c => all.some(j => j.startsWith(`${c} -- --shard=`)))) return { all: true, list: all, tests: Infinity };
  return { all: false, tests: chosen.length, list: [...all.filter(c => !Object.keys(PARTS).some(p => c.startsWith(`${p} -- `)) && !(c === 'npm run typecheck' && onlyText(changed))),
    ...deal('npm test', a.unit, 3), ...deal('npm run test:component', a.component, 2)] };
}

function gate(root, tmp) {
  const git = (args, env) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28, env: { ...process.env, ...env } }).trim();
  const ask = (...args) => { try { return git(args); } catch { return null; } };
  const store = join(resolve(root, git(['rev-parse', '--git-dir'])), 'quality-gate'), book = join(store, 'passed'); mkdirSync(store, { recursive: true });
  const packages = join(root, 'node_modules/.package-lock.json');

  /** The tree of the working folder as it is now, without touching the index, and the things around it that decide what a test says. */
  const content = () => {
    const index = join(tmp, `quality-gate-index-${process.pid}`), real = resolve(root, git(['rev-parse', '--git-path', 'index']));
    // Git takes a file as unchanged when size and time agree, unless it is as new as the index. A copy is newer than its original and would hide an edit of the same length made in the same moment, so it gets the older time.
    if (existsSync(real)) { copyFileSync(real, index); const at = Math.floor(statSync(real).mtimeMs / 1000) - 1; utimesSync(index, at, at); }
    try {
      git(['add', '-A'], { GIT_INDEX_FILE: index });
      const around = createHash('sha256').update(process.version).update(readFileSync(packages));
      for (const f of readdirSync(root).filter(n => n.startsWith('.env')).sort()) if (statSync(join(root, f)).isFile()) around.update(f).update(readFileSync(join(root, f)));
      return { tree: git(['write-tree'], { GIT_INDEX_FILE: index }), around: around.digest('hex') };
    } finally { rmSync(index, { force: true }); }
  };
  const passed = around => (existsSync(book) ? readFileSync(book, 'utf8').split('\n') : []).map(l => l.split(' ')).filter(([, a, , at]) => a === around && Date.now() - Number(at) < DAY).map(([tree]) => tree);
  // The tip of an integration branch, and the place where this branch left it; only if that place was itself such a tip, not a half-done commit that came in later by a merge.
  const trusted = () => BASES.flatMap(b => {
    const tip = ask('rev-parse', '--verify', '-q', `${b}^{commit}`); if (!tip) return [];
    const left = ask('merge-base', 'HEAD', tip), tips = (ask('rev-list', '--first-parent', '-n', '2000', tip) ?? '').split('\n');
    return [tip, ...(left && tips.includes(left) ? [left] : [])].map(c => ask('rev-parse', `${c}^{tree}`)).filter(Boolean);
  });
  const changes = (from, to) => { const names = ask('diff', '--name-only', '--no-renames', '-z', from, to); return names === null ? [] : names.split('\0').filter(Boolean); }; // none, or no answer: affected() then says everything

  /** One check at a time on one computer: a second one waits for the first, and may then find its answer. */
  const lock = join(store, 'running');
  const enter = async until => {
    for (;;) {
      try { writeFileSync(lock, String(process.pid), { flag: 'wx' }); return true; } catch { /* somebody is in */ }
      let alive = true; try { process.kill(Number(readFileSync(lock, 'utf8')) || -1, 0); } catch { alive = false; }
      if (!alive) { rmSync(lock, { force: true }); continue; }
      if (Date.now() > until) return false;
      await new Promise(d => setTimeout(d, 1000));
    }
  };

  const runAll = (list, until) => new Promise(done => {
    const todo = [...list], live = new Set(), bad = []; let late = false;
    const stop = () => { for (const p of live) try { process.kill(-p.pid, 'SIGKILL'); } catch { /* gone */ } };
    const timer = setTimeout(() => { late = true; stop(); }, Math.max(0, until - Date.now()));
    process.once('SIGTERM', () => { stop(); process.exit(2); }); process.once('SIGINT', () => { stop(); process.exit(2); });
    const next = () => {
      while (!late && todo.length && live.size < Math.max(1, availableParallelism() - 1)) {
        const command = todo.shift(), p = spawn('bash', ['-c', command], { cwd: root, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); let text = '';
        for (const s of [p.stdout, p.stderr]) s.on('data', d => { text = (text + d).slice(-200_000); });
        live.add(p); p.on('error', e => { text += e.message; });
        p.on('close', code => { live.delete(p); if (code !== 0) bad.push({ command: command.slice(0, 100), text }); next(); });
      }
      if (!live.size && (late || !todo.length)) { clearTimeout(timer); done({ late, bad }); }
    };
    next();
  });

  return async () => {
    if (!existsSync(packages)) return 'NOT CHECKED: the packages are not installed. Run: npm ci. This is no failed test.';
    const minutes = Number(process.env.QUALITY_GATE_MINUTES || 45), until = Date.now() + minutes * 60_000;
    const late = `NOT CHECKED: the checks were not finished after ${minutes} minutes. Run them by hand in the background (npm run check:gate); when they pass, the turn can end.`;
    const known = now => trusted().includes(now.tree) || passed(now.around).includes(now.tree);
    if (known(content())) return null;
    if (!await enter(until)) return late;
    try {
      const now = content(); if (known(now)) return null;
      const check = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts.check, code = readCode(root);
      // The nearest content that passed asks for the fewest tests; each of them alone is proof enough.
      const list = [...new Set([...trusted(), ...passed(now.around)])].map(t => jobsFor(check, changes(t, now.tree), code, textsAt((...args) => git(args), t))).sort((a, b) => a.tests - b.tests)[0]?.list ?? jobs(check);
      const { late: cut, bad } = await runAll(list, until);
      if (bad.length && !cut) return `Quality gate FAILED: ${bad.map(b => b.command).join('; ')}. You may not report done while checks fail (AGENTS.md A9). Fix the cause; never edit, skip or delete a test to get green.\n`
        + bad.slice(0, 3).map(b => `--- ${b.command}, last lines ---\n${b.text.split('\n').slice(-40).join('\n')}`).join('\n');
      if (cut) return late;
      const then = content(); if (then.tree !== now.tree || then.around !== now.around) return 'NOT CHECKED: the content changed during the check, so its answer does not count. Finish the turn again.';
      appendFileSync(book, `${now.tree} ${now.around} checked ${Date.now()}\n`);
      return null;
    } finally { rmSync(lock, { force: true }); }
  };
}

async function main() {
  const byHand = process.argv.includes('--run'), root = process.env.CLAUDE_PROJECT_DIR || resolve(dirname(fileURLToPath(import.meta.url)), '../..'), tmp = process.env.TMPDIR || tmpdir();
  let input = {}; if (!byHand) try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { /* the name of the session is only for the count */ }
  let said; try { said = await gate(root, tmp)(); } catch (e) { said = `NOT CHECKED: the gate itself went wrong: ${e.message}`; }
  if (byHand) { console.log(said ?? 'Quality gate: passed.'); process.exitCode = said ? 1 : 0; return; }
  const count = join(tmp, `quality-gate-${String(input.session_id || 'default').replace(/[^\w-]/g, '')}.count`), max = Number(process.env.QUALITY_GATE_MAX_ROUNDS || 5), late = (measure(input.transcript_path)?.used ?? 0) >= CLOSE;
  if (!said) { rmSync(count, { force: true }); return; }
  let before = ''; try { before = readFileSync(count, 'utf8'); } catch { /* first round */ }
  const round = 1 + (Number.parseInt(before, 10) || 0);
  const letGo = () => { rmSync(count, { force: true }); console.log(JSON.stringify({ systemMessage: `The turn ends, but the quality gate has NOT PASSED: ${said.slice(0, 300)}` })); };
  if (late ? before.endsWith('late') : round > max) return letGo(); // it was told so in the round before
  // The count cannot be kept (temporary folder full or missing): Claude Code itself says whether this turn was refused before.
  try { writeFileSync(count, `${round}${late ? ' late' : ''}`); } catch { if (input.stop_hook_active === true) return letGo(); }
  process.stderr.write(`${said}\n(round ${round}${late ? '' : ` of ${max}`})${late ? ' NOT PASSED, and this session is too long to repair it: write that and the commands above in the handover, push, then finish. Do not report done.' : round === max ? ' STOP fixing now: label the issue or pull request ai:blocked, write what you tried and what fails, then finish. Do not report done.' : ''}\n`);
  process.exitCode = 2;
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
