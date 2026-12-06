import { expect, test, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { login } from '../../../../e2e/support/backend';
import { claim, coachDevice, familiesStore, invite, openFamilies, PARENT, parentDevice, sendUpdate, signInParent } from '../../e2e/families-two-device';
// V3 families screens: app (two fictional devices, shared fixture store) and prototype v4 views families, invite, pview; 412x915 @2x into ./screens.
const shots = path.join(__dirname, 'screens');
const snap = async (page: Page, name: string) => { await page.waitForTimeout(300); await page.screenshot({ path: path.join(shots, name), fullPage: true }); };

test('app V3 families, invite, pview and parent inbox', async ({ browser }) => {
  test.setTimeout(180_000);
  const store = familiesStore(), use = { baseURL: 'http://127.0.0.1:18081', viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 };
  const [cc, pc] = [await browser.newContext(use), await browser.newContext(use)];
  const coach = await coachDevice(cc, store); await login(coach); await expect(coach.getByRole('tab', { name: 'Today', exact: true })).toBeVisible();
  await sendUpdate(coach, 'Fictional Ria', 'Fictional Ria shaped a small clay bowl and smoothed the rim.');
  await sendUpdate(coach, 'Fictional Kabir', 'Fictional Kabir painted a kite with three colours.');
  await openFamilies(coach); await expect(coach.getByText('2 updates held for 2 families.', { exact: true })).toBeVisible(); await snap(coach, 'app-families-held.png');
  await coach.getByRole('button', { name: "Invite Fictional Ria's family", exact: true }).click(); await expect(coach.getByRole('heading', { name: 'Fictional Ria', exact: true })).toBeVisible();
  await snap(coach, 'app-invite-not-invited.png');
  const code = await invite(coach); await snap(coach, 'app-invite-code.png');
  const parent = await parentDevice(pc, store, PARENT, 'https://push.example.test/send/fictional-parent-phone'); await signInParent(parent, PARENT.email);
  await claim(parent, code, 'Ria'); await parent.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).check();
  await parent.getByRole('button', { name: 'Request coach approval', exact: true }).click(); await parent.getByRole('tab', { name: 'Parent Home', exact: true }).click();
  await expect(parent.getByText('Waiting for coach approval', { exact: true })).toBeVisible(); await snap(parent, 'parent-waiting-for-approval.png');
  await coach.getByRole('button', { name: 'Refresh Parent requests', exact: true }).click(); await expect(coach.getByText('Parent’s child: Ria · birth date: not provided', { exact: true })).toBeVisible();
  await snap(coach, 'app-invite-claim-waiting.png');
  await coach.getByRole('checkbox', { name: 'I verified the guardian and child match for Fictional Ria', exact: true }).click();
  await coach.getByRole('button', { name: 'Approve Parent connection for Fictional Ria', exact: true }).click(); await expect(coach.getByText('Connected. 1 held update delivered.', { exact: true })).toBeVisible();
  await parent.reload(); const update = parent.getByText('Fictional Ria shaped a small clay bowl and smoothed the rim.', { exact: true }); await expect(update).toBeVisible();
  await update.scrollIntoViewIfNeeded(); await parent.waitForTimeout(300); await parent.screenshot({ path: path.join(shots, 'parent-inbox-update.png') });
  await openFamilies(coach); await expect(coach.getByText('1 of 2 families connected', { exact: true })).toBeVisible(); await snap(coach, 'app-families-connected.png');
  await coach.getByRole('button', { name: "Open Fictional Ria's family", exact: true }).click(); await expect(coach.getByText('New update from your coach', { exact: true })).toBeVisible(); await expect(coach.getByRole('heading', { name: 'Fictional Ria · Fictional Clay Class', exact: true })).toBeVisible(); await snap(coach, 'app-pview-connected.png');
  await coach.getByRole('button', { name: 'Disconnect parent', exact: true }).click(); await snap(coach, 'app-disconnect-confirm.png');
  await coach.getByRole('button', { name: "‹ All families", exact: true }).click();
  await coach.getByRole('button', { name: "Invite Fictional Kabir's family", exact: true }).click(); await expect(coach.getByText(/they see nothing/)).toBeVisible(); await snap(coach, 'app-pview-not-connected.png');
  await Promise.all([cc.close(), pc.close()]);
});

test('prototype v4 families, invite, pview', async ({ page }) => {
  // A throw-away COPY of the prototype (not committed, source untouched) exposes its actions for driving, as in the V2 capture.
  const src = readFileSync(path.resolve(__dirname, '../../../../docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html'), 'utf8');
  const hook = 'const A={},V={},T={};'; expect(src).toContain(hook);
  const copy = path.join(mkdtempSync(path.join(tmpdir(), 'v4proto-')), 'v4.html');
  writeFileSync(copy, src.replace(hook, hook + 'window.__X={A,draw:()=>draw(),nav:(...a)=>nav(...a),S:()=>S};'));
  await page.setViewportSize({ width: 412, height: 915 }); await page.goto(pathToFileURL(copy).href);
  await page.waitForSelector('#phone'); await page.evaluate(() => { (window as any).__X.A.freego(); (window as any).__X.draw(); }); await page.waitForTimeout(400);
  const shot = async (name: string) => { await page.waitForTimeout(300); await page.locator('#phone').screenshot({ path: path.join(shots, name) }); };
  const run = (js: string) => page.evaluate(`(x=>{${js};x.draw()})(window.__X)`);
  await run("x.nav('families')"); await shot('v4-families.png');
  const kid = await page.evaluate(() => { const S = (window as any).__X.S(); return S.students.find((s: any) => !s.archived && (s.link || 'Not invited') === 'Not invited')?.id as string; });
  await run(`x.nav('invite','${kid}')`); await shot('v4-invite-not-invited.png');
  await run(`x.A.invsend('${kid}');x.A.pclaim('${kid}');x.nav('invite','${kid}')`); await shot('v4-invite-claim-waiting.png');
  await run(`x.A.papprove('${kid}');x.nav('invite','${kid}')`); await shot('v4-invite-approved.png');
  await run(`x.nav('pview','${kid}')`); await shot('v4-pview-connected.png');
  const other = await page.evaluate(k => { const S = (window as any).__X.S(); return S.students.find((s: any) => !s.archived && s.id !== k && (s.link || 'Not invited') === 'Not invited')?.id as string; }, kid);
  await run(`x.nav('pview','${other}')`); await shot('v4-pview-not-connected.png');
});
