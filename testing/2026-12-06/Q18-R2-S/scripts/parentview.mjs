import {start,shot,rec,dump} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start('parentp');
await p.getByText('Parent space',{exact:true}).first().click().catch(()=>{}); await p.waitForTimeout(4000);
const all={};
for(const t of ['Home','Week','Together','Explore']){ await p.getByText(t,{exact:true}).last().click().catch(e=>console.log('tab',t)); await p.waitForTimeout(3500); await shot(p,'q45-parent--'+t,true); all[t]=await body(p); }
const txt=Object.values(all).join('\n');
const checks={Hello:txt.includes('Hello from coach'),water:txt.includes('water bottles'),hall:txt.includes('Hall closed'),puzzle:txt.includes('chess puzzle'),reminder:/remind|17:00/i.test(txt),safety:txt.includes('PRIVATE-SAFETY'),card:txt.includes('PRIVATE-CARD'),asthma:/asthma/i.test(txt),Mira:txt.includes('Mira'),Aarav:txt.includes('Aarav'),Robert:txt.includes('Robert'),unwell:/unwell/i.test(txt),guardian:txt.includes('guardianm'),ledger:/c971a283|Ledger/.test(txt)};
await rec(p,'parent-view',{checks});
for(const [k,v] of Object.entries(all)) console.log('#####',k,'\n',v.slice(0,2500));
dump('parentview'); await b.close();
