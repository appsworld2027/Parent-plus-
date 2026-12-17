import {PREVIEW} from './lib.mjs';
import {chromium} from 'playwright';
const T='ef0c09b220a84b48baae8479de7d9f8b0f8af72dbcd4405e915a9dc533c7c852';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'}); const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1})).newPage();
await p.goto(PREVIEW+'/c/'+T,{waitUntil:'networkidle'}); await p.waitForTimeout(3000);
console.log('title',await p.title()); console.log((await p.innerText('body')).slice(0,1200)); await p.screenshot({path:'evidence/probe-token.png',fullPage:true});
await b.close();
