import fs from 'node:fs';
export default async function({log,L,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  const big=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach; const bem=big.email||big.e; const bpw=big.password||big.pw;
  const X=await newCtx([390,844]); const p=X.page; const bad=[]; p.on('response',r=>{ if(/rest\/v1\//.test(r.url())&&r.status()>=400) bad.push(r.status()+' '+r.url().replace(/^.*rest\/v1\//,'').replace(/\?.*/,'').slice(0,40)); });
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(bem); await p.getByLabel('Password',{exact:true}).fill(bpw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(p,90000); await p.waitForTimeout(1500);
  await L.menu(p,'Settings and account'); await p.getByRole('button',{name:'Settings',exact:true}).first().click(); await p.waitForTimeout(1500); bad.length=0;
  const t0=Date.now(); await p.getByRole('button',{name:'Export my data',exact:true}).click(); await p.waitForTimeout(25000); out('export-ms-to-wait',Date.now()-t0); out('failed-requests',bad.join(' ; ')||'none'); out('msg',sw(await L.text(p,2500)).match(/The export[^|]*/)?.[0]||'none');
  const dl=p.waitForEvent('download',{timeout:60000}).catch(()=>null); const t1=Date.now(); await p.getByRole('button',{name:'Download my data',exact:true}).click(); const d=await dl; if(d){ const path=await d.path(); out('download-my-data',`file=${d.suggestedFilename()} bytes=${fs.statSync(path).size} ms=${Date.now()-t1}`); try{ const j=JSON.parse(fs.readFileSync(path,'utf8')); out('download-counts',JSON.stringify({students:j.students?.length,batches:j.batches?.length,enrolments:j.enrolments?.length})); }catch(e){ out('parse',String(e).slice(0,80)); } } else out('download-my-data','no file '+sw(await L.text(p,300)).slice(0,100));
  await X.browser.close();
}
