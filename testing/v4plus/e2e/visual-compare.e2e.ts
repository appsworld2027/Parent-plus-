// G+1 blocker B4 (lane QA-E2E, P141): the V4+ app screens next to the V4+ prototype
// (docs/product/coach-v4plus/prototype/coach-plus-prototype-v4plus.html), same persona, stage and screen, at 390, 1024
// and 1500 px. Each pair is asserted to render; the images and both screens' visible text are written to
// V4PLUS_E2E_SHOTS (when set) for docs/product/coach-v4plus/G1-VISUAL-COMPARISON.md, which records every difference.
// Fictional data, local stack, flag on.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ANANYA, ARJUN, NEHA, seedCoach, signIn, type Coach } from './fixtures/coaches';

test.describe.configure({ timeout: 120_000 });
const OUT = process.env.V4PLUS_E2E_SHOTS;
const PROTO = pathToFileURL(resolve(__dirname, '../../../docs/product/coach-v4plus/prototype/coach-plus-prototype-v4plus.html')).href;
const WIDTHS = [390, 1024, 1500];
const PERSONA: Record<string, string> = { ananya: '0', neha: '1', arjun: '2' };

type Pair = { id: string; coach: Coach; stage: string; route: string; open?: (p: Page) => Promise<void>; heading: RegExp; urgent?: boolean };
const PAIRS: Pair[] = [
  { id: 'VIS-01-ananya-today', coach: ANANYA, stage: 'first', route: 'today', heading: /YOUR CLASSES ARE READY/ },
  { id: 'VIS-02-neha-today', coach: NEHA, stage: 'first', route: 'today', heading: /YOUR CLASSES ARE READY/ },
  { id: 'VIS-03-arjun-today', coach: ARJUN, stage: 'first', route: 'today', heading: /YOUR CLASSES ARE READY/ },
  { id: 'VIS-04-arjun-urgent', coach: ARJUN, stage: 'after', route: 'today', heading: /Mark (today[’']s attendance|attendance for \d+ class)/, urgent: true },
  { id: 'VIS-05-ananya-plan', coach: ANANYA, stage: 'first', route: 'plan', open: p => p.getByText(/^Peek at your plan\b/).click(), heading: /Your suggested session/ },
  { id: 'VIS-06-ananya-try-this', coach: ANANYA, stage: 'first', route: 'idea', open: p => p.getByText('Something new for your next class.', { exact: true }).click(), heading: /Try this out/ },
  { id: 'VIS-07-ananya-roadmap', coach: ANANYA, stage: 'first', route: 'roadmap', open: p => p.getByText(/^A month of .+ awaits$/).click(), heading: /Your next four weeks/ },
  { id: 'VIS-08-ananya-glance', coach: ANANYA, stage: 'first', route: 'overview', open: p => p.getByText('A little look at your coaching world', { exact: true }).click(), heading: /Your coaching at a glance/ },
  { id: 'VIS-09-ananya-settings', coach: ANANYA, stage: 'first', route: 'settings', open: p => p.getByRole('button', { name: 'Make it yours', exact: true }).click(), heading: /Make it yours/ },
  { id: 'VIS-10-arjun-plan-gated', coach: ARJUN, stage: 'first', route: 'plan', open: p => p.getByText(/^Peek at your plan\b/).click(), heading: /Your suggested session/ },
];

const save = (name: string, body: string | Buffer) => { if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, name), body); } };

for (const pair of PAIRS) {
  test(`${pair.id} app vs prototype (${pair.stage}/${pair.route})`, async ({ page, browser }) => {
    // App side.
    if (pair.urgent) await page.clock.install({ time: new Date('2026-12-15T14:00:00Z') }); // Tuesday 19:30 IST, two classes ended unmarked
    else await page.clock.install({ time: new Date('2026-12-14T06:30:00Z') }); // Monday 12:00 IST
    await seedCoach(page, pair.coach, pair.urgent ? { fromDay: 0 } : {});
    await signIn(page);
    await expect(page.getByText('coachplus.', { exact: true }).first()).toBeVisible({ timeout: 20_000 });
    if (pair.open) await pair.open(page);
    await expect(page.getByText(pair.heading).first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);
    save(`${pair.id}--app.txt`, await page.locator('body').innerText());
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 1400 });
      await page.waitForTimeout(300);
      save(`${pair.id}--app-${width}.jpg`, await page.screenshot({ type: 'jpeg', quality: 60 }));
    }

    // Prototype side: same persona, lifecycle stage and screen.
    const proto = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
    await proto.goto(PROTO);
    await proto.selectOption('#persona', PERSONA[pair.coach.key]);
    await proto.click(`#stages button[data-stage="${pair.stage}"]`);
    await proto.evaluate(r => (document.querySelector(`#index button[data-go="${r}"]`) as HTMLElement).click(), pair.route);
    await proto.waitForTimeout(300);
    const phone = proto.locator('#right');
    await expect(phone).toBeVisible();
    save(`${pair.id}--proto.txt`, await phone.innerText());
    save(`${pair.id}--proto-phone.jpg`, await phone.screenshot({ type: 'jpeg', quality: 60 }));
    for (const width of WIDTHS) {
      await proto.setViewportSize({ width, height: 1000 });
      await proto.waitForTimeout(300);
      save(`${pair.id}--proto-${width}.jpg`, await proto.screenshot({ type: 'jpeg', quality: 60 }));
    }
    await proto.close();
  });
}
