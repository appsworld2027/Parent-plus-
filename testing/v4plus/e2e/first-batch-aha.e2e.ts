// V4+ W2.9 first-batch "aha" journeys (lane QA-E2E, P141), flag on, local stack, fictional data only.
// Assertions come from docs/product/coach-v4plus/03-MODULE-SPECS.md (M2 theme 2.01/2.04/2.05, M3 Today activation
// 3.01–3.09/3.13, M4 schedule observations 4.01, P12 physical safety) and the V4+ prototype personas, not from the
// builders' tests. V4P-W2-E2E-03..07 and -12 are regression tests for defects P141-D1, D2 and D4 (fixed on root, 15 Dec).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { gymnastics } from '../../../src/curriculum/packs/gymnastics';
import { ANANYA, ARJUN, NEHA, seedCoach, signIn, storedPersona, v4plusCalls, type Coach } from './fixtures/coaches';

// A first visit with three viewport screenshots takes about 27 s locally; leave room on slower CI runners.
test.describe.configure({ timeout: 90_000 });
const PEACH = 'rgb(245, 198, 162)'; // #F5C6A2 drawing (2.01, 2.05)
const LAVENDER = 'rgb(205, 187, 235)'; // #CDBBEB phonetics
const MINT = 'rgb(174, 223, 200)'; // #AEDFC8 gymnastics
const HEADLINES: Record<string, string[][]> = {
  ananya: [['Little strokes.', 'Big imagination.'], ['One line at a time.', 'A world of colour.'], ['Small hands.', 'Bold ideas.']],
  neha: [['Little sounds.', 'Big discoveries.'], ['One sound at a time.', 'A world of words.'], ['Listen. Discover.', 'Say it proud.']],
  arjun: [['Small moves.', 'Big confidence.'], ['Find your balance.', 'Grow your strength.'], ['Step by step.', 'Move with confidence.']],
};

const feed = (page: Page) => ({
  eyebrow: page.getByText('YOUR CLASSES ARE READY', { exact: true }),
  celebration: page.getByText("Look what you've set up.", { exact: true }),
  gotIt: page.getByRole('button', { name: 'Got it', exact: true }).or(page.getByText('Got it', { exact: true })).first(),
  makeItYours: page.getByRole('button', { name: 'Make it yours', exact: true }),
  nextClass: page.getByTestId('batch-ribbon'), // FB18 B: the blue batch ribbon replaces the "Your next class" card
  peek: page.getByText(/^Peek at your plan\b/), // 3.04 wording, now the second line of the ribbon
  tryThis: page.getByTestId('suggested-activity'), // FB18 B (D6): the "Suggested activity" bubble, no longer a card
  roadmap: page.getByText(/^A month of .+ awaits$/),
  pageTeaser: page.getByText('Your own page', { exact: true }),
  glance: page.getByText('A little look at your coaching world', { exact: true }),
  observations: page.getByText('OBSERVATION', { exact: true }),
  oneMinute: page.getByText('Run one-minute class', { exact: true }).first(),
});
const top = async (l: Locator) => (await l.first().boundingBox())!.y;
// Evidence names follow qa/ai-qa/templates/QA_AGENT_PROMPT.md: <test_id>--<step>.png (plus the viewport width).
async function shoot(page: Page, info: { attach: (n: string, o: { body: Buffer; contentType: string }) => Promise<void> }, testId: string, step: string) {
  const name = `${testId}--${step}`;
  for (const width of [390, 1024, 1500]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(300);
    const dir = process.env.V4PLUS_E2E_SHOTS; // optional: also write the files (PR evidence)
    await info.attach(`${name}-${width}`, { body: await page.screenshot({ fullPage: true, ...(dir ? { path: `${dir}/${name}-${width}.png` } : {}) }), contentType: 'image/png' });
  }
  await page.setViewportSize({ width: 412, height: 915 });
}
async function openToday(page: Page, coach: Coach) {
  await seedCoach(page, coach);
  await signIn(page);
  await expect(feed(page).eyebrow).toBeVisible({ timeout: 20_000 });
}
// Shared first-visit checks for every persona (3.01, 3.02, 3.03, 2.01, M3 order).
async function firstVisit(page: Page, coach: Coach, accent: string, classesAWeek: number) {
  const f = feed(page);
  // 3.01 one-time celebration, 3.02 everything exists without further input.
  await expect(f.celebration).toBeVisible();
  await expect(page.getByText(`${classesAWeek} ${classesAWeek === 1 ? 'class' : 'classes'} a week. Your next-class plan, a new idea and a private page draft are waiting.`, { exact: true })).toBeVisible();
  // 2.04 / 3.03 pack headline (two lines) from the coach's own pack.
  const body = await page.locator('body').innerText();
  expect(HEADLINES[coach.key].some(([a, b]) => body.includes(`${a}\n${b}`)), `one of the ${coach.key} pack headlines is shown`).toBe(true);
  await expect(page.locator('svg').first()).toBeVisible(); // avatar illustration (2.02: SVG, no photo)
  // 2.01 the pack accent applies with no extra step.
  await expect(feed(page).makeItYours).toHaveCSS('background-color', accent); // FB18 B: the button inside the panel carries the accent
  // 3.02 the next-class plan, Try This, roadmap teaser, page draft and glance are there.
  for (const l of [f.nextClass, f.peek, f.tryThis, f.roadmap, f.pageTeaser, f.glance]) await expect(l.first()).toBeVisible();
  // 3.09 at most two observations on Today.
  expect(await f.observations.count()).toBeLessThanOrEqual(2);
  // FB18 B order (flag on): Suggested activity bubble and batch ribbon at the very top → hero → roadmap teaser → page teaser → glance → observations, all above V4 class work.
  const ys = [await top(f.tryThis), await top(f.nextClass), await top(f.eyebrow), await top(f.roadmap), await top(f.pageTeaser), await top(f.glance)];
  if (await f.observations.count()) ys.push(await top(f.observations));
  expect(ys, 'M3 feed order').toEqual([...ys].sort((a, b) => a - b));
  expect(ys[ys.length - 1]).toBeLessThan(await top(f.oneMinute));
}

