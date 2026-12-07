import { open, shot, texts, controls, signIn } from './lib.mjs';
export async function toBatch(run = '1206a', name = 'Pinch pots') {
  const o = await open(); const { page } = o;
  page.on('response', async r => { if (r.url().includes('/rpc/') && /trial|enrol|waitlist|seat|batch|venue|rental|capacity/.test(r.url()) && !/sweep/.test(r.url())) console.log('RESP', r.url().split('rpc/')[1], r.status(), (await r.text()).slice(0, 220)); if (r.url().includes('/rest/v1/batches') && r.request().method() !== 'GET') console.log('RESP batches', r.status(), (await r.text()).slice(0, 200)); });
  await signIn(page, `qa-q24-${run}-coach@example.test`);
  await page.getByRole('tab', { name: 'Students' }).click(); await page.waitForTimeout(4000);
  await page.getByRole('button', { name: 'Batches', exact: true }).click(); await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'Open batch ' + name }).click(); await page.waitForTimeout(5000);
  return o;
}
export const sect = async (page, from, n = 900) => { const t = await texts(page); const i = t.indexOf(from); return i >= 0 ? t.slice(i, i + n) : 'NOTFOUND ' + from; };
