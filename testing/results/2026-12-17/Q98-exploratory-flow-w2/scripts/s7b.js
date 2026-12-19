const L=require('./lib');const {shot,body,goTab,alerts}=L;
(async()=>{const b=await L.launch();const cc=await L.ctx(b);const p=await cc.newPage();
await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(6000);await goTab(p,'Students');await p.waitForTimeout(2500);
const codes=JSON.parse(L.fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/q98_codes.json'));
const n='Meera Q98';
await p.getByRole('button',{name:'View profile for '+n}).click();await p.waitForTimeout(2500);
await p.getByLabel('Invitation guardian email').fill('qa-q98-parentb@example.test');await p.getByText(/I checked this guardian email/).click();await p.getByRole('button',{name:'Create Parent invitation'}).click();await p.waitForTimeout(5000);
const t=await body(p);codes[n]=(t.match(/\b[0-9a-f]{64}\b/)||[''])[0];console.log(n,codes[n].length);
L.fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/q98_codes.json',JSON.stringify(codes));await b.close();})();
