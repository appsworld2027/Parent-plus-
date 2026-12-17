const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,768);await L.login(p,'qa-q93-coach@example.test',12000);
console.log(await p.evaluate(()=>[...document.querySelectorAll('[inert],[aria-hidden=true]')].map(e=>e.tagName+'|inert='+e.hasAttribute('inert')+'|hid='+e.getAttribute('aria-hidden')+'|'+(e.innerText||'').slice(0,30).replace(/\n/g,' ')+'|kids='+e.querySelectorAll('button,[tabindex]').length)));
await p.evaluate(()=>document.activeElement&&document.activeElement.blur());
const s2=[];for(let i=0;i<40;i++){await p.keyboard.press('Tab');s2.push(await L.focused(p));}console.log('TODAY TAB ORDER\n'+s2.join('\n'));
await b.close()})()
