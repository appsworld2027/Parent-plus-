const L=require('./lib');const {shot,body,alerts}=L;
const codes=JSON.parse(L.fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/q98_codes.json'));
(async()=>{const b=await L.launch();
for(const [who,child,code] of [['parenta','Aarav Q98',codes['Aarav Q98']],['parentb','Meera Q98',codes['Meera Q98']]]){
const c=await L.ctx(b);const q=await c.newPage();
await q.goto(L.BASE+'/parent/signup');await q.getByRole('textbox',{name:'Email address'}).fill(`qa-q98-${who}@example.test`);await q.getByLabel('Password',{exact:true}).fill(L.PW);await q.getByLabel('Confirm password',{exact:true}).fill(L.PW);await q.getByRole('button',{name:'Create account',exact:true}).click();await q.waitForTimeout(6000);
await q.getByLabel('Your parent name').fill('QA Q98 '+who);await q.getByLabel('Family name').fill('QA-Q98 Family '+who);await q.getByRole('button',{name:'Create my family workspace'}).click();await q.waitForTimeout(4000);
await q.getByRole('button',{name:'Add my first child'}).click();await q.getByLabel('Child name').fill(child);await q.getByRole('button',{name:'Save child'}).click();await q.waitForTimeout(3500);
await q.getByRole('button',{name:'Connect a coach'}).click();await q.waitForTimeout(2000);
await q.getByLabel('Child receiving this feedback').selectOption({label:child}).catch(async()=>{await q.locator('select').first().selectOption({index:1})});
await q.getByLabel('Coach invitation code').fill(code);await q.getByRole('button',{name:'Review coach invitation'}).click();await q.waitForTimeout(4000);
console.log(who,'review:',(await body(q)).slice(0,800));
const cb=q.getByRole('checkbox');if(await cb.count())await cb.first().check();
const rq=q.getByRole('button',{name:'Request coach approval'});if(await rq.count()){await rq.click();await q.waitForTimeout(4000);}
console.log(who,'after:',(await body(q)).slice(0,600));await shot(q,'setup','claim-'+who);await c.close();}
await b.close();})();
