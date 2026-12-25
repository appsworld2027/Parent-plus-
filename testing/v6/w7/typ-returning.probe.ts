// Lane TYP: the returning coach is made away again before each look, because one visit ends the absence.
import { test } from '@playwright/test';
import { signIn, sql } from './real';
import { DIR, kept, read } from './typ-kit';
for (const days of [45, 10]) test(`away ${days}`, async ({ page }) => {
  const mail = kept().p13; sql(`update coach_persona set prefs=jsonb_set(prefs,'{lastSeenAt}',to_jsonb((now()-interval '${days} days')::text)) where user_id=(select id from auth.users where email='${mail}') returning 1`);
  await signIn(page, mail); await page.getByTestId('v6-today').waitFor({ timeout: 15000 }); await page.waitForTimeout(1500); console.log(days, (await read(page)).words.slice(0, 900)); await page.screenshot({ path: `${DIR}shots/p13-away${days}.png` });
});
