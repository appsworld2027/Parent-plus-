import {chromium} from 'playwright';import fs from 'fs';
import {load,PW,OUT} from './lib.mjs';
const s=load();const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
const logs=[];page.on('pageerror',e=>logs.push('pageerror '+e.message.slice(0,100)));
await page.goto(BASE+'/parent',{waitUntil:'networkidle'});
await page.screenshot({path:OUT+'/evidence/Q80-ADV48-ui-01-landing.png'});
console.log((await page.locator('body').innerText()).slice(0,500));
