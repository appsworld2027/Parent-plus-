const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
const rq=[];p.on('response',r=>{if(/supabase/.test(r.url()))rq.push(r.status()+' '+r.url().split('supabase.co')[1].slice(0,60))});p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,150))});p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,150)));
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);await p.getByRole('button',{name:'My Class Page',exact:true}).click();
const t0=Date.now();let ok=false;for(let i=0;i<90;i++){await p.waitForTimeout(1000);const t=(await L.dump(p)).text;if(!/Loading your page editor/.test(t)){ok=true;console.log('loaded after s',i+1);break}}
console.log('ok',ok);console.log((await L.dump(p)).text.slice(60,1500));console.log(rq.slice(-12).join('\n'));await p.screenshot({path:L.EV+'pe-final.png',fullPage:true});
const d=await L.dump(p);console.log(d.ctl.filter(x=>!/tab\|/.test(x)).join('\n'));
await b.close()})()
