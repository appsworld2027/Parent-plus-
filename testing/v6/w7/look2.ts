// Session P284: the brochure's file read as text and laid beside its screen (V6-SCR-36, V6-R-44). Fictional data only.
import { execFileSync } from 'node:child_process';
import type { Page } from '@playwright/test';

export const flat = (s: string) => s.replace(/\s+/g, ' ').trim();
export const pdfText = (file: string) => execFileSync('pdftotext', ['-layout', file, '-'], { encoding: 'utf8' });
export const pdfPictures = (file: string, to: string) => execFileSync('pdftoppm', ['-r', '80', '-png', file, to]);
/** The lines of a screen's white sheet, as a reader sees them. */
export const sheet = async (page: Page, screen: string) => (await page.getByTestId(`v6-${screen}`).innerText()).split('\n').map(flat).filter(Boolean);
/** What the screen says and the file does not. Bullets and ticks are drawings, not words; capitals are no difference in words. */
export const missing = (said: readonly string[], file: string) => { const all = flat(file).toLowerCase(); return said.map(s => flat(s.replace(/^[✓•]\s*/, ''))).filter(s => !all.includes(s.toLowerCase())); };
/** Saves what Share hands over on a browser without a share sheet. Call before the page opens. */
export const noShareSheet = (page: Page) => page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
export async function share(page: Page, to: string) {
  const file = page.waitForEvent('download', { timeout: 15_000 }).catch(() => null); await page.getByRole('button', { name: 'Share', exact: true }).click(); const got = await file; if (!got) return null; await got.saveAs(to); return to;
}
