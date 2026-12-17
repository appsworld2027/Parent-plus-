const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-coach1@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
let seen=null;for(let i=0;i<40&&!seen;i++){await p.waitForTimeout(150);seen=await p.evaluate(()=>{const e=[...document.querySelectorAll('*')].find(x=>x.children.length===0&&/Signed in/.test(x.textContent||''));if(!e)return null;const a=[];let n=e;for(let k=0;k<6&&n;k++,n=n.parentElement)a.push(n.tagName+'[role='+n.getAttribute('role')+',live='+n.getAttribute('aria-live')+']');return a;});}
console.log('toast ancestors',JSON.stringify(seen));
await p.waitForTimeout(6000);console.log('toast still there after 6s:',/Signed in/.test(await p.locator('body').innerText()));
const live=await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.getAttribute('role')+'/'+e.getAttribute('aria-live')+':'+(e.innerText||'').slice(0,40)));console.log('live regions',JSON.stringify(live));
await b.close()})();
