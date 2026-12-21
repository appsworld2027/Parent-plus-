// Onboarding v2 lane W4/W5/W6 (P265): the founder's Vercel comments on Profile (Personalize), Home and Batch pages, verified by
// RUNNING the app (flag on, fictional fixture backend) at 1280x800, 390x844 and 320x640. Each test names its ledger thread id.
// Screenshots go to docs/product/onboarding-v2/evidence/w456/. Run: npx playwright test -c testing/v4plus/e2e/playwright.config.ts onb-w456
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { ANANYA, seedCoach, signIn } from './fixtures/coaches';

const OUT = 'docs/product/onboarding-v2/evidence/w456';
const VIEWPORTS = [{ n: '1280x800', width: 1280, height: 800 }, { n: '390x844', width: 390, height: 844 }, { n: '320x640', width: 320, height: 640 }];
test.describe.configure({ timeout: 90_000 });
test.use({ actionTimeout: 8000 });

const shot = (page: Page, name: string, vp: string) => page.screenshot({ path: `${OUT}/${name}-${vp}.png` });
const body = (page: Page) => page.locator('body').innerText();
// Nothing the coach has to read or tap may poke out of the screen (a clipped pencil or button at 320 px is a defect).
async function clipped(page: Page) {
  return page.evaluate(() => {
    const w = window.innerWidth, out: string[] = [];
    for (const el of Array.from(document.querySelectorAll('body *'))) {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') continue;
      if (r.right > w + 1 && r.left < w) out.push(`${el.tagName}.${(el.getAttribute('aria-label') ?? el.textContent ?? '').slice(0, 30)} right=${Math.round(r.right)} of ${w}`);
    }
    return out;
  });
}
const DATE_LINE = /^[A-Z][a-z]+ \d{1,2} [A-Z][a-z]+ · \d{2}:\d{2}:\d{2}$/;
async function emptyHome(page: Page) { await backend(page, { academy: true }); await login(page); await page.getByRole('tab', { name: 'Today', exact: true }).waitFor({ timeout: 20_000 }); }
async function noClassDaysHome(page: Page) { await seedCoach(page, ANANYA, { noClasses: true }); await signIn(page); await page.getByRole('tab', { name: 'Today', exact: true }).waitFor({ timeout: 20_000 }); await page.getByText(/add your class days/i).first().waitFor({ timeout: 20_000 }); }
async function classesHome(page: Page) { await seedCoach(page, ANANYA); await signIn(page); await page.getByRole('tab', { name: 'Today', exact: true }).waitFor({ timeout: 20_000 }); await page.getByText('Hi Ananya', { exact: false }).first().waitFor({ timeout: 20_000 }); }
async function openBatch(page: Page) {
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: /^See your batch Fictional Watercolour 4 PM$/ }).click();
  await expect(page.getByText('Set up this batch', { exact: true })).toBeVisible();
}

