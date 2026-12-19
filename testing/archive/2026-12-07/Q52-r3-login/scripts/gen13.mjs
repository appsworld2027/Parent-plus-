import fs from 'node:fs';
export default async function({log,L,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const big=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach; const bem=big.email||big.e; const bpw=big.password||big.pw;
  const exp=async(label,em,pw)=>{ const X=await newCtx([390,844]); const p=X.page; await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(em); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(p,90000); await p.waitForTimeout(1500);
    await L.menu(p,'Settings and account'); await p.getByRole('button',{name:'Settings',exact:true}).first().click(); await p.waitForTimeout(1500);
    const dl=p.waitForEvent('download',{timeout:90000}).catch(()=>null); const t0=Date.now(); await p.getByRole('button',{name:'Export my data',exact:true}).click(); const d=await dl; const ms=Date.now()-t0;
    if(d){ const path=await d.path(); const j=JSON.parse(fs.readFileSync(path,'utf8')); out(label+'-export',`file=${d.suggestedFilename()} bytes=${fs.statSync(path).size} ms=${ms} counts=${JSON.stringify(j.counts||{}).slice(0,300)}`); } else out(label+'-export','no download in 90 s '+sw(await L.text(p,400)).slice(0,200));
    out(label+'-after',sw(await L.text(p,1500)).match(/[^|]*(saved|Saved|export)[^|]*/i)?.[0]||''); await L.cshot(p,label+'-export'); await X.browser.close(); };
  await exp('empty',L.emailFor('acad2'),A.acad2.pw); await exp('big',bem,bpw);
}
