const L=require('./lib');
(async()=>{const b=await L.launch();
for(const e of ['owner','admin','coach']){const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q70-${e}@example.test`);await p.waitForTimeout(12000);
await p.getByText('Post',{exact:true}).last().click();await p.waitForTimeout(8000);const o=await p.locator('select option').allInnerTexts();console.log(e,'POSTTAB options',JSON.stringify(o),(await L.body(p)).includes('Create an active batch'));await L.shot(p,'e34',e);await c.close();}
await b.close();})();
