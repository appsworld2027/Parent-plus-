import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const diff=async(f)=>{ const a=(await body(p)).split('\n'); await f(); await p.waitForTimeout(3000); const c=(await body(p)).split('\n'); return c.filter(l=>!a.includes(l)).slice(0,25); };
await tab(p,'Today'); await p.waitForTimeout(6000); await p.getByText('I cannot teach today').click(); await p.waitForTimeout(2000);
const btn=p.getByText(/^Send notice to QS/).first(); if(await btn.count()){ const d=await diff(()=>btn.click()); await rec(p,'unwell-send',{d}); } else { const t=await body(p); console.log(t.slice(t.indexOf('cannot teach'),t.indexOf('cannot teach')+800)); }
await shot(p,'coach-plus-week-fees-unwell-X-060--coach-sent');
// card send
await tab(p,'Students'); await p.getByText('Ria Test',{exact:true}).first().click(); await p.waitForTimeout(3000);
const s=p.getByText('Send in Parent Plus'); if(await s.count()){ const d=await diff(()=>s.first().click()); await rec(p,'card-send',{d}); } else console.log('no send button');
dump('send'); await b.close();
