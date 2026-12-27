// The other states of V6-SCR-03 and 04, compared with the locked prototype: subject search (V6-ACT-08, 09), "up to 3" (V6-ACT-07),
// an invite (V6-ACT-22 to 24), an academy just joined and unlinking it (V6-ACT-26), and a search that finds nothing.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { differences, measure, prototype } from './compare';
import { big } from './touch';
const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
const CODE = 'a'.repeat(64);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const subject = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true });
const sent = (page: Page) => page.evaluate(() => (window as any).__rpc as [string, any][]);

async function newCoach(page: Page) {
  await backend(page, { academy: false });
  // The academy functions, answered inside the page (this wraps the fixture's own fetch). Fictional data only.
  await page.addInitScript(() => {
    const w = window as any, inner = w.fetch;
    w.__rpc = []; let joined = false; const asked: { academy_name: string; area: string }[] = [];
    const answers: Record<string, unknown> = {
      invite_preview: { status: 'valid', academy_name: 'Sunrise Arts Academy', area: 'Indiranagar' },
      accept_coach_invite: { academy_id: 'linked-academy', academy_name: 'Sunrise Arts Academy', profile: null },
      my_academy_links: [], end_academy_link: true, academy_lookup: [], request_academy_link: 'requested', my_academy_link_requests: [],
    };
    w.fetch = (i: any, o: any) => {
      const name = String(i?.url ?? i).split('/rpc/')[1];
      if (!name || !(name in answers)) return inner(i, o);
      w.__rpc.push([name, JSON.parse(o?.body ?? '{}')]);
      if (name === 'accept_coach_invite') joined = true;
      const body = JSON.parse(o?.body ?? '{}');
      if (name === 'academy_lookup') answers[name] = body.p_query === 'Sunrise' ? [{ name: 'Sunrise Arts Academy', area: 'Indiranagar' }, { name: 'Sunrise Gym Hub', area: 'Whitefield' }] : [];
      if (name === 'request_academy_link' && w.__refuse) return Promise.resolve(new Response(JSON.stringify({ code: '42501', message: 'Not available' }), { status: 403, headers: { 'Content-Type': 'application/json' } }));
      if (name === 'request_academy_link') { asked.push({ academy_name: body.p_name, area: body.p_area }); answers[name] = 'requested'; }
      if (name === 'my_academy_link_requests') answers[name] = asked;
      if (name === 'end_academy_link') joined = false;
      if (name === 'my_academy_links') answers[name] = joined ? [{ id: 'link-1', academy_name: 'Sunrise Arts Academy', status: 'active' }] : [];
      return Promise.resolve(new Response(JSON.stringify(answers[name]), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    };
  });
  await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click(); await expect(page.getByTestId('v6-profile')).toBeVisible();
  await expect(page.getByTestId('v6-toast')).toHaveCount(0);
  await page.getByLabel('Name', { exact: true }).fill('Ananya'); await subject(page, 'Drawing & Art').click();
}
const toAcademy = async (page: Page) => { await button(page, 'Continue').click(); await expect(page.getByTestId('v6-academy')).toBeVisible(); };
const profileV6 = async (v6: Page) => v6.evaluate(() => document.querySelector('#p1 input')!.setAttribute('aria-label', 'Name'));
async function same(page: Page, v6: Page, id: 'profile' | 'academy', info: { outputPath: (n: string) => string }) {
  await page.mouse.move(0, 0);
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, `[data-testid=v6-${id}]`), PHONE_OWN)).toEqual([]);
}

