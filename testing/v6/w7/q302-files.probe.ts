// Q302: every file the app makes, tapped twice quickly, kept to be opened; and the copied link.
import { test } from '@playwright/test';
import { D, WHO, b, log, route, secure, settled, walk } from './q302-kit';
for (const w of WHO) test(`files ${w.id}`, async ({ browser }) => {
  const p = await secure(browser, w); await p.context().addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }));
  const got: string[] = []; p.on('download', async d => { const n = `${D}file-${w.id}-${got.length}-${d.suggestedFilename()}`; got.push(d.suggestedFilename()); await d.saveAs(n); });
  for (const r of ['card', 'qr', 'wa', 'brochure', 'creative']) { await walk(p, r); await b(p, 'Share').last().dblclick(); await p.waitForTimeout(500); const busy = await p.getByTestId('v6-toast').allInnerTexts(); for (let i = 0; i < 40 && await route(p) !== 'v6-share'; i++) await p.waitForTimeout(200); await p.waitForTimeout(700);
    log('files', `${w.id} ${r}: files ${got.splice(0).join(', ')} | toast ${busy} ${await p.getByTestId('v6-toast').allInnerTexts()} | lands on ${await route(p)}`); await p.goBack(); await settled(p); log('files', `   Back: ${await route(p)}`); }
  await walk(p, 'share'); await b(p, /Web page link/).dblclick(); await p.waitForTimeout(500); log('files', `${w.id} copied: ${await p.evaluate(() => navigator.clipboard.readText())} ${await p.getByTestId('v6-toast').allInnerTexts()}`);
});