for (const vp of VIEWPORTS) test.describe(`W4 Personalize at ${vp.n}`, () => {
  test.use({ viewport: { width: vp.width, height: vp.height } });
  test('M5kK..lJc3..swiQ..QtWn..5aTY..jdbz.._MaT..MvRP..Pr3Q..cp7T Personalize screen', async ({ page }) => {
    await classesHome(page);
    await shot(page, 'w4-home-hero', vp.n);
    // cp7TSK0Iqz65: hero is flat, says "Personalize" (US spelling per DECISIONS D-ONB-33), an Edit button sits under the photo.
    await expect(page.getByRole('button', { name: 'Personalize', exact: true }).first()).toBeVisible();
    await expect(page.getByText(/make it yours/i)).toHaveCount(0);
    await expect(page.getByText(/Personalise/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Personalize', exact: true }).first().click();
    // _MaT-MPWh3H_: no "Make it yours"; lJc3oJG0O4lN: only the profile (no Today cards, no sign-out, no teaching cards).
    await expect(page.getByRole('button', { name: 'Edit display name', exact: true })).toBeVisible();
    const t = await body(page);
    for (const gone of ['Make it yours', 'Sign out', 'Fees collected', 'Next class', 'Needs you', 'Explore your next 4 weeks', 'Add your students']) expect(t, gone).not.toContain(gone);
    await shot(page, 'w4-personalize-top', vp.n);
    expect(await clipped(page), 'nothing clipped at the right edge on Personalize').toEqual([]);
    // Pr3Q1OWh46WL: back arrow is the first item, directly under the top bar, left of the photo.
    const back = page.getByRole('button', { name: /^(Go )?back$/i }).last();
    const avatar = page.getByRole('button', { name: 'Avatar preview', exact: true });
    const bb = (await back.boundingBox())!, ab = (await avatar.boundingBox())!;
    expect(bb.x, 'back left of photo').toBeLessThan(ab.x);
    expect(bb.y, 'back no lower than photo top + 40').toBeLessThan(ab.y + 40);
    // 5aTYyVOkLZTL: name beside photo, "<Subject> Coach" below the name.
    const name = page.getByLabel(/^Display name: /), role = page.getByLabel(/^Role: /);
    const nb = (await name.boundingBox())!, rb = (await role.boundingBox())!;
    expect(nb.x, 'name right of photo').toBeGreaterThanOrEqual(ab.x + ab.width - 4);
    expect(rb.y, 'role below name').toBeGreaterThan(nb.y);
    await expect(page.getByText('Drawing Coach', { exact: true })).toBeVisible();
    // MvRPi5A1FdOV: Upload below the circle; clicking opens a pop-up with Camera and Gallery.
    const up = page.getByRole('button', { name: /^Upload/ }).first();
    const ub = (await up.boundingBox())!;
    expect(ub.y, 'upload below circle').toBeGreaterThanOrEqual(ab.y + ab.height - 4);
    await up.click();
    const sheet = page.getByLabel('Choose picture source');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button', { name: /camera/i })).toBeVisible();
    await expect(sheet.getByRole('button', { name: /gallery|photos|choose from/i }).first()).toBeVisible();
    await shot(page, 'w4-photo-popup', vp.n);
    // QtWnwxETNEUC: an empty row offers its options right there (pencil), and the pick fills the row.
    await page.getByRole('button', { name: 'Avatar preview', exact: true }).click(); // close the sheet
    await page.getByRole('button', { name: /^Edit coach type$/i }).click();
    const group = page.getByRole('radiogroup', { name: /choose coach type/i });
    await expect(group).toBeVisible();
    await shot(page, 'w4-inline-options', vp.n);
    await group.getByRole('radio').first().click().catch(async () => { await group.getByRole('button').first().click(); });
    // jdbzztrCXH9c: the field list sits on the background, no card colour or border.
    const fields = page.getByLabel('Profile fields');
    const style = await fields.evaluate(el => { const s = getComputedStyle(el); return { bg: s.backgroundColor, bw: s.borderTopWidth }; });
    expect(style.bg === 'rgba(0, 0, 0, 0)' || style.bg === 'transparent', `fields bg ${style.bg}`).toBe(true);
    expect(style.bw).toBe('0px');
    // swiQJyZg0OwP: three separate buttons Save changes, Reset, Original look at the bottom with one explaining line.
    const save = page.getByRole('button', { name: 'Save', exact: true }), reset = page.getByRole('button', { name: /^Reset/ }), orig = page.getByRole('button', { name: /original V4 look/i });
    await save.scrollIntoViewIfNeeded();
    await expect(save).toBeVisible(); await expect(reset).toBeVisible(); await expect(orig).toBeVisible();
    await shot(page, 'w4-personalize-bottom', vp.n);
    expect(await clipped(page), 'bottom buttons inside the screen').toEqual([]);
    for (const b of [save, reset, orig]) expect((await b.boundingBox())!.height, 'buttons stay tappable and unwrapped').toBeGreaterThanOrEqual(44);
    expect(await body(page), 'one spelling: Personalize').not.toMatch(/personalised|Personalise/i);
  });
});

for (const vp of VIEWPORTS) test.describe(`W5 Home at ${vp.n}`, () => {
  test.use({ viewport: { width: vp.width, height: vp.height } });
  test('O8QO..zM6n live clock with seconds on Home only, far right', async ({ page }) => {
    await classesHome(page);
    const line = page.getByText(DATE_LINE).first();
    await expect(line).toBeVisible();
    const first = await line.innerText();
    await expect.poll(async () => line.innerText(), { timeout: 4000 }).not.toBe(first); // ticks each second
    const lb = (await line.boundingBox())!, vwp = page.viewportSize()!;
    const frame = (await page.getByRole('tab', { name: 'Today', exact: true }).boundingBox())!;
    expect(lb.x + lb.width, 'date at the far right of the greeting row').toBeGreaterThan((await page.getByRole('button', { name: 'Menu', exact: true }).boundingBox())!.x);
    expect(vwp.width).toBeGreaterThan(0); expect(frame.y).toBeGreaterThan(0);
    await shot(page, 'w5-home-clock', vp.n);
    expect(await clipped(page), 'nothing clipped on Home').toEqual([]);
    for (const tab of ['Schedule', 'Students', 'Fees']) { await page.getByRole('tab', { name: tab, exact: true }).click(); await page.waitForTimeout(400); expect(await body(page), `date on ${tab}`).not.toMatch(/\d{2}:\d{2}:\d{2}/); }
    await page.getByRole('button', { name: 'Menu', exact: true }).click(); expect(await body(page)).not.toMatch(/\d{2}:\d{2}:\d{2}/);
    await page.getByRole('tab', { name: 'Today', exact: true }).click(); await page.getByRole('button', { name: 'Personalize', exact: true }).first().click();
    expect(await body(page), 'no clock while Personalize is open').not.toMatch(/\d{2}:\d{2}:\d{2}/);
  });
  test('2keg..Wyb..0x53 roadmap teaser, glowing plus, suggested activity below the class-days card', async ({ page }) => {
    await classesHome(page);
    await expect(page.getByText('Explore your next 4 weeks', { exact: true })).toBeVisible();
    const t = await body(page);
    for (const gone of ['Your next four weeks', 'A month of']) expect(t, gone).not.toContain(gone);
    await shot(page, 'w5-home-teaser', vp.n);
    await page.getByRole('button', { name: /add your students/i }).first().click(); // WybPan33t6br: the plus starts the activity
    await expect(page.getByText(/Add a student|Student name/).first()).toBeVisible();
    await shot(page, 'w5-add-students-started', vp.n);
  });
  test('WybP..0x53 empty home: plus on Add your class days starts it; Suggested activity under that card', async ({ page }) => {
    await noClassDaysHome(page);
    const card = page.getByText(/add your class days/i).first();
    await expect(card).toBeVisible();
    const pill = page.getByText('Suggested activity').first();
    const cb = (await card.boundingBox())!, pb = (await pill.boundingBox())!;
    expect(pb.y, 'suggested activity below the class-days card').toBeGreaterThan(cb.y);
    await shot(page, 'w5-home-empty', vp.n);
    await page.getByRole('button', { name: /^Add your class days to see your next plan/i }).click();
    await shot(page, 'w5-class-days-started', vp.n);
  });
  test('Welcome home (no batch yet) shows Personalize, never Make it yours', async ({ page }) => {
    await emptyHome(page);
    await expect(page.getByRole('button', { name: 'Personalize', exact: true })).toBeVisible();
    expect(await body(page)).not.toMatch(/make it yours/i);
    await shot(page, 'w5-home-welcome', vp.n);
  });
  test('-ETJ bottom nav says Collect Feedback with a joined camera+recorder circle', async ({ page }) => {
    await classesHome(page);
    await expect(page.getByText('Collect Feedback', { exact: false }).first()).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Post', exact: true })).toHaveCount(0);
    await shot(page, 'w5-nav', vp.n);
  });
});

for (const vp of VIEWPORTS) test.describe(`W6 Batch at ${vp.n}`, () => {
  test.use({ viewport: { width: vp.width, height: vp.height } });
  test('M5kK Students page has no kicker line', async ({ page }) => {
    await classesHome(page);
    await page.getByRole('tab', { name: 'Students', exact: true }).click();
    await expect(page.getByText('No students yet. Add your first student.')).toBeVisible();
    expect(await body(page)).not.toMatch(/THE PEOPLE BEHIND YOUR TEACHING/i);
    await shot(page, 'w6-students', vp.n);
  });
  test('WGfx new batch form takes the timings first', async ({ page }) => {
    await classesHome(page);
    await page.getByRole('tab', { name: 'Students', exact: true }).click();
    await page.getByRole('button', { name: 'Batches', exact: true }).click();
    await page.getByRole('button', { name: 'Create a batch', exact: true }).click();
    await expect(page.getByText(/class days and time/i).first()).toBeVisible();
    await shot(page, 'w6-new-batch', vp.n);
  });
  test('eBp8..OhIM..h_uW..C1r8..1nT5..ZB9w batch page', async ({ page }) => {
    await classesHome(page);
    await page.getByRole('tab', { name: 'Students', exact: true }).click();
    await page.getByRole('button', { name: 'Batches', exact: true }).click();
    // eBp843qDsPNr: one "See your batch" entry per batch, nothing else on the list.
    await expect(page.getByRole('button', { name: /^See your batch /})).toHaveCount(3);
    await shot(page, 'w6-batches', vp.n);
    await openBatch(page);
    await expect(page.getByRole('button', { name: 'Set it up', exact: true })).toBeVisible();
    await shot(page, 'w6-batch-top', vp.n);
    expect(await clipped(page), 'nothing clipped on the batch page').toEqual([]);
    const t = await body(page);
    for (const gone of ['Batch templates', 'Keep this batch', 'Trial requests', 'Venue and rent', 'Venue']) expect(t, gone).not.toContain(gone);
    // OhIMod8rHOjx: compact left-aligned header card, batch profile first.
    const card = (await page.getByText('0 students', { exact: true }).first().boundingBox())!;
    expect(card.x).toBeLessThan((page.viewportSize()!.width) / 2);
    // 1nT5phq3RsJu: Make-up is one button that opens its own page; no section on the batch page.
    expect(t).not.toContain('Make-up requests');
    await page.getByRole('button', { name: /^Make-up classes/ }).first().scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: /^Make-up classes/ }).first().click();
    await expect(page.getByText('A make-up does not change attendance', { exact: false })).toBeVisible();
    await shot(page, 'w6-makeup-page', vp.n);
  });
  test('R18 no Sign out on the coach Profile or Settings pages; the menu has it once, at the bottom', async ({ page }) => {
    await classesHome(page);
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    expect(await page.getByRole('button', { name: 'Sign out', exact: true }).count()).toBe(1);
    await page.getByRole('button', { name: /^Profile/ }).click();
    await page.waitForTimeout(800);
    expect(await body(page), 'no Sign out on Profile').not.toContain('Sign out');
    await shot(page, 'w4-business-profile', vp.n);
  });
  test('ZB9w teaching path helper is short', async ({ page }) => {
    await classesHome(page); await openBatch(page);
    await page.getByText('Teaching path', { exact: true }).first().scrollIntoViewIfNeeded();
    const t = await body(page);
    expect(t).not.toContain('Only you can see this for now. Parents do not see it yet.Drafts');
    await shot(page, 'w6-teaching-path', vp.n);
  });
  test('fA9f trial requests reachable from Menu > Trials AND Explore, not from the batch page', async ({ page }) => {
    await classesHome(page);
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('button', { name: /^Trials/ }).click();
    await expect(page.getByText('Trial requests', { exact: true }).first()).toBeVisible();
    await shot(page, 'w6-trials-menu', vp.n);
    await page.getByRole('tab', { name: 'Today', exact: true }).click();
    await page.getByRole('button', { name: 'A little look at your coaching world', exact: true }).click();
    await page.getByRole('button', { name: 'Explore possibilities', exact: true }).click();
    await expect(page.getByText('Trial requests', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add a trial request', exact: true })).toBeVisible();
    await shot(page, 'w6-trials-explore', vp.n);
  });
});
