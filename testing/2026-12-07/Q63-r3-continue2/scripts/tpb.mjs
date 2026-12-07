export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/publish|rpc\/get_coach_teaching/);
 const seg=async(n=30)=>{ const t=(await L.text(page,30000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(3500); log('START: '+await seg(5));
 await page.getByRole('button',{name:/Describe changes to how you teach/}).first().click(); await page.waitForTimeout(1000);
 await page.getByLabel('Your words (check and correct)',{exact:true}).fill('Play, bowls, glaze, show. (fictional Q63 v2)'); await page.getByRole('button',{name:'Draft my path'}).click(); await page.waitForTimeout(600);
 for(let i=0;i<6 && !(await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).count());i++){ await page.getByRole('button',{name:/Skip|Next question/}).first().click().catch(()=>{}); await page.waitForTimeout(400); }
 if(await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).count()) await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).click(); else if(await page.getByRole('button',{name:'Continue editing draft'}).count()) await page.getByRole('button',{name:'Continue editing draft'}).click(); await page.waitForTimeout(3000);
 let n=await page.getByLabel(/^Stage \d+ name$/).count(); log('stages in draft: '+n); const full=await L.text(page,30000); log('v1 visible while editing: '+/Approved version 1/.test(full)); await H.shots(page,['teaching-path-SC-015'],'01-editing-v1-still-visible');
 while(n<4){ await page.getByRole('button',{name:'Add stage'}).click(); await page.waitForTimeout(400); n=await page.getByLabel(/^Stage \d+ name$/).count(); }
 for(let i=1;i<=n;i++) await page.getByLabel(`Stage ${i} name`,{exact:true}).fill(i===n?'Show day (by hand)':'Stage '+i+' v2'); log('stages now '+n);
 await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(3500); log('APPROVED: '+await seg(26)); await H.shots(page,['teaching-path-SC-015','teaching-path-SC-024'],'02-v2-4-stages-approved');
 log(ev.map(e=>e.slice(0,140)).join('\n'));
}
