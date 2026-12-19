export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByRole('button',{name:'Describe how you teach',exact:true}).click(); await page.waitForTimeout(1500);
 const tail=async()=>{ const t=(await L.text(page,16000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+30).join(' | '); };
 log(await tail()); log(JSON.stringify((await H.controls(page)).filter(x=>/Skip|Next|Previous|sample|words|Describe|Back|Create|stage|Add|Approve|Share/i.test(x)))); await H.shots(page,['teaching-path-SC-013'],'00-open');
}
