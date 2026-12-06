import { chromium } from '@playwright/test';
const U='https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844}});
await p.goto(U,{waitUntil:'networkidle'});
await p.screenshot({path:'../explore/probe-landing.png'});
console.log((await p.locator('body').innerText()).slice(0,1500));
const btns=await p.getByRole('button').allInnerTexts(); console.log(btns);
await b.close();
