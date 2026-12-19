import * as H from './hl.mjs';
const b=await H.launch();
for(const run of [1,2]){const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q97-parenta@example.test');await p.waitForTimeout(12000);
console.log('run',run,'home has child:',/QA Q97 Ria/.test(await H.body(p)));
for(const n of ['Week','Together','Explore','Home']){await p.getByRole('tab',{name:'Parent '+n}).click();await p.waitForTimeout(2500);const t=await H.body(p);console.log(n,'->',/Load your family records/.test(t)?'ERROR-STATE':'ok',t.slice(60,200));}
await H.shot(p,'E9-run'+run,'week-state');
console.log(w.bad,w.errs);await c.close();}
await b.close();