test('subject search matches V6, and choosing from it closes it', async ({ page, browser }, info) => {
  await newCoach(page); await button(page, '+ Other').click();
  const v6 = await prototype(browser, 'b_profile', { state: 'S.otherOpen=true' }); await profileV6(v6);
  for (const p of [page, v6]) await p.addStyleTag({ content: 'svg image{visibility:hidden}' }); // the button bar cuts the two faces, which stand up to 2 points apart (allowed); setup.spec.ts compares them whole
  await same(page, v6, 'profile', info);
  await page.getByLabel('Search subjects', { exact: true }).fill('cri'); await subject(page, 'Cricket').click();
  await expect(page.getByLabel('Search subjects', { exact: true })).toHaveCount(0); await expect(subject(page, 'Cricket ✓')).toBeVisible();
});
test('a fourth subject is refused with the V6 short message over the screen', async ({ page, browser }, info) => {
  await newCoach(page); await subject(page, 'Phonetics & Reading').click(); await subject(page, 'Gymnastics').click();
  // The prototype is opened first: both messages leave by themselves after 2.3 s.
  const v6 = await prototype(browser, 'b_profile', { state: "S.teach=['drawing','phonetics','gym']" }); await profileV6(v6);
  await subject(page, 'Football').click(); await expect(page.getByTestId('v6-toast')).toHaveText('You can choose up to 3');
  await v6.evaluate("toast(1,'You can choose up to 3')"); await profileV6(v6);
  await v6.evaluate(() => document.querySelectorAll('#p1 .toast').forEach(e => e.getAnimations().forEach(x => x.finish()))); // V6 fades it in
  await same(page, v6, 'profile', info);
  await expect(page.getByTestId('v6-toast')).toHaveCount(0);
});
test('an invite shows the V6 card; joining lists the academy, and Unlink takes it away', async ({ page, browser }, info) => {
  await newCoach(page); await toAcademy(page);
  await page.evaluate(code => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => code } }); }, CODE);
  await button(page, 'Paste').click();
  await button(page, 'Not this one?').click(); await expect(button(page, 'Join academy')).toHaveCount(0);
  await button(page, 'Paste').click();
  await expect(button(page, 'Join academy')).toBeVisible();
  await page.getByLabel('Academy name, code or link', { exact: true }).blur();
  const v6 = await prototype(browser, 'b_academy', { state: 'S.acad.inv=true' });
  await v6.evaluate(code => { (document.querySelector('#p1 #acq') as HTMLInputElement).value = code; document.querySelector('#p1 [data-a=paste]')!.remove(); }, CODE);
  await same(page, v6, 'academy', info);
  await page.screenshot({ path: info.outputPath('invite.png') });
  await big(page, ['Join academy', 'Not this one?']);
  await button(page, 'Join academy').click();
  await expect(button(page, 'Unlink')).toBeVisible();
  const linked = await prototype(browser, 'b_academy', { state: "S.acad.linked=['Sunrise Arts Academy'];S.acad.q='Sunrise Arts'" });
  await page.getByLabel('Academy name, code or link', { exact: true }).fill('Sunrise Arts'); await page.getByLabel('Academy name, code or link', { exact: true }).blur();
  await page.waitForTimeout(700); // the search waits for typing to stop
  await same(page, linked, 'academy', info);
  await big(page, ['Unlink']);
  // Refused first, then done: nothing still says "Not unlinked" (QA-DEF-13755).
  await page.evaluate(() => { const w = window as any, inner = w.fetch; let once = true; w.fetch = (i: any, o: any) => (once && String(i?.url ?? i).endsWith('/rpc/end_academy_link') ? (once = false, Promise.resolve(new Response('{"code":"P0001","message":"Fictional refusal"}', { status: 400, headers: { 'Content-Type': 'application/json' } }))) : inner(i, o)); });
  await button(page, 'Unlink').click(); await expect(page.getByText('Not unlinked')).toBeVisible();
  await button(page, 'Unlink').click(); await expect(button(page, 'Unlink')).toHaveCount(0); await expect(page.getByText('Not unlinked')).toHaveCount(0);
  expect((await sent(page)).filter(([n]) => n === 'end_academy_link')).toEqual([['end_academy_link', { target_link: 'link-1' }]]);
});
test('a search that finds nothing says what to do, as V6 does; two letters search nothing', async ({ page, browser }, info) => {
  await newCoach(page); await toAcademy(page);
  const box = page.getByLabel('Academy name, code or link', { exact: true });
  await box.fill('zz'); await page.waitForTimeout(700);
  expect((await sent(page)).filter(([n]) => n === 'academy_lookup')).toEqual([]);
  await box.fill('zzz'); await expect(page.getByText('No academy found. Ask the academy for an invite link or code.', { exact: true })).toBeVisible(); await box.blur();
  const v6 = await prototype(browser, 'b_academy', { state: "S.acad.q='zzz'" });
  await same(page, v6, 'academy', info);
});
// V6-ACT-25: Link on a search result asks the academy; nothing is joined until its owner approves.
test('search results match V6; Link sends a request and shows that it is waiting, also after coming back', async ({ page, browser }, info) => {
  await newCoach(page); await toAcademy(page);
  const box = page.getByLabel('Academy name, code or link', { exact: true });
  await box.fill('Sunrise'); await expect(button(page, 'Link')).toHaveCount(2); await box.blur();
  const v6 = await prototype(browser, 'b_academy', { state: "S.acad.q='Sunrise'" });
  await same(page, v6, 'academy', info);
  expect.soft((await button(page, 'Link').count())).toBe(2); await button(page, 'Link').first().scrollIntoViewIfNeeded();
  await button(page, 'Link').first().click();
  await expect(page.getByText('Requested', { exact: true })).toBeVisible(); await expect(button(page, 'Link')).toHaveCount(1);
  await expect(page.getByText('The academy owner needs to approve it.', { exact: true })).toBeVisible();
  expect((await sent(page)).filter(([n]) => n === 'request_academy_link')).toEqual([['request_academy_link', { p_name: 'Sunrise Arts Academy', p_area: 'Indiranagar' }]]);
  expect((await sent(page)).filter(([n]) => n === 'accept_coach_invite')).toEqual([]);
  await button(page, 'Back').click(); await button(page, 'Continue').click();
  await expect(page.getByText('Sunrise Arts Academy', { exact: true })).toBeVisible(); await expect(page.getByText('Requested', { exact: true })).toBeVisible();
});
test('a coach who asked, and then joins by the invite, waits for nobody (QA-DEF-14003)', async ({ page }) => {
  await newCoach(page); await toAcademy(page); const box = page.getByLabel('Academy name, code or link', { exact: true }), waits = page.getByText('The academy owner needs to approve it.', { exact: true });
  await box.fill('Sunrise'); await button(page, 'Link').first().click(); await expect(waits).toBeVisible();
  await page.evaluate(() => { (window as any).__refuse = true; }); await button(page, 'Link').first().click(); await expect(page.getByText('Not sent', { exact: false })).toBeVisible();
  await box.fill(CODE); await button(page, 'Join academy').click(); await expect(button(page, 'Unlink')).toBeVisible(); await expect(waits).toHaveCount(0); await expect(page.getByText('Not sent', { exact: false })).toHaveCount(0);
});
test('a request the academy list cannot answer, as with two academies that look the same, says to ask for the link and blames no connection (QA-DEF-13489)', async ({ page }) => {
  await newCoach(page); await toAcademy(page); await page.evaluate(() => { (window as any).__refuse = true; }); await page.getByLabel('Academy name, code or link', { exact: true }).fill('Sunrise');
  await expect(button(page, 'Link')).toHaveCount(2); await button(page, 'Link').first().click();
  await expect(page.getByText(/To join one, ask the academy for its invite link or code\./).first()).toBeVisible(); await expect(page.getByText(/Check your connection/)).toHaveCount(0); await expect(page.getByText('Requested', { exact: true })).toHaveCount(0);
  // QA-DEF-13571: once a request is sent, nothing says any more that it was not.
  await expect(page.getByText('Not sent', { exact: false })).toBeVisible(); await page.evaluate(() => { (window as any).__refuse = false; }); await button(page, 'Link').first().click(); await expect(page.getByText('Requested', { exact: true })).toBeVisible(); await expect(page.getByText('Not sent', { exact: false })).toHaveCount(0);
});
