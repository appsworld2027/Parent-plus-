const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(12000);
for(const a of [['Maths Grade 6','2026-12-17','08:00','09:00'],['Maths Grade 6','2026-12-17','09:30','10:30'],['Maths Grade 6','2026-12-17','11:00','11:45']]){await p.getByRole('tab',{name:/Schedule/}).click();await p.waitForFunction(()=>{const b=document.querySelector('[aria-label="Add a class"]');return b&&!b.disabled},null,{timeout:60000});console.log(a.join(' '),(await L.addClass(p,...a)).slice(0,60));}
await b.close();})();
