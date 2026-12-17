const L=require('./lib');
const mode=process.argv[2];
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const info=async()=>({alerts:(await p.getByRole('alert').allInnerTexts().catch(()=>[])).map(s=>s.replace(/\n/g,' ')),dialogs:await p.locator('[role=dialog],[aria-modal=true]').count()});
await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).waitFor();
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-coach1@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);
if(mode==='slow')await c.route('**/auth/v1/token**',async r=>{await new Promise(x=>setTimeout(x,45000));r.continue()});
if(mode==='503')await c.route('**/auth/v1/token**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"upstream"}'}));
if(mode==='504')await c.route('**/auth/v1/token**',r=>r.fulfill({status:504,contentType:'text/html',body:'<h1>Gateway Timeout</h1>'}));
if(mode==='500')await c.route('**/auth/v1/token**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"msg":"boom"}'}));
if(mode==='offline')await c.setOffline(true);
if(mode==='rest503')await c.route('**/rest/v1/**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"down"}'}));
if(mode==='restabort')await c.route('**/rest/v1/**',r=>r.abort('connectionfailed'));
await p.getByRole('button',{name:'Sign in',exact:true}).click();
const waits=mode==='slow'?[2000,6000,12000,20000,30000]:[1500,5000,12000];let n=0;
for(const ms of waits){await p.waitForTimeout(ms);n++;console.log(mode,'@+'+ms,(await L.body(p)).slice(0,520),JSON.stringify(await info()));await L.shot(p,'Q123-FS-R-'+mode,'t'+n);}
if(mode==='offline'){await c.setOffline(false);await p.getByRole('button',{name:/Sign in|Try again/}).first().click().catch(()=>{});await p.waitForTimeout(8000);console.log('after reconnect',(await L.body(p)).slice(0,300));await L.shot(p,'Q123-FS-R-offline','recovered');}
await b.close()})();
