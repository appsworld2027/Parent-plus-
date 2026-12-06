import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { launch, page, signIn, shot, RUN, priv } from './lib.mjs';
const { run } = priv(); const student = `QA Student ${run}`;
const out = []; const b = await launch();
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  const p = await page(b, vp); const tag = vp.width;
  await signIn(p, 'coach'); await p.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 }); await p.waitForTimeout(3000);
  const menu = async (row) => { await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor(); const t0 = Date.now(); await p.getByRole('button', { name: row, exact: true }).click(); await p.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {}); return Date.now() - t0; };
  const screensAll = [
    ['Menu', async () => { await p.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click(); const t0 = Date.now(); await p.getByRole('heading', { name: 'New in v3', exact: true }).waitFor(); return Date.now() - t0; }],
    ['Families', () => menu('Families')], ['Workshops', () => menu('Workshops')], ['My Class Page', () => menu('My Class Page')], ['My Week', () => menu('My Week')], ['Waitlist and seats', () => menu('Waitlist and seats')],
    ['Staff and roles', () => menu('Staff and roles')], ['Reports', () => menu('Reports')], ['Trials', () => menu('Trials')], ['Listing', () => menu('Listing')], ['Profile and verification', () => menu('Profile and verification')],
    ['Fees', async () => { const t0 = Date.now(); await p.getByRole('tab', { name: 'Fees', exact: true }).click(); await p.getByRole('heading', { name: 'Fees', exact: true }).waitFor(); await p.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {}); return Date.now() - t0; }],
    ['Invoice', async () => { await p.getByRole('button', { name: 'Jan', exact: true }).click(); await p.waitForTimeout(800); const t0 = Date.now(); await p.getByRole('button', { name: 'Open invoice for ' + student, exact: true }).first().click(); await p.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {}); return Date.now() - t0; }],
    ['Fee plan', async () => { await p.getByRole('tab', { name: 'Today', exact: true }).click(); await p.waitForTimeout(800); await p.getByRole('tab', { name: 'Fees', exact: true }).click(); await p.getByRole('heading', { name: 'Fees', exact: true }).waitFor(); const t0 = Date.now(); await p.getByRole('button', { name: 'Fee plan', exact: true }).click(); await p.getByLabel('UPI id', { exact: true }).waitFor(); return Date.now() - t0; }],
    ['Reconciliation', async () => { await p.getByRole('tab', { name: 'Today', exact: true }).click(); await p.waitForTimeout(800); await p.getByRole('tab', { name: 'Fees', exact: true }).click(); await p.getByRole('heading', { name: 'Fees', exact: true }).waitFor(); const t0 = Date.now(); await p.getByRole('button', { name: 'Reconciliation', exact: true }).click(); await p.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {}); return Date.now() - t0; }],
  ];
  const only = process.argv[2] ? process.argv[2].split(',') : null; const screens = screensAll.filter(x => !only || only.includes(x[0]));
  for (const [name, go] of screens) {
    try {
      const ms = await go(); await p.waitForTimeout(1200);
      const layout = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth,
        small: [...document.querySelectorAll('[role=button],button,a,[role=tab],[role=checkbox]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24); }).map(e => (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)),
        placeholderOnly: [...document.querySelectorAll('input,textarea')].filter(e => e.getAttribute('placeholder') && !document.querySelector(`label[for="${e.id}"]`)).length }));
      const ax = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      const v = ax.violations.map(x => ({ id: x.id, impact: x.impact, nodes: x.nodes.length, sample: x.nodes[0]?.target?.join(' ') }));
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const f = await shot(p, `Q15-A11Y-${slug}`, String(tag), { full: true });
      out.push({ vp: tag, screen: name, ms, overflow: layout.sw > layout.iw, sw: layout.sw, smallTargets: layout.small, placeholderOnlyInputs: layout.placeholderOnly, axe: v, shot: f });
      console.log(tag, name, ms + 'ms', 'overflow', layout.sw > layout.iw, 'small', layout.small.length, 'axe', v.map(x => x.id + ':' + x.impact + ':' + x.nodes).join(','));
    } catch (e) { console.log('ERR', tag, name, e.message.split('\n')[0]); out.push({ vp: tag, screen: name, error: e.message.split('\n')[0] }); }
  }
  out.push({ vp: tag, diag: p.diag });
}
fs.writeFileSync(RUN + '/diagnostics/a11y-layout' + (process.argv[2] ? '-part2' : '') + '.json', JSON.stringify(out, null, 1));
await b.close();
