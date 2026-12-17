import {open,signin} from './lib.mjs';
const {p,b,reqs}=await open();
await signin(p,'qa-q94-big@example.test');await p.waitForTimeout(9000);
const m=async n=>{await p.getByText('☰').first().click();await p.waitForTimeout(500);await p.getByText(n,{exact:true}).first().click();};
let t=Date.now();await m('Reports');await p.waitForTimeout(8000);console.log('REPORTS',Date.now()-t);
console.log((await p.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,1800));await p.screenshot({path:'../evidence/NF12-reports.png'});
console.log('buttons',(await p.getByRole('button').allInnerTexts()).join(' / ').slice(0,600));
await p.goto('about:blank');
await b.close();
