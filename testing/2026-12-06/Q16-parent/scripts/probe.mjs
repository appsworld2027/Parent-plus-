import { chromium } from '@playwright/test';
const BASE='https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844}});
for (const u of ['/parent','/parent/signup','/','/signup']) {
  const t=Date.now(); await p.goto(BASE+u,{waitUntil:'networkidle'}); 
  console.log('==',u,Date.now()-t,'ms', p.url());
  console.log((await p.locator('body').innerText()).slice(0,700));
}
await b.close();
