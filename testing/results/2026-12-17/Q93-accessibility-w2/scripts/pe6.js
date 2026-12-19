const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,1400);await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);await p.getByRole('button',{name:'My Class Page',exact:true}).click();
await p.getByText('Coach page for parents').waitFor({timeout:60000});await p.waitForTimeout(1500);
const f=async(n,v)=>{const e=p.getByRole('textbox',{name:n,exact:true});await e.fill(v)};
await f('Activity','Drawing and clay');await f('About your classes','Weekend drawing classes for children aged seven to ten in a small friendly group. We learn colour, line and fun.');await f('Age group','7 to 10 years');await f('Area or city','Pune');await f('Link name','qa-q93-art');
await p.getByRole('button',{name:'Save draft'}).click();await p.waitForTimeout(3000);
await p.evaluate(()=>{const s=document.querySelector('[data-testid=workspace-scroll]');if(s)s.scrollTop=0});await p.waitForTimeout(500);await p.screenshot({path:L.EV+'pe6-top.png'});await p.screenshot({path:L.EV+'pe6.png',fullPage:true});
console.log(await p.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/Fix the fields|enter \d|must|invalid|required|only|letters|characters/i.test(e.innerText||'')).map(e=>e.innerText.slice(0,100))));
await b.close()})()
