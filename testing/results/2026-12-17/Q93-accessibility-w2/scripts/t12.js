const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(1500);
console.log('mouseOnly',await L.mouseOnly(p));
console.log(await p.evaluate(()=>{const e=[...document.querySelectorAll('*')].filter(x=>x.children.length===0&&x.innerText==='Drawing batch');return e.map(x=>{let s='';let n=x;for(let i=0;i<5&&n;i++){s+=n.tagName+'['+(n.getAttribute('role')||'')+'|tab='+n.getAttribute('tabindex')+'|cur='+getComputedStyle(n).cursor+'|aria-sel='+n.getAttribute('aria-selected')+'|chk='+n.getAttribute('aria-checked')+'|lbl='+n.getAttribute('aria-label')+'] < ';n=n.parentElement}return s})}));
await b.close()})()
