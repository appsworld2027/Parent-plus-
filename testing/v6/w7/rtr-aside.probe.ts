// Lane RTR round 12: "Not for me" again and again on a drawing coach until the idea with a picture comes; does an idea put aside come back (V6-R-38), does the picture stand only beside its own activity (13355, V6-R-07)? Real services.
// EXPECTED: no idea put aside comes back; the circles picture stands beside "One circle, five creations" and nowhere else.
import { test } from '@playwright/test';
import { b } from './real';
import { home, join, phone, say, text } from './rtr-pkit';
test('aside', async ({ browser }) => { test.setTimeout(170_000); const p = await phone(browser); await join(p, `rtr-as${Date.now().toString(36)}@example.test`, 'Tara Sen', 'Drawing & Art', 'Female', 'Mon Wed 4pm Ages 6-8'); const seen: string[] = []; const open = async () => { await home(p); await b(p, /Try this today/).first().click(); await p.waitForTimeout(1000); }; await open();
  for (let i = 0; i < 24; i++) { const t = (await text(p)).match(/New for your next class \| ([^|]*)/)?.[1].trim() ?? (await text(p)).slice(0, 120), pic = await p.locator('img').count(); seen.push(`${t}${pic ? ' [PICTURE]' : ''}`); if (pic) { await p.screenshot({ path: `/tmp/claude-0/s/088294314898/scratchpad/rtr/shots/try-picture.png` }); } const n = b(p, /Not for me/); if (!await n.count()) break; await n.first().click(); await p.waitForTimeout(900); if (i % 6 === 5) await open(); }
  await p.screenshot({ path: `/tmp/claude-0/s/088294314898/scratchpad/rtr/shots/try-end.png` }); say('ideas', seen.length, 'different', new Set(seen).size, seen.join(' / ')); });