test.describe('W2.9 first-batch aha — Ananya (drawing, 3 batches Mon/Wed/Fri 4, 5, 6 PM)', () => {
  test('V4P-W2-E2E-01 Ananya first visit: celebration once, drawing theme and copy, full feed in M3 order, observation names her batches', async ({ page }, info) => {
    await openToday(page, ANANYA);
    await firstVisit(page, ANANYA, PEACH, 9);
    // 3.04 next class: day, time and batch on the ribbon (her first class after today is a Mon/Wed/Fri at 16:00).
    await expect(page.getByText(/^(Monday|Wednesday|Friday), \d{1,2} [A-Z][a-z]{2} · 16:00 · Fictional Watercolour 4 PM$/)).toBeVisible();
    // 3.06 the roadmap teaser uses the drawing month theme.
    await expect(page.getByText('A month of creativity awaits', { exact: true })).toBeVisible();
    // 4.01 back-to-back classes (gap < 10 min) are named with their days, once.
    const breathing = page.getByText('A little breathing room?', { exact: true });
    await expect(breathing).toHaveCount(1);
    await expect(page.getByText('Fictional Watercolour 4 PM, Fictional Sketching 5 PM and Fictional Drawing 6 PM run back to back on Monday, Wednesday and Friday. Explore a short transition between classes.', { exact: true })).toBeVisible();
    // Nothing in the feed says "available" for unscheduled time (M4 rule).
    expect(await page.getByText(/\bavailable\b/i).count()).toBe(0);
    await shoot(page, info, 'V4P-W2-E2E-01', 'first-visit');

    // 3.01 the celebration is stored once and not shown on the next visit.
    await feed(page).gotIt.click();
    await expect(feed(page).celebration).toHaveCount(0);
    expect((await storedPersona(page))?.prefs.celebratedAt, 'celebratedAt stored through coach_persona_save').toBeTruthy();
    const writes = (await v4plusCalls(page)).filter(c => c.includes('celebratedAt')).length;
    expect(writes).toBeGreaterThanOrEqual(1);
    await page.reload();
    await expect(feed(page).nextClass).toBeVisible({ timeout: 20_000 });
    await expect(feed(page).celebration).toHaveCount(0);
    await expect(feed(page).eyebrow).toBeVisible(); // the hero stays; only the one-time card is gone
    expect((await v4plusCalls(page)).filter(c => c.includes('celebratedAt')).length, 'no new celebration on the next visit').toBe(writes);
  });

  test('V4P-W2-E2E-02 Ananya "Not now" hides a discovery card and it stays hidden after a reload (3.13)', async ({ page }) => {
    await openToday(page, ANANYA);
    const card = page.getByText('A month of creativity awaits', { exact: true });
    await expect(card).toBeVisible();
    // The "Not now" inside the roadmap teaser card (the card is the nearest ancestor holding both texts).
    const roadmapCard = page.locator('div').filter({ has: card }).filter({ has: page.getByText('Not now', { exact: true }) }).last();
    await roadmapCard.getByText('Not now', { exact: true }).click();
    await expect(card).toHaveCount(0);
    expect(JSON.stringify((await storedPersona(page))?.prefs.dismissed ?? []), 'dismissal stored').toContain('roadmap');
    await page.reload();
    await expect(feed(page).nextClass).toBeVisible({ timeout: 20_000 });
    await expect(card).toHaveCount(0);
  });

  test('V4P-W2-E2E-08 Ananya "Not now" lasts 7 days: hidden on day 6, back on day 8 (3.13)', async ({ page }) => {
    const T = Date.parse('2026-12-14T06:30:00Z'); // Monday 12:00 Asia/Kolkata
    await page.clock.install({ time: new Date(T) });
    await openToday(page, ANANYA);
    const card = page.getByText('A month of creativity awaits', { exact: true });
    const roadmapCard = page.locator('div').filter({ has: card }).filter({ has: page.getByText('Not now', { exact: true }) }).last();
    await roadmapCard.getByText('Not now', { exact: true }).click();
    await expect(card).toHaveCount(0);
    await page.clock.setSystemTime(new Date(T + 6 * 86_400_000));
    await page.reload();
    await expect(feed(page).nextClass).toBeVisible({ timeout: 20_000 });
    await expect(card, 'still hidden on day 6').toHaveCount(0);
    await page.clock.setSystemTime(new Date(T + 8 * 86_400_000));
    await page.reload();
    await expect(feed(page).nextClass).toBeVisible({ timeout: 20_000 });
    await expect(card, 'back on day 8').toBeVisible();
  });

  test('V4P-W2-E2E-03 the hero greets Ananya by first name (2.04, 3.03)', async ({ page }) => {
    await openToday(page, ANANYA);
    expect(await v4plusCalls(page)).toContain('GET profiles.display_name');
    await expect(page.getByText(/^Hi Ananya\./)).toBeVisible({ timeout: 5_000 });
  });

  for (const [id, label, open, heading] of [
    ['04', 'Peek at your plan opens the plan (3.04)', (p: Page) => feed(p).peek.click(), 'Your suggested session'],
    ['05', 'Try This opens the idea screen (3.05)', (p: Page) => feed(p).tryThis.click(), 'Try this out'],
    ['06', 'the roadmap teaser opens the roadmap (3.06)', (p: Page) => feed(p).roadmap.click(), 'Your next four weeks'],
    ['07', 'the glance and observations open the insights screen (3.09)', (p: Page) => feed(p).glance.click(), 'Your coaching at a glance'],
  ] as const) {
    test(`V4P-W2-E2E-${id} Ananya: ${label}`, async ({ page }) => {
      await openToday(page, ANANYA);
      await open(page);
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible({ timeout: 5_000 });
      await expect(page.getByText('Attendance opens on the class day.')).toHaveCount(0);
    });
  }
});


