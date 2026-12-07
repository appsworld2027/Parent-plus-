import fs from 'node:fs';
export async function bigPage(ctxo,L,size=[390,844]){ const k='big'+size.join('x'); if(ctxo.cache[k]&&!ctxo.cache[k].page.isClosed()) return ctxo.cache[k].page;
  const c=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json')).coach; const o=await ctxo.fresh('coach',size,{signin:false}); const page=o.page;
  await page.goto(L.BASE+'/',{waitUntil:'networkidle'}); await page.getByLabel('Email address',{exact:true}).fill(c.email); await page.getByLabel('Password',{exact:true}).fill(c.password);
  await page.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(page); ctxo.cache[k]=o; return page; }
