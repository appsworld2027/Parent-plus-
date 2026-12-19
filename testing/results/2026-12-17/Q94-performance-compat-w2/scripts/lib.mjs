import {chromium} from '/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/playwright/index.mjs';
import {PW} from './q.mjs';
export const BASE='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
export async function open({w=390,h=844,throttle=false,scheme,fontScale,ctxOpts={}}={}){
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,colorScheme:scheme,...ctxOpts});
 const p=await ctx.newPage();
 const cdp=await ctx.newCDPSession(p);
 if(throttle){await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});}
 const reqs=[];p.on('request',r=>reqs.push({u:r.url(),t:Date.now()}));
 return {b,ctx,p,cdp,reqs};
}
export async function signin(p,email,path='/'){
 await p.goto(BASE+path);await p.waitForTimeout(2500);
 await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);
 await p.getByRole('button',{name:'Sign in',exact:true}).click();
}
export const vitals=`(()=>{window.__cls=0;window.__lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});})()`;
