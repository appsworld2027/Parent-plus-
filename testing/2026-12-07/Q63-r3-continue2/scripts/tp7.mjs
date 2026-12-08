export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/publish|batch_teaching/);
 const seg=async(n=30)=>{ const t=(await L.text(page,20000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 const W=page.getByLabel('Your words (check and correct)',{exact:true});
 await W.fill('First play with clay, then bowls, then glazing.'); await page.getByRole('button',{name:'Draft my path'}).click(); await page.waitForTimeout(500);
 for(let i=0;i<5 && !(await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).count());i++){ await page.getByRole('button',{name:'Next question'}).click().catch(()=>{}); await page.waitForTimeout(400); }
 const cr=page.getByRole('button',{name:'Create my draft path (simulated AI)'}); if(await cr.count()) await cr.click(); await page.waitForTimeout(3000);
 log('EDITOR: '+(await seg(6)));
 await page.getByLabel('Stage 1 name',{exact:true}).fill('Clay play'); await page.getByLabel('Stage 2 name',{exact:true}).fill('Bowls');
 // empty name
 await page.getByLabel('Stage 2 name',{exact:true}).fill(''); await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(1200);
 const er=page.getByText(/give it a name/i); log('empty-name error present='+await er.count()); if(await er.count()){ await er.first().scrollIntoViewIfNeeded(); log('ERRTEXT: '+await er.first().innerText()); } await H.shots(page,['teaching-path-SC-014'],'02-empty-name-error');
 // 121 chars
 await page.getByLabel('Stage 2 name',{exact:true}).fill('Bowls'); await page.getByLabel('Stage 1 name',{exact:true}).fill('a'.repeat(121)); await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(1200);
 const e2=page.getByText(/keep each line to/i); log('121 error present='+await e2.count()); if(await e2.count()){ await e2.first().scrollIntoViewIfNeeded(); log('ERRTEXT: '+await e2.first().innerText()); } await H.shots(page,['teaching-path-X-004'],'02-121-refused');
 await page.getByLabel('Stage 1 name',{exact:true}).fill('a'.repeat(120)); await page.getByRole('button',{name:'Add stage'}).click(); await page.waitForTimeout(400); await page.getByLabel('Stage 3 name',{exact:true}).fill('Glaze (by hand)'); await page.getByRole('button',{name:'Add stage'}).click(); await page.waitForTimeout(400); await page.getByLabel('Stage 4 name',{exact:true}).fill('Show day (by hand)');
 await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(3500); log('APPROVED: '+(await seg(12))); await H.shots(page,['teaching-path-SC-024','teaching-path-SC-015'],'01-approved-v2-4stages');
 log(ev.map(e=>e.slice(0,160)).join('\n'));
}
