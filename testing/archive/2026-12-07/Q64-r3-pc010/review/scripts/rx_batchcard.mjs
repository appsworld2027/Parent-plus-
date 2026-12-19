import fs from 'node:fs'; import {createRequire} from 'node:module'; const require=createRequire('/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q64-review/x.js'); const {chromium}=require('playwright');
const BASE='https://parent-plus-varcel-9wmeoqmrs-appsworld2027.vercel.app'; const SH='/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q64-review/testing/2026-12-07/Q64-r3-pc010/review/screenshots/'; const ID='trial-requests-X-001';
const sh=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/shared.json','utf8'));
const url=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q59/pageurl.txt','utf8').trim().replace(/^https:\/\/[^/]+/,BASE); const token=url.split('/c/')[1];
const open=async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',locale:'en-IN'});return {b,c,p:await c.newPage()}};
const log=console.log;
const {b,p}=await open(); p.setDefaultTimeout(30000);
await p.goto(BASE+'/',{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(sh.coach.email); await p.getByLabel('Password',{exact:true}).fill(sh.coach.password); await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000});
log('verified text:',/verif/i.test(await p.locator('body').innerText()));
await p.getByRole('tab',{name:'Students',exact:true}).click(); await p.waitForTimeout(2000); await p.getByRole('button',{name:'Batches',exact:true}).click(); await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Open batch q59 Trials Batch'}).click(); await p.waitForTimeout(3500);
const bt=await p.locator('body').innerText(); for(const n of ['q64rev Nobatch Zed Test','q64rev Batchform Dev Test']){const k=bt.indexOf(n); log(n,k>=0,bt.slice(k,k+60).replace(/\n+/g,' | '));}
await p.getByText('q64rev Nobatch Zed Test').first().scrollIntoViewIfNeeded(); await p.screenshot({path:SH+ID+'--R05-batchcard.png'});
await b.close();
