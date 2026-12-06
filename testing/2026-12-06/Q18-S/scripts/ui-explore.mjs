import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
const B='https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844}});
const r=await p.goto(B,{waitUntil:'networkidle'});
console.log(JSON.stringify(r.headers(),null,1));
await p.screenshot({path:'/tmp/claude-0/s/934626150196/scratchpad/landing.png'});
console.log((await p.locator('body').innerText()).slice(0,1500));
await b.close();
