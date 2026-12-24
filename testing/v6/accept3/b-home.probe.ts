// P303-B: kind 6 from what a coach can really say in V6: a small class at home, set up through the screens. Control: text brought in (weekFrom) and many places are worked out.
import { test } from '@playwright/test';
import { again, b, check, make, onboard, phone, shot, sql, words } from './b-kit';
test('home tutor through the screens', async ({ browser }) => {
  const p = await phone(browser), mail = `q303-b-home-${Date.now()}@example.test`; await onboard(p, { email: mail, name: 'Uma Devi', gender: 'Female', week: 'Tue Thu 4pm Home art at my home' }); await p.waitForTimeout(1200);
  make('b-home', `from priv_api import U\no=U('${mail}'); o.ac=sql("select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${mail}'")[0][0]; bb=sql(f"select id from batches where academy_id='{o.ac}'")[0][0]; [kid(o,n,[bb]) for n in ('Asha Test','Vir Test')]; out(OUT,x=1)`);
  const w = await again(p); await b(p, 'Menu').click(); await p.waitForTimeout(900); const m = await words(p); await shot(p, 'per06-screens'); const q = `from coach_persona c join auth.users u on u.id=c.user_id where u.email='${mail}'`;
  check('PER06 home class set up on the screens', /Home tutor/.test(m), { step: w.match(/MAKE IT YOURS[^|]*\|[^|]*/)?.[0], menu: m.slice(0, 50), prefs: sql(`select prefs::text ${q}`), rooms: sql(`select distinct b.name,s.room from class_sessions s join batches b on b.id=s.batch_id join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${mail}'`) });
});
