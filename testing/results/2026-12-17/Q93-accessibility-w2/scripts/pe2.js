const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
const t00=Date.now();p.on('response',r=>{if(/supabase/.test(r.url())&&/coach_page|faq|persona|rpc\/(get_my|ensure|publish|list_page)/.test(r.url()))console.log(Date.now()-t00,r.status(),r.url().split('supabase.co')[1].slice(0,70))});p.on('requestfailed',r=>console.log('FAILED',r.url().slice(-60),r.failure()&&r.failure().errorText));
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);await p.getByRole('button',{name:'My Class Page',exact:true}).click();
await p.waitForTimeout(30000);console.log((await L.dump(p)).text.slice(60,300));
await b.close()})()
