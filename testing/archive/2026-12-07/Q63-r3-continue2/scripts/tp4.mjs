export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/|rest\/v1\/batch_teaching|functions/);
 const tail=async(n=40)=>{ const t=(await L.text(page,16000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).click(); await page.waitForTimeout(3500);
 log('DRAFT: '+(await tail(45))); log(JSON.stringify((await H.controls(page)).filter(x=>/stage|Add|Approve|Share|line|Signs|When|words|Continue|Stage|What we|Draft|Next/i.test(x)))); await H.shots(page,['teaching-path-SC-012'],'01-draft'); log(ev.join('\n'));
}
