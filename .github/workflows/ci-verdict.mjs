// One answer for several jobs (.github/workflows/checks.yml): every job named in NEEDS passed. A job may be missing only when the plan left out exactly that job; a plan that is unknown or contradicts itself is refused.
import { appendFileSync } from 'node:fs';

const needs = JSON.parse(process.env.NEEDS || '{}'), plan = needs.plan, { mode, tests, browsers, count } = plan?.outputs ?? {};
/** What each kind of run may leave out: which tests, all browser tests or not. */
const KNOWN = { full: ['all true'], affected: ['some false'], quick: ['all false', 'some false'], done: ['none false'] };
const known = plan?.result === 'success' && Object.hasOwn(KNOWN, mode ?? '') && KNOWN[mode].includes(`${tests} ${browsers}`) && /^\d+$/.test(count ?? '') && !(count !== '0' && ['full', 'done'].includes(mode));
const LEFT_OUT = { 'v6-screens': browsers === 'false', 'earlier-screens': browsers === 'false', 'app-builds': browsers === 'false',
  'fast-tests': tests !== 'all', 'workspace-concurrency': tests !== 'all', 'affected-tests': tests !== 'some', 'touched-screens': count === '0' };
const bad = Object.entries(needs).filter(([name, { result }]) => result !== 'success' && !(result === 'skipped' && known && Object.hasOwn(LEFT_OUT, name) && LEFT_OUT[name])).map(([name]) => name);
if (!known) bad.push('plan');
const lines = [...Object.entries(needs).map(([name, { result }]) => `- ${name}: ${result}`), bad.length ? `**NOT PASSED:** ${[...new Set(bad)].join(', ')}` : `**PASSED** (${mode === 'full' ? 'everything' : mode})`];
console.log(lines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);
process.exitCode = bad.length ? 1 : 0;
