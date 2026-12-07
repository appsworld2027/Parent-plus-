import fs from 'node:fs';
export default async function({log,L,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  const big=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach; const bem=big.email||big.e; const bpw=big.password||big.pw;
  const X=await newCtx([390,844]); const p=X.page; const bad=[]; p.on('response',r=>{ if(/rest\/v1\//.test(r.url())&&r.status()>=400) bad.push(r.status()+' '+r.url().replace(/^.*rest\/v1\//,'').replace(/\?.*/,'').slice(0,40)); });
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(bem); await p.getByLabel('Password',{exact:true}).fill(bpw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(p,90000); await p.waitForTimeout(1500);
  await L.menu(p,'Settings and account'); await p.getByRole('button',{name:'Settings',exact:true}).first().click(); await p.waitForTimeout(1500); bad.length=0;
  const reqs=[]; p.on('requestfinished',async r=>{ if(/rest\/v1\//.test(r.url())) reqs.push(r.url().replace(/^.*rest\/v1\//,'').replace(/\?.*/,'').slice(0,28)); });
  const dl0=p.waitForEvent('download',{timeout:150000}).catch(()=>null); const t0=Date.now(); await p.getByRole('button',{name:'Export my data',exact:true}).click(); const d0=await dl0; out('export-result',d0?('file ms='+(Date.now()-t0)+' '+d0.suggestedFilename()):('no file after '+(Date.now()-t0)+' ms')); out('requests-during',reqs.length+' '+reqs.slice(0,40).join(','));
  if(d0){ const path=await d0.path(); const j=JSON.parse(fs.readFileSync(path,'utf8')); out('export-counts',JSON.stringify(j.counts)); } out('msg',sw(await L.text(p,2500)).match(/The export[^|]*/)?.[0]||'none'); await L.cshot(p,'big-export2'); out('failed-requests',bad.join(' ; ')||'none');
  await X.browser.close();
}
