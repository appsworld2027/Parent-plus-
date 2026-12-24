// P303 A: rule 49, the four app pictures of Welcome beside the present app in a like state (looked at by eye).
import { test } from '@playwright/test';
import { b, check, into, make, menu, phone, shot, words, home } from './a-kit';
test('present app', async ({ browser }) => {
  const s = make('a49', `
g=coach('a49g','Ravi Menon',('gymnastics',),'M'); x=batch(g,'Beginners'); one(g,x,'-10 minutes'); [kid(g,n,[x]) for n in ('Rehan','Anika','Dev','Sana','Ira','Neil')]
f=coach('a49f','Vikram Das',('football',),'M'); y=batch(f,'Beginners'); one(f,y,'2 hours'); one(f,y,'-3 hours'); [kid(f,n,[y]) for n in ('Arnav','Aryan','Jai','Kabir','Neel','Veer')]
p=coach('a49p','Meera Iyer',('phonetics',),'F'); z=batch(p,'Beginners',200000); weekly(p,z,[1,3]); [kid(p,n,[z]) for n in ('Anvi','Ishaan','Tara','Ved','Zoya')]
out(OUT,g=g,f=f,p=p)`);
  const g = await phone(browser); await into(g, s.g.email); await b(g, /Mark attendance/).click(); await g.waitForTimeout(1500); for (const n of ['Rehan', 'Anika']) await g.getByRole('button', { name: new RegExp(`${n}.*[Pp]resent|[Pp]resent.*${n}`) }).or(g.getByRole('radio', { name: new RegExp(`${n}.*[Pp]resent|[Pp]resent.*${n}`) })).first().click().catch(() => undefined); await shot(g, 'NOW-attendance'); check('R49 attendance', true, await words(g));
  const f = await phone(browser); await into(f, s.f.email); await b(f, /Feedback$/).last().click(); await f.waitForTimeout(1500); await shot(f, 'NOW-feedback'); check('R49 feedback', true, await words(f));
  const p = await phone(browser); await into(p, s.p.email); await menu(p, 'Fees'); await p.waitForTimeout(1200); await shot(p, 'NOW-fees'); check('R49 fees', true, await words(p)); void home;
});
