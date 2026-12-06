// Runs both launch-only suites (vitest, then Playwright) and reports both results; exits 1 if either fails. Failures of the S-01 browser tests are expected today (rule off, DEBT-21).
import { spawnSync } from 'node:child_process';
const run = (label, cmd, args) => { console.log(`\n== ${label}`); const r = spawnSync(cmd, args, { stdio: 'inherit' }); return r.status ?? 1; };
const v = run('launch vitest (S-45 T7/T23, launch switch on)', 'npx', ['vitest', 'run', '-c', 'testing/v4/tools/vitest.launch.config.ts']);
const p = run('launch Playwright (S-01 T25/T26)', 'npx', ['playwright', 'test', '-c', 'testing/v4/tools/playwright.launch.config.ts']);
console.log(`\nlaunch results: vitest ${v === 0 ? 'PASS' : 'FAIL'}, playwright ${p === 0 ? 'PASS' : 'FAIL'}`);
process.exit(v || p ? 1 : 0);
