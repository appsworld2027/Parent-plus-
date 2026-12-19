export default async function({S,L,log,q}){ const page=S.coach.page; const A=page.getByLabel('Announcement text',{exact:true}); const b=page.getByRole('button',{name:'Send announcement'});
 log('dis now '+await b.isDisabled()); await A.fill('b'); log('dis b '+await b.isDisabled()); await A.fill('a'.repeat(500)); await page.waitForTimeout(500); log('dis 500 '+await b.isDisabled()); await A.fill('Zoe test'); await page.waitForTimeout(500); log('dis zoe '+await b.isDisabled());
 log((await L.text(page,12000)).split('\n').filter(l=>/Announce|told|of 500|retry|wait|already|connected/i.test(l)).join(' | '));
}
