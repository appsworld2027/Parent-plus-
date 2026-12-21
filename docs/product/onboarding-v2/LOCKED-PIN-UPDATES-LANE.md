# W3 wizard: locked-spec pins that the addendum breaks (lane `onb/w3-wizard`)

Run 21 Dec 2026 with real Playwright (Chromium, fixture backend). Baseline on `claude/fb19-integration` (before any W3 edit): `login-academy-isolation`, `login-recovery`, `login-session-stability`, `login-signin-verification`, `e2e/auth.spec.ts`, `e2e/ux-onboarding.spec.ts` = 80 passed. After W3: 70 passed, 8 failed; all 8 are in `e2e/acceptance/login-academy-isolation.spec.ts` (AI-01 to AI-04). `login-recovery`, `login-session-stability` and `login-signin-verification` still pass unchanged (they only look for the heading `Your teaching profile`, which W3 keeps).

Nothing under `e2e/acceptance/**` was edited (C3). The replacement text below was run as an unpinned copy (`e2e/zz-pincheck.spec.ts`, deleted): **8 passed, 0 failed** with exactly these changes.

## Breaks (exact `file:line`, old, new)

| # | File:line | Old | New | Why (addendum) |
|---|---|---|---|---|
| 1 | `e2e/acceptance/login-academy-isolation.spec.ts:17` | `const CREATE = /^(Next\|Finish)$/;` | `const CREATE = /^(Continue\|Finish)$/;` | A7: the sticky primary button is "Continue" (Step 3 fallback keeps "Finish"). A button cannot be named Next and Continue at once without breaking label-in-name, so no compatible name exists. |
| 2 | `...isolation.spec.ts:19` | `/^(Your teaching profile\|Your classes are almost set\|You are almost there!\|Add your first class or students)$/` | `/^(Your teaching profile\|Name your academy\|Add your first class or students)$/` | A8: Step 2 heading is "Name your academy" for every role. Step 1 keeps "Your teaching profile" and Step 3 fallback keeps its heading. |
| 3 | `...isolation.spec.ts:115-122` (AI-03 "accepts 1 and 100 characters") | academy name of 100 characters is stored in full | the academy name holds up to **60** characters: `fill(page, 'C', 'F'.repeat(100))` stores `'F'.repeat(60)` | A9: academy name max 60 (`ACADEMY_NAME_MAX` in `src/onboarding/academyNaming.ts`). The owner name still holds 100. |
| 4 | `...isolation.spec.ts:132-141` (AI-03 "refuses spaces-only names") | clicks the primary button with a blank name and expects an alert | A7: Continue is disabled until the step is valid, so there is nothing to click; expect `toBeDisabled()` plus the alert after leaving the field (R03: errors on blur or submit) | A7 + R03 |

Replacement for rows 3 and 4 (unified diff, line numbers of the current file):

```diff
-test('AI-03 the app accepts 1 and 100 characters', async ({ page }) => {
+test('AI-03 the app accepts 1 and 60 characters (A9: the academy name holds up to 60)', async ({ page }) => {
   await openSetup(page);
-  const hundred = 'F'.repeat(100);
-  await fill(page, 'C', hundred);
+  const sixty = 'F'.repeat(60);
+  await fill(page, 'C', 'F'.repeat(100)); // the box holds 60
   await page.getByRole('button', { name: CREATE }).click();
-  await expect(page.getByText(hundred, { exact: true })).toBeVisible();
-  expect(await creates(page)).toEqual([{ academy_name: hundred, owner_name: 'C' }]);
+  await expect(page.getByText(sixty, { exact: true })).toBeVisible();
+  expect(await creates(page)).toEqual([{ academy_name: sixty, owner_name: 'C' }]);
 });
@@
-test('AI-03 the app refuses spaces-only names without calling the database', async ({ page }) => {
+test('AI-03 the app refuses spaces-only names without calling the database (A7: Continue stays disabled, the error shows under the field)', async ({ page }) => {
   await openSetup(page);
-  for (const [owner, academy] of [['   ', 'Fictional Academy'], ['Fictional Coach', '    ']]) {
-    await fill(page, owner, academy);
-    await page.getByRole('button', { name: CREATE }).click();
-    await expect(page.getByRole('alert')).toBeVisible();
-    await setupShown(page);
-  }
+  await page.getByRole('radio', { name: 'I am a teacher' }).click();
+  await page.getByRole('checkbox', { name: 'Drawing' }).click();
+  const name = page.getByRole('textbox', { name: 'Your name' });
+  await name.fill('   '); await name.blur();
+  await expect(page.getByRole('button', { name: CREATE })).toBeDisabled();
+  await expect(page.getByRole('alert')).toBeVisible();
+  await name.fill('Fictional Coach');
+  await page.getByRole('button', { name: CREATE }).click();
+  const academy = page.getByRole('textbox', { name: 'Your academy name' });
+  await academy.fill('    '); await academy.blur();
+  await expect(page.getByRole('button', { name: CREATE })).toBeDisabled();
+  await expect(page.getByRole('alert')).toBeVisible();
   await setupShown(page);
   expect(await creates(page)).toEqual([]);
 });
```

Tests AI-01, AI-02, AI-03 (one-character / 100-character owner, 101-character refusal) and AI-04 (both) pass again once rows 1 and 2 are applied; only rows 3 and 4 need new bodies.

## Kept compatible on purpose (no update needed)

- Radio `I am a teacher` (the Teacher segment's accessible name; the visible text is "Teacher").
- Textbox `Your name`, textbox `Your academy name`, radio `Female` (exact; role radio, aria-checked), checkbox `Drawing` (aria-checked), radio `Add a class` / `Add students` and button `Finish` on the Step 3 fallback, header Back named `Back` (exact) from Step 2, `Back to sign in` on Step 1.
- M15 text `Your academy could not be saved. Your entries are still here; try again.` as a `role=alert`.
- Heading `Your teaching profile` on Step 1 (also used by `login-recovery`, `login-session-stability`, `login-signin-verification`).

## Not locked, but also pinned to the old wizard (outside this lane; report only)

- `qa/lab/persona-journeys.spec.ts:36,44,46` and `qa/hosted/write-journeys.spec.ts:396,398`: `getByRole('button', { name: 'Next', exact: true })` should read `Continue`. Line 36 of the lab spec clicks Next on an empty Step 1 to see the refusal; with a disabled Continue it should assert `toBeDisabled()` instead. NOT RUN (they need the lab / hosted environment).
- `testing/test-pack/scenarios.csv` mentions the old step names (docs lane).
