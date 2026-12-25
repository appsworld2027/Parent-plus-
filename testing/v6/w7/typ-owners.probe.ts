// Lane TYP, part 1a: the coach types that run their own classes, each in its real situation (01-PRODUCT-SPEC section 2). One subject for all, so that a difference can only come from the type.
import { test, type Page } from '@playwright/test';
import { onboard, sql, watch } from './real';
import { add, course, enrol, home, keep, own, tour } from './typ-kit';
const id = Date.now().toString(36);
type Plan = { name: string; week: string | null; kids?: string[]; course?: boolean; then?: (page: Page, ac: string, user: string) => Promise<unknown> };
const TYPES: Record<string, Plan> = {
  p1: { name: 'Ananya Rao', week: 'Tue Thu Sat 4pm Beginners', kids: ['Aditi', 'Farhan', 'Leela'], course: true },
  p3: { name: 'Sushma Iyer', week: 'Beginners: Mon, Wed, Fri – 4:00 to 5:00 PM\nTue/Thu 5:30-6:30pm Intermediate\nSaturday 10am to 11.30am Sketch club' },
  p4: { name: 'Pallavi Nair', week: 'Tue Thu 4pm Beginners' },
  p5: { name: 'Divya Shetty', week: 'Tue Thu Sat 2pm Little Hands\nTue Thu Sat 3pm Beginners\nTue Thu Sat 4pm Intermediate\nTue Thu Sat 5pm Advanced\nMon Wed 4pm Sketching\nMon Wed 5pm Watercolour\nSun 10am Clay\nSun 11am Family art', kids: ['Aditi', 'Farhan', 'Leela', 'Om', 'Pia'], course: true },
  p6: { name: 'Kamala Joshi', week: 'Tue Thu 5pm Home art', kids: ['Leela', 'Om'] },
  p7: { name: 'Shalini Gupta', week: 'Sat Sun 9am Weekend art', course: true, kids: ['Leela', 'Om'] },
  p8: { name: 'Bhavna Kulkarni', week: 'Mon Tue Wed Thu Fri Sat 7am Morning art\nMon Tue Wed Thu Fri 3pm Juniors\nMon Tue Wed Thu Fri 5pm Seniors\nMon Tue Wed Thu Fri 6pm Portfolio', kids: ['Aditi', 'Farhan', 'Leela', 'Om', 'Pia', 'Ritu'], course: true },
  p12: { name: 'Harini Reddy', week: 'Tue Thu 4pm Andheri Beginners\nWed Sat 6pm Powai Beginners', kids: ['Aditi', 'Farhan'], course: true, then: async (_p, ac) => sql(`update batches set venue_society=case when name like 'Andheri%' then 'Andheri studio' else 'Powai club house' end where academy_id='${ac}' returning 1`) },
  p13: { name: 'Vandana Pillai', week: 'Tue Thu 4pm Beginners', kids: ['Aditi', 'Farhan'], course: true, then: async (_p, _ac, user) => sql(`update coach_persona set prefs=jsonb_set(prefs,'{lastSeenAt}',to_jsonb((now()-interval '45 days')::text)) where user_id='${user}' returning 1`) },
};
for (const k of (process.env.TYPES ?? Object.keys(TYPES).join()).split(',')) test(`type ${k}`, async ({ page }) => {
  test.setTimeout(300_000); const p = TYPES[k], email = `typ-${k}-${id}@example.test`, log = watch(page); let asked = '';
  await onboard(page, { email, name: p.name, gender: 'Female', week: p.week }, async n => { const w = await page.evaluate(() => document.body.innerText); if (/what kind of coach|coach type|are you a home|part.time/i.test(w)) asked += n + ' '; if (n === 'week') console.log(k, 'WEEK', w.replace(/\s*\n\s*/g, ' | ').slice(0, 300)); });
  await home(page); if (p.kids) { await add(page, p.kids); enrol(own(email)[0]); await home(page); } if (p.course) await course(page);
  const [ac, user] = own(email); if (p.then) await p.then(page, ac, user); keep({ [k]: email }); console.log(k, email, 'asked type:', asked || 'never');
  const t = await tour(page, k, k === 'p13' ? ['none'] : undefined); void t; console.log(k, 'ERR', [...new Set(log)].slice(0, 4).join(' || '));
});
