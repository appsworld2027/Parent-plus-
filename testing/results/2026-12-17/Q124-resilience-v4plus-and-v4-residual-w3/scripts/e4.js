const L=require('./lib');
(async()=>{const b=await L.launch();
// E4: server 500 on rest/rpc during load
{const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');await p.waitForTimeout(3000);
 await p.route(/supabase\.co\/(rest|functions)\/v1\//,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
 await p.reload();await p.waitForTimeout(12000);
 console.log('E4 500s on load:',(await L.body(p)).slice(0,900));await L.shot(p,'e4','500-load');await L.btns(p);
 await p.unroute(/supabase\.co\/(rest|functions)\/v1\//);
 const rb=p.getByRole('button',{name:/Retry|Try again/i}).first();console.log('retry present',await rb.count());
 if(await rb.count()){await rb.click();await p.waitForTimeout(8000);console.log('after retry',(await L.body(p)).slice(0,200));await L.shot(p,'e4','500-retry');}
 await c.close();}
// E5: slow 7s on every supabase call
{const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');await p.waitForTimeout(3000);
 await p.route(/supabase\.co\/(rest|functions)\/v1\//,async r=>{await new Promise(x=>setTimeout(x,7000));r.continue();});
 await p.reload();for(const s of [2,6,15]){await p.waitForTimeout(s===2?2000:s===6?4000:9000);console.log('E5 slow +'+s+'s:',(await L.body(p)).slice(0,420));await L.shot(p,'e5','slow-'+s);}
 await c.close();}
await b.close();})();