test.describe('W2.9 first-batch aha — Neha (phonetics, 1 batch Mon 4 PM)', () => {
  test('V4P-W2-E2E-10 Neha first visit: phonetics theme and copy, singular "1 class a week", no multi-batch observations', async ({ page }, info) => {
    await openToday(page, NEHA);
    await firstVisit(page, NEHA, LAVENDER, 1);
    await expect(page.getByText(/^Monday, \d{1,2} [A-Z][a-z]{2} · 16:00 · Fictional Jolly Phonics$/)).toBeVisible();
    await expect(page.getByText('A month of sound adventures awaits', { exact: true })).toBeVisible();
    // 4.01 and the prep-reuse observation need two or more classes or batches: never for a single Monday batch.
    await expect(page.getByText('A little breathing room?', { exact: true })).toHaveCount(0);
    await expect(page.getByText(/^Prepare once\./)).toHaveCount(0);
    // Content never borrows another pack's words (drawing, gymnastics).
    expect(await page.getByText(/creativity|movement awaits|brush|balance/i).count()).toBe(0);
    await shoot(page, info, 'V4P-W2-E2E-10', 'first-visit');
  });

  test('V4P-W2-E2E-11 Neha with a batch but no class days: "Add your class days to see your next plan" (3.04 empty state)', async ({ page }) => {
    await seedCoach(page, NEHA, { noClasses: true });
    await signIn(page);
    await expect(page.getByText('Add your class days to see your next plan', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(feed(page).peek).toHaveCount(0);
    await expect(page.getByText(/· 16:00 · Fictional Jolly Phonics$/)).toHaveCount(0);
  });

  test('V4P-W2-E2E-12 with no class days the celebration does not promise a next-class plan (3.01, 3.04)', async ({ page }) => {
    await seedCoach(page, NEHA, { noClasses: true });
    await signIn(page);
    await expect(page.getByText('Add your class days to see your next plan', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/^0 classes a week\./)).toHaveCount(0, { timeout: 2_000 });
    await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toHaveCount(0, { timeout: 2_000 });
  });
});

// P12 / G+1 safety gate (03-MODULE-SPECS P12; ACCEPTANCE V4P-W2-L1-17, V4P-W2-L4-12): with the age band and equipment
// unknown, a physical pack shows only ground-level content made for every age band, within open floor space and mats.
const ALL_BANDS = ['3-5', '6-8', '9-12'];
const GROUND = ['open floor space', 'mats'];
const safe = (x: { ageBands: string[]; equipment: string[] }) => ALL_BANDS.every(b => x.ageBands.includes(b)) && x.equipment.every(e => GROUND.includes(e));
const SAFE_PLANS = gymnastics.sessionTemplates.filter(safe).map(t => t.title);
const SAFE_IDEAS = gymnastics.activities.filter(safe).map(a => a.title);
const UNSAFE = [...gymnastics.sessionTemplates, ...gymnastics.activities].filter(x => !safe(x)).map(x => x.title);

async function planAndIdea(page: Page) {
  // FB18 B: Today no longer prints the plan or idea title; the idea title is the bubble's name and the plan title is on the plan screen.
  const idea = ((await feed(page).tryThis.first().getAttribute('aria-label')) ?? '').replace(/^Suggested activity: /, '').trim();
  await feed(page).peek.first().click();
  await expect(page.getByRole('heading', { name: 'Your suggested session', exact: true })).toBeVisible({ timeout: 15_000 });
  const planText = await page.locator('body').innerText();
  const plan = [...SAFE_PLANS, ...UNSAFE].find(t => planText.includes(t)) ?? '';
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(feed(page).eyebrow).toBeVisible({ timeout: 15_000 });
  return { plan, idea };
}

test.describe('W2.9 first-batch aha — Arjun (gymnastics, 2 batches Tue/Thu, safety gated)', () => {
  test('V4P-W2-E2E-20 Arjun first visit: gymnastics theme and copy, back-to-back and prep-reuse observations', async ({ page }, info) => {
    await openToday(page, ARJUN);
    await firstVisit(page, ARJUN, MINT, 4);
    await expect(page.getByText(/^(Tuesday|Thursday), \d{1,2} [A-Z][a-z]{2} · 17:00 · Fictional Gymnastics Juniors$/)).toBeVisible();
    await expect(page.getByText('A month of movement awaits', { exact: true })).toBeVisible();
    await expect(page.getByText('Fictional Gymnastics Juniors and Fictional Gymnastics Seniors run back to back on Tuesday and Thursday. Explore a short transition between classes.', { exact: true })).toBeVisible();
    await expect(page.getByText('Prepare once. Adapt twice.', { exact: true })).toBeVisible(); // two batches (not "Adapt twice times.")
    await shoot(page, info, 'V4P-W2-E2E-20', 'first-visit');
  });

  test('V4P-W2-E2E-21 Arjun safety gate: over 60 days, the plan and Try This are only ground-level, all-ages items (P12, G+1)', async ({ browser }) => {
    expect(SAFE_PLANS.length).toBeGreaterThan(0);
    expect(SAFE_IDEAS.length).toBeGreaterThan(0);
    const seen: { plan: string; idea: string }[] = [];
    for (let day = 0; day <= 60; day += 10) {
      const context = await browser.newContext({ viewport: { width: 412, height: 915 } });
      const page = await context.newPage();
      await page.clock.install({ time: new Date(Date.parse('2026-12-14T06:30:00Z') + day * 86_400_000) });
      await openToday(page, ARJUN);
      const got = await planAndIdea(page);
      seen.push(got);
      expect(SAFE_PLANS, `day +${day}: plan "${got.plan}" is ground-level for every age`).toContain(got.plan);
      expect(SAFE_IDEAS, `day +${day}: Try This "${got.idea}" is ground-level for every age`).toContain(got.idea);
      const text = await page.locator('body').innerText();
      for (const title of UNSAFE) expect(text.includes(title), `day +${day}: gated item "${title}" not on Today`).toBe(false);
      expect(text).not.toMatch(/\b(plank|bridge|crab|cartwheel|handstand|somersault)\b/i);
      await context.close();
    }
    test.info().annotations.push({ type: 'sampled', description: JSON.stringify(seen) });
  });

  test('V4P-W2-E2E-22 Arjun after his classes ended unmarked: the urgent item renders above the hero (3.14)', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-15T14:00:00Z') }); // Tuesday 19:30 Asia/Kolkata
    await seedCoach(page, ARJUN, { fromDay: 0 });
    await signIn(page);
    // Prototype V4+ urgent card: title "Mark today’s attendance", description "Your class has finished". #454 counts
    // classes instead ("Mark attendance for 2 classes", its acceptance row V4P-W2-L1-13) with no logged decision (P141-D5,
    // low): accept either wording; 3.14 itself only fixes the position.
    const urgent = page.getByText(/^Mark (today[’']s attendance|attendance for 2 classes)$/);
    await expect(urgent).toBeVisible({ timeout: 20_000 });
    const hero = page.getByText('coachplus.', { exact: true });
    expect(await top(urgent)).toBeLessThan(await top(hero));
  });
});
