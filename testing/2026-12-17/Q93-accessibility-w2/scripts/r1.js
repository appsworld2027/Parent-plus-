const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',8000);
for(let i=1;i<=3;i++){
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(600);await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(1000);
await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(6000);
const t=(await L.dump(p)).text;console.log('visit',i,'hasContent=',/Make it yours/.test(t),'len',t.length);
await p.screenshot({path:L.EV+'r1-visit'+i+'.png'});
await p.getByRole('tab',{name:'Today'}).click();await p.waitForTimeout(3000);}
await b.close()})()
