// P326: a picture of every screen on the fixtures (18090), for a preview page. No judgement: pictures only. SUBJ=drawing,football narrows it.
import { test, type Page } from '@playwright/test';
import { SCREENS } from '../w7/a11y-kit';
import { OUT, say } from './kit';
import * as IDN from '../identityFixture';
type All = [number, string, (p: Page, o: { subject?: string }) => Promise<unknown>];
const own = (live: boolean, s: 'published' | 'pubshare'): All[2] => async (p, o) => { await IDN.open(p, IDN.SUBJECTS.find(x => x.id === o.subject)!, { live }); await IDN.go(p, s); };
test.use({ deviceScaleFactor: 2 });
for (const subject of (process.env.SUBJ ?? 'drawing').split(',')) for (const [n, id, open] of [...SCREENS.filter(s => s[1] !== 'verify') as unknown as All[], [55, 'published', own(false, 'published')], [56, 'pubshare', own(true, 'pubshare')]] as All[]) test(`${subject} ${n} ${id}`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, { subject }); await page.waitForTimeout(2800);
  await page.screenshot({ path: `${OUT}/shots/${subject}-${n}-${id}.jpg`, type: 'jpeg', quality: 82 }); say(`${subject} ${n} ${id}`, 'taken'); });
