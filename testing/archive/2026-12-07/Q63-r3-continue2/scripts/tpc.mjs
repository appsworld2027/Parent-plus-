export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/publish|rpc\/get_coach_teaching/);
 const seg=async(n=30)=>{ const t=(await L.text(page,30000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 const full=await L.text(page,30000); log('v1 visible while editing: '+/Approved version 1/.test(full)); await H.shots(page,['teaching-path-SC-015'],'01-editing-draft');
 await page.getByRole('button',{name:'Add stage'}).click(); await page.waitForTimeout(500); let n=await page.getByLabel(/^Stage \d+ name$/).count(); log('stages '+n);
 for(let i=1;i<=n;i++) await page.getByLabel(`Stage ${i} name`,{exact:true}).fill(i===n?'Show day (by hand)':'Stage '+i+' v2');
 await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(3500); log('APPROVED: '+await seg(26)); await H.shots(page,['teaching-path-SC-015','teaching-path-SC-024'],'02-v2-4-stages-approved');
 log(ev.map(e=>e.slice(0,140)).join('\n'));
}
