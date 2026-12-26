// Lane RTR (from rtp10) 1: QA-DEF-13441 and 13491. A new coach gives age and area only; page, brochure, guest and signed-in parent.
import { test } from '@playwright/test';
import { b, PASS } from './real';
import { ac, buttons, join, keep, menu, phone, say, steps, text, home } from './rtr-pkit';
import { sql } from './real';
import { publishPage } from './real';
const only = process.env.RTP_ONLY;
for (const [n, subject, gender, name, week] of [['chess', 'Chess', 'Male', 'Arun Menon', 'Mon Wed 5pm Rooks'], ['craft', 'Craft', 'Female', 'Ira Sen', 'Tue Thu 4pm Paper craft'], ['gym', 'Gymnastics', 'Female', 'Nisha Paul', 'Mon Thu 6pm Beginners'], ['draw', 'Drawing & Art', 'Female', 'Tara Roy', 'Mon Wed 4pm Beginners']] as const) if (!only || only.split(',').includes(n)) test(n, async ({ browser }) => { test.setTimeout(240_000);
  const p = await phone(browser), s = steps(p, 'p-' + n), mail = `rtr-p${n}${Date.now().toString(36)}@example.test`; keep({ [n]: mail });
  await join(p, mail, name, subject, gender, week, async x => { if (x === 'profprev') for (const t of ['About', 'Programme', 'Batches', 'FAQ']) await s('ready-' + t, () => p.getByRole('tab', { name: t }).or(b(p, t)).first().click(), 400, t === 'About'); });
  await s('page0', () => menu(p, /page/i), 1800); 
  await s('correct', async () => { await b(p, /Correct what/).first().click(); await p.waitForTimeout(800); say(await buttons(p)); await p.getByLabel(/^Age/i).first().fill('6 – 11 years'); await p.getByLabel(/^(Area|Place|Where)/i).first().fill('Vaishali Nagar, Jaipur'); await b(p, /^Save/).last().click(); }, 2200, true);
  await s('page1', () => menu(p, /page/i), 1800); await s('live', () => publishPage(p), 2500, true);
  const a = ac(mail); say('stored', sql(`select row_to_json(x) from coach_pages x where user_id=(select owner_id from academies where id='${a}')`).join('').slice(0, 700));
  const ref = (await text(p)).match(/\/c\/([0-9A-Za-z-]+)/)?.[1] ?? ''; say('ref', ref); keep({ [n + 'Ref']: ref });
  const g = await phone(browser), gs = steps(g, 'g-' + n, 900); await gs('open', () => g.goto(`/c/${ref}`), 3200);
  await gs('ask', async () => { await b(g, /Ask a question/).first().click(); await g.waitForTimeout(600); for (const q of ['Where are the classes?', 'What age is it for?', 'What are the timings?', 'What are the fees?', 'Is it safe?', 'Can we try a class?']) { await b(g, q).first().click(); await g.waitForTimeout(150); } for (const q of ['Is it at a studio or at home?', 'Is the coach experienced?', 'How many children in a class?', 'Is it online?']) { await g.getByRole('textbox').last().fill(q); await b(g, 'Ask').click(); await g.waitForTimeout(150); } }, 500, true);
  await s('brochure', async () => { await menu(p, /Marketing|kit/i); await p.waitForTimeout(900); await b(p, /Brochure/).first().click(); }, 1500);
});
