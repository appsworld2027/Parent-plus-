import {open,signin} from './lib.mjs';
const {p,b,reqs}=await open();
await signin(p,'qa-q94-big@example.test');await p.waitForTimeout(9000);
const m=async n=>{await p.getByText('☰').first().click();await p.waitForTimeout(500);await p.getByText(n,{exact:true}).first().click();};
let t=Date.now();await m('Reports');while(!/Classes held: \d/.test(await p.locator('body').innerText())&&Date.now()-t<30000)await p.waitForTimeout(100);console.log('REPORTS ready ms',Date.now()-t);
await m('Settings and account');await p.waitForTimeout(4000);
console.log((await p.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,2500));await p.screenshot({path:'../evidence/NF12-settings.png',fullPage:true});
console.log('buttons',(await p.getByRole('button').allInnerTexts()).join(' / ').slice(0,900));
await b.close();
