const {chromium}=require('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage({viewport:{width:390,height:844}});
const base='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app/';
await p.goto(base,{timeout:60000});await p.waitForTimeout(4000);
await p.fill('input[type=email],input[placeholder*=mail i]','qa-q117-owner@example.test').catch(async e=>{await p.getByLabel('Email address').fill('qa-q117-owner@example.test')});
await p.getByLabel('Password').first().fill('x'+'wrongpass1A!');
await p.getByRole('button',{name:'Sign in'}).click();
for(const t of [2000,6000,14000]){await p.waitForTimeout(t===2000?2000:t===6000?4000:8000);
 console.log(t,(await p.innerText('body')).replace(/\n/g,' | ').slice(0,420));await p.screenshot({path:`evidence/Q117-J8-10-wait-${t}.png`});}
await b.close()})();
