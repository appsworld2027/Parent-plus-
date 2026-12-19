import { readFileSync } from 'node:fs';
const AXE = readFileSync(new URL('../../../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const VP = process.env.DESK ? '1280' : '390';
export default async ({ page, shot, texts, controls, wait, net }) => {
  const res = {};
  const audit = async (name) => {
    await wait(2500);
    await page.addScriptTag({ content: AXE });
    const ax = await page.evaluate(async () => { const r = await window.axe.run(document, { resultTypes: ['violations'] }); return r.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => `${v.impact}:${v.id}(${v.nodes.length})`); });
    const geo = await page.evaluate(() => ({ overflowX: document.documentElement.scrollWidth > window.innerWidth + 1, small: [...document.querySelectorAll('button,[role=button],a,[role=tab],[role=radio],[role=checkbox],input,select')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 24 || r.height < 24); }).map(e => (e.getAttribute('aria-label') || e.innerText || e.tagName).slice(0, 30)) }));
    res[name] = { ax, ...geo };
    await shot(`EXP-${name}`, `${VP}`);
    console.log(name, JSON.stringify(res[name]));
  };
  await audit('today');
  await page.getByRole('tab', { name: 'Schedule' }).first().click(); await audit('schedule');
  await page.getByRole('button', { name: /^Attendance for QA Clay Juniors at 16:00/ }).first().click().catch(() => {}); await audit('attendance');
  await page.getByRole('tab', { name: 'Post' }).first().click(); await audit('post');
  await page.getByRole('tab', { name: 'Students' }).first().click(); await audit('students');
  await page.getByText('☰').first().click(); await audit('menu');
  await page.getByRole('tab', { name: 'Today' }).first().click(); await wait(1500);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await wait(1500);
  await page.getByLabel('Feedback batch').selectOption({ label: 'QA Clay Juniors' }); await wait(1000);
  await page.getByRole('button', { name: 'Speak feedback' }).first().click(); await audit('speak');
};
