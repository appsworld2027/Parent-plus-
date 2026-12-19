import {launch,BASE,dump,shot,ctxFor,STATE,coach} from './lib.mjs';
const b=await launch(); const ctx=await ctxFor(b,'coach'); const p=await ctx.newPage();
await coach(p);
await p.getByLabel('Class name',{exact:true}).fill('Q44 Maths Evening');
await p.getByLabel('Start time today',{exact:true}).fill('19:30');
await p.getByLabel('Children names',{exact:true}).fill('Ria Test\nAarav Test\nKabir Test\nAnaya Test');
await p.getByRole('button',{name:'Create my class'}).click(); await p.waitForTimeout(9000);
await dump(p,3000); await shot(p,'setup-quickstart');
await ctx.storageState({path:STATE+'coach.json'}); await b.close();
