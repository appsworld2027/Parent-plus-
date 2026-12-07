import fs from 'node:fs';
export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Settings and account'); await page.getByRole('button',{name:'Settings',exact:true}).first().click(); await page.waitForTimeout(2500);
  for(const name of ['Download my data','Export my data']){
    const dl=page.waitForEvent('download',{timeout:15000}).catch(()=>null); await page.getByRole('button',{name,exact:true}).click(); const d=await dl; await page.waitForTimeout(1500);
    const t=await L.text(page,20000); const msg=(t.match(/(Saved|Downloaded|could not|Could not|not supported|Export[^\n]*)[^\n]*/g)||[]).slice(0,3).join(' ; ');
    if(d){ const p='/tmp/claude-0/s/934626150196/scratchpad/r3/chk52/'+d.suggestedFilename(); await d.saveAs(p); const s=fs.readFileSync(p,'utf8'); let keys='',counts=''; try{ const j=JSON.parse(s); keys=Object.keys(j).join(','); counts=JSON.stringify(j.counts||j.summary||'').slice(0,300); }catch{ keys='(not JSON) head='+s.slice(0,120).replace(/\n/g,' '); } out('export-'+name,`file=${d.suggestedFilename()} bytes=${s.length} keys=${keys} counts=${counts} tokenLike=${/eyJ[A-Za-z0-9_-]{20,}|sb_secret|password/i.test(s)} msg=${msg}`); }
    else out('export-'+name,'no download event; msg='+msg);
    await L.cshot(page,'ex-'+name.replace(/\W/g,''));
  }
  // failed table read
  await page.route(/rest\/v1\/student_contacts/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
  const dl2=page.waitForEvent('download',{timeout:8000}).catch(()=>null); await page.getByRole('button',{name:'Export my data',exact:true}).click(); const d2=await dl2; await page.waitForTimeout(2000); const t2=await L.text(page,20000); out('export-fail',(d2?'FILE SAVED ':'no file; ')+(t2.match(/[^\n]*(could not|Could not|nothing was saved|Nothing was saved)[^\n]*/)||['no message'])[0]+' raw='+/boom/.test(t2)); await L.cshot(page,'ex-fail'); await page.unroute(/rest\/v1\/student_contacts/);
  out('closure-btns-main',(await L.btns(page)).filter(x=>/closure/i.test(x)).join(' / '));
}
