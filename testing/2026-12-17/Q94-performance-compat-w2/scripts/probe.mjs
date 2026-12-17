import {open,signin,BASE} from './lib.mjs';
const {p,b}=await open();
await signin(p,'qa-q94-big@example.test');await p.waitForTimeout(6000);
await p.screenshot({path:'../evidence/probe1.png'});
console.log(p.url());console.log((await p.locator('body').innerText()).slice(0,800));
await b.close();
