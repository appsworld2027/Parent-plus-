export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/publish|rpc\/get_coach_teaching|batch_teaching/);
 const seg=async(n=30)=>{ const t=(await L.text(page,30000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(3000); log('START: '+await seg(6));
 await page.getByRole('button',{name:'Continue editing draft'}).click(); await page.waitForTimeout(1500);
 const n=await page.getByLabel(/^Stage \d+ name$/).count(); log('stages in draft: '+n); log('DRAFT: '+await seg(30));
 await page.getByLabel('Stage 1 name',{exact:true}).fill('Clay play (Q63)'); await H.shots(page,['teaching-path-SC-012'],'01-draft-edited');
 await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(3500); log('APPROVED: '+await seg(14)); await H.shots(page,['teaching-path-SC-012'],'02-approved');
 // reload: survives?
 await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(3000); await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(3500); log('AFTER RELOAD: '+await seg(14)); await page.getByText('Teaching path',{exact:true}).first().scrollIntoViewIfNeeded(); await H.shots(page,['teaching-path-SC-012'],'03-after-reload');
 log(ev.map(e=>e.slice(0,150)).join('\n'));
}
