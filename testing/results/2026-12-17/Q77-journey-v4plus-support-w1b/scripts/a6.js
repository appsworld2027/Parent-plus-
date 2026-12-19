const L=require('./lib');
(async()=>{const b=await L.launch();const s=await L.login(b,process.argv[2]||'owner',{fresh:true});console.log((await L.body(s.p)).slice(0,1200));await L.shot(s.p,'Q77-setup-'+(process.argv[2]||'owner'),'login');console.log(JSON.stringify(s.w));await b.close();})().catch(e=>console.error(e.message));
