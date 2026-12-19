import {start,tab,shot,rec,dump} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
await tab(p,'Students'); await p.getByText(/^Mira </).first().click(); await p.waitForTimeout(3000);
const t=await body(p); let i=t.indexOf('\nGuardian\n'); console.log(t.slice(i,i+400));
const g=p.getByText('Guardian',{exact:true}).last(); await g.scrollIntoViewIfNeeded(); await shot(p,'core-roster-X-026--guardian-section');
await p.getByText('Edit student details').click(); await p.waitForTimeout(2500); console.log(await p.locator('input').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label'))+'='+e.value)));
await b.close();
