const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(1000);
await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.getByRole('button',{name:'Language Hindi'}).waitFor({timeout:60000});
await p.getByRole('button',{name:'Language Hindi'}).click();await p.waitForTimeout(4000);
const rep=async(id)=>{const d=await L.dump(p);const lines=d.text.split('\n').filter(x=>x.trim());const eng=lines.filter(x=>/[A-Za-z]{3,}/.test(x)&&!/[\u0900-\u097F]/.test(x));console.log(id,'lang=',await p.evaluate(()=>document.documentElement.lang),'lines',lines.length,'englishOnly',eng.length,'\n   ',eng.slice(0,14).join(' | ').slice(0,500));await p.screenshot({path:L.EV+'HI-'+id+'.png'});};
await rep('style');
for(const t of ['Today','Schedule','Students','Fees','Post']){await p.getByRole('tab',{name:/./}).first().waitFor();const tabs=await p.getByRole('tab').all();const idx=['Today','Schedule','Post','Students','Fees'].indexOf(t);await tabs[idx].click();await p.waitForTimeout(4000);await rep('tab-'+t);}
await p.getByRole('button',{name:/Menu|मेनू/}).first().click();await p.waitForTimeout(800);await rep('menu');
await b.close()})()
