const L=require('./lib');
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,'qa-q114-coach@example.test');await p.waitForTimeout(3000);
await L.goTab(p,'Students');await p.getByText('QA Q114 Meera').last().click();await p.waitForTimeout(2500);
await p.getByRole('checkbox',{name:/I checked this guardian email/}).click().catch(async e=>{await p.getByText(/I checked this guardian email/).click()});
await p.getByRole('button',{name:'Create Parent invitation'}).click();await p.waitForTimeout(9000);await L.shot(p,'INV','again');
console.log((await L.body(p)).match(/Parent connection.{0,700}/)?.[0]);console.log('ALERTS',await L.alerts(p));const tok=(await L.body(p)).match(/\b[0-9a-f]{64}\b/)?.[0];console.log('token len',tok&&tok.length);
require('fs').writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/q114.tok',tok||'');
// parent
const c2=await L.ctx(b);const q=await c2.newPage();const w2=L.watch(q);
await q.goto(L.BASE+'/');await q.getByText('Sign up as a Parent').click();await q.waitForTimeout(2000);process.exit(0);
console.log(JSON.stringify(w2));await b.close();})().catch(e=>{console.error(e.message)});
