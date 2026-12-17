const L=require('./lib');
(async()=>{const b=await L.launch();
for(const e of ['coach','admin']){const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q70-${e}@example.test`);await p.waitForTimeout(3000);
console.log(e,'TABS',await p.getByRole('tab').allInnerTexts());
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1200);console.log(e,'MENU',(await L.body(p)).slice(0,1500));await L.shot(p,'e12',e+'-menu');await p.keyboard.press('Escape');
for(const t of ['Students','Schedule','Fees']){const tb=p.getByRole('tab',{name:new RegExp(t)});if(await tb.count()){await tb.click();await p.waitForTimeout(2500);console.log(e,t,(await L.body(p)).slice(0,900));await L.shot(p,'e12',e+'-'+t);}else console.log(e,t,'NO TAB')}
console.log(JSON.stringify(w));await c.close();}
await b.close();})();
