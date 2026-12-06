import {start,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
await tab(p,'Students'); await p.getByText(/^Mira </).first().click(); await p.waitForTimeout(3000);
const t=await body(p); const i=t.indexOf('Guardian'); 
await p.getByText('Guardian',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await shot(p,'core-roster-X-026--guardian-shown');
await rec(p,'mira-detail',{g:t.slice(i,i+500), links:await p.locator('a').evaluateAll(es=>es.map(e=>e.href).filter(h=>!h.startsWith('https://parent-plus')))});
dump('mira'); await b.close();
