// Pictures for the reviewer: every part, V6 on the left and the app on the right. Not a test; run with
//   PLAYWRIGHT_BASE_URL=<running app> V6_EVIDENCE=<folder> npx playwright test -c playwright.v6.config.ts parts.spec.ts -g evidence
import { mkdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
export async function pair(v6: Page, app: Page, name: string, folder: string) {
  mkdirSync(folder, { recursive: true });
  await v6.locator('#cut').evaluate(e => { (e as HTMLElement).style.position = 'relative'; e.scrollIntoView({ block: 'center' }); });
  await v6.locator('#cut').screenshot({ path: `${folder}/${name}-v6.png` }); await app.getByTestId(`part-${name}`).screenshot({ path: `${folder}/${name}-app.png` });
}
