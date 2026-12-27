// Lane RTO: QA-DEF-13443. EXPECTED (written first): under the idea of the day stand up to three ideas of the class's own course; no fixed list; a tap saves; "Your saved ideas" opens them with steps; Back returns to Ideas; after a reload the saved one is still there.
import { test } from '@playwright/test';
import { b } from './real';
import { home, ideas, make, phone, saved, say, shot, words } from './rto-kit';
const ALL: [string, string[], string?][] = [['drawing', ['Drawing & Art']], ['hindi', ['Hindi']], ['chess', ['Chess']], ['gym', ['Gymnastics']], ['yoga', ['Yoga']], ['swim', ['Swimming']], ['two', ['Drawing & Art', 'Chess'], 'Mon 4pm Drawing, Tue 5pm Chess']];
for (const [key, subjects, week] of ALL.filter(x => !process.env.ONLY || process.env.ONLY.split(',').includes(x[0]))) test(key, async ({ browser }) => {
  const p = await phone(browser), mail = await make(p, key, subjects, week), log = (...a: unknown[]) => say('ideas', key, ...a);
  await home(p); await ideas(p); const first = await words(p); log('IDEAS', first); await shot(p, `ideas-${key}`);
  const cards = first.split(' | '), at = cards.indexOf('Activities & inspiration'); log('cards', cards.slice(at + 1));
  const title = cards[at + 4]; await p.getByText(title, { exact: true }).first().click(); await p.waitForTimeout(900); log('tapped', title, '->', await words(p), 'DB', saved(mail)); await shot(p, `ideas-${key}-saved`);
  const door = b(p, /^Your saved ideas/); log('door', await door.count()); if (await door.count()) { await door.click(); await p.waitForTimeout(500); log('LIST', await words(p)); await shot(p, `ideas-${key}-list`); await p.goBack(); await p.waitForTimeout(600); log('BACK', (await words(p)).slice(0, 200)); }
  await p.reload(); await p.waitForTimeout(2000); log('RELOAD', (await words(p)).slice(0, 80)); await home(p); await ideas(p); log('AGAIN', await words(p)); if (await door.count()) { await door.click(); await p.waitForTimeout(500); log('LIST AGAIN', (await words(p)).slice(0, 300)); }
  await p.close();
});
