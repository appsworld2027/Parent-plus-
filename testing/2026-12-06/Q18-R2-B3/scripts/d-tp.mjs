export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
 const seg=async(n=1500)=>{const t=await L.texts(page,20000); const i=t.indexOf('Teaching path'); return i<0?'(no Teaching path)':t.slice(i,i+n)};
 const B=n=>page.getByRole('button',{name:n,exact:true});
 await L.home(page); await page.getByRole('tab',{name:/Students/}).click(); await L.settle(page); await page.waitForTimeout(1500);
 await page.getByRole('button',{name:'Batches'}).click(); await page.waitForTimeout(2500); await page.getByRole('button',{name:'Open batch Q42 Art Sunday'}).click(); await page.waitForTimeout(4000); await L.settle(page);
 log('TP0',await seg(600)); await L.shot(page,'teaching-path-X-001','01-batch-card');
 await B('Describe how you teach').click(); await page.waitForTimeout(1500); log('TALK',await seg(900));
 // skip all and create -> refused
 for(let i=0;i<4;i++){ if(await B('Skip').count()) { await B('Skip').click(); await page.waitForTimeout(500);} }
 log('SUMMARY',await seg(700)); const cd=page.getByRole('button',{name:/Create my draft path/}); if(await cd.count()){ await cd.click(); await page.waitForTimeout(1500);} log('ALL SKIPPED',await seg(800)); await L.shot(page,'teaching-path-CP3.1-B','01-skip-all-refused');
 // go back to first question and answer 3 (Hindi/English mix), skip one
 for(let i=0;i<4;i++){ if(await B('Previous question').count()){ await B('Previous question').click(); await page.waitForTimeout(400);} }
 const ans=['पहले महीने we play with clay and colours, no pressure.','When a child mixes colours on her own she is ready for the next step.','Children enjoy painting; holding the brush steady is hard at first.'];
 for(const a of ans){ await page.getByLabel('Your words (check and correct)').fill(a); await B('Next question').click(); await page.waitForTimeout(500); }
 if(await B('Skip').count()) await B('Skip').click(); await page.waitForTimeout(800);
 log('SUMMARY2',await seg(700)); await L.shot(page,'teaching-path-CP3.1-H','01-3-of-4');
 // offline draft creation
 await page.context().setOffline(true); await page.getByRole('button',{name:/Create my draft path/}).click(); await page.waitForTimeout(3000); log('OFFLINE DRAFT',await seg(900)); await L.shot(page,'teaching-path-CP3.1-F','01-offline-draft');
 await page.context().setOffline(false); await page.waitForTimeout(1000);
 if(await page.getByRole('button',{name:/Create my draft path/}).count()){ await page.getByRole('button',{name:/Create my draft path/}).dblclick(); await page.waitForTimeout(4000);} 
 log('DRAFT',await seg(2500)); await L.shot(page,'teaching-path-X-002','01-draft');
 log('INPUTS',JSON.stringify(await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.getAttribute('aria-label'),e.value.slice(0,40)]).filter(x=>/Stage/.test(x[0]||'')))));
}
