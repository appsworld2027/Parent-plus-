const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await p.goto(L.BASE,{waitUntil:'networkidle'});await p.getByLabel('Email address').fill('qa-q93-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('button',{name:'Dismiss notification'}).waitFor({timeout:60000});
console.log(await p.evaluate(()=>{const e=document.querySelector('[aria-label="Dismiss notification"]');let n=e,out=[];for(let i=0;i<6&&n;i++){out.push(n.tagName+'['+(n.getAttribute('role')||'')+'|live='+n.getAttribute('aria-live')+'|atomic='+n.getAttribute('aria-atomic')+']');n=n.parentElement}return out.join(' < ')}));
await b.close()})()
