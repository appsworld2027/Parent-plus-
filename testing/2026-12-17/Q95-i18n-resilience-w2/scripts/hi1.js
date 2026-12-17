const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',3000);
await L.menu(p,'Settings and account');console.log(await L.txt(p,1500));
await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3000);console.log('---PERSONA');console.log(await L.txt(p,2500));await L.shot(p,'persona-en',true);
await b.close()})()
