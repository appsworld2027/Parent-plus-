import {open,signin} from './lib.mjs';
const {p,b}=await open();
await signin(p,'qa-q94-big@example.test');await p.waitForTimeout(8000);
await p.getByText('☰').first().click();await p.waitForTimeout(1500);
console.log((await p.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,1500));
await p.screenshot({path:'../evidence/menu.png'});
await b.close();
