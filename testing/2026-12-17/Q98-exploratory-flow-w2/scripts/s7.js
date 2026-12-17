const L=require('./lib');const {shot,body,goTab,alerts}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();const w=L.watch(p);
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(6000);await goTab(p,'Students');await p.waitForTimeout(2500);
const codes={};
for(const [n,em] of [['Aarav Q98','qa-q98-parenta@example.test'],['Meera Q98','qa-q98-parentb@example.test']]){
await goTab(p,'Students');await p.waitForTimeout(1500);
await p.getByRole('button',{name:'View profile for '+n}).click();await p.waitForTimeout(2500);
if(n==='Aarav Q98'){console.log(await body(p));await shot(p,'setup','profile');}
await p.getByLabel('Invitation guardian email').fill(em);await p.getByText(/I checked this guardian email/).click();await p.getByRole('button',{name:'Create Parent invitation'}).click();await p.waitForTimeout(5000);
const t=await body(p);codes[n]=(t.match(/\b[0-9a-f]{64}\b/)||[''])[0];console.log(n,codes[n].length,t.slice(t.indexOf('Invitation created'),t.indexOf('Invitation created')+300));}
L.fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/q98_codes.json',JSON.stringify(codes));
console.log(w.errs,w.reqs);await b.close();})();
