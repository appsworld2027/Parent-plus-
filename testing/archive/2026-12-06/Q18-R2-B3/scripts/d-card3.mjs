import {openRia} from './d-safety.mjs';
export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
 const seg=async(a,n=900)=>{const t=await L.texts(page,16000); const i=t.indexOf(a); return i<0?'(missing '+a+')':t.slice(i,i+n)};
 await openRia(S,page); await page.getByRole('button',{name:'Reopen to edit'}).click(); await page.waitForTimeout(2500);
 await page.getByRole('button',{name:'Approve card'}).click(); await page.waitForTimeout(4000); log('REAPPROVED',await seg('One idea for home |',300));
 // correct 13:00 attendance for Ria to absent
 await L.home(page); await page.getByRole('tab',{name:/Schedule/}).click(); await L.settle(page); await page.waitForTimeout(1500);
 await page.getByText('Sun, 6 Dec',{exact:true}).first().click(); await page.waitForTimeout(1500);
 await page.getByRole('button',{name:'Attendance for Q42 Art Sunday at 13:00'}).last().click(); await page.waitForTimeout(3500);
 await page.locator(`xpath=//*[text()='Ria Test']/ancestor::div[.//*[text()='absent']][1]//*[text()='absent']`).first().click(); await page.waitForTimeout(1200);
 log('CORR FORM',await seg('Correct saved attendance',700)); 
 const reason=page.getByLabel(/reason/i); log('reason fields',await reason.count()); if(await reason.count()) await reason.first().fill('Q42 test correction: Ria left before class started.');
 const btn=page.getByRole('button',{name:/Save correction|Save attendance correction|Correct/}); log('corr btns',JSON.stringify(await btn.allInnerTexts()));
 if(await btn.count()){ await btn.first().click(); await page.waitForTimeout(5000);} log('AFTER CORR',(await L.texts(page,2000)).slice(150,900)); await L.shot(page,'child-card-CP9.2-D','01-attendance-corrected');
 await openRia(S,page); log('CARD AFTER CORR',await seg('Ria Test · December',1300)); log('BTN',JSON.stringify(await page.getByRole('button').allInnerTexts())); await L.shot(page,'child-card-CP9.2-D','02-card-after-change');
 // Kiara no observations
 await openRia(S,page,'Kiara Test'); log('KIARA',await seg('Kiara Test · December',900)); await L.shot(page,'coach-plus-child-card-X-025','01-no-observations');
 const ap=page.getByRole('button',{name:'Approve card'}); if(await ap.count()){ await ap.click(); await page.waitForTimeout(3000); log('KIARA APPROVE',await seg('Kiara Test · December',900)); await L.shot(page,'coach-plus-child-card-X-025','02-approve-attempt'); }
}
