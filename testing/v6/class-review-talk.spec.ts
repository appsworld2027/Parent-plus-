// V6.6-CHG-36, V6-SHT-28 to 33 and 38 to 41: Capture of the class review, beside V6.
import { test } from '@playwright/test';
import { SUBJECTS, openReview, sameSheet, v6Review } from './class-review.support';

for (const who of SUBJECTS) test(`V6-SHT-28, how did it go, ${who.id}`, async ({ page, browser }, info) => { await openReview(page, who); await sameSheet(page, await v6Review(browser, who, "act('rvdemo:start',1)"), info, `28-${who.id}`); });
