import { readFileSync } from 'node:fs';
const AXE = readFileSync(new URL('../../../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
export default async ({ page, wait }) => {
  const run = async (n) => { await wait(2500); await page.addScriptTag({ content: AXE }); console.log(n, JSON.stringify(await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['color-contrast', 'label-content-name-mismatch'] })).violations.map(v => ({ id: v.id, nodes: v.nodes.slice(0, 4).map(x => (x.target.join(' ') + ' | ' + x.any.map(a => a.message).join(';')).slice(0, 260)), html: v.nodes.slice(0, 4).map(x => x.html.slice(0, 160)) }))))); };
  await run('today');
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await run('schedule');
  await page.getByRole('tab', { name: 'Today' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(1500);
  await page.getByLabel('Feedback batch').selectOption({ label: 'QA Clay Juniors' }); await wait(1000);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await run('speak');
};
