import {launch,BASE,DIR} from './lib.mjs'; import fs from 'node:fs';
const b=await launch(); const ctx=await b.newContext(); const p=await ctx.newPage(); const rows=[];
const cdp=await ctx.newCDPSession(p); await cdp.send('Network.enable'); const sizes={};
cdp.on('Network.loadingFinished',e=>sizes[e.requestId]=e.encodedDataLength); const urls={}; cdp.on('Network.responseReceived',e=>urls[e.requestId]={url:e.response.url,h:e.response.headers,status:e.response.status,fromCache:e.response.fromDiskCache});
await p.goto(BASE,{waitUntil:'networkidle'});
const nav=await p.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {ttfb:Math.round(n.responseStart),dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd)}});
const res=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>({u:r.name.slice(-70),t:r.transferSize,d:r.decodedBodySize})));
for(const id in urls) rows.push({url:urls[id].url.slice(-80),status:urls[id].status,enc:sizes[id],cc:urls[id].h['cache-control']||urls[id].h['Cache-Control'],ce:urls[id].h['content-encoding']});
// second load (warm)
for(const id in urls) delete urls[id];
await p.reload({waitUntil:'networkidle'}); const warm=[]; for(const id in urls) warm.push({url:urls[id].url.slice(-60),fromCache:urls[id].fromCache,enc:sizes[id]});
const nav2=await p.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {ttfb:Math.round(n.responseStart),dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd)}});
const out={cold:nav,warm:nav2,resources:res,headers:rows,warmResponses:warm}; console.log(JSON.stringify(out,null,1)); fs.writeFileSync(`${DIR}/data/bundle.json`,JSON.stringify(out,null,1)); await b.close();
