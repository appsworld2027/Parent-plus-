const {chromium}=require('/opt/node-tools/node_modules/playwright');
const B='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
(async()=>{const b=await chromium.launch();
// SU08: wrong password
let c=await b.newContext({viewport:{width:390,height:844}});let p=await c.newPage();
const reqs=[];p.on('response',r=>{if(r.url().includes('/auth/v1/'))reqs.push(r.status()+' '+r.url().split('/auth/v1/')[1].slice(0,25))});
await p.goto(B+'/');await p.waitForTimeout(2500);
await p.getByPlaceholder(/email/i).first().fill('qa-q116-nobody@example.test').catch(async()=>{await p.locator('input').first().fill('qa-q116-nobody@example.test')});
await p.locator('input[type=password]').first().fill('WrongPassw0rd!x');
await p.getByText('Sign in',{exact:true}).last().click();
await p.waitForTimeout(60000);
console.log('SU08 body:',JSON.stringify((await p.innerText('body')).replace(/\n/g,' | ').slice(0,420)),reqs);
await p.screenshot({path:'evidence/Q116-SU08.png'});
// NF19-02 offline
c=await b.newContext({viewport:{width:390,height:844}});p=await c.newPage();await p.goto(B+'/');await p.waitForTimeout(2500);
await p.locator('input').first().fill('qa-q116-x@example.test');await p.locator('input[type=password]').first().fill('abcdefgh1!');
await c.setOffline(true);await p.getByText('Sign in',{exact:true}).last().click();await p.waitForTimeout(3000);
const t=await p.innerText('body');console.log('NF19-02 offline:',JSON.stringify(t.replace(/\n/g,' | ').slice(0,400)),'count of msg:',(t.match(/could not finish/g)||[]).length);
await p.screenshot({path:'evidence/Q116-NF19-02.png'});
// SU01 devtools build
c=await b.newContext({viewport:{width:390,height:844}});p=await c.newPage();await p.goto(B+'/?devtools=1');await p.waitForTimeout(3000);
const t2=await p.innerText('body');console.log('SU01 version:',(t2.match(/v\d+\.\d+\.\d+[^\n]*/g)||[]).slice(0,3));
await b.close()})();
