import { browser, session, shot, text } from './jlib.mjs';
const b = await browser(); const A = await session(b, 'qa-q26-r1-coach@example.test'); const p = A.page;
// QA-DEF-201/506: count My week cards per tab
for (const tab of ['Today', 'Schedule', 'Post', 'Students', 'Fees']) { await p.getByRole('tab', { name: tab }).click(); await p.waitForTimeout(3500); const t = await text(p); console.log('TAB', tab, 'MyWeek', (t.match(/^My week$/gim) || []).length, 'loading', /Loading your week/.test(t)); if (tab === 'Post') { await shot(p, 'coach-v3-post-contract-X-001--01-post-390'); console.log('POST', t.slice(0, 1500).replace(/\n/g, ' | ')); } }
await p.getByRole('tab', { name: 'Today' }).click(); await p.waitForTimeout(2500); await shot(p, 'Q26-DEF-201-recheck--today');
await p.getByRole('button', { name: /menu|☰/i }).or(p.getByText('☰')).first().click(); await p.waitForTimeout(1500);
console.log('MENU', (await text(p)).slice(0, 2500).replace(/\n/g, ' | ')); await shot(p, 'Q26-menu');
await b.close();
