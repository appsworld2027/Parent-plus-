import {start,shot,rec,dump} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start('parentp'); await p.getByText('Parent space',{exact:true}).first().click().catch(()=>{}); await p.waitForTimeout(4000);
await p.getByText('Receipts',{exact:true}).first().click(); await p.waitForTimeout(3000); const t=await body(p); const i=t.indexOf('Receipts');
await p.getByText('Receipts',{exact:true}).first().scrollIntoViewIfNeeded(); await shot(p,'fee-receipts-X-010--parent');
await rec(p,'parent-receipts',{r:t.slice(i,i+700),aarav:t.includes('Aarav'),safety:t.includes('PRIVATE')});
await p.getByText('Updates',{exact:true}).first().click(); await p.waitForTimeout(1500); await p.getByText('4 new updates from your coach').scrollIntoViewIfNeeded().catch(()=>{}); await shot(p,'cancel-reason-X-032--parent-notices');
await p.getByText('COACH FEEDBACK').first().scrollIntoViewIfNeeded().catch(()=>{}); await shot(p,'coach-plus-child-card-X-026--parent-card');
await p.getByText('Messages with QA45').first().scrollIntoViewIfNeeded().catch(()=>{}); await shot(p,'class-announcements-X-006--parent-message');
dump('parent-receipts'); await b.close();
