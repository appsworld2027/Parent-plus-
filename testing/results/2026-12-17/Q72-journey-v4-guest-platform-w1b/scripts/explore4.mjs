import {chromium,setup,fixture} from './mock.mjs';import {PREVIEW} from './lib.mjs';
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
const calls=await setup(c,{batches:[{id:'b1',name:'Saturday Sketch Club',seats:'open'},{id:'b2',name:'Tuesday Club',seats:'full'}]});
await p.goto(PREVIEW+'/c/qa72-art');await p.waitForTimeout(3000);
console.log(await p.innerText('body'));console.log(calls.map(x=>x.name));console.log(await p.title(),await p.$$eval('meta[name=robots]',e=>e.map(x=>x.content)));
await p.screenshot({path:'evidence/explore4.png',fullPage:true});await b.close();
