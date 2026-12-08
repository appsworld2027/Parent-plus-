export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/publish|batch_teaching/);
 await H.openBatch(page,'Sunrise Under-10');
 const seg=async(n=30)=>{ const t=(await L.text(page,20000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 await page.waitForTimeout(4000); log('START: '+(await seg(5)));
 await page.getByRole('button',{name:/Describe changes to how you teach|Describe how you teach/}).first().click(); await page.waitForTimeout(800);
 await page.getByLabel('Your words (check and correct)',{exact:true}).fill('Play, bowls, glaze, show.'); await page.getByRole('button',{name:'Draft my path'}).click(); await page.waitForTimeout(600);
 for(let i=0;i<6 && !(await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).count());i++){ await page.getByRole('button',{name:'Skip'}).click().catch(()=>{}); await page.waitForTimeout(400); }
 await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).click(); await page.waitForTimeout(3000);
 const n=await page.getByLabel(/^Stage \d+ name$/).count(); log('stages in draft: '+n);
 for(let i=1;i<=n;i++) await page.getByLabel(`Stage ${i} name`,{exact:true}).fill('Stage '+i+' by hand v2');
 await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(3500);
 log('AFTER APPROVE: '+(await seg(10))); await H.shots(page,['teaching-path-SC-015','teaching-path-SC-024'],'03-v2-approved');
 log(ev.map(e=>e.slice(0,130)).join('\n'));
}
