// One answer for several jobs (.github/workflows/checks.yml): every job named in NEEDS passed. Only the browser jobs may be missing, and only when the plan left them out.
import { appendFileSync } from 'node:fs';

const BROWSER = ['v6-screens', 'earlier-screens', 'app-builds'];
const needs = JSON.parse(process.env.NEEDS || '{}'), plan = needs.plan;
const leftOut = plan?.result === 'success' && plan.outputs?.browsers === 'false';
const bad = Object.entries(needs).filter(([name, { result }]) => result !== 'success' && !(result === 'skipped' && leftOut && BROWSER.includes(name)));
if (plan?.result !== 'success') bad.push(['plan', { result: plan?.result ?? 'missing' }]);
const lines = [...Object.entries(needs).map(([name, { result }]) => `- ${name}: ${result}`), bad.length ? `**NOT PASSED:** ${[...new Set(bad.map(([name]) => name))].join(', ')}` : '**PASSED**'];
console.log(lines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);
process.exitCode = bad.length ? 1 : 0;
