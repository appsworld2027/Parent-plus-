import { open, login, body, snap, api, load } from './lib.mjs';
const ids = load('ids.json'); const kabir = ids.parentB.children[0].id;
const { browser, page } = await open(); await login(page, 'parentB'); await page.waitForTimeout(3000);
const t = await body(page); console.log(t.match(/[^\n]*\n[^\n]*new update[^\n]*\n[^\n]*\n[^\n]*/g));
const l = page.getByText(/new update/).first(); if (await l.count()) { await l.scrollIntoViewIfNeeded(); await snap(page, 'parent-prd-trace-X-199', '02-banner-after-revoke'); }
for (let i = 0; i < 3; i++) console.log((await api('POST', '/rest/v1/rpc/get_parent_attendance_sessions', { target_child: kabir, target_day: '2026-12-06', after_start: null, after_id: null }, page.__token)).text.slice(0, 120));
await browser.close();
