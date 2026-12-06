export default async function(S,log){ const L=S.L,page=S.pages.owner.page; const B=n=>page.getByRole('button',{name:n,exact:true});
 await page.getByLabel('Stage 1 name').fill('Will master the wheel by age 7');
 const ap=B('Approve path'); log('count',await ap.count(),'disabled',await ap.getAttribute('aria-disabled'));
 await ap.scrollIntoViewIfNeeded(); await ap.click(); await page.waitForTimeout(2500);
 const t=await L.texts(page,20000); log('has promise msg',/reads as a promise/.test(t),'has give name',/name/i.test(t.slice(t.indexOf('Teaching path'),t.indexOf('Trial requests'))));
 log(t.slice(t.indexOf('Teaching path'),t.indexOf('Trial requests')));
 await ap.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(2500); const t2=await L.texts(page,20000); log('after Enter promise msg',/reads as a promise/.test(t2), t2.slice(t2.indexOf('Teaching path'),t2.indexOf('Teaching path')+300));
 await L.shot(page,'teaching-path-CP3.2-N','03-after-enter'); }
