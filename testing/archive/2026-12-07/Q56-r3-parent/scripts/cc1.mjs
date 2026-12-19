export default async function({coach:page,L,log,q}){
  const f=page.getByLabel('What the class works on next (optional)');
  const vals=JSON.parse(q.get('v')); const id=q.get('id')||'cc'; const month=q.get('m');
  if(month){ await page.getByRole('button',{name:new RegExp('^Prepare '+month)}).click(); await page.waitForTimeout(3000); }
  for(const [i,v] of vals.entries()){
    await f.fill(v); await page.waitForTimeout(1200);
    const t=await L.text(page,14000); const a=t.indexOf('Fictional R3 Q56 Studio —'); const b=t.indexOf('Archive Ria Q56 Test');
    log(`[${i}] ${JSON.stringify(v.slice(0,70))} => `+t.slice(a,b).replace(/\n+/g,' / ').slice(0,700)+' | send='+(await page.getByRole('button',{name:'Send report in app'}).count()));
    await L.shot(page,id,String(i).padStart(2,'0'));
  }
}
